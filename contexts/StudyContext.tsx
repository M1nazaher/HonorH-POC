import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Participant, Study, Task } from '../types/study';
import { mockParticipant, mockTasks } from '../data/mockData';

interface StudyContextType {
  participant: Participant;
  currentStudy: Study | undefined;
  selectedStudy: Study | undefined;
  activeStudies: Study[];
  completedStudies: Study[];
  tasks: Task[];
  getTasksByStatus: (status: Task['status']) => Task[];
  getTasksByType: (type: Task['type']) => Task[];
  getTasksRequiringWearable: () => Task[];
  updateTaskStatus: (taskId: string, status: Task['status']) => void;
  setSelectedStudy: (study: Study | undefined) => void;
  getTasksForStudy: (studyId: string) => Task[];
}

const StudyContext = createContext<StudyContextType | undefined>(undefined);

export const StudyProvider = ({ children }: { children: ReactNode }) => {
  const [participant] = useState<Participant>(mockParticipant);
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [selectedStudy, setSelectedStudy] = useState<Study | undefined>(participant.currentStudy);

  const currentStudy = participant.currentStudy;
  
  const activeStudies = participant.studies.filter((study) => study.status === 'active');
  const completedStudies = participant.studies.filter((study) => study.status === 'completed');

  const getTasksByStatus = (status: Task['status']): Task[] => {
    return tasks.filter((task) => task.status === status);
  };

  const getTasksByType = (type: Task['type']): Task[] => {
    return tasks.filter((task) => task.type === type);
  };

  const getTasksRequiringWearable = (): Task[] => {
    return tasks.filter((task) => task.metadata?.requiresWearable === true);
  };

  const updateTaskStatus = (taskId: string, status: Task['status']) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === taskId
          ? { ...task, status, completedAt: status === 'completed' ? new Date().toISOString().split('T')[0] : task.completedAt }
          : task
      )
    );
  };

  const getTasksForStudy = (studyId: string): Task[] => {
    return tasks.filter((task) => task.studyId === studyId);
  };

  return (
    <StudyContext.Provider
      value={{
        participant,
        currentStudy,
        selectedStudy,
        activeStudies,
        completedStudies,
        tasks,
        getTasksByStatus,
        getTasksByType,
        getTasksRequiringWearable,
        updateTaskStatus,
        setSelectedStudy,
        getTasksForStudy,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
};

export const useStudy = () => {
  const context = useContext(StudyContext);
  if (context === undefined) {
    throw new Error('useStudy must be used within a StudyProvider');
  }
  return context;
};
