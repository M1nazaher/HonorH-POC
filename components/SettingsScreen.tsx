import React, { useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable } from 'react-native';
import { useHealthKit } from '../hooks/useHealthKit';
import { useBLEDevices } from '../hooks/useBLEDevices';

export default function SettingsScreen() {
  const { connectedDevice: healthDevice, refresh, hasPermission } = useHealthKit();
  const { connectedDevice: bleDevice, scanForDevices, isScanning } = useBLEDevices();
  
  // Refresh device info when settings screen is opened
  useEffect(() => {
    if (hasPermission) {
      refresh();
    }
    // Scan for BLE devices
    scanForDevices();
  }, [hasPermission, scanForDevices]);
  
  // Prefer BLE device (actual wearable) over Health Connect app name
  const displayDevice = bleDevice || healthDevice || {
    name: 'No Device Connected',
    type: 'generic',
    icon: '⌚',
    status: 'disconnected' as const,
    lastSync: undefined,
  };
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Manage your app preferences</Text>
      
      {/* Wearable Device Section */}
      <View style={styles.wearableSection}>
        <Text style={styles.sectionTitle}>Connected Wearable</Text>
        <View style={styles.wearableCard}>
          <View style={styles.wearableHeader}>
            <View style={[
              styles.wearableAvatar,
              displayDevice.status === 'disconnected' && styles.wearableAvatarDisabled
            ]}>
              <Text style={styles.wearableIcon}>{displayDevice.icon}</Text>
            </View>
            <View style={styles.wearableInfo}>
              <Text style={styles.wearableName}>{displayDevice.name}</Text>
              <View style={styles.wearableStatusRow}>
                <View style={styles.statusIndicator}>
                  <View style={[
                    styles.statusDot,
                    { backgroundColor: displayDevice.status === 'connected' ? '#27AE60' : '#A0A0A0' }
                  ]} />
                  <Text style={[
                    styles.statusText,
                    { color: displayDevice.status === 'connected' ? '#27AE60' : '#A0A0A0' }
                  ]}>
                    {isScanning ? 'Scanning...' : (displayDevice.status === 'connected' ? 'Connected' : 'Not Connected')}
                  </Text>
                </View>
                {displayDevice.lastSync && !isScanning && (
                  <Text style={styles.lastSyncText}>Synced {displayDevice.lastSync}</Text>
                )}
              </View>
            </View>
          </View>
          <Pressable 
            style={styles.manageButton}
            onPress={scanForDevices}
            disabled={isScanning}
          >
            <Text style={styles.manageButtonText}>
              {isScanning ? 'Scanning...' : 'Refresh Device'}
            </Text>
          </Pressable>
        </View>
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Pressable style={styles.settingItem}>
          <Text style={styles.settingLabel}>Profile</Text>
          <Text style={styles.settingArrow}>›</Text>
        </Pressable>
        <Pressable style={styles.settingItem}>
          <Text style={styles.settingLabel}>Notifications</Text>
          <Text style={styles.settingArrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Health Data</Text>
        <Pressable style={styles.settingItem}>
          <Text style={styles.settingLabel}>Health Connect</Text>
          <Text style={styles.settingArrow}>›</Text>
        </Pressable>
        <Pressable style={styles.settingItem}>
          <Text style={styles.settingLabel}>Data Export</Text>
          <Text style={styles.settingArrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <Pressable style={styles.settingItem}>
          <Text style={styles.settingLabel}>Privacy Policy</Text>
          <Text style={styles.settingArrow}>›</Text>
        </Pressable>
        <Pressable style={styles.settingItem}>
          <Text style={styles.settingLabel}>Terms of Service</Text>
          <Text style={styles.settingArrow}>›</Text>
        </Pressable>
        <Pressable style={styles.settingItem}>
          <Text style={styles.settingLabel}>Version 1.0.0</Text>
        </Pressable>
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
    paddingBottom: 100,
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
    marginBottom: 24,
  },
  wearableSection: {
    marginBottom: 32,
  },
  wearableCard: {
    backgroundColor: '#2C2C2E',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#3A3A3C',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  wearableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  wearableAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#3A3A3C',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  wearableAvatarDisabled: {
    borderColor: '#666',
    opacity: 0.6,
  },
  wearableIcon: {
    fontSize: 32,
  },
  wearableInfo: {
    flex: 1,
  },
  wearableName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  wearableStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 14,
    color: '#27AE60',
    fontWeight: '500',
  },
  lastSyncText: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  manageButton: {
    backgroundColor: '#3A3A3C',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  manageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFD700',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A0A0A0',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  settingArrow: {
    fontSize: 20,
    color: '#A0A0A0',
  },
});
