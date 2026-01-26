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

interface WearableDevice {
  name: string;
  type: string;
  icon: string;
  status: 'connected' | 'disconnected';
  lastSync?: string;
}

export const useHealthKit = () => {
  const [hasPermission, setHasPermission] = useState(false);
  const [stepCount, setStepCount] = useState(0);
  const [distance, setDistance] = useState(0);
  const [flights, setFlights] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<WearableDevice | null>(null);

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

  // Helper function to detect device type from package name or device name
  const detectDeviceType = (deviceName: string): string => {
    const name = deviceName.toLowerCase();
    if (name.includes('galaxy') || name.includes('samsung')) {
      return 'samsung';
    } else if (name.includes('fitbit')) {
      return 'fitbit';
    } else if (name.includes('garmin')) {
      return 'garmin';
    } else if (name.includes('apple') || name.includes('watch')) {
      return 'apple-watch';
    } else if (name.includes('xiaomi') || name.includes('mi band')) {
      return 'xiaomi';
    } else if (name.includes('huawei') || name.includes('honor')) {
      return 'huawei';
    } else if (name.includes('polar')) {
      return 'polar';
    } else if (name.includes('withings')) {
      return 'withings';
    }
    return 'generic';
  };

  // Helper function to format device name
  const formatDeviceName = (deviceName: string, deviceType: string, isActualDevice: boolean = false): string => {
    const name = deviceName.toLowerCase();
    
    // If we have an actual device name (not just app name), use it as-is or format it nicely
    if (isActualDevice) {
      // Clean up the device name
      return deviceName.trim();
    }
    
    // Handle Samsung Health app package names - show as Samsung Health since we don't have device info
    if (name.includes('com.sec.android.app.shealth') || name === 'shealth') {
      return 'Samsung Health';
    }
    
    // Try to extract a more readable name
    if (name.includes('galaxy fit')) {
      // Check for Galaxy Fit 3, 2, etc.
      const match = name.match(/galaxy fit[^\d]*(\d+)/i) || name.match(/fit[^\d]*(\d+)/i);
      if (match) {
        return `Samsung Galaxy Fit ${match[1]}`;
      }
      // Check if it's just "fit" followed by a number
      const fitMatch = name.match(/fit\s*(\d+)/i);
      if (fitMatch) {
        return `Samsung Galaxy Fit ${fitMatch[1]}`;
      }
      return 'Samsung Galaxy Fit';
    } else if (name.includes('galaxy watch')) {
      const match = name.match(/galaxy watch.*?(\d+)/i);
      if (match) {
        return `Samsung Galaxy Watch ${match[1]}`;
      }
      return 'Samsung Galaxy Watch';
    } else if (name.includes('fitbit')) {
      const match = name.match(/fitbit\s+(\w+)/i);
      if (match) {
        return `Fitbit ${match[1]}`;
      }
      return 'Fitbit Device';
    } else if (name.includes('garmin')) {
      return 'Garmin Device';
    } else if (name.includes('apple') || name.includes('watch')) {
      return 'Apple Watch';
    } else if (name.includes('xiaomi') || name.includes('mi band')) {
      const match = name.match(/mi band (\d+)/i);
      if (match) {
        return `Xiaomi Mi Band ${match[1]}`;
      }
      return 'Xiaomi Mi Band';
    } else if (name.includes('huawei') || name.includes('honor')) {
      return 'Huawei Device';
    }
    
    // Handle other common package name patterns
    if (deviceName.includes('.')) {
      const parts = deviceName.split('.');
      const lastPart = parts[parts.length - 1];
      
      // Special handling for common apps
      if (lastPart === 'shealth' || lastPart === 'samsunghealth') {
        return 'Samsung Health';
      } else if (lastPart === 'fitbit') {
        return 'Fitbit';
      } else if (lastPart === 'garmin') {
        return 'Garmin';
      }
      
      // Format package name part
      const formatted = lastPart
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .trim();
      
      return formatted || deviceName;
    }
    
    return deviceName;
  };

  // Helper function to get device icon
  const getDeviceIcon = (deviceType: string): string => {
    switch (deviceType) {
      case 'samsung':
        return '⌚';
      case 'fitbit':
        return '📱';
      case 'garmin':
        return '⌚';
      case 'apple-watch':
        return '⌚';
      case 'xiaomi':
        return '⌚';
      case 'huawei':
        return '⌚';
      default:
        return '⌚';
    }
  };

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

        // Extract device information from step records
        if (stepsResult.records && stepsResult.records.length > 0) {
          let deviceName = 'Unknown Device';
          let actualDeviceName = null;
          let mostRecentRecord = stepsResult.records[stepsResult.records.length - 1];
          
          // Search through all records to find one with device information
          for (const record of stepsResult.records) {
            const recordAny = record as any;
            const metadata = recordAny.metadata || {};
            
            // Try to get actual device name from metadata.device
            if (metadata.device) {
              // Device object might have manufacturer, model, type, etc.
              const device = metadata.device;
              const deviceParts = [];
              
              if (device.manufacturer) deviceParts.push(device.manufacturer);
              if (device.model) deviceParts.push(device.model);
              if (device.name) deviceParts.push(device.name);
              
              if (deviceParts.length > 0) {
                actualDeviceName = deviceParts.join(' ');
                mostRecentRecord = record;
                break;
              }
            }
            
            // Also check if device info is directly in metadata
            if (!actualDeviceName && (metadata.model || metadata.manufacturer)) {
              const parts = [metadata.manufacturer, metadata.model].filter(Boolean);
              if (parts.length > 0) {
                actualDeviceName = parts.join(' ');
                mostRecentRecord = record;
                break;
              }
            }
          }
          
          const recordAny = mostRecentRecord as any;
          const metadata = recordAny.metadata || {};
          
          // If we found actual device name, use it
          if (actualDeviceName) {
            deviceName = actualDeviceName;
          } else {
            // Fallback to dataOrigin (app name)
            const dataOrigin = metadata.dataOrigin || 
                              recordAny.dataOrigin || 
                              metadata.dataSource ||
                              recordAny.source;
            
            if (dataOrigin) {
              if (typeof dataOrigin === 'string') {
                deviceName = dataOrigin;
              } else {
                deviceName = dataOrigin.packageName || 
                            dataOrigin.appPackageName || 
                            dataOrigin.name ||
                            dataOrigin.toString() ||
                            'Unknown Device';
              }
            }
          }
          
          // Also try to get device info from the record itself
          if (deviceName === 'Unknown Device' && recordAny.device) {
            deviceName = recordAny.device.name || recordAny.device.model || deviceName;
          }
          
          const deviceType = detectDeviceType(deviceName);
          
          // Calculate last sync time from most recent record
          const recordTime = recordAny.startTime || recordAny.time || recordAny.endTime;
          const lastSyncDate = recordTime ? new Date(recordTime) : new Date();
          const minutesAgo = Math.floor((now.getTime() - lastSyncDate.getTime()) / (1000 * 60));
          const lastSync = minutesAgo < 1 ? 'Just now' : 
                         minutesAgo < 60 ? `${minutesAgo} minute${minutesAgo > 1 ? 's' : ''} ago` :
                         `${Math.floor(minutesAgo / 60)} hour${Math.floor(minutesAgo / 60) > 1 ? 's' : ''} ago`;

          setConnectedDevice({
            name: formatDeviceName(deviceName, deviceType, actualDeviceName !== null),
            type: deviceType,
            icon: getDeviceIcon(deviceType),
            status: 'connected',
            lastSync,
          });
          
          // Log for debugging
          console.log('Device detection - Most recent record:', JSON.stringify(recordAny, null, 2));
          console.log('Device detection - Metadata:', JSON.stringify(metadata, null, 2));
          console.log('Device detection - Device name:', deviceName);
          console.log('Device detection - Actual device name:', actualDeviceName);
          console.log('Device detection - Formatted name:', formatDeviceName(deviceName, deviceType, actualDeviceName !== null));
        }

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
    connectedDevice,
  };
};
