import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Dispatch, Customer, Driver } from '@/types';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Request notification permissions
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

// Schedule a dispatch reminder notification
export async function scheduleDispatchReminder(
  dispatch: Dispatch,
  driver?: Driver,
  customer?: Customer,
  minutesBefore: number = 30
): Promise<string | null> {
  try {
    const dispatchTime = new Date(dispatch.datetime);
    const reminderTime = new Date(dispatchTime.getTime() - minutesBefore * 60 * 1000);

    // Don't schedule if the reminder time is in the past
    if (reminderTime <= new Date()) {
      return null;
    }

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: '配車リマインダー',
        body: `${minutesBefore}分後に配車があります\n顧客: ${customer?.name || '未設定'}\n出発地: ${dispatch.pickup.address}`,
        data: {
          dispatchId: dispatch.id,
          type: 'dispatch_reminder',
        },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderTime,
      },
    });

    return identifier;
  } catch (error) {
    console.error('Error scheduling notification:', error);
    return null;
  }
}

// Cancel a scheduled notification
export async function cancelNotification(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('Error canceling notification:', error);
  }
}

// Cancel all scheduled notifications for a dispatch
export async function cancelDispatchNotifications(dispatchId: string): Promise<void> {
  try {
    const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
    
    for (const notification of scheduledNotifications) {
      if (notification.content.data?.dispatchId === dispatchId) {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
  } catch (error) {
    console.error('Error canceling dispatch notifications:', error);
  }
}

// Send immediate notification for status change
export async function sendStatusChangeNotification(
  dispatch: Dispatch,
  newStatus: string,
  customer?: Customer
): Promise<void> {
  try {
    const statusLabels: Record<string, string> = {
      scheduled: '予約済み',
      in_progress: '配車中',
      completed: '完了',
      cancelled: 'キャンセル',
    };

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'ステータス更新',
        body: `配車のステータスが「${statusLabels[newStatus] || newStatus}」に変更されました\n顧客: ${customer?.name || '未設定'}`,
        data: {
          dispatchId: dispatch.id,
          type: 'status_change',
          newStatus,
        },
        sound: true,
      },
      trigger: null, // Immediate notification
    });
  } catch (error) {
    console.error('Error sending status change notification:', error);
  }
}

// Get all scheduled notifications
export async function getScheduledNotifications() {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error getting scheduled notifications:', error);
    return [];
  }
}

// Clear all notifications
export async function clearAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  } catch (error) {
    console.error('Error clearing notifications:', error);
  }
}

// Add notification response listener
export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
) {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

// Add notification received listener
export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
) {
  return Notifications.addNotificationReceivedListener(callback);
}
