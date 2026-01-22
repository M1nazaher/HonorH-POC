import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, ScrollView, Animated, Platform } from 'react-native';
import React, { useState, useEffect, useRef } from 'react';
import AppleHealthKit, { HealthKitPermissions, HealthInputOptions } from 'react-native-health';

const STEP_GOAL = 10000;

const MetricCard = ({ label, value }: { label: string; value: string | number }) => (
  <View style={styles.card}>
    <Text style={styles.metricValue}>{value}</Text>
    <Text style={styles.metricLabel}>{label}</Text>
  </View>
);

const StepsProgressBar = ({ steps }: { steps: number }) => {
  const progress = Math.min(steps / STEP_GOAL, 1);
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: progress * 100,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  return (
    <View style={styles.progressBarBackground}>
      <Animated.View
        style={[
          styles.progressBarFill,
          {
            width: widthAnim.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      />
      <Text style={styles.progressLabel}>
        {steps} / {STEP_GOAL} steps
      </Text>
    </View>
  );
};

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

export default function App() {
  const [hasPermission, setHasPermission] = useState(false);
  const [stepCount, setStepCount] = useState(0);
  const [distance, setDistance] = useState(0);
  const [flights, setFlights] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;

    AppleHealthKit.isAvailable((err, available) => {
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
  }, []);

  useEffect(() => {
    if (!hasPermission) return;

    const options: HealthInputOptions = { date: new Date().toISOString(), includeManuallyAdded: false };

    AppleHealthKit.getStepCount(options, (err, result) => {
      if (!err && result) setStepCount(result.value || 0);
    });

    AppleHealthKit.getDistanceWalkingRunning(options, (err, result) => {
      if (!err && result) setDistance((result.value || 0) / 1000); // convert meters to KM
    });

    AppleHealthKit.getFlightsClimbed(options, (err, result) => {
      if (!err && result) setFlights(result.value || 0);
    });
  }, [hasPermission]);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Today's Activity</Text>
      <StepsProgressBar steps={stepCount} />
      <View style={styles.metricsRow}>
        <MetricCard label="Distance (KM)" value={distance.toFixed(2)} />
        <MetricCard label="Flights Climbed" value={flights} />
      </View>
      <StatusBar style="light" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20,
    alignSelf: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  card: {
    flex: 1,
    backgroundColor: '#2C2C2E',
    borderRadius: 15,
    padding: 20,
    marginHorizontal: 5,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  metricLabel: {
    fontSize: 16,
    color: '#A0A0A0',
    marginTop: 8,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  progressBarBackground: {
    height: 25,
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    marginBottom: 20,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  progressBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#FFD700',
  },
  progressLabel: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    alignSelf: 'center',
  },
});
