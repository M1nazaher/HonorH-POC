import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, SafeAreaView, Alert } from 'react-native';
import React, { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import AuthScreen from './components/AuthScreen';
import Dashboard from './components/Dashboard';
import BottomNavigation, { TabType } from './components/BottomNavigation';
import LabsScreen from './components/LabsScreen';
import SymptomsScreen from './components/SymptomsScreen';
import SurveysScreen from './components/SurveysScreen';
import SettingsScreen from './components/SettingsScreen';
import { StudyProvider, useStudy } from './contexts/StudyContext';
import { useTaskNotifications } from './hooks/useTaskNotifications';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('home');

  if (!isAuthenticated) {
    return (
      <>
        <AuthScreen onAuthSuccess={() => setIsAuthenticated(true)} />
        <StatusBar style="light" />
      </>
    );
  }

  return (
    <StudyProvider>
      <AppContent activeTab={activeTab} setActiveTab={setActiveTab} />
    </StudyProvider>
  );
}

interface AppContentProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

function AppContent({ activeTab, setActiveTab }: AppContentProps) {
  const { tasks } = useStudy();
  const [deepLinkTaskId, setDeepLinkTaskId] = useState<string | null>(null);

  // Initialize and schedule notifications for due tasks
  useTaskNotifications(tasks);

  // Handle notification taps (deep linking into the relevant task)
  useEffect(() => {
    const handleResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;

      const data = response.notification.request.content.data as any;
      const taskId = data?.taskId as string | undefined;
      if (!taskId) return;

      setDeepLinkTaskId(taskId);

      const task = tasks.find((t) => t.id === taskId);
      if (!task) {
        return;
      }

      // Route to the appropriate tab based on task type
      switch (task.type) {
        case 'survey':
          setActiveTab('surveys');
          break;
        case 'lab':
          setActiveTab('labs');
          break;
        case 'symptom':
          setActiveTab('symptoms');
          break;
        case 'physical_activity':
        default:
          setActiveTab('home');
          break;
      }
    };

    // Listener for when the app is already open/backgrounded
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      handleResponse(response);
    });

    // Handle the case where the app was launched from a notification
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        handleResponse(response);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [tasks, setActiveTab]);

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return <Dashboard {...({ initialTaskId: deepLinkTaskId ?? undefined } as any)} />;
      case 'labs':
        return <LabsScreen />;
      case 'symptoms':
        return <SymptomsScreen />;
      case 'surveys':
        return <SurveysScreen {...({ initialTaskId: deepLinkTaskId ?? undefined } as any)} />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {renderScreen()}
      </View>
      <BottomNavigation activeTab={activeTab} onTabChange={setActiveTab} />
      <StatusBar style="light" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  content: {
    flex: 1,
  },
});
