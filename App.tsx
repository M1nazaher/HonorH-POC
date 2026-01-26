import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, ScrollView, Animated, Pressable } from 'react-native';
import React, { useEffect, useRef } from 'react';
import { useHealthKit } from './hooks/useHealthKit';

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

export default function App() {
  const { stepCount, distance, flights, hasPermission, openSettings, refresh, isRefreshing } = useHealthKit();

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Today's Activity</Text>
      <Pressable
        onPress={hasPermission ? refresh : openSettings}
        style={[styles.refreshButton, !hasPermission && styles.refreshButtonDisabled]}
      >
        <Text style={styles.refreshButtonText}>{isRefreshing ? 'Pulling…' : 'Pull updates'}</Text>
      </Pressable>
      {!hasPermission && (
        <View style={styles.permissionBanner}>
          <Text style={styles.permissionText}>Health Connect permissions required</Text>
          <Text style={styles.permissionButton} onPress={openSettings}>
            Open Health Connect Settings
          </Text>
        </View>
      )}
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
  permissionBanner: {
    backgroundColor: '#FF6B6B',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center',
  },
  permissionText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 10,
    textAlign: 'center',
  },
  permissionButton: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
  refreshButton: {
    alignSelf: 'center',
    backgroundColor: '#3A3A3C',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 16,
  },
  refreshButtonDisabled: {
    opacity: 0.7,
  },
  refreshButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
