import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';

export default function LabsScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Lab Results</Text>
      <Text style={styles.subtitle}>View and manage your lab results</Text>
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>🧪</Text>
        <Text style={styles.placeholderTitle}>Lab Results</Text>
        <Text style={styles.placeholderDescription}>
          Your lab results and test data will appear here
        </Text>
      </View>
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
