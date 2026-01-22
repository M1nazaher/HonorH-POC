// components/Speedometer.tsx
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

interface SpeedometerProps {
  steps: number;
  goal: number;
  size?: number;         // diameter of the speedometer
  strokeWidth?: number;  // thickness of the arc
}

const Speedometer = ({
  steps,
  goal,
  size = 200,
  strokeWidth = 20,
}: SpeedometerProps) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progressAnim = useRef(new Animated.Value(0)).current;

  const progress = Math.min(steps / goal, 1); // max 100%

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size / 2}>
        <G rotation="-180" originX={size / 2} originY={size / 2}>
          {/* Background Arc */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#2C2C2E"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
          />
          {/* Progress Arc */}
          <Animated.Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#FFD700"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={`${circumference}`}
            strokeDashoffset={strokeDashoffset}
          />
        </G>
      </Svg>
      <Text style={styles.stepsText}>
        {steps} / {goal} steps
      </Text>
    </View>
  );
};

export default Speedometer;

const styles = StyleSheet.create({
  stepsText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: -20,
  },
});
