import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Task } from '../types/study';

// Configure how notifications are handled when received
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const useTaskNotifications = (tasks: Task[]) => {
  const [hasPermission, setHasPermission] = useState(false);
  const scheduledNotificationIdsRef = useRef<string[]>([]);

  // Request permissions on mount
  useEffect(() => {
    const requestPermissions = async () => {
      if (Platform.OS === 'web') return;

      const existingStatus = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus.status;

      if (existingStatus.status !== 'granted') {
        const requestResult = await Notifications.requestPermissionsAsync();
        finalStatus = requestResult.status;
      }

      setHasPermission(finalStatus === 'granted');
    };

    requestPermissions();
  }, []);

  // Watch tasks and schedule notifications for pending / in-progress tasks
  useEffect(() => {
    if (!hasPermission || Platform.OS === 'web') return;

    let isCancelled = false;

    const scheduleForDueTasks = async () => {
      // Cancel any previously scheduled notifications from this hook
      if (scheduledNotificationIdsRef.current.length > 0) {
        await Promise.all(
          scheduledNotificationIdsRef.current.map((id) =>
            Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)
          )
        );
        scheduledNotificationIdsRef.current = [];
      }

      const now = Date.now();

      const relevantTasks = tasks.filter((task) =>
        task.status === 'pending' || task.status === 'in_progress'
      );

      for (const task of relevantTasks) {
        if (!task.dueDate) continue;

        const dueTime = new Date(task.dueDate).getTime();
        if (Number.isNaN(dueTime)) continue;

        const diffMs = dueTime - now;

        // Only schedule notifications for tasks that are in the future
        if (diffMs <= 0) continue;

        const secondsUntilDue = Math.max(1, Math.round(diffMs / 1000));

        if (isCancelled) return;

        try {
          const id = await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Task Due',
              body: `${task.title} is due now.`,
              data: { taskId: task.id },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds: secondsUntilDue,
              repeats: false,
            },
          });

          scheduledNotificationIdsRef.current.push(id);
        } catch (error) {
          console.warn('Failed to schedule task notification', task.id, error);
        }
      }
    };

    scheduleForDueTasks();

    return () => {
      isCancelled = true;
    };
  }, [tasks, hasPermission]);
};

