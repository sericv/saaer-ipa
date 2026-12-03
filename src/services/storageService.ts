import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export async function setSecureItem(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (err) {
    console.warn('[Storage] SecureStore write error:', err);
  }
}

export async function getSecureItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (err) {
    console.warn('[Storage] SecureStore read error:', err);
    return null;
  }
}

export async function deleteSecureItem(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (err) {
    console.warn('[Storage] SecureStore delete error:', err);
  }
}

export async function setCachedJson<T>(key: string, data: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn('[Storage] AsyncStorage write error:', err);
  }
}

export async function getCachedJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn('[Storage] AsyncStorage read error:', err);
    return null;
  }
}

export const CACHE_KEYS = {
  tasks: (uid: string) => `sair_cache_tasks_${uid}`,
  notes: (uid: string) => `sair_cache_notes_${uid}`,
  activity: (uid: string) => `sair_cache_activity_${uid}`,
  reminders: (uid: string) => `sair_cache_reminders_${uid}`,
  preferences: 'sair_local_preferences',
  widgetConfig: 'sair_widget_config',
  lastUid: 'sair_last_auth_uid',
};
