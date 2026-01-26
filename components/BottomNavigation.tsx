import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';

export type TabType = 'home' | 'labs' | 'symptoms' | 'surveys' | 'settings';

interface BottomNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

interface TabItem {
  id: TabType;
  label: string;
  icon: string;
}

const tabs: TabItem[] = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'labs', label: 'Labs', icon: '🧪' },
  { id: 'symptoms', label: 'Symptoms', icon: '💊' },
  { id: 'surveys', label: 'Surveys', icon: '📋' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function BottomNavigation({
  activeTab,
  onTabChange,
}: BottomNavigationProps) {
  return (
    <View style={styles.container}>
      {tabs.map((tab) => (
        <Pressable
          key={tab.id}
          style={({ pressed }) => [
            styles.tab,
            activeTab === tab.id && styles.tabActive,
            pressed && styles.tabPressed,
          ]}
          onPress={() => onTabChange(tab.id)}
        >
          <Text
            style={[
              styles.tabIcon,
              activeTab === tab.id && styles.tabIconActive,
            ]}
          >
            {tab.icon}
          </Text>
          <Text
            style={[
              styles.tabLabel,
              activeTab === tab.id && styles.tabLabelActive,
            ]}
          >
            {tab.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#2C2C2E',
    borderTopWidth: 1,
    borderTopColor: '#3A3A3C',
    paddingTop: 8,
    paddingBottom: 20,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
  },
  tabActive: {
    backgroundColor: '#3A3A3C',
  },
  tabPressed: {
    opacity: 0.7,
  },
  tabIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  tabIconActive: {
    transform: [{ scale: 1.1 }],
  },
  tabLabel: {
    fontSize: 11,
    color: '#A0A0A0',
    fontWeight: '500',
  },
  tabLabelActive: {
    color: '#FFD700',
    fontWeight: '600',
  },
});
