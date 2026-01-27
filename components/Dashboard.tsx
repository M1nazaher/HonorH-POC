import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
} from 'react-native';
import { useHealthKit } from '../hooks/useHealthKit';
import { Task, TaskType, TaskStatus } from '../types/study';
import { useStudy } from '../contexts/StudyContext';
import ActivitySessionScreen from './ActivitySessionScreen';

const TaskCard = ({ task, onPress }: { task: Task; onPress?: () => void }) => {
  const getTaskIcon = (type: TaskType) => {
    switch (type) {
      case 'survey':
        return '📋';
      case 'lab':
        return '🧪';
      case 'symptom':
        return '💊';
      case 'physical_activity':
        return '🏃';
      case 'medication':
        return '💊';
      default:
        return '📝';
    }
  };

  const getTaskColor = (type: TaskType) => {
    switch (type) {
      case 'survey':
        return '#4A9EFF';
      case 'lab':
        return '#9B59B6';
      case 'symptom':
        return '#E74C3C';
      case 'physical_activity':
        return '#27AE60';
      case 'medication':
        return '#E67E22';
      default:
        return '#FFD700';
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays < 0) return `${Math.abs(diffDays)} days ago`;
    return `In ${diffDays} days`;
  };

  const getStatusBadge = (status: TaskStatus) => {
    switch (status) {
      case 'in_progress':
        return { text: 'In Progress', color: '#FFD700' };
      case 'overdue':
        return { text: 'Overdue', color: '#E74C3C' };
      case 'pending':
        return { text: 'Pending', color: '#A0A0A0' };
      default:
        return null;
    }
  };

  const statusBadge = getStatusBadge(task.status);

  const isClickable = task.type === 'physical_activity' && task.metadata?.requiresWearable && task.status !== 'completed';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.taskCard,
        { borderLeftColor: getTaskColor(task.type) },
        pressed && styles.taskCardPressed,
      ]}
      onPress={isClickable ? onPress : undefined}
      disabled={!isClickable}
    >
      <View style={styles.taskHeader}>
        <Text style={styles.taskIcon}>{getTaskIcon(task.type)}</Text>
        <View style={styles.taskInfo}>
          <View style={styles.taskTitleRow}>
            <Text style={styles.taskTitle}>{task.title}</Text>
            {task.metadata?.requiresWearable && (
              <View style={styles.wearableBadge}>
                <Text style={styles.wearableBadgeText}>⌚</Text>
              </View>
            )}
            {isClickable && (
              <Text style={styles.tapToStartText}>Tap to start →</Text>
            )}
          </View>
          {task.description && (
            <Text style={styles.taskDescription}>{task.description}</Text>
          )}
          {task.metadata?.activityGoal && (
            <View style={styles.activityGoal}>
              {task.metadata.activityGoal.steps && (
                <Text style={styles.goalText}>
                  Goal: {task.metadata.activityGoal.steps.toLocaleString()} steps
                </Text>
              )}
              {task.metadata.activityGoal.distance && (
                <Text style={styles.goalText}>
                  Goal: {task.metadata.activityGoal.distance} km
                </Text>
              )}
              {task.metadata.activityGoal.duration && (
                <Text style={styles.goalText}>
                  Duration: {task.metadata.activityGoal.duration} min
                </Text>
              )}
            </View>
          )}
          <View style={styles.taskMetaRow}>
            {task.completedAt && (
              <Text style={styles.taskDate}>Completed: {formatDate(task.completedAt)}</Text>
            )}
            {task.dueDate && !task.completedAt && (
              <Text style={styles.taskDate}>Due: {formatDate(task.dueDate)}</Text>
            )}
            {statusBadge && (
              <View style={[styles.statusBadge, { backgroundColor: statusBadge.color }]}>
                <Text style={styles.statusBadgeText}>{statusBadge.text}</Text>
              </View>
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

interface DashboardProps {
  initialTaskId?: string;
}

export default function Dashboard({ initialTaskId }: DashboardProps) {
  const { stepCount } = useHealthKit();
  const {
    participant,
    currentStudy,
    selectedStudy,
    activeStudies,
    completedStudies,
    getTasksByStatus,
    getTasksForStudy,
    setSelectedStudy,
    joinStudyByCode,
  } = useStudy();
  
  const [selectedActivityTask, setSelectedActivityTask] = useState<Task | null>(null);
  const [showActivitySession, setShowActivitySession] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  
  const displayStudy = selectedStudy || currentStudy;
  const studyTasks = displayStudy ? getTasksForStudy(displayStudy.id) : [];
  const completedTasks = studyTasks.filter((task) => task.status === 'completed');
  const upcomingTasks = studyTasks.filter((task) => task.status === 'pending' || task.status === 'in_progress');
  
  const studyProgress = displayStudy?.progress || 0;
  const daysActive = displayStudy ? Math.floor(
    (new Date().getTime() - new Date(displayStudy.startDate).getTime()) / 
    (1000 * 60 * 60 * 24)
  ) : 0;

  const handleActivityTaskPress = (task: Task) => {
    setSelectedActivityTask(task);
    setShowActivitySession(true);
  };

  const handleSessionComplete = () => {
    setShowActivitySession(false);
    setSelectedActivityTask(null);
  };

  const handleJoinStudySubmit = () => {
    const code = joinCode.trim();
    if (!code) {
      setJoinError('Please enter a study code.');
      return;
    }

    const result = joinStudyByCode(code);
    if (result.success) {
      setShowJoinModal(false);
      setJoinCode('');
      setJoinError('');
    } else {
      setJoinError(result.error || 'No studies found with this code.');
    }
  };

  // If navigated from a notification for a physical activity task, open that session
  useEffect(() => {
    if (!initialTaskId) return;

    const task = studyTasks.find((t) => t.id === initialTaskId && t.type === 'physical_activity');
    if (!task) return;

    setSelectedActivityTask(task);
    setShowActivitySession(true);
  }, [initialTaskId, studyTasks]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome back, {participant.name.split(' ')[0]}!</Text>
        <Text style={styles.subtitle}>Research Study Participant</Text>
      </View>

      {/* Join Study Button */}
      <View style={styles.joinStudyContainer}>
        <Pressable
          style={styles.joinStudyButton}
          onPress={() => {
            setJoinCode('');
            setJoinError('');
            setShowJoinModal(true);
          }}
        >
          <Text style={styles.joinStudyButtonText}>Join a Study</Text>
        </Pressable>
      </View>

      {/* Study Selector */}
      <View style={styles.studySelector}>
        <Pressable
          style={[
            styles.selectorButton,
            (!selectedStudy || selectedStudy.status === 'active') && styles.selectorButtonActive,
          ]}
          onPress={() => {
            const activeStudy = activeStudies[0];
            setSelectedStudy(activeStudy || undefined);
          }}
        >
          <Text
            style={[
              styles.selectorButtonText,
              (!selectedStudy || selectedStudy.status === 'active') && styles.selectorButtonTextActive,
            ]}
          >
            Active ({activeStudies.length})
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.selectorButton,
            selectedStudy?.status === 'completed' && styles.selectorButtonActive,
          ]}
          onPress={() => {
            const completedStudy = completedStudies[0];
            setSelectedStudy(completedStudy || undefined);
          }}
        >
          <Text
            style={[
              styles.selectorButtonText,
              selectedStudy?.status === 'completed' && styles.selectorButtonTextActive,
            ]}
          >
            Completed ({completedStudies.length})
          </Text>
        </Pressable>
      </View>

      {/* Study Dropdown - Show all studies of selected type */}
      {(activeStudies.length > 1 || completedStudies.length > 1) && (
        <View style={styles.studyDropdown}>
          <Text style={styles.dropdownLabel}>
            {(!selectedStudy || selectedStudy.status === 'active') ? 'Active Studies:' : 'Completed Studies:'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.studyList}>
            {((!selectedStudy || selectedStudy.status === 'active') ? activeStudies : completedStudies).map((study) => (
              <Pressable
                key={study.id}
                style={[
                  styles.studyOption,
                  selectedStudy?.id === study.id && styles.studyOptionSelected,
                ]}
                onPress={() => setSelectedStudy(study)}
              >
                <Text
                  style={[
                    styles.studyOptionText,
                    selectedStudy?.id === study.id && styles.studyOptionTextSelected,
                  ]}
                >
                  {study.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Current Study Info */}
      {displayStudy && (
        <View style={styles.studyCard}>
          <View style={styles.studyHeader}>
            <View style={styles.studyIcon}>
              <Text style={styles.studyIconText}>🔬</Text>
            </View>
            <View style={styles.studyInfo}>
              <Text style={styles.studyName}>{displayStudy.name}</Text>
              <Text style={[
                styles.studyStatus,
                displayStudy.status === 'completed' && styles.studyStatusCompleted,
              ]}>
                {displayStudy.status === 'active' ? 'Active Study' : 'Completed Study'}
              </Text>
            </View>
          </View>
          {displayStudy.description && (
            <Text style={styles.studyDescription}>{displayStudy.description}</Text>
          )}
          <View style={styles.studyDates}>
            <Text style={styles.studyDateText}>
              {new Date(displayStudy.startDate).toLocaleDateString()} - {new Date(displayStudy.endDate).toLocaleDateString()}
            </Text>
          </View>
        </View>
      )}

      {/* Study Progress Section */}
      <View style={styles.progressSection}>
        <View style={styles.progressCard}>
          <Text style={styles.sectionTitle}>Study Progress</Text>
          <View style={styles.progressContent}>
            <StudyProgressCircle percentage={studyProgress} />
            <View style={styles.progressDetails}>
              <View style={styles.progressStat}>
                <Text style={styles.progressStatValue}>{studyProgress}%</Text>
                <Text style={styles.progressStatLabel}>Overall</Text>
              </View>
              <View style={styles.progressDivider} />
              <View style={styles.progressStat}>
                <Text style={styles.progressStatValue}>{daysActive}</Text>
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
          <Text style={styles.sectionCount}>{completedTasks.length}</Text>
        </View>
        {completedTasks.length > 0 ? (
          completedTasks.map((task) => (
            <TaskCard 
              key={task.id} 
              task={task} 
              onPress={() => handleActivityTaskPress(task)}
            />
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No completed tasks yet</Text>
          </View>
        )}
      </View>

      {/* Upcoming Tasks Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Tasks</Text>
          <Text style={styles.sectionCount}>{upcomingTasks.length}</Text>
        </View>
        {upcomingTasks.length > 0 ? (
          upcomingTasks.map((task) => (
            <TaskCard 
              key={task.id} 
              task={task} 
              onPress={() => handleActivityTaskPress(task)}
            />
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No upcoming tasks</Text>
          </View>
        )}
      </View>

      {/* Activity Session Modal */}
      {selectedActivityTask && (
        <Modal
          visible={showActivitySession}
          animationType="slide"
          onRequestClose={() => setShowActivitySession(false)}
        >
          <ActivitySessionScreen
            task={selectedActivityTask}
            onComplete={handleSessionComplete}
            onClose={() => setShowActivitySession(false)}
          />
        </Modal>
      )}

      {/* Join Study Modal */}
      <Modal
        visible={showJoinModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowJoinModal(false)}
      >
        <View style={styles.joinModalOverlay}>
          <View style={styles.joinModalContent}>
            <Text style={styles.joinModalTitle}>Join a Study</Text>
            <Text style={styles.joinModalSubtitle}>
              Enter your study access code to join.
            </Text>
            <TextInput
              style={styles.joinCodeInput}
              placeholder="Enter code (e.g. STUD1)"
              placeholderTextColor="#666"
              autoCapitalize="characters"
              value={joinCode}
              onChangeText={(text) => {
                setJoinCode(text.toUpperCase());
                setJoinError('');
              }}
            />
            {joinError ? <Text style={styles.joinErrorText}>{joinError}</Text> : null}
            <View style={styles.joinModalButtons}>
              <Pressable
                style={[styles.joinModalButton, styles.joinModalCancelButton]}
                onPress={() => {
                  setShowJoinModal(false);
                  setJoinCode('');
                  setJoinError('');
                }}
              >
                <Text style={styles.joinModalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.joinModalButton, styles.joinModalConfirmButton]}
                onPress={handleJoinStudySubmit}
              >
                <Text style={styles.joinModalConfirmText}>Join</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
  joinStudyContainer: {
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  joinStudyButton: {
    backgroundColor: '#4A9EFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  joinStudyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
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
  studyCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#3A3A3C',
  },
  studyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  studyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3A3A3C',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  studyIconText: {
    fontSize: 24,
  },
  studyInfo: {
    flex: 1,
  },
  studyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  studyStatus: {
    fontSize: 12,
    color: '#27AE60',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  studyDescription: {
    fontSize: 14,
    color: '#A0A0A0',
    lineHeight: 20,
    marginBottom: 12,
  },
  studyDates: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#3A3A3C',
  },
  studyDateText: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  taskTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  wearableBadge: {
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#3A3A3C',
    borderRadius: 4,
  },
  wearableBadgeText: {
    fontSize: 12,
  },
  tapToStartText: {
    fontSize: 11,
    color: '#4A9EFF',
    fontWeight: '600',
    marginLeft: 8,
  },
  taskDescription: {
    fontSize: 13,
    color: '#A0A0A0',
    marginBottom: 8,
    lineHeight: 18,
  },
  activityGoal: {
    marginBottom: 8,
  },
  goalText: {
    fontSize: 12,
    color: '#FFD700',
    fontWeight: '500',
    marginBottom: 2,
  },
  taskMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 8,
  },
  statusBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  emptyState: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: '#A0A0A0',
    fontStyle: 'italic',
  },
  joinModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  joinModalContent: {
    width: '100%',
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 20,
  },
  joinModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  joinModalSubtitle: {
    fontSize: 14,
    color: '#A0A0A0',
    marginBottom: 16,
  },
  joinCodeInput: {
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3A3A3C',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 8,
  },
  joinErrorText: {
    color: '#E74C3C',
    fontSize: 12,
    marginBottom: 8,
  },
  joinModalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  joinModalButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginLeft: 8,
  },
  joinModalCancelButton: {
    backgroundColor: '#3A3A3C',
  },
  joinModalConfirmButton: {
    backgroundColor: '#27AE60',
  },
  joinModalCancelText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  joinModalConfirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  studySelector: {
    flexDirection: 'row',
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  selectorButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorButtonActive: {
    backgroundColor: '#4A9EFF',
  },
  selectorButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A0A0A0',
  },
  selectorButtonTextActive: {
    color: '#FFFFFF',
  },
  studyDropdown: {
    marginBottom: 16,
  },
  dropdownLabel: {
    fontSize: 12,
    color: '#A0A0A0',
    marginBottom: 8,
    fontWeight: '600',
  },
  studyList: {
    flexDirection: 'row',
  },
  studyOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#2C2C2E',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#3A3A3C',
  },
  studyOptionSelected: {
    backgroundColor: '#4A9EFF',
    borderColor: '#4A9EFF',
  },
  studyOptionText: {
    fontSize: 13,
    color: '#A0A0A0',
    fontWeight: '500',
  },
  studyOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  studyStatusCompleted: {
    color: '#FFD700',
  },
});
