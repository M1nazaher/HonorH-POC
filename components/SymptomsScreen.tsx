import React from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable } from 'react-native';
import { useStudy } from '../contexts/StudyContext';
import { Task } from '../types/study';

const SymptomCard = ({ task }: { task: Task }) => {
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <Pressable style={styles.symptomCard}>
      <View style={styles.symptomHeader}>
        <Text style={styles.symptomIcon}>💊</Text>
        <View style={styles.symptomInfo}>
          <Text style={styles.symptomTitle}>{task.title}</Text>
          {task.description && (
            <Text style={styles.symptomDescription}>{task.description}</Text>
          )}
          {task.metadata?.symptomType && (
            <Text style={styles.symptomType}>Type: {task.metadata.symptomType}</Text>
          )}
          <View style={styles.symptomMeta}>
            <Text style={styles.symptomDate}>Due: {formatDate(task.dueDate)}</Text>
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

export default function SymptomsScreen() {
  const { getTasksByType, selectedStudy, currentStudy } = useStudy();
  const displayStudy = selectedStudy || currentStudy;
  const allSymptomTasks = getTasksByType('symptom');
  const symptomTasks = displayStudy ? allSymptomTasks.filter((symptom) => symptom.studyId === displayStudy.id) : allSymptomTasks;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Symptoms</Text>
      <Text style={styles.subtitle}>
        {displayStudy ? `Study: ${displayStudy.name}` : 'Track and log your symptoms'}
      </Text>
      
      {symptomTasks.length > 0 ? (
        <View style={styles.symptomsList}>
          {symptomTasks.map((symptom) => (
            <SymptomCard key={symptom.id} task={symptom} />
          ))}
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>💊</Text>
          <Text style={styles.placeholderTitle}>No Symptom Tasks</Text>
          <Text style={styles.placeholderDescription}>
            Symptom tracking tasks assigned to your study will appear here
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
  symptomsList: {
    marginTop: 20,
  },
  symptomCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#E74C3C',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  symptomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  symptomIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  symptomInfo: {
    flex: 1,
  },
  symptomTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  symptomDescription: {
    fontSize: 13,
    color: '#A0A0A0',
    marginBottom: 6,
    lineHeight: 18,
  },
  symptomType: {
    fontSize: 12,
    color: '#E74C3C',
    fontWeight: '500',
    marginBottom: 8,
    textTransform: 'capitalize',
  },
  symptomMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  symptomDate: {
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
