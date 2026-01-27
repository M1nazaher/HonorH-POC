import React from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable } from 'react-native';
import { useStudy } from '../contexts/StudyContext';
import { Task } from '../types/study';

const LabCard = ({ task }: { task: Task }) => {
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <Pressable style={styles.labCard}>
      <View style={styles.labHeader}>
        <Text style={styles.labIcon}>🧪</Text>
        <View style={styles.labInfo}>
          <Text style={styles.labTitle}>{task.title}</Text>
          {task.description && (
            <Text style={styles.labDescription}>{task.description}</Text>
          )}
          {task.metadata?.labType && (
            <Text style={styles.labType}>Type: {task.metadata.labType.replace('_', ' ')}</Text>
          )}
          <View style={styles.labMeta}>
            <Text style={styles.labDate}>Due: {formatDate(task.dueDate)}</Text>
            {task.status === 'completed' && task.completedAt && (
              <Text style={styles.completedDate}>
                Completed: {formatDate(task.completedAt)}
              </Text>
            )}
          </View>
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

export default function LabsScreen() {
  const { getTasksByType, selectedStudy, currentStudy } = useStudy();
  const displayStudy = selectedStudy || currentStudy;
  const allLabTasks = getTasksByType('lab');
  const labTasks = displayStudy ? allLabTasks.filter((lab) => lab.studyId === displayStudy.id) : allLabTasks;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Lab Results</Text>
      <Text style={styles.subtitle}>
        {displayStudy ? `Study: ${displayStudy.name}` : 'View and manage your lab results'}
      </Text>
      
      {labTasks.length > 0 ? (
        <View style={styles.labsList}>
          {labTasks.map((lab) => (
            <LabCard key={lab.id} task={lab} />
          ))}
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>🧪</Text>
          <Text style={styles.placeholderTitle}>No Lab Tasks</Text>
          <Text style={styles.placeholderDescription}>
            Lab tasks assigned to your study will appear here
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 100,
  },
  labsList: {
    marginTop: 20,
  },
  labCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#9B59B6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  labHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  labIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  labInfo: {
    flex: 1,
  },
  labTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  labDescription: {
    fontSize: 13,
    color: '#A0A0A0',
    marginBottom: 6,
    lineHeight: 18,
  },
  labType: {
    fontSize: 12,
    color: '#9B59B6',
    fontWeight: '500',
    marginBottom: 8,
    textTransform: 'capitalize',
  },
  labMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  labDate: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  completedDate: {
    fontSize: 12,
    color: '#27AE60',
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#A0A0A0',
    marginBottom: 40,
  },
  placeholder: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    width: '100%',
  },
  placeholderText: {
    fontSize: 64,
    marginBottom: 16,
  },
  placeholderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  placeholderDescription: {
    fontSize: 14,
    color: '#A0A0A0',
    textAlign: 'center',
  },
});
