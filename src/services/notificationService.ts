import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';
import { ref, set } from 'firebase/database';
import { database } from '../config/firebase';

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined';

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function getNativeNotificationPermission(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
      return 'granted';
    }
    if (settings.canAskAgain === false) {
      return 'denied';
    }
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function requestNativeNotificationPermission(
  userId?: string | null
): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const existing = await Notifications.getPermissionsAsync();
    let finalStatus = existing.status;
    let granted =
      existing.granted ||
      existing.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

    if (!granted) {
      const requested = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      finalStatus = requested.status;
      granted =
        requested.granted ||
        requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
    }

    if (granted) {
      if (userId) {
        registerExpoPushToken(userId).catch(() => null);
      }
      return 'granted';
    }

    return finalStatus === 'denied' ? 'denied' : 'undetermined';
  } catch (err) {
    console.warn('[NotificationService] Permission request error:', err);
    return 'denied';
  }
}

export async function openSystemNotificationSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch (err) {
    console.warn('[NotificationService] Could not open settings:', err);
  }
}

export async function registerExpoPushToken(userId: string): Promise<string | null> {
  if (!userId || Platform.OS === 'web') return null;
  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) {
      return null;
    }
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenData.data;
    if (token) {
      const sanitized = token.replace(/[^a-zA-Z0-9_-]/g, '_');
      await set(ref(database, `users/${userId}/push_subscriptions/expo_${sanitized}`), {
        expoPushToken: token,
        platform: Platform.OS,
        createdAt: new Date().toISOString(),
      });
      return token;
    }
    return null;
  } catch (err) {
    console.warn('[NotificationService] Expo push token unavailable in current build:', err);
    return null;
  }
}

export async function scheduleLocalNotification(input: {
  title: string;
  body: string;
  date: Date;
  data?: Record<string, unknown>;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (input.date.getTime() <= Date.now()) return null;

  try {
    const permission = await getNativeNotificationPermission();
    if (permission !== 'granted') return null;

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: input.title,
        body: input.body,
        sound: 'default',
        data: input.data || {},
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: input.date,
      },
    });
    return identifier;
  } catch (err) {
    console.warn('[NotificationService] Failed to schedule local notification:', err);
    return null;
  }
}

export async function scheduleTestLocalNotification(title: string, body: string): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: { targetType: 'system' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
      },
    });
    return identifier;
  } catch (err) {
    console.warn('[NotificationService] Failed to schedule test notification:', err);
    return null;
  }
}

export async function cancelLocalNotification(identifier?: string | null): Promise<void> {
  if (!identifier || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch (err) {
    console.warn('[NotificationService] Cancel notification error:', err);
  }
}
