import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from 'react-native';
import { useHealthKit } from '../hooks/useHealthKit';

interface Task {
  id: string;
  title: string;
  type: 'survey' | 'lab' | 'symptom' | 'other';
  completedAt?: string;
  dueDate?: string;
  status: 'completed' | 'upcoming';
}

// Mock data - replace with real data later
const mockCompletedTasks: Task[] = [
  {
    id: '1',
    title: 'Baseline Health Survey',
    type: 'survey',
    completedAt: '2026-01-24',
    status: 'completed',
  },
  {
    id: '2',
    title: 'Blood Pressure Reading',
    type: 'lab',
    completedAt: '2026-01-23',
    status: 'completed',
  },
  {
    id: '3',
    title: 'Daily Symptom Check',
    type: 'symptom',
    completedAt: '2026-01-25',
    status: 'completed',
  },
];

const mockUpcomingTasks: Task[] = [
  {
    id: '4',
    title: 'Weekly Health Survey',
    type: 'survey',
    dueDate: '2026-01-27',
    status: 'upcoming',
  },
  {
    id: '5',
    title: 'Lab Results Upload',
    type: 'lab',
    dueDate: '2026-01-28',
    status: 'upcoming',
  },
  {
    id: '6',
    title: 'Daily Symptom Check',
    type: 'symptom',
    dueDate: 'Today',
    status: 'upcoming',
  },
];

const TaskCard = ({ task }: { task: Task }) => {
  const getTaskIcon = (type: string) => {
    switch (type) {
      case 'survey':
        return '📋';
      case 'lab':
        return '🧪';
      case 'symptom':
        return '💊';
      default:
        return '📝';
    }
  };

  const getTaskColor = (type: string) => {
    switch (type) {
      case 'survey':
        return '#4A9EFF';
      case 'lab':
        return '#9B59B6';
      case 'symptom':
        return '#E74C3C';
      default:
        return '#FFD700';
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.taskCard,
        { borderLeftColor: getTaskColor(task.type) },
        pressed && styles.taskCardPressed,
      ]}
    >
      <View style={styles.taskHeader}>
        <Text style={styles.taskIcon}>{getTaskIcon(task.type)}</Text>
        <View style={styles.taskInfo}>
          <Text style={styles.taskTitle}>{task.title}</Text>
          {task.completedAt && (
            <Text style={styles.taskDate}>Completed: {task.completedAt}</Text>
          )}
          {task.dueDate && (
            <Text style={styles.taskDate}>Due: {task.dueDate}</Text>
          )}
        </View>
        {task.status === 'completed' && (
          <View style={styles.checkmark}>
            <Text style={styles.checkmarkText}>✓</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const StudyProgressCircle = ({ percentage }: { percentage: number }) => {
  const radius = 60;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <View style={styles.progressContainer}>
      <View style={styles.progressCircle}>
        <View style={styles.progressInner}>
          <Text style={styles.progressPercentage}>{percentage}%</Text>
          <Text style={styles.progressLabel}>Complete</Text>
        </View>
      </View>
    </View>
  );
};

export default function Dashboard() {
  const { stepCount } = useHealthKit();
  
  // Calculate study progress (mock calculation - replace with real logic)
  const studyProgress = 65; // This would come from actual study data

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome back!</Text>
        <Text style={styles.subtitle}>Your study progress</Text>
      </View>

      {/* Study Progress Section */}
      <View style={styles.progressSection}>
        <View style={styles.progressCard}>
          <Text style={styles.sectionTitle}>Study Progress</Text>
          <View style={styles.progressContent}>
            <StudyProgressCircle percentage={studyProgress} />
            <View style={styles.progressDetails}>
              <View style={styles.progressStat}>
                <Text style={styles.progressStatValue}>65%</Text>
                <Text style={styles.progressStatLabel}>Overall</Text>
              </View>
              <View style={styles.progressDivider} />
              <View style={styles.progressStat}>
                <Text style={styles.progressStatValue}>12</Text>
                <Text style={styles.progressStatLabel}>Days Active</Text>
              </View>
              <View style={styles.progressDivider} />
              <View style={styles.progressStat}>
                <Text style={styles.progressStatValue}>{stepCount}</Text>
                <Text style={styles.progressStatLabel}>Steps Today</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Completed Tasks Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Completed Tasks</Text>
          <Text style={styles.sectionCount}>{mockCompletedTasks.length}</Text>
        </View>
        {mockCompletedTasks.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
      </View>

      {/* Upcoming Tasks Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Tasks</Text>
          <Text style={styles.sectionCount}>{mockUpcomingTasks.length}</Text>
        </View>
        {mockUpcomingTasks.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
      </View>

      {/* Bottom padding for navigation */}
      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  contentContainer: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#A0A0A0',
  },
  progressSection: {
    marginBottom: 32,
  },
  progressCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  progressContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  progressContainer: {
    marginRight: 20,
  },
  progressCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 8,
    borderColor: '#3A3A3C',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2C2C2E',
  },
  progressInner: {
    alignItems: 'center',
  },
  progressPercentage: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  progressLabel: {
    fontSize: 12,
    color: '#A0A0A0',
    marginTop: 4,
  },
  progressDetails: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  progressStat: {
    alignItems: 'center',
  },
  progressStatValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  progressStatLabel: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  progressDivider: {
    width: 1,
    backgroundColor: '#3A3A3C',
    marginHorizontal: 8,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  sectionCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFD700',
    backgroundColor: '#3A3A3C',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  taskCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  taskCardPressed: {
    opacity: 0.8,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  taskDate: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#27AE60',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  bottomPadding: {
    height: 100,
  },
});
