// Research Study Data Types

export type TaskType = 'physical_activity' | 'survey' | 'lab' | 'symptom' | 'medication' | 'other';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';

export interface Task {
  id: string;
  studyId: string;
  title: string;
  description?: string;
  type: TaskType;
  status: TaskStatus;
  assignedDate: string;
  dueDate: string;
  completedAt?: string;
  metadata?: {
    requiresWearable?: boolean;
    surveyId?: string;
    activityGoal?: {
      steps?: number;
      distance?: number;
      duration?: number; // in minutes
    };
    labType?: string;
    symptomType?: string;
  };
}

export interface Study {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'upcoming';
  participantId: string;
  progress: number; // 0-100
}

export interface Participant {
  id: string;
  email: string;
  name: string;
  studies: Study[];
  currentStudy?: Study;
}
