import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useHealthKit } from '../hooks/useHealthKit';
import { useStudy } from '../contexts/StudyContext';
import { Task } from '../types/study';
import { 
  readRecords, 
  aggregateRecord,
  getGrantedPermissions,
} from 'react-native-health-connect';

// Conditionally import AppleHealthKit only on iOS
let AppleHealthKit: any = null;
if (Platform.OS === 'ios') {
  try {
    const healthKitModule = require('react-native-health');
    AppleHealthKit = healthKitModule.default;
  } catch (error) {
    console.log('Could not load react-native-health:', error);
  }
}

interface SessionData {
  startTime: Date;
  endTime?: Date;
  steps: number;
  distance: number;
  heartRate: number[];
  averageHeartRate: number;
  maxHeartRate: number;
  minHeartRate: number;
  duration: number; // in seconds
}

interface ActivitySessionScreenProps {
  task: Task;
  onComplete: () => void;
  onClose: () => void;
}

// Debug test function to diagnose Health Connect steps and distance issues
export const debugHealthConnectSteps = async () => {
  console.log('\n🔍 ========== HEALTH CONNECT DEBUG TEST START ==========');
  
  if (Platform.OS !== 'android') {
    console.log('⚠️ This debug function is only for Android/Health Connect');
    return;
  }

  try {
    // 1. Check permissions granted vs requested
    console.log('\n📋 STEP 1: Checking Permissions');
    console.log('-----------------------------------');
    
    const grantedPermissions = await getGrantedPermissions();
    console.log('✅ Granted Permissions:', JSON.stringify(grantedPermissions, null, 2));
    console.log('Granted Permissions Count:', grantedPermissions.length);
    
    const requestedPermissions = [
      { accessType: 'read' as const, recordType: 'Steps' as const },
      { accessType: 'read' as const, recordType: 'Distance' as const },
      { accessType: 'read' as const, recordType: 'FloorsClimbed' as const },
    ];
    
    console.log('📝 Requested Permissions:', JSON.stringify(requestedPermissions, null, 2));
    
    // Check if Steps and Distance are granted
    const hasStepsPermission = grantedPermissions.some(
      p => p.accessType === 'read' && p.recordType === 'Steps'
    );
    const hasDistancePermission = grantedPermissions.some(
      p => p.accessType === 'read' && p.recordType === 'Distance'
    );
    
    console.log('🔐 Steps Permission Granted:', hasStepsPermission);
    console.log('🔐 Distance Permission Granted:', hasDistancePermission);
    
    if (!hasStepsPermission) {
      console.warn('⚠️ WARNING: Steps permission is NOT granted!');
    }
    if (!hasDistancePermission) {
      console.warn('⚠️ WARNING: Distance permission is NOT granted!');
    }

    // 2. Test multiple time ranges with readRecords
    console.log('\n📊 STEP 2: Testing readRecords with Multiple Time Ranges');
    console.log('-----------------------------------');
    
    const now = new Date();
    const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
    const todayMidnight = new Date(now);
    todayMidnight.setHours(0, 0, 0, 0);
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const timeRanges = [
      { name: 'Last Hour', start: lastHour, end: now },
      { name: 'Today Since Midnight', start: todayMidnight, end: now },
      { name: 'Last 24 Hours', start: last24Hours, end: now },
    ];

    for (const range of timeRanges) {
      console.log(`\n⏰ Testing: ${range.name}`);
      console.log(`   Start: ${range.start.toISOString()}`);
      console.log(`   End: ${range.end.toISOString()}`);
      
      try {
        // Test Steps with readRecords
        console.log(`   📈 Querying Steps with readRecords...`);
        const stepsResult = await readRecords('Steps', {
          timeRangeFilter: {
            operator: 'between',
            startTime: range.start.toISOString(),
            endTime: range.end.toISOString(),
          },
        });
        
        const recordsCount = stepsResult?.records?.length || 0;
        const totalSteps = stepsResult?.records?.reduce((sum, record) => {
          const recordAny = record as any;
          return sum + (recordAny.count || 0);
        }, 0) || 0;
        
        console.log(`   ✅ Steps Records Count: ${recordsCount}`);
        console.log(`   ✅ Total Steps: ${totalSteps}`);
        
        if (stepsResult?.records && stepsResult.records.length > 0) {
          console.log(`   📝 Full Steps Records JSON:`);
          stepsResult.records.forEach((record, index) => {
            console.log(`      Record ${index + 1}:`, JSON.stringify(record, null, 6));
          });
        } else {
          console.log(`   ⚠️ No step records found for this time range`);
          if (stepsResult) {
            console.log(`   📋 Result structure:`, Object.keys(stepsResult));
            console.log(`   📋 Full result:`, JSON.stringify(stepsResult, null, 2));
          }
        }
      } catch (stepsError) {
        console.error(`   ❌ Error querying Steps:`, stepsError);
        console.error(`   ❌ Error details:`, JSON.stringify(stepsError, null, 2));
      }

      try {
        // Test Distance with readRecords
        console.log(`   📏 Querying Distance with readRecords...`);
        const distanceResult = await readRecords('Distance', {
          timeRangeFilter: {
            operator: 'between',
            startTime: range.start.toISOString(),
            endTime: range.end.toISOString(),
          },
        });
        
        const recordsCount = distanceResult?.records?.length || 0;
        const totalDistance = distanceResult?.records?.reduce((sum, record) => {
          const recordAny = record as any;
          return sum + (recordAny.distance?.inMeters || 0);
        }, 0) || 0;
        
        console.log(`   ✅ Distance Records Count: ${recordsCount}`);
        console.log(`   ✅ Total Distance (meters): ${totalDistance}`);
        console.log(`   ✅ Total Distance (km): ${(totalDistance / 1000).toFixed(2)}`);
        
        if (distanceResult?.records && distanceResult.records.length > 0) {
          console.log(`   📝 Full Distance Records JSON:`);
          distanceResult.records.forEach((record, index) => {
            console.log(`      Record ${index + 1}:`, JSON.stringify(record, null, 6));
          });
        } else {
          console.log(`   ⚠️ No distance records found for this time range`);
          if (distanceResult) {
            console.log(`   📋 Result structure:`, Object.keys(distanceResult));
            console.log(`   📋 Full result:`, JSON.stringify(distanceResult, null, 2));
          }
        }
      } catch (distanceError) {
        console.error(`   ❌ Error querying Distance:`, distanceError);
        console.error(`   ❌ Error details:`, JSON.stringify(distanceError, null, 2));
      }
    }

    // 3. Test aggregateRecord for Steps (recommended approach)
    console.log('\n📊 STEP 3: Testing aggregateRecord for Steps');
    console.log('-----------------------------------');
    
    if (typeof aggregateRecord !== 'undefined') {
      console.log('✅ aggregateRecord is available');
      
      for (const range of timeRanges) {
        console.log(`\n⏰ Testing aggregateRecord: ${range.name}`);
        console.log(`   Start: ${range.start.toISOString()}`);
        console.log(`   End: ${range.end.toISOString()}`);
        
        try {
          // Try different possible signatures for aggregateRecord
          let aggregateResult: any;
          try {
            // Try signature with record type as first param
            aggregateResult = await (aggregateRecord as any)('Steps', {
              timeRangeFilter: {
                operator: 'between',
                startTime: range.start.toISOString(),
                endTime: range.end.toISOString(),
              },
            });
          } catch (sigError) {
            // Try signature with options object containing recordType
            try {
              aggregateResult = await (aggregateRecord as any)({
                recordType: 'Steps',
                timeRangeFilter: {
                  operator: 'between',
                  startTime: range.start.toISOString(),
                  endTime: range.end.toISOString(),
                },
              });
            } catch (sigError2) {
              throw sigError2;
            }
          }
          
          console.log(`   ✅ Aggregate Result:`, JSON.stringify(aggregateResult, null, 2));
          
          // Extract total steps from aggregate result
          const aggregateAny = aggregateResult as any;
          const aggregateSteps = aggregateAny.count || aggregateAny.value || aggregateAny.total || 0;
          console.log(`   ✅ Aggregated Total Steps: ${aggregateSteps}`);
          
        } catch (aggregateError) {
          console.error(`   ❌ Error with aggregateRecord:`, aggregateError);
          console.error(`   ❌ Error details:`, JSON.stringify(aggregateError, null, 2));
          console.error(`   ❌ This might indicate aggregateRecord has a different API signature`);
        }
      }
    } else {
      console.warn('⚠️ aggregateRecord is NOT available from react-native-health-connect');
      console.warn('   This might be a version issue. Check package version.');
    }

    // 4. Check record type names
    console.log('\n📋 STEP 4: Record Type Verification');
    console.log('-----------------------------------');
    console.log('Using record type: "Steps"');
    console.log('Using record type: "Distance"');
    console.log('Note: If these are incorrect, check react-native-health-connect documentation');
    console.log('Common alternatives might be: "StepCount", "StepsRecord", "DistanceRecord"');

    console.log('\n✅ ========== HEALTH CONNECT DEBUG TEST END ==========\n');
    
  } catch (error) {
    console.error('\n❌ ========== DEBUG TEST ERROR ==========');
    console.error('Error:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    console.error('==========================================\n');
  }
};

export default function ActivitySessionScreen({ task, onComplete, onClose }: ActivitySessionScreenProps) {
  const { hasPermission } = useHealthKit();
  const { updateTaskStatus } = useStudy();
  
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [heartRateReadings, setHeartRateReadings] = useState<number[]>([]);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<Date | null>(null);

  // Simulate heart rate readings (in a real app, this would come from HealthKit)
  useEffect(() => {
    if (isSessionActive) {
      const heartRateInterval = setInterval(() => {
        // Simulate heart rate between 60-180 bpm
        const heartRate = Math.floor(Math.random() * 120) + 60;
        setHeartRateReadings((prev) => [...prev, heartRate]);
      }, 10000); // Every 10 seconds

      return () => clearInterval(heartRateInterval);
    }
  }, [isSessionActive]);

  // Timer for session
  useEffect(() => {
    if (isSessionActive) {
      intervalRef.current = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isSessionActive]);

  // Query HealthKit for steps and distance between start and end times
  const querySessionData = async (startTime: Date, endTime: Date): Promise<{ steps: number; distance: number }> => {
    console.log('=== querySessionData START ===');
    console.log('Platform:', Platform.OS);
    console.log('hasPermission:', hasPermission);
    console.log('startTime:', startTime.toISOString());
    console.log('endTime:', endTime.toISOString());
    console.log('Duration:', Math.round((endTime.getTime() - startTime.getTime()) / 1000), 'seconds');

    if (!hasPermission) {
      console.warn('❌ Health permissions not granted');
      return { steps: 0, distance: 0 };
    }

    try {
      if (Platform.OS === 'ios') {
        console.log('📱 Using iOS HealthKit');
        if (!AppleHealthKit) {
          return { steps: 0, distance: 0 };
        }

        // For iOS, we need to query the difference
        // Get steps for the time range
        const stepsStart = await new Promise<number>((resolve, reject) => {
          AppleHealthKit.getStepCount(
            { date: startTime.toISOString(), includeManuallyAdded: false },
            (err: any, result: any) => {
              if (err) return reject(err);
              resolve(result?.value ?? 0);
            }
          );
        });

        const stepsEnd = await new Promise<number>((resolve, reject) => {
          AppleHealthKit.getStepCount(
            { date: endTime.toISOString(), includeManuallyAdded: false },
            (err: any, result: any) => {
              if (err) return reject(err);
              resolve(result?.value ?? 0);
            }
          );
        });

        const distanceStart = await new Promise<number>((resolve, reject) => {
          AppleHealthKit.getDistanceWalkingRunning(
            { date: startTime.toISOString(), includeManuallyAdded: false },
            (err: any, result: any) => {
              if (err) return reject(err);
              resolve((result?.value ?? 0) / 1000); // Convert to km
            }
          );
        });

        const distanceEnd = await new Promise<number>((resolve, reject) => {
          AppleHealthKit.getDistanceWalkingRunning(
            { date: endTime.toISOString(), includeManuallyAdded: false },
            (err: any, result: any) => {
              if (err) return reject(err);
              resolve((result?.value ?? 0) / 1000); // Convert to km
            }
          );
        });

        return {
          steps: Math.max(0, stepsEnd - stepsStart),
          distance: Math.max(0, distanceEnd - distanceStart),
        };
      } else {
        // Android - query records between start and end time using HealthConnect
        console.log('🤖 Using Android HealthConnect');
        console.log('readRecords available:', typeof readRecords !== 'undefined');
        
        if (!readRecords) {
          console.error('❌ readRecords not available from react-native-health-connect');
          return { steps: 0, distance: 0 };
        }

        try {
          // Query steps records
          console.log('📊 Querying Steps records...');
          console.log('Query params:', {
            recordType: 'Steps',
            timeRangeFilter: {
              operator: 'between',
              startTime: startTime.toISOString(),
              endTime: endTime.toISOString(),
            },
          });

          const stepsResult = await readRecords('Steps', {
            timeRangeFilter: {
              operator: 'between',
              startTime: startTime.toISOString(),
              endTime: endTime.toISOString(),
            },
          });

          console.log('✅ Steps query result:', {
            hasRecords: !!stepsResult?.records,
            recordsCount: stepsResult?.records?.length || 0,
            fullResult: JSON.stringify(stepsResult, null, 2),
          });

          let totalSteps = 0;
          if (stepsResult?.records && stepsResult.records.length > 0) {
            console.log('📝 Processing', stepsResult.records.length, 'step records...');
            stepsResult.records.forEach((record, index) => {
              const recordAny = record as any;
              const count = recordAny.count || 0;
              console.log(`  Record ${index + 1}:`, {
                count,
                startTime: recordAny.startTime,
                endTime: recordAny.endTime,
                fullRecord: JSON.stringify(recordAny, null, 2),
              });
              totalSteps += count;
            });
            console.log('✅ Total steps calculated:', totalSteps);
          } else {
            console.warn('⚠️ No step records found in time range');
            if (stepsResult) {
              console.log('Steps result structure:', Object.keys(stepsResult));
            }
          }

          // Query distance records
          let totalDistance = 0;
          try {
            console.log('📏 Querying Distance records...');
            const distanceResult = await readRecords('Distance', {
              timeRangeFilter: {
                operator: 'between',
                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
              },
            });

            console.log('✅ Distance query result:', {
              hasRecords: !!distanceResult?.records,
              recordsCount: distanceResult?.records?.length || 0,
              fullResult: JSON.stringify(distanceResult, null, 2),
            });

            if (distanceResult?.records && distanceResult.records.length > 0) {
              console.log('📝 Processing', distanceResult.records.length, 'distance records...');
              distanceResult.records.forEach((record, index) => {
                const recordAny = record as any;
                const distanceValue = recordAny.distance?.inMeters || 0;
                console.log(`  Record ${index + 1}:`, {
                  distanceMeters: distanceValue,
                  distanceStructure: {
                    hasDistance: !!recordAny.distance,
                    distanceKeys: recordAny.distance ? Object.keys(recordAny.distance) : [],
                    fullDistance: JSON.stringify(recordAny.distance, null, 2),
                  },
                  startTime: recordAny.startTime,
                  endTime: recordAny.endTime,
                  fullRecord: JSON.stringify(recordAny, null, 2),
                });
                totalDistance += distanceValue;
              });
              console.log('✅ Total distance calculated:', totalDistance, 'meters =', totalDistance / 1000, 'km');
            } else {
              console.warn('⚠️ No distance records found in time range');
              if (distanceResult) {
                console.log('Distance result structure:', Object.keys(distanceResult));
              }
            }
          } catch (distanceError) {
            console.error('❌ Error reading distance records:', distanceError);
            console.error('Distance error details:', JSON.stringify(distanceError, null, 2));
            // Continue with distance = 0 if distance query fails
          }

          const finalResult = {
            steps: totalSteps,
            distance: totalDistance / 1000, // Convert meters to km
          };

          console.log('🎯 Final Android session data:', {
            steps: finalResult.steps,
            distanceMeters: totalDistance,
            distanceKm: finalResult.distance,
            startTime: startTime.toISOString(),
            endTime: endTime.toISOString(),
            stepsRecordsCount: stepsResult?.records?.length || 0,
          });
          console.log('=== querySessionData END ===');

          return finalResult;
        } catch (androidError) {
          console.error('❌ Error querying Android session data:', androidError);
          console.error('Android error details:', JSON.stringify(androidError, null, 2));
          if (androidError instanceof Error) {
            console.error('Error message:', androidError.message);
            console.error('Error stack:', androidError.stack);
          }
          // Return 0 values if query fails
          return { steps: 0, distance: 0 };
        }
      }
    } catch (error) {
      console.error('❌ Error querying session data:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      return { steps: 0, distance: 0 };
    }
  };

  const formatTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startSession = () => {
    // Reset state
    setHeartRateReadings([]);
    setElapsedTime(0);
    setShowAnalysis(false);
    startTimeRef.current = new Date();
    setIsSessionActive(true);
  };

  const stopSession = async () => {
    if (!isSessionActive || !startTimeRef.current) {
      console.warn('⚠️ Cannot stop session - not active or no start time');
      return;
    }

    console.log('🛑 Stopping session...');
    console.log('Session start time:', startTimeRef.current.toISOString());
    console.log('Session elapsed time:', elapsedTime, 'seconds');

    setIsSessionActive(false);
    setIsLoadingData(true);

    const endTime = new Date();
    const duration = elapsedTime;

    console.log('Session end time:', endTime.toISOString());
    console.log('Calling querySessionData...');

    // Query HealthKit for steps and distance during the session
    const { steps, distance } = await querySessionData(startTimeRef.current, endTime);
    
    console.log('📊 Query results received:', { steps, distance });
    
    const avgHeartRate = heartRateReadings.length > 0
      ? Math.round(heartRateReadings.reduce((a, b) => a + b, 0) / heartRateReadings.length)
      : 0;
    const maxHeartRate = heartRateReadings.length > 0 ? Math.max(...heartRateReadings) : 0;
    const minHeartRate = heartRateReadings.length > 0 ? Math.min(...heartRateReadings) : 0;

    const data: SessionData = {
      startTime: startTimeRef.current,
      endTime,
      steps,
      distance,
      heartRate: heartRateReadings,
      averageHeartRate: avgHeartRate,
      maxHeartRate,
      minHeartRate,
      duration,
    };

    setSessionData(data);
    setIsLoadingData(false);
    setShowAnalysis(true);
  };

  const completeSession = () => {
    Alert.alert(
      'Complete Activity',
      'Are you sure you want to complete this activity session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: () => {
            updateTaskStatus(task.id, 'completed');
            onComplete();
          },
        },
      ]
    );
  };

  if (isLoadingData) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.sessionCard}>
            <ActivityIndicator size="large" color="#4A9EFF" />
            <Text style={styles.sessionTitle}>Calculating Session Data...</Text>
            <Text style={styles.subtitle}>Retrieving steps and distance from health data</Text>
          </View>
        </View>
      </View>
    );
  }

  if (showAnalysis && sessionData) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Session Analysis</Text>
          <Text style={styles.subtitle}>{task.title}</Text>
        </View>

        <View style={styles.analysisCard}>
          <Text style={styles.analysisTitle}>📊 Session Summary</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatTime(sessionData.duration)}</Text>
              <Text style={styles.statLabel}>Duration</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{sessionData.steps.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Steps</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{sessionData.distance.toFixed(2)}</Text>
              <Text style={styles.statLabel}>Distance (km)</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {sessionData.distance > 0 ? (sessionData.steps / sessionData.distance).toFixed(0) : '0'}
              </Text>
              <Text style={styles.statLabel}>Steps/km</Text>
            </View>
          </View>
        </View>

        <View style={styles.analysisCard}>
          <Text style={styles.analysisTitle}>❤️ Heart Rate</Text>
          
          {sessionData.averageHeartRate > 0 ? (
            <View style={styles.heartRateGrid}>
              <View style={styles.heartRateItem}>
                <Text style={styles.heartRateValue}>{sessionData.averageHeartRate}</Text>
                <Text style={styles.heartRateLabel}>Average BPM</Text>
              </View>
              <View style={styles.heartRateItem}>
                <Text style={styles.heartRateValue}>{sessionData.maxHeartRate}</Text>
                <Text style={styles.heartRateLabel}>Max BPM</Text>
              </View>
              <View style={styles.heartRateItem}>
                <Text style={styles.heartRateValue}>{sessionData.minHeartRate}</Text>
                <Text style={styles.heartRateLabel}>Min BPM</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.noDataText}>No heart rate data available</Text>
          )}
        </View>

        <View style={styles.analysisCard}>
          <Text style={styles.analysisTitle}>⏱️ Session Details</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Started:</Text>
            <Text style={styles.detailValue}>
              {sessionData.startTime.toLocaleTimeString()}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Ended:</Text>
            <Text style={styles.detailValue}>
              {sessionData.endTime?.toLocaleTimeString()}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Time:</Text>
            <Text style={styles.detailValue}>{formatTime(sessionData.duration)}</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <Pressable style={styles.secondaryButton} onPress={onClose}>
            <Text style={styles.secondaryButtonText}>Close</Text>
          </Pressable>
          <Pressable style={styles.primaryButton} onPress={completeSession}>
            <Text style={styles.primaryButtonText}>Complete Task</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.closeHeaderButton} onPress={onClose}>
          <Text style={styles.closeHeaderButtonText}>✕</Text>
        </Pressable>
        <Text style={styles.title}>{task.title}</Text>
        {task.description && (
          <Text style={styles.subtitle}>{task.description}</Text>
        )}
      </View>

      {!isSessionActive ? (
        <View style={styles.content}>
          <View style={styles.instructionCard}>
            <Text style={styles.instructionTitle}>📱 Ready to Start?</Text>
            <Text style={styles.instructionText}>
              Make sure your wearable device is connected and synced. This session will track:
            </Text>
            <View style={styles.featureList}>
              <Text style={styles.featureItem}>✓ Steps taken</Text>
              <Text style={styles.featureItem}>✓ Distance traveled</Text>
              <Text style={styles.featureItem}>✓ Heart rate (if available)</Text>
              <Text style={styles.featureItem}>✓ Session duration</Text>
            </View>
            {task.metadata?.activityGoal && (
              <View style={styles.goalCard}>
                <Text style={styles.goalTitle}>Goal:</Text>
                {task.metadata.activityGoal.steps && (
                  <Text style={styles.goalText}>
                    {task.metadata.activityGoal.steps.toLocaleString()} steps
                  </Text>
                )}
                {task.metadata.activityGoal.distance && (
                  <Text style={styles.goalText}>
                    {task.metadata.activityGoal.distance} km
                  </Text>
                )}
                {task.metadata.activityGoal.duration && (
                  <Text style={styles.goalText}>
                    {task.metadata.activityGoal.duration} minutes
                  </Text>
                )}
              </View>
            )}
          </View>

          <Pressable style={styles.startButton} onPress={startSession}>
            <Text style={styles.startButtonText}>Start Session</Text>
          </Pressable>

          {Platform.OS === 'android' && (
            <Pressable 
              style={styles.debugButton} 
              onPress={() => {
                console.log('🔍 Debug button pressed - running Health Connect diagnostic...');
                debugHealthConnectSteps();
                Alert.alert(
                  'Debug Test Started',
                  'Check the console/logcat for detailed Health Connect diagnostic output. The test will query steps across multiple time ranges and check permissions.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Text style={styles.debugButtonText}>🔍 Debug Health Connect</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={styles.content}>
          <View style={styles.sessionCard}>
            <Text style={styles.sessionTitle}>Session Active</Text>
            <Text style={styles.timer}>{formatTime(elapsedTime)}</Text>
            
            <View style={styles.liveStats}>
              {heartRateReadings.length > 0 && (
                <View style={styles.liveStatItem}>
                  <Text style={styles.liveStatValue}>
                    {heartRateReadings[heartRateReadings.length - 1]}
                  </Text>
                  <Text style={styles.liveStatLabel}>Heart Rate (BPM)</Text>
                </View>
              )}
              <View style={styles.liveStatItem}>
                <Text style={styles.liveStatValue}>—</Text>
                <Text style={styles.liveStatLabel}>Steps</Text>
                <Text style={styles.liveStatHint}>Calculated at end</Text>
              </View>
              <View style={styles.liveStatItem}>
                <Text style={styles.liveStatValue}>—</Text>
                <Text style={styles.liveStatLabel}>Distance</Text>
                <Text style={styles.liveStatHint}>Calculated at end</Text>
              </View>
            </View>
          </View>

          <Pressable style={styles.stopButton} onPress={stopSession}>
            <Text style={styles.stopButtonText}>End Session</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    alignItems: 'center',
    position: 'relative',
  },
  closeHeaderButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeHeaderButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#A0A0A0',
    textAlign: 'center',
  },
  instructionCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  instructionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#A0A0A0',
    marginBottom: 16,
    lineHeight: 20,
  },
  featureList: {
    marginBottom: 16,
  },
  featureItem: {
    fontSize: 14,
    color: '#4A9EFF',
    marginBottom: 8,
  },
  goalCard: {
    backgroundColor: '#3A3A3C',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFD700',
    marginBottom: 8,
  },
  goalText: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  startButton: {
    backgroundColor: '#27AE60',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  debugButton: {
    backgroundColor: '#4A9EFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  debugButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sessionCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    alignItems: 'center',
  },
  sessionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4A9EFF',
    marginBottom: 16,
  },
  timer: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 24,
  },
  liveStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  liveStatItem: {
    alignItems: 'center',
  },
  liveStatValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  liveStatLabel: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  liveStatHint: {
    fontSize: 10,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  stopButton: {
    backgroundColor: '#E74C3C',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  stopButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  analysisCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  analysisTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    backgroundColor: '#3A3A3C',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4A9EFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  heartRateGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  heartRateItem: {
    alignItems: 'center',
    backgroundColor: '#3A3A3C',
    borderRadius: 12,
    padding: 16,
    flex: 1,
    marginHorizontal: 4,
  },
  heartRateValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#E74C3C',
    marginBottom: 4,
  },
  heartRateLabel: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  noDataText: {
    fontSize: 14,
    color: '#A0A0A0',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#A0A0A0',
  },
  detailValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#27AE60',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
