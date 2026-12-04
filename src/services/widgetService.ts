import type {
  LanguageCode,
  Note,
  Task,
  ThemeMode,
  WidgetConfig,
} from '../types/models';
import {
  DEFAULT_WIDGET_CONFIG,
  buildWidgetSnapshot,
  type WidgetNotePayload,
  type WidgetSnapshotPayload,
  type WidgetTaskPayload,
} from '../utils/widgetSnapshot';
import {
  clearPendingWidgetCompletions,
  pushWidgetSnapshotDetailed,
  readPendingWidgetCompletions,
  type WidgetBridgeSyncResult,
} from '../../modules/sair-widget-bridge/src';

export {
  DEFAULT_WIDGET_CONFIG,
  buildWidgetSnapshot,
  type WidgetNotePayload,
  type WidgetSnapshotPayload,
  type WidgetTaskPayload,
  type WidgetBridgeSyncResult,
};

export interface WidgetSyncResult {
  ok: boolean;
  snapshot: WidgetSnapshotPayload;
  bridgeResult: WidgetBridgeSyncResult;
}

export async function syncWidgetSnapshotDetailed(params: {
  isSignedIn: boolean;
  tasks: Task[];
  notes: Note[];
  language: LanguageCode;
  appTheme: ThemeMode;
  config: WidgetConfig;
}): Promise<WidgetSyncResult> {
  const snapshot = buildWidgetSnapshot(params);
  const serialized = JSON.stringify(snapshot);
  const bridgeResult = await pushWidgetSnapshotDetailed(serialized);
  return {
    ok: bridgeResult.ok,
    snapshot,
    bridgeResult,
  };
}

export async function syncWidgetSnapshot(params: {
  isSignedIn: boolean;
  tasks: Task[];
  notes: Note[];
  language: LanguageCode;
  appTheme: ThemeMode;
  config: WidgetConfig;
}): Promise<boolean> {
  const result = await syncWidgetSnapshotDetailed(params);
  return result.ok;
}

export async function consumePendingWidgetCompletions(): Promise<string[]> {
  const ids = await readPendingWidgetCompletions();
  if (ids.length > 0) {
    await clearPendingWidgetCompletions();
  }
  return ids;
}
