import { Participant, Study, Task, TaskType, TaskStatus } from '../types/study';

// Helper: generate a task due 5 minutes from now to test notifications
const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000).toISOString();

// Mock Participant Data
export const mockParticipant: Participant = {
  id: 'participant-001',
  email: 'participant@researchstudy.com',
  name: 'John Doe',
  studies: [
    {
      id: 'study-001',
      name: 'Step Tracking & Cardiovascular Health',
      description: 'A 12-week study examining the relationship between daily step count and cardiovascular health markers.',
      startDate: '2026-01-15',
      endDate: '2026-04-15',
      status: 'active',
      participantId: 'participant-001',
      progress: 35,
    },
    {
      id: 'study-002',
      name: 'Sleep Quality & Mental Health',
      description: 'An 8-week study investigating the correlation between sleep patterns and mental well-being.',
      startDate: '2025-09-01',
      endDate: '2025-10-26',
      status: 'completed',
      participantId: 'participant-001',
      progress: 100,
    },
    {
      id: 'study-003',
      name: 'Nutrition & Energy Levels',
      description: 'A 6-week study analyzing the impact of dietary patterns on daily energy and productivity.',
      startDate: '2025-06-15',
      endDate: '2025-07-26',
      status: 'completed',
      participantId: 'participant-001',
      progress: 100,
    },
  ],
  currentStudy: {
    id: 'study-001',
    name: 'Step Tracking & Cardiovascular Health',
    description: 'A 12-week study examining the relationship between daily step count and cardiovascular health markers.',
    startDate: '2026-01-15',
    endDate: '2026-04-15',
    status: 'active',
    participantId: 'participant-001',
    progress: 35,
  },
};

// Mock Tasks for the study
export const mockTasks: Task[] = [
  // Completed Tasks
  {
    id: 'task-001',
    studyId: 'study-001',
    title: 'Baseline Health Survey',
    description: 'Complete the initial health assessment questionnaire',
    type: 'survey',
    status: 'completed',
    assignedDate: '2026-01-15',
    dueDate: '2026-01-17',
    completedAt: '2026-01-16',
    metadata: {
      surveyId: 'baseline-health-survey',
    },
  },
  {
    id: 'task-002',
    studyId: 'study-001',
    title: 'Daily Step Goal - Week 1',
    description: 'Achieve 8,000 steps daily for 7 consecutive days',
    type: 'physical_activity',
    status: 'completed',
    assignedDate: '2026-01-15',
    dueDate: '2026-01-22',
    completedAt: '2026-01-21',
    metadata: {
      requiresWearable: true,
      activityGoal: {
        steps: 8000,
        duration: 7, // days
      },
    },
  },
  {
    id: 'task-003',
    studyId: 'study-001',
    title: 'Blood Pressure Reading',
    description: 'Record your blood pressure measurement',
    type: 'lab',
    status: 'completed',
    assignedDate: '2026-01-20',
    dueDate: '2026-01-22',
    completedAt: '2026-01-21',
    metadata: {
      labType: 'blood_pressure',
    },
  },
  {
    id: 'task-004',
    studyId: 'study-001',
    title: 'Weekly Symptom Check',
    description: 'Log any symptoms experienced this week',
    type: 'symptom',
    status: 'completed',
    assignedDate: '2026-01-20',
    dueDate: '2026-01-27',
    completedAt: '2026-01-25',
    metadata: {
      symptomType: 'general',
    },
  },
  
  // Upcoming/Pending Tasks
  {
    id: 'task-005',
    studyId: 'study-001',
    title: 'Daily Step Goal - Week 2',
    description: 'Achieve 10,000 steps daily for 7 consecutive days',
    type: 'physical_activity',
    status: 'in_progress',
    assignedDate: '2026-01-22',
    dueDate: '2026-01-29',
    metadata: {
      requiresWearable: true,
      activityGoal: {
        steps: 10000,
        duration: 7,
      },
    },
  },
  {
    id: 'task-006',
    studyId: 'study-001',
    title: 'Mid-Study Health Survey',
    description: 'Complete the mid-study assessment questionnaire',
    type: 'survey',
    status: 'pending',
    assignedDate: '2026-01-26',
    dueDate: '2026-01-28',
    metadata: {
      surveyId: 'mid-study-survey',
    },
  },
  {
    id: 'task-007',
    studyId: 'study-001',
    title: 'Lab Results Upload',
    description: 'Upload your latest lab test results',
    type: 'lab',
    status: 'pending',
    assignedDate: '2026-01-27',
    dueDate: '2026-01-30',
    metadata: {
      labType: 'blood_work',
    },
  },
  {
    id: 'task-008',
    studyId: 'study-001',
    title: 'Daily Symptom Check',
    description: 'Log any symptoms experienced today',
    type: 'symptom',
    status: 'pending',
    assignedDate: '2026-01-26',
    dueDate: '2026-01-26',
    metadata: {
      symptomType: 'daily',
    },
  },
  {
    id: 'task-009',
    studyId: 'study-001',
    title: '30-Minute Walking Activity',
    description: 'Complete a 30-minute continuous walking session',
    type: 'physical_activity',
    status: 'pending',
    assignedDate: '2026-01-27',
    dueDate: fiveMinutesFromNow,
    metadata: {
      requiresWearable: true,
      activityGoal: {
        distance: 3, // km
        duration: 30, // minutes
      },
    },
  },
  {
    id: 'task-test-5min',
    studyId: 'study-001',
    title: 'Test Notification Task',
    description: 'This is a test task that should trigger a notification in about 5 minutes.',
    type: 'other',
    status: 'pending',
    assignedDate: new Date().toISOString(),
    dueDate: fiveMinutesFromNow,
    metadata: {},
  },
];

// Helper functions
export const getTasksByStatus = (status: TaskStatus): Task[] => {
  return mockTasks.filter((task) => task.status === status);
};

export const getTasksByType = (type: TaskType): Task[] => {
  return mockTasks.filter((task) => task.type === type);
};

export const getCompletedTasks = (): Task[] => {
  return mockTasks.filter((task) => task.status === 'completed');
};

export const getUpcomingTasks = (): Task[] => {
  return mockTasks.filter((task) => task.status !== 'completed');
};

export const getTasksRequiringWearable = (): Task[] => {
  return mockTasks.filter((task) => task.metadata?.requiresWearable === true);
};
