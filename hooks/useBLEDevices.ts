import { useState, useEffect, useCallback } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
import BleManager from 'react-native-ble-manager';

export interface BLEDevice {
  id: string;
  name: string;
  rssi: number;
  advertising: any;
  isConnectable?: boolean;
}

interface WearableDevice {
  name: string;
  type: string;
  icon: string;
  status: 'connected' | 'disconnected';
  lastSync?: string;
}

export const useBLEDevices = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState<BLEDevice[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<WearableDevice | null>(null);
  const [hasPermission, setHasPermission] = useState(false);

  // Request Bluetooth permissions on Android
  const requestPermissions = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setHasPermission(true);
      return true;
    }

    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);

      const allGranted = Object.values(granted).every(
        (status) => status === PermissionsAndroid.RESULTS.GRANTED
      );

      setHasPermission(allGranted);
      return allGranted;
    } catch (error) {
      console.log('Error requesting Bluetooth permissions:', error);
      setHasPermission(false);
      return false;
    }
  }, []);

  // Initialize BLE Manager
  useEffect(() => {
    const initBLE = async () => {
      try {
        await BleManager.start({ showAlert: false });
        console.log('BLE Manager initialized');
        
        // Request permissions
        await requestPermissions();
      } catch (error) {
        console.log('Error initializing BLE Manager:', error);
      }
    };

    initBLE();

    // Cleanup
    return () => {
      BleManager.stopScan().catch(() => {});
    };
  }, [requestPermissions]);

  // Detect device type from name
  const detectDeviceType = (name: string): string => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('galaxy fit') || lowerName.includes('galaxyfit')) {
      return 'samsung';
    } else if (lowerName.includes('galaxy watch') || lowerName.includes('galaxywatch')) {
      return 'samsung';
    } else if (lowerName.includes('fitbit')) {
      return 'fitbit';
    } else if (lowerName.includes('garmin')) {
      return 'garmin';
    } else if (lowerName.includes('apple watch') || lowerName.includes('applewatch')) {
      return 'apple-watch';
    } else if (lowerName.includes('xiaomi') || lowerName.includes('mi band')) {
      return 'xiaomi';
    } else if (lowerName.includes('huawei') || lowerName.includes('honor')) {
      return 'huawei';
    }
    return 'generic';
  };

  // Get device icon
  const getDeviceIcon = (type: string): string => {
    switch (type) {
      case 'samsung':
        return '⌚';
      case 'fitbit':
        return '📱';
      case 'garmin':
        return '⌚';
      case 'apple-watch':
        return '⌚';
      case 'xiaomi':
        return '⌚';
      case 'huawei':
        return '⌚';
      default:
        return '⌚';
    }
  };

  // Format device name
  const formatDeviceName = (name: string, type: string): string => {
    // Clean up the name - remove extra spaces, fix capitalization
    let formatted = name.trim();
    
    // If name is empty or just whitespace, try to infer from type
    if (!formatted || formatted.length === 0) {
      switch (type) {
        case 'samsung':
          return 'Samsung Wearable';
        case 'fitbit':
          return 'Fitbit Device';
        case 'garmin':
          return 'Garmin Device';
        default:
          return 'Unknown Device';
      }
    }

    // Try to extract model numbers (e.g., "Galaxy Fit 3" from "Galaxy Fit3" or "GalaxyFit3")
    const lowerName = formatted.toLowerCase();
    if (lowerName.includes('galaxy fit')) {
      const match = formatted.match(/galaxy fit[^\d]*(\d+)/i) || formatted.match(/fit[^\d]*(\d+)/i);
      if (match) {
        return `Samsung Galaxy Fit ${match[1]}`;
      }
      return 'Samsung Galaxy Fit';
    } else if (lowerName.includes('galaxy watch')) {
      const match = formatted.match(/galaxy watch.*?(\d+)/i);
      if (match) {
        return `Samsung Galaxy Watch ${match[1]}`;
      }
      return 'Samsung Galaxy Watch';
    }

    return formatted;
  };

  // Check if device is a wearable
  const isWearableDevice = (device: BLEDevice): boolean => {
    const name = (device.name || '').toLowerCase();
    const advertising = device.advertising || {};
    const serviceUUIDs = advertising.serviceUUIDs || [];
    
    // Check by name patterns
    const wearablePatterns = [
      'galaxy fit',
      'galaxy watch',
      'fitbit',
      'garmin',
      'apple watch',
      'mi band',
      'xiaomi',
      'huawei',
      'honor',
      'polar',
      'withings',
      'amazfit',
      'band',
      'watch',
      'fitness',
    ];

    if (wearablePatterns.some((pattern) => name.includes(pattern))) {
      return true;
    }

    // Check by service UUIDs (common fitness/wearable services)
    const wearableServiceUUIDs = [
      '0000180d', // Heart Rate Service
      '0000180f', // Battery Service
      '0000181a', // Environmental Sensing
      '0000181d', // User Data
      '0000181e', // Bond Management
      '00001820', // Internet Protocol Support
      '00001821', // Indoor Positioning
      '00001823', // Mesh Provisioning
      '00001826', // Fitness Machine
    ];

    const hasWearableService = serviceUUIDs.some((uuid: string) =>
      wearableServiceUUIDs.some((wearableUUID) =>
        uuid.toLowerCase().replace(/-/g, '').includes(wearableUUID)
      )
    );

    return hasWearableService;
  };

  // Scan for BLE devices
  const scanForDevices = useCallback(async () => {
    if (!hasPermission) {
      const granted = await requestPermissions();
      if (!granted) {
        console.log('Bluetooth permissions not granted');
        return;
      }
    }

    setIsScanning(true);
    setDevices([]);

    try {
      // Get already connected devices first
      const connectedPeripherals = await BleManager.getConnectedPeripherals([]);
      console.log('Connected peripherals:', connectedPeripherals);

      // Filter for wearable devices
      const wearableDevices = connectedPeripherals.filter((device: any) => {
        const bleDevice: BLEDevice = {
          id: device.id,
          name: device.name || 'Unknown',
          rssi: device.rssi || 0,
          advertising: device.advertising || {},
        };
        return isWearableDevice(bleDevice);
      });

      if (wearableDevices.length > 0) {
        // Use the first connected wearable
        const device = wearableDevices[0];
        const bleDevice: BLEDevice = {
          id: device.id,
          name: device.name || 'Unknown',
          rssi: device.rssi || 0,
          advertising: device.advertising || {},
        };

        const deviceType = detectDeviceType(bleDevice.name);
        setConnectedDevice({
          name: formatDeviceName(bleDevice.name, deviceType),
          type: deviceType,
          icon: getDeviceIcon(deviceType),
          status: 'connected',
          lastSync: 'Just now',
        });
        setIsScanning(false);
        return;
      }

      // If no connected devices, start scanning
      const discoveredDevices: BLEDevice[] = [];

      BleManager.scan([], 10, true).then(() => {
        console.log('Scan started');
      });

      // Listen for discovered devices
      const subscription = BleManager.addListener('BleManagerDiscoverPeripheral', (device: any) => {
        const bleDevice: BLEDevice = {
          id: device.id,
          name: device.name || device.advertising?.localName || 'Unknown',
          rssi: device.rssi || 0,
          advertising: device.advertising || {},
        };

        if (isWearableDevice(bleDevice) && !discoveredDevices.find((d) => d.id === bleDevice.id)) {
          discoveredDevices.push(bleDevice);
          setDevices([...discoveredDevices]);

          // If we find a wearable, set it as connected (assuming it's the user's device)
          if (discoveredDevices.length === 1) {
            const deviceType = detectDeviceType(bleDevice.name);
            setConnectedDevice({
              name: formatDeviceName(bleDevice.name, deviceType),
              type: deviceType,
              icon: getDeviceIcon(deviceType),
              status: 'connected',
              lastSync: 'Just now',
            });
          }
        }
      });

      // Stop scanning after timeout
      setTimeout(() => {
        BleManager.stopScan().catch(() => {});
        subscription.remove();
        setIsScanning(false);
      }, 10000); // 10 second scan
    } catch (error) {
      console.log('Error scanning for BLE devices:', error);
      setIsScanning(false);
    }
  }, [hasPermission, requestPermissions]);

  return {
    isScanning,
    devices,
    connectedDevice,
    hasPermission,
    scanForDevices,
    requestPermissions,
  };
};
