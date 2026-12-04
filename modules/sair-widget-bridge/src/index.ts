import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { withTimeout } from '../../../src/utils/asyncTimeout';

export interface WidgetBridgeDetailedNativeResult {
  ok: boolean;
  storage?: string;
  reason?: string;
  message?: string;
}

export interface WidgetBridgeSyncResult {
  ok: boolean;
  reason?:
    | 'not_ios'
    | 'bridge_unavailable'
    | 'app_group_unavailable'
    | 'timeout'
    | 'native_error';
  message?: string;
  storage?: string;
}

interface SairWidgetBridgeNativeModule {
  setSharedSnapshot(appGroupId: string, jsonString: string): Promise<boolean>;
  setSharedSnapshotDetailed?: (
    appGroupId: string,
    jsonString: string
  ) => Promise<WidgetBridgeDetailedNativeResult>;
  readPendingCompletions(appGroupId: string): Promise<string[]>;
  clearPendingCompletions(appGroupId: string): Promise<boolean>;
  reloadAllTimelines(): Promise<boolean>;
}

const NativeBridge =
  Platform.OS === 'ios'
    ? requireOptionalNativeModule<SairWidgetBridgeNativeModule>('SairWidgetBridge')
    : null;

export const SAIR_APP_GROUP_ID = 'group.xyz.saeer.ios.widgets';
const BRIDGE_TIMEOUT_MS = 4000;

export function isWidgetBridgeAvailable(): boolean {
  return Boolean(NativeBridge);
}

export async function pushWidgetSnapshotDetailed(
  jsonString: string
): Promise<WidgetBridgeSyncResult> {
  if (Platform.OS !== 'ios') {
    return {
      ok: false,
      reason: 'not_ios',
      message: 'WidgetKit App Group sync is only available on iOS.',
    };
  }
  if (!NativeBridge) {
    return {
      ok: false,
      reason: 'bridge_unavailable',
      message: 'SairWidgetBridge native module is not available in this runtime.',
    };
  }

  try {
    if (typeof NativeBridge.setSharedSnapshotDetailed === 'function') {
      const detailed = await withTimeout(
        NativeBridge.setSharedSnapshotDetailed(SAIR_APP_GROUP_ID, jsonString),
        BRIDGE_TIMEOUT_MS,
        'SairWidgetBridge.setSharedSnapshotDetailed'
      );
      if (detailed && detailed.ok) {
        return {
          ok: true,
          storage: detailed.storage,
        };
      }
      return {
        ok: false,
        reason:
          detailed?.reason === 'app_group_unavailable'
            ? 'app_group_unavailable'
            : 'native_error',
        message: detailed?.message || 'Could not persist snapshot in App Group container.',
      };
    }

    const ok = await withTimeout(
      NativeBridge.setSharedSnapshot(SAIR_APP_GROUP_ID, jsonString),
      BRIDGE_TIMEOUT_MS,
      'SairWidgetBridge.setSharedSnapshot'
    );
    return ok
      ? { ok: true, storage: 'app_group_defaults' }
      : {
          ok: false,
          reason: 'app_group_unavailable',
          message: `UserDefaults suite unavailable for ${SAIR_APP_GROUP_ID}.`,
        };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    console.warn('[WidgetBridge] setSharedSnapshot failed:', err);
    return {
      ok: false,
      reason: isTimeout ? 'timeout' : 'native_error',
      message: err instanceof Error ? err.message : 'Native bridge error.',
    };
  }
}

export async function pushWidgetSnapshotToAppGroup(jsonString: string): Promise<boolean> {
  const result = await pushWidgetSnapshotDetailed(jsonString);
  return result.ok;
}

export async function readPendingWidgetCompletions(): Promise<string[]> {
  if (!NativeBridge) return [];
  try {
    const ids = await withTimeout(
      NativeBridge.readPendingCompletions(SAIR_APP_GROUP_ID),
      BRIDGE_TIMEOUT_MS,
      'SairWidgetBridge.readPendingCompletions'
    );
    return Array.isArray(ids) ? ids : [];
  } catch (err) {
    console.warn('[WidgetBridge] readPendingCompletions failed:', err);
    return [];
  }
}

export async function clearPendingWidgetCompletions(): Promise<void> {
  if (!NativeBridge) return;
  try {
    await withTimeout(
      NativeBridge.clearPendingCompletions(SAIR_APP_GROUP_ID),
      BRIDGE_TIMEOUT_MS,
      'SairWidgetBridge.clearPendingCompletions'
    );
  } catch (err) {
    console.warn('[WidgetBridge] clearPendingCompletions failed:', err);
  }
}

export async function reloadWidgetTimelines(): Promise<boolean> {
  if (!NativeBridge) return false;
  try {
    return await withTimeout(
      NativeBridge.reloadAllTimelines(),
      BRIDGE_TIMEOUT_MS,
      'SairWidgetBridge.reloadAllTimelines'
    );
  } catch (err) {
    console.warn('[WidgetBridge] reloadAllTimelines failed:', err);
    return false;
  }
}
