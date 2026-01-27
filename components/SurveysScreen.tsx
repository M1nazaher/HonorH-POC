import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable } from 'react-native';
import { useStudy } from '../contexts/StudyContext';
import { Task } from '../types/study';
import SurveyForm from './SurveyForm';

const SurveyCard = ({ task, onPress }: { task: Task; onPress: () => void }) => {
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status: Task['status']) => {
    switch (status) {
      case 'completed':
        return '#27AE60';
      case 'in_progress':
        return '#FFD700';
      case 'overdue':
        return '#E74C3C';
      default:
        return '#4A9EFF';
    }
  };

  const isDue = task.status === 'pending' || task.status === 'in_progress';

  return (
    <Pressable 
      style={[styles.surveyCard, { borderLeftColor: getStatusColor(task.status) }]}
      onPress={isDue ? onPress : undefined}
      disabled={!isDue}
    >
      <View style={styles.surveyHeader}>
        <Text style={styles.surveyIcon}>📋</Text>
        <View style={styles.surveyInfo}>
          <Text style={styles.surveyTitle}>{task.title}</Text>
          {task.description && (
            <Text style={styles.surveyDescription}>{task.description}</Text>
          )}
          <View style={styles.surveyMeta}>
            <Text style={styles.surveyDate}>
              Due: {formatDate(task.dueDate)}
            </Text>
            {task.status === 'completed' && task.completedAt && (
              <Text style={styles.completedDate}>
                Completed: {formatDate(task.completedAt)}
              </Text>
            )}
            {isDue && (
              <Text style={styles.tapToComplete}>Tap to complete →</Text>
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

interface SurveysScreenProps {
  initialTaskId?: string;
}

export default function SurveysScreen({ initialTaskId }: SurveysScreenProps) {
  const { getTasksByType, selectedStudy, currentStudy, getTasksForStudy, updateTaskStatus } = useStudy();
  const displayStudy = selectedStudy || currentStudy;
  const allSurveys = getTasksByType('survey');
  const surveys = displayStudy ? allSurveys.filter((survey) => survey.studyId === displayStudy.id) : allSurveys;
  const [selectedSurvey, setSelectedSurvey] = useState<Task | null>(null);
  const [isFormVisible, setIsFormVisible] = useState(false);

  const handleSurveyPress = (survey: Task) => {
    setSelectedSurvey(survey);
    setIsFormVisible(true);
  };

  const handleSurveySubmit = (taskId: string) => {
    updateTaskStatus(taskId, 'completed');
    setIsFormVisible(false);
    setSelectedSurvey(null);
  };

  const handleCloseForm = () => {
    setIsFormVisible(false);
    setSelectedSurvey(null);
  };

  // If navigated from a notification for a survey task, open that survey form
  useEffect(() => {
    if (!initialTaskId) return;

    const task = surveys.find((s) => s.id === initialTaskId);
    if (!task) return;

    setSelectedSurvey(task);
    setIsFormVisible(true);
  }, [initialTaskId, surveys]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Surveys</Text>
      <Text style={styles.subtitle}>
        {displayStudy ? `Study: ${displayStudy.name}` : 'Complete your study surveys'}
      </Text>
      
      {surveys.length > 0 ? (
        <View style={styles.surveysList}>
          {surveys.map((survey) => (
            <SurveyCard 
              key={survey.id} 
              task={survey} 
              onPress={() => handleSurveyPress(survey)}
            />
          ))}
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>📋</Text>
          <Text style={styles.placeholderTitle}>No Surveys Available</Text>
          <Text style={styles.placeholderDescription}>
            Surveys assigned to your study will appear here
          </Text>
        </View>
      )}

      {selectedSurvey && (
        <SurveyForm
          task={selectedSurvey}
          visible={isFormVisible}
          onClose={handleCloseForm}
          onSubmit={handleSurveySubmit}
        />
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
    alignItems: 'center',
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
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 100,
  },
  surveysList: {
    marginTop: 20,
  },
  surveyCard: {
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
  surveyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  surveyIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  surveyInfo: {
    flex: 1,
  },
  surveyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  surveyDescription: {
    fontSize: 13,
    color: '#A0A0A0',
    marginBottom: 8,
    lineHeight: 18,
  },
  surveyMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  surveyDate: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  completedDate: {
    fontSize: 12,
    color: '#27AE60',
  },
  tapToComplete: {
    fontSize: 12,
    color: '#4A9EFF',
    fontWeight: '600',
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
  placeholder: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    width: '100%',
    marginTop: 40,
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
