import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { api } from '../api/endpoints';
import { readJson, removeKeys, writeJson } from '../sync/storage';

/** The device token the API knows for this install, so sign-out can remove it. */
const TOKEN_KEY = 'push.token';
/** The Android channel the API sends reminders to (PushService). */
export const REMINDERS_CHANNEL = 'reminders';

/** Expo Go can't receive remote notifications: a development or store build is needed. */
export const pushAvailable = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Platform.OS !== 'web';

/** Reminders show while the app is open too (a banner, no badge count). */
export function setupNotificationHandling() {
  if (!pushAvailable) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL, {
    name: 'Reminders',
    importance: AndroidImportance.HIGH,
    lightColor: '#d4a017',
  });
}

/**
 * Asks for permission (the first time) and registers this phone's FCM token
 * with the API. Returns whether the phone can receive reminders. Called after
 * sign-in and on each app start; failures are quiet: reminders are a bonus.
 */
export async function registerForPush(ask = true): Promise<boolean> {
  if (!pushAvailable) return false;
  try {
    await ensureChannel();
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && ask) ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return false;
    const { data: token } = await Notifications.getDevicePushTokenAsync();
    if (typeof token !== 'string') return false;
    await api.registerDevice(token, Platform.OS === 'ios' ? 'ios' : 'android');
    await writeJson(TOKEN_KEY, token);
    return true;
  } catch {
    return false;
  }
}

/** Before signing out: this phone must stop getting the account's reminders. */
export async function unregisterPush(): Promise<void> {
  const token = await readJson<string | null>(TOKEN_KEY, null);
  if (!token) return;
  await api.removeDevice(token).catch(() => undefined);
  await removeKeys([TOKEN_KEY]).catch(() => undefined);
}
