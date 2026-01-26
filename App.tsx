import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, SafeAreaView } from 'react-native';
import React, { useState } from 'react';
import AuthScreen from './components/AuthScreen';
import Dashboard from './components/Dashboard';
import BottomNavigation, { TabType } from './components/BottomNavigation';
import LabsScreen from './components/LabsScreen';
import SymptomsScreen from './components/SymptomsScreen';
import SurveysScreen from './components/SurveysScreen';
import SettingsScreen from './components/SettingsScreen';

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

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return <Dashboard />;
      case 'labs':
        return <LabsScreen />;
      case 'symptoms':
        return <SymptomsScreen />;
      case 'surveys':
        return <SurveysScreen />;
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
