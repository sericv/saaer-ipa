import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

interface SairWidgetBridgeNativeModule {
  setSharedSnapshot(appGroupId: String, jsonString: string): Promise<boolean>;
  readPendingCompletions(appGroupId: string): Promise<string[]>;
  clearPendingCompletions(appGroupId: string): Promise<boolean>;
  reloadAllTimelines(): Promise<boolean>;
}

const NativeBridge =
  Platform.OS === 'ios'
    ? requireOptionalNativeModule<SairWidgetBridgeNativeModule>('SairWidgetBridge')
    : null;

export const SAIR_APP_GROUP_ID = 'group.xyz.saeer.ios.widgets';

export function isWidgetBridgeAvailable(): boolean {
  return Boolean(NativeBridge);
}

export async function pushWidgetSnapshotToAppGroup(jsonString: string): Promise<boolean> {
  if (!NativeBridge) return false;
  try {
    return await NativeBridge.setSharedSnapshot(SAIR_APP_GROUP_ID, jsonString);
  } catch (err) {
    console.warn('[WidgetBridge] setSharedSnapshot failed:', err);
    return false;
  }
}

export async function readPendingWidgetCompletions(): Promise<string[]> {
  if (!NativeBridge) return [];
  try {
    return await NativeBridge.readPendingCompletions(SAIR_APP_GROUP_ID);
  } catch (err) {
    console.warn('[WidgetBridge] readPendingCompletions failed:', err);
    return [];
  }
}

export async function clearPendingWidgetCompletions(): Promise<void> {
  if (!NativeBridge) return;
  try {
    await NativeBridge.clearPendingCompletions(SAIR_APP_GROUP_ID);
  } catch (err) {
    console.warn('[WidgetBridge] clearPendingCompletions failed:', err);
  }
}

export async function reloadWidgetTimelines(): Promise<void> {
  if (!NativeBridge) return;
  try {
    await NativeBridge.reloadAllTimelines();
  } catch {}
}
