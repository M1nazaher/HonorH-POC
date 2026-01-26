import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import {
  initialize,
  requestPermission,
  readRecords,
  getSdkStatus,
  getGrantedPermissions,
  openHealthConnectSettings,
} from 'react-native-health-connect';
import type { HealthKitPermissions, HealthInputOptions } from 'react-native-health';

// Conditionally import AppleHealthKit only on iOS to avoid errors on Android
let AppleHealthKit: any = null;

if (Platform.OS === 'ios') {
  try {
    const healthKitModule = require('react-native-health');
    AppleHealthKit = healthKitModule.default;
  } catch (error) {
    console.log('Could not load react-native-health:', error);
  }
}

export const useHealthKit = () => {
  const [hasPermission, setHasPermission] = useState(false);
  const [stepCount, setStepCount] = useState(0);
  const [distance, setDistance] = useState(0);
  const [flights, setFlights] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // iOS HealthKit initialization
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    if (!AppleHealthKit || !AppleHealthKit.Constants || !AppleHealthKit.Constants.Permissions) return;

    try {
      // Define permissions inside the iOS check to avoid accessing AppleHealthKit on Android
      const permissions: HealthKitPermissions = {
        permissions: {
          read: [
            AppleHealthKit.Constants.Permissions.Steps,
            AppleHealthKit.Constants.Permissions.DistanceWalkingRunning,
            AppleHealthKit.Constants.Permissions.FlightsClimbed,
          ],
          write: [],
        },
      };

      AppleHealthKit.isAvailable((err: any, available: boolean) => {
        if (err || !available) {
          console.log('HealthKit not available:', err);
          return;
        }

        AppleHealthKit.initHealthKit(permissions, (error: string) => {
          if (error) {
            console.log('Error initializing HealthKit:', error);
            return;
          }
          setHasPermission(true);
        });
      });
    } catch (error) {
      console.log('Error setting up HealthKit:', error);
    }
  }, []);

  // Android HealthConnect initialization
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const initHealthConnect = async () => {
      try {
        // Check SDK availability first
        const sdkStatus = await getSdkStatus();
        console.log('HealthConnect SDK Status:', sdkStatus);
        
        // SDK_AVAILABLE = 3
        if (sdkStatus !== 3) {
          console.log('HealthConnect SDK not available. Status:', sdkStatus);
          return;
        }

        // Initialize HealthConnect
        const initialized = await initialize();
        console.log('HealthConnect initialized:', initialized);
        
        if (!initialized) {
          console.log('Failed to initialize HealthConnect');
          return;
        }

        // Check if permissions are already granted
        const existingPermissions = await getGrantedPermissions();
        console.log('Existing permissions:', existingPermissions);
        
        const requiredPermissions = [
          { accessType: 'read' as const, recordType: 'Steps' as const },
          { accessType: 'read' as const, recordType: 'Distance' as const },
          { accessType: 'read' as const, recordType: 'FloorsClimbed' as const },
        ];

        // Check if all required permissions are granted
        const hasAllPermissions = requiredPermissions.every(reqPerm => 
          existingPermissions.some(granted => 
            granted.accessType === reqPerm.accessType && 
            granted.recordType === reqPerm.recordType
          )
        );

        if (hasAllPermissions) {
          console.log('All permissions already granted');
          setHasPermission(true);
        } else {
          console.log('Requesting HealthConnect permissions...');
          console.log('Required permissions:', JSON.stringify(requiredPermissions));
          
          try {
            // Request permissions - this will show the system dialog
            console.log('Calling requestPermission...');
            const grantedPermissions = await requestPermission([
              { accessType: 'read', recordType: 'Steps' },
              { accessType: 'read', recordType: 'Distance' },
              { accessType: 'read', recordType: 'FloorsClimbed' },
            ]);
            console.log('requestPermission returned:', grantedPermissions);
            console.log('Granted permissions:', JSON.stringify(grantedPermissions));
            console.log('Granted permissions count:', grantedPermissions.length);
            
            if (grantedPermissions.length > 0) {
              console.log('Permissions granted successfully');
              setHasPermission(true);
            } else {
              console.log('No permissions granted. User may have denied or dialog did not appear.');
              console.log('Troubleshooting steps:');
              console.log('1. Check if device has screen lock enabled (PIN/Pattern/Password)');
              console.log('2. Verify Health Connect app is installed');
              console.log('3. Try opening Health Connect settings manually');
              console.log('4. For development: App may need to be whitelisted by Google for production use');
              
              // Optionally open Health Connect settings so user can grant manually
              // Uncomment the line below to automatically open Health Connect settings
              // openHealthConnectSettings();
            }
          } catch (permissionError) {
            console.log('Error requesting permissions:', permissionError);
            console.log('Error details:', JSON.stringify(permissionError));
          }
        }
      } catch (error) {
        console.log('Error initializing HealthConnect:', error);
      }
    };

    initHealthConnect();
  }, []);

  const refresh = async () => {
    if (!hasPermission) return;

    setIsRefreshing(true);
    try {
      if (Platform.OS === 'ios') {
        if (!AppleHealthKit) return;

        const options: HealthInputOptions = {
          date: new Date().toISOString(),
          includeManuallyAdded: false,
        };

        const steps = await new Promise<number>((resolve, reject) => {
          AppleHealthKit.getStepCount(options, (err: any, result: any) => {
            if (err) return reject(err);
            resolve(result?.value ?? 0);
          });
        });

        const km = await new Promise<number>((resolve, reject) => {
          AppleHealthKit.getDistanceWalkingRunning(options, (err: any, result: any) => {
            if (err) return reject(err);
            resolve((result?.value ?? 0) / 1000);
          });
        });

        const floors = await new Promise<number>((resolve, reject) => {
          AppleHealthKit.getFlightsClimbed(options, (err: any, result: any) => {
            if (err) return reject(err);
            resolve(result?.value ?? 0);
          });
        });

        setStepCount(steps);
        setDistance(km);
        setFlights(floors);
      } else if (Platform.OS === 'android') {
        const now = new Date();
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(now);
        endOfDay.setHours(23, 59, 59, 999);

        const stepsResult = await readRecords('Steps', {
          timeRangeFilter: {
            operator: 'between',
            startTime: startOfDay.toISOString(),
            endTime: endOfDay.toISOString(),
          },
        });
        const totalSteps =
          stepsResult.records?.reduce((sum, record) => sum + (record.count || 0), 0) ?? 0;
        setStepCount(totalSteps);

        const distanceResult = await readRecords('Distance', {
          timeRangeFilter: {
            operator: 'between',
            startTime: startOfDay.toISOString(),
            endTime: endOfDay.toISOString(),
          },
        });
        const totalMeters =
          distanceResult.records?.reduce((sum, record) => sum + (record.distance?.inMeters || 0), 0) ??
          0;
        setDistance(totalMeters / 1000);

        const floorsResult = await readRecords('FloorsClimbed', {
          timeRangeFilter: {
            operator: 'between',
            startTime: startOfDay.toISOString(),
            endTime: endOfDay.toISOString(),
          },
        });
        const totalFloors =
          floorsResult.records?.reduce((sum, record) => sum + (record.floors || 0), 0) ?? 0;
        setFlights(totalFloors);
      }
    } catch (error) {
      console.log('Error fetching health data:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Fetch health data once permissions are granted
  useEffect(() => {
    if (!hasPermission) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPermission]);

  const openSettings = () => {
    if (Platform.OS === 'android') {
      openHealthConnectSettings();
    }
  };

  return {
    hasPermission,
    stepCount,
    distance,
    flights,
    isRefreshing,
    openSettings,
    refresh,
  };
};
