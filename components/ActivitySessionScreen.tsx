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
    
    if (aggregateRecord) {
      console.log('✅ aggregateRecord is available');
      
      for (const range of timeRanges) {
        console.log(`\n⏰ Testing aggregateRecord: ${range.name}`);
        console.log(`   Start: ${range.start.toISOString()}`);
        console.log(`   End: ${range.end.toISOString()}`);
        
        try {
          // Try different possible signatures for aggregateRecord
          let aggregateResult: any;
          let usedSignature = '';
          try {
            // Try signature with record type as first param
            aggregateResult = await (aggregateRecord as any)('Steps', {
              timeRangeFilter: {
                operator: 'between',
                startTime: range.start.toISOString(),
                endTime: range.end.toISOString(),
              },
            });
            usedSignature = 'recordType as first param';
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
              usedSignature = 'options object with recordType';
            } catch (sigError2) {
              console.error(`   ❌ Both aggregateRecord signatures failed`);
              console.error(`   ❌ First signature error:`, sigError);
              console.error(`   ❌ Second signature error:`, sigError2);
              throw sigError2;
            }
          }
          
          console.log(`   ✅ Aggregate Result (using ${usedSignature}):`, JSON.stringify(aggregateResult, null, 2));
          
          // Extract total steps from aggregate result
          const aggregateAny = aggregateResult as any;
          // Health Connect aggregateRecord returns COUNT_TOTAL field
          const aggregateSteps = aggregateAny.COUNT_TOTAL || aggregateAny.count || aggregateAny.value || aggregateAny.total || 0;
          console.log(`   ✅ Aggregated Total Steps: ${aggregateSteps} (from COUNT_TOTAL: ${aggregateAny.COUNT_TOTAL})`);
          console.log(`   📋 Result structure keys:`, Object.keys(aggregateAny));
          
        } catch (aggregateError) {
          console.error(`   ❌ Error with aggregateRecord:`, aggregateError);
          console.error(`   ❌ Error details:`, JSON.stringify(aggregateError, null, 2));
          console.error(`   ❌ This might indicate aggregateRecord has a different API signature`);
        }
      }

      // 3b. Compare aggregateRecord vs readRecords for same time range
      console.log('\n📊 STEP 3b: Comparing aggregateRecord vs readRecords');
      console.log('-----------------------------------');
      const now = new Date();
      const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
      
      console.log(`\n⏰ Comparison Test: Last Hour`);
      console.log(`   Start: ${lastHour.toISOString()}`);
      console.log(`   End: ${now.toISOString()}`);
      
          let aggregateSteps = 0;
          let readRecordsSteps = 0;
          
          try {
            let aggregateResult: any;
            try {
              aggregateResult = await (aggregateRecord as any)('Steps', {
                timeRangeFilter: {
                  operator: 'between',
                  startTime: lastHour.toISOString(),
                  endTime: now.toISOString(),
                },
              });
            } catch {
              aggregateResult = await (aggregateRecord as any)({
                recordType: 'Steps',
                timeRangeFilter: {
                  operator: 'between',
                  startTime: lastHour.toISOString(),
                  endTime: now.toISOString(),
                },
              });
            }
            const aggregateAny = aggregateResult as any;
            // Health Connect aggregateRecord returns COUNT_TOTAL field
            aggregateSteps = aggregateAny.COUNT_TOTAL || aggregateAny.count || aggregateAny.value || aggregateAny.total || 0;
            console.log(`   ✅ aggregateRecord result: ${aggregateSteps} steps (from COUNT_TOTAL: ${aggregateAny.COUNT_TOTAL})`);
      } catch (aggError) {
        console.warn(`   ⚠️ aggregateRecord comparison failed:`, aggError);
      }
      
      try {
        const readResult = await readRecords('Steps', {
          timeRangeFilter: {
            operator: 'between',
            startTime: lastHour.toISOString(),
            endTime: now.toISOString(),
          },
        });
        readRecordsSteps = readResult?.records?.reduce((sum: number, record: any) => {
          return sum + (record.count || 0);
        }, 0) || 0;
        console.log(`   ✅ readRecords result: ${readRecordsSteps} steps`);
      } catch (readError) {
        console.warn(`   ⚠️ readRecords comparison failed:`, readError);
      }
      
      if (aggregateSteps > 0 && readRecordsSteps > 0) {
        const diff = Math.abs(aggregateSteps - readRecordsSteps);
        const match = diff < 10; // Allow small differences due to timing
        console.log(`   ${match ? '✅' : '⚠️'} Results ${match ? 'match' : 'differ'} (diff: ${diff} steps)`);
      } else if (aggregateSteps > 0) {
        console.log(`   ✅ aggregateRecord returned data, readRecords did not`);
      } else if (readRecordsSteps > 0) {
        console.log(`   ⚠️ readRecords returned data, aggregateRecord did not`);
      } else {
        console.log(`   ⚠️ Neither method returned data for this time range`);
      }
    } else {
      console.warn('⚠️ aggregateRecord is NOT available from react-native-health-connect');
      console.warn('   This might be a version issue. Check package version.');
      console.warn('   The app will fall back to readRecords method.');
    }

    // 4. Test aggregateRecord for Distance
    console.log('\n📏 STEP 4: Testing aggregateRecord for Distance');
    console.log('-----------------------------------');
    
    if (aggregateRecord) {
      for (const range of timeRanges) {
        console.log(`\n⏰ Testing aggregateRecord Distance: ${range.name}`);
        try {
          let aggregateResult: any;
          try {
            aggregateResult = await (aggregateRecord as any)('Distance', {
              timeRangeFilter: {
                operator: 'between',
                startTime: range.start.toISOString(),
                endTime: range.end.toISOString(),
              },
            });
          } catch {
            aggregateResult = await (aggregateRecord as any)({
              recordType: 'Distance',
              timeRangeFilter: {
                operator: 'between',
                startTime: range.start.toISOString(),
                endTime: range.end.toISOString(),
              },
            });
          }
          
          const aggregateAny = aggregateResult as any;
          // Health Connect aggregateRecord for Distance might return different structures
          const distanceMeters = aggregateAny.distance?.inMeters || 
                                aggregateAny.DISTANCE_TOTAL?.inMeters ||
                                aggregateAny.distance?.value || 
                                aggregateAny.value || 
                                aggregateAny.total || 0;
          console.log(`   ✅ Aggregated Distance: ${distanceMeters} meters (${(distanceMeters / 1000).toFixed(2)} km)`);
          console.log(`   📋 Result structure keys:`, Object.keys(aggregateAny));
        } catch (distanceError) {
          console.warn(`   ⚠️ aggregateRecord Distance failed:`, distanceError);
        }
      }
    }

    // 5. Check record type names
    console.log('\n📋 STEP 5: Record Type Verification');
    console.log('-----------------------------------');
    console.log('Using record type: "Steps"');
    console.log('Using record type: "Distance"');
    console.log('Note: If these are incorrect, check react-native-health-connect documentation');
    console.log('Common alternatives might be: "StepCount", "StepsRecord", "DistanceRecord"');
    console.log('\n💡 RECOMMENDATION: Use aggregateRecord as primary method for session queries');
    console.log('   - More reliable for total counts over time ranges');
    console.log('   - Better performance than readRecords for aggregated data');
    console.log('   - Falls back to readRecords if aggregateRecord unavailable or returns zero');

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
  const [liveSteps, setLiveSteps] = useState(0);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<Date | null>(null);
  const baselineStepsRef = useRef<number>(0);
  const stepPollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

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

  // Real-time step tracking during session (Android only - Health Connect polling)
  useEffect(() => {
    if (!isSessionActive || Platform.OS !== 'android' || !hasPermission || !aggregateRecord) {
      return;
    }

    const pollSteps = async () => {
      try {
        // Get today's midnight for cumulative query
        const now = new Date();
        const todayMidnight = new Date(now);
        todayMidnight.setHours(0, 0, 0, 0);

        // Query cumulative steps from midnight to now
        let aggregateResult: any;
        try {
          aggregateResult = await (aggregateRecord as any)('Steps', {
            timeRangeFilter: {
              operator: 'between',
              startTime: todayMidnight.toISOString(),
              endTime: now.toISOString(),
            },
          });
        } catch {
          aggregateResult = await (aggregateRecord as any)({
            recordType: 'Steps',
            timeRangeFilter: {
              operator: 'between',
              startTime: todayMidnight.toISOString(),
              endTime: now.toISOString(),
            },
          });
        }

        const aggregateAny = aggregateResult as any;
        const currentCumulativeSteps = aggregateAny.COUNT_TOTAL || aggregateAny.count || aggregateAny.value || aggregateAny.total || 0;

        // Calculate session steps as difference from baseline
        if (baselineStepsRef.current === 0) {
          // First poll - set baseline
          baselineStepsRef.current = currentCumulativeSteps;
          console.log('📊 Session baseline steps set:', baselineStepsRef.current);
        } else {
          // Calculate incremental steps
          const sessionSteps = Math.max(0, currentCumulativeSteps - baselineStepsRef.current);
          setLiveSteps(sessionSteps);
          console.log('📊 Live session steps:', sessionSteps, '(cumulative:', currentCumulativeSteps, ', baseline:', baselineStepsRef.current, ')');
        }
      } catch (error) {
        console.warn('⚠️ Error polling steps during session:', error);
      }
    };

    // Poll immediately, then every 10 seconds
    pollSteps();
    stepPollingIntervalRef.current = setInterval(pollSteps, 10000);

    return () => {
      if (stepPollingIntervalRef.current) {
        clearInterval(stepPollingIntervalRef.current);
        stepPollingIntervalRef.current = null;
      }
    };
  }, [isSessionActive, hasPermission]);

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
        console.log('readRecords available:', !!readRecords);
        console.log('aggregateRecord available:', !!aggregateRecord);
        
        if (!readRecords && !aggregateRecord) {
          console.error('❌ Neither readRecords nor aggregateRecord available from react-native-health-connect');
          return { steps: 0, distance: 0 };
        }

        try {
          // Helper function to query with expanded time range (5 minutes before/after)
          const queryWithExpandedRange = async (originalStart: Date, originalEnd: Date) => {
            const expandedStart = new Date(originalStart.getTime() - 5 * 60 * 1000); // 5 minutes before
            const expandedEnd = new Date(originalEnd.getTime() + 5 * 60 * 1000); // 5 minutes after
            return { expandedStart, expandedEnd };
          };

          // Helper function to try aggregateRecord for steps
          const tryAggregateSteps = async (queryStart: Date, queryEnd: Date): Promise<number> => {
            if (!aggregateRecord) {
              console.log('⚠️ aggregateRecord not available, skipping aggregate query');
              return 0;
            }

            try {
              console.log('📊 Attempting aggregateRecord for Steps...');
              let aggregateResult: any;
              
              // Try signature with record type as first param
              try {
                aggregateResult = await (aggregateRecord as any)('Steps', {
                  timeRangeFilter: {
                    operator: 'between',
                    startTime: queryStart.toISOString(),
                    endTime: queryEnd.toISOString(),
                  },
                });
              } catch (sigError) {
                // Try signature with options object containing recordType
                try {
                  aggregateResult = await (aggregateRecord as any)({
                    recordType: 'Steps',
                    timeRangeFilter: {
                      operator: 'between',
                      startTime: queryStart.toISOString(),
                      endTime: queryEnd.toISOString(),
                    },
                  });
                } catch (sigError2) {
                  console.warn('⚠️ aggregateRecord failed with both signatures:', sigError2);
                  throw sigError2;
                }
              }

              const aggregateAny = aggregateResult as any;
              // Health Connect aggregateRecord returns COUNT_TOTAL field
              const aggregateSteps = aggregateAny.COUNT_TOTAL || aggregateAny.count || aggregateAny.value || aggregateAny.total || 0;
              console.log('✅ aggregateRecord Steps result:', aggregateSteps, '(from COUNT_TOTAL:', aggregateAny.COUNT_TOTAL, ')');
              return aggregateSteps;
            } catch (aggregateError) {
              console.warn('⚠️ aggregateRecord query failed:', aggregateError);
              return 0;
            }
          };

          // Helper function to try aggregateRecord for distance
          const tryAggregateDistance = async (queryStart: Date, queryEnd: Date): Promise<number> => {
            if (!aggregateRecord) {
              return 0;
            }

            try {
              console.log('📏 Attempting aggregateRecord for Distance...');
              let aggregateResult: any;
              
              try {
                aggregateResult = await (aggregateRecord as any)('Distance', {
                  timeRangeFilter: {
                    operator: 'between',
                    startTime: queryStart.toISOString(),
                    endTime: queryEnd.toISOString(),
                  },
                });
              } catch (sigError) {
                try {
                  aggregateResult = await (aggregateRecord as any)({
                    recordType: 'Distance',
                    timeRangeFilter: {
                      operator: 'between',
                      startTime: queryStart.toISOString(),
                      endTime: queryEnd.toISOString(),
                    },
                  });
                } catch (sigError2) {
                  console.warn('⚠️ aggregateRecord Distance failed:', sigError2);
                  return 0;
                }
              }

              const aggregateAny = aggregateResult as any;
              // Health Connect aggregateRecord for Distance might return different structures
              // Try COUNT_TOTAL first (if it's a count), then distance object, then other formats
              const distanceMeters = aggregateAny.distance?.inMeters || 
                                    aggregateAny.DISTANCE_TOTAL?.inMeters ||
                                    aggregateAny.distance?.value || 
                                    aggregateAny.value || 
                                    aggregateAny.total || 0;
              console.log('✅ aggregateRecord Distance result (meters):', distanceMeters, '(structure:', Object.keys(aggregateAny), ')');
              return distanceMeters;
            } catch (aggregateError) {
              console.warn('⚠️ aggregateRecord Distance query failed:', aggregateError);
              return 0;
            }
          };

          // Helper function to try readRecords as fallback
          const tryReadRecordsSteps = async (queryStart: Date, queryEnd: Date): Promise<number> => {
            if (!readRecords) {
              return 0;
            }

            try {
              console.log('📊 Attempting readRecords for Steps (fallback)...');
              const stepsResult = await readRecords('Steps', {
                timeRangeFilter: {
                  operator: 'between',
                  startTime: queryStart.toISOString(),
                  endTime: queryEnd.toISOString(),
                },
              });

              let totalSteps = 0;
              if (stepsResult?.records && stepsResult.records.length > 0) {
                stepsResult.records.forEach((record) => {
                  const recordAny = record as any;
                  const recordStart = new Date(recordAny.startTime);
                  const recordEnd = new Date(recordAny.endTime);
                  const recordCount = recordAny.count || 0;
                  
                  // Check if this is a daily aggregate record (spans 20+ hours)
                  const recordDuration = recordEnd.getTime() - recordStart.getTime();
                  const isDailyAggregate = recordDuration > 20 * 60 * 60 * 1000; // 20 hours
                  
                  if (isDailyAggregate) {
                    // This is a daily aggregate - estimate based on session proportion
                    const sessionDuration = queryEnd.getTime() - queryStart.getTime();
                    const sessionProportion = sessionDuration / recordDuration;
                    const estimatedSteps = Math.round(recordCount * sessionProportion);
                    console.log(`   📊 Daily aggregate record: ${recordCount} steps over ${(recordDuration / (60 * 60 * 1000)).toFixed(1)}h`);
                    console.log(`   📊 Session proportion: ${(sessionProportion * 100).toFixed(2)}%`);
                    console.log(`   📊 Estimated steps: ${estimatedSteps}`);
                    totalSteps += estimatedSteps;
                  } else {
                    // Regular record - use full count if it overlaps with session
                    const overlapStart = new Date(Math.max(queryStart.getTime(), recordStart.getTime()));
                    const overlapEnd = new Date(Math.min(queryEnd.getTime(), recordEnd.getTime()));
                    if (overlapEnd > overlapStart) {
                      // There's overlap - estimate proportion if record is longer than session
                      const recordDuration = recordEnd.getTime() - recordStart.getTime();
                      const sessionDuration = queryEnd.getTime() - queryStart.getTime();
                      if (recordDuration > sessionDuration * 1.5) {
                        // Record is significantly longer - estimate proportion
                        const proportion = sessionDuration / recordDuration;
                        totalSteps += Math.round(recordCount * proportion);
                      } else {
                        // Use full count
                        totalSteps += recordCount;
                      }
                    }
                  }
                });
                console.log('✅ readRecords Steps result:', totalSteps);
              } else {
                console.log('⚠️ readRecords returned no step records');
              }
              return totalSteps;
            } catch (readError) {
              console.warn('⚠️ readRecords Steps query failed:', readError);
              return 0;
            }
          };

          const tryReadRecordsDistance = async (queryStart: Date, queryEnd: Date): Promise<number> => {
            if (!readRecords) {
              return 0;
            }

            try {
              console.log('📏 Attempting readRecords for Distance (fallback)...');
              const distanceResult = await readRecords('Distance', {
                timeRangeFilter: {
                  operator: 'between',
                  startTime: queryStart.toISOString(),
                  endTime: queryEnd.toISOString(),
                },
              });

              let totalDistance = 0;
              if (distanceResult?.records && distanceResult.records.length > 0) {
                distanceResult.records.forEach((record) => {
                  const recordAny = record as any;
                  totalDistance += recordAny.distance?.inMeters || 0;
                });
                console.log('✅ readRecords Distance result (meters):', totalDistance);
              } else {
                console.log('⚠️ readRecords returned no distance records');
              }
              return totalDistance;
            } catch (readError) {
              console.warn('⚠️ readRecords Distance query failed:', readError);
              return 0;
            }
          };

          // PRIMARY STRATEGY: Try aggregateRecord first (most reliable for totals)
          console.log('🎯 PRIMARY: Attempting aggregateRecord for exact time range...');
          let totalSteps = await tryAggregateSteps(startTime, endTime);
          let totalDistance = await tryAggregateDistance(startTime, endTime);

          // FALLBACK 1: If aggregateRecord returned zero, try readRecords
          if (totalSteps === 0) {
            console.log('🔄 FALLBACK 1: aggregateRecord returned zero, trying readRecords...');
            const readSteps = await tryReadRecordsSteps(startTime, endTime);
            if (readSteps > 0) {
              totalSteps = readSteps;
              console.log('✅ readRecords provided steps:', totalSteps);
            }
          }

          if (totalDistance === 0) {
            const readDistance = await tryReadRecordsDistance(startTime, endTime);
            if (readDistance > 0) {
              totalDistance = readDistance;
              console.log('✅ readRecords provided distance:', totalDistance);
            }
          }

          // FALLBACK 2: If still zero, try expanded time range (5 minutes before/after)
          if (totalSteps === 0) {
            console.log('🔄 FALLBACK 2: No steps found in exact range, trying expanded range (+/- 5 minutes)...');
            const { expandedStart, expandedEnd } = await queryWithExpandedRange(startTime, endTime);
            console.log('Expanded range:', expandedStart.toISOString(), 'to', expandedEnd.toISOString());
            
            const expandedSteps = await tryAggregateSteps(expandedStart, expandedEnd);
            if (expandedSteps > 0) {
              totalSteps = expandedSteps;
              console.log('✅ Expanded range aggregateRecord provided steps:', totalSteps);
            } else {
              const expandedReadSteps = await tryReadRecordsSteps(expandedStart, expandedEnd);
              if (expandedReadSteps > 0) {
                totalSteps = expandedReadSteps;
                console.log('✅ Expanded range readRecords provided steps:', totalSteps);
              }
            }
          }


          if (totalDistance === 0) {
            const { expandedStart, expandedEnd } = await queryWithExpandedRange(startTime, endTime);
            const expandedDistance = await tryAggregateDistance(expandedStart, expandedEnd);
            if (expandedDistance > 0) {
              totalDistance = expandedDistance;
              console.log('✅ Expanded range aggregateRecord provided distance:', totalDistance);
            } else {
              const expandedReadDistance = await tryReadRecordsDistance(expandedStart, expandedEnd);
              if (expandedReadDistance > 0) {
                totalDistance = expandedReadDistance;
                console.log('✅ Expanded range readRecords provided distance:', totalDistance);
              }
            }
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
            method: totalSteps > 0 ? 'aggregateRecord (primary)' : 'readRecords (fallback)',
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
    setLiveSteps(0);
    setShowAnalysis(false);
    baselineStepsRef.current = 0; // Reset baseline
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
    
    // For Android, use the live tracked steps if available (more accurate)
    let finalSteps = 0;
    let finalDistance = 0;

    if (Platform.OS === 'android' && liveSteps > 0) {
      console.log('📊 Using live-tracked steps from session polling:', liveSteps);
      finalSteps = liveSteps;
      
      // Add 3-second delay to allow Health Connect to process distance data
      console.log('⏳ Waiting 3 seconds for Health Connect to process distance data...');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Query distance separately (steps already tracked live)
      const distanceResult = await querySessionData(startTimeRef.current, endTime);
      finalDistance = distanceResult.distance;
      console.log('✅ Distance queried:', finalDistance, 'km (steps ignored, using live-tracked value)');
    } else {
      // iOS or fallback: query both steps and distance
      if (Platform.OS === 'android') {
        console.log('⏳ Waiting 3 seconds for Health Connect to process data...');
        await new Promise(resolve => setTimeout(resolve, 3000));
        console.log('✅ Delay complete, querying session data...');
      } else {
        console.log('Calling querySessionData...');
      }
      
      const queryResult = await querySessionData(startTimeRef.current, endTime);
      finalSteps = queryResult.steps;
      finalDistance = queryResult.distance;
      
      // If we got live steps but query returned different value, prefer live (more accurate)
      if (Platform.OS === 'android' && liveSteps > 0 && Math.abs(liveSteps - finalSteps) > 10) {
        console.log(`⚠️ Step count mismatch: live=${liveSteps}, query=${finalSteps}. Using live value.`);
        finalSteps = liveSteps;
      }
    }
    
    console.log('📊 Final session results:', { steps: finalSteps, distance: finalDistance });
    
    const avgHeartRate = heartRateReadings.length > 0
      ? Math.round(heartRateReadings.reduce((a, b) => a + b, 0) / heartRateReadings.length)
      : 0;
    const maxHeartRate = heartRateReadings.length > 0 ? Math.max(...heartRateReadings) : 0;
    const minHeartRate = heartRateReadings.length > 0 ? Math.min(...heartRateReadings) : 0;

    const data: SessionData = {
      startTime: startTimeRef.current,
      endTime,
      steps: finalSteps,
      distance: finalDistance,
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
                <Text style={styles.liveStatValue}>{liveSteps > 0 ? liveSteps : '—'}</Text>
                <Text style={styles.liveStatLabel}>Steps</Text>
                {liveSteps > 0 && (
                  <Text style={styles.liveStatHint}>Live tracking</Text>
                )}
                {liveSteps === 0 && (
                  <Text style={styles.liveStatHint}>Calculated at end</Text>
                )}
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
