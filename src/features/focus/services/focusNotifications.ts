import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'focus';

export async function ensurePermission(): Promise<void> {
  // Android 13+ shows the permission prompt only after a channel exists.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Focus timer',
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (!current.granted) await Notifications.requestPermissionsAsync();
}

export async function scheduleEnd(sessionId: string, atMs: number): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: sessionId,
    content: { title: 'Focus session done', body: 'Time for a break.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: atMs, channelId: CHANNEL_ID },
  });
}

export async function cancelEnd(sessionId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(sessionId);
}
