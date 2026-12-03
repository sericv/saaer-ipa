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
  pushWidgetSnapshotToAppGroup,
  readPendingWidgetCompletions,
} from '../../modules/sair-widget-bridge/src';

export {
  DEFAULT_WIDGET_CONFIG,
  buildWidgetSnapshot,
  type WidgetNotePayload,
  type WidgetSnapshotPayload,
  type WidgetTaskPayload,
};

export async function syncWidgetSnapshot(params: {
  isSignedIn: boolean;
  tasks: Task[];
  notes: Note[];
  language: LanguageCode;
  appTheme: ThemeMode;
  config: WidgetConfig;
}): Promise<boolean> {
  const snapshot = buildWidgetSnapshot(params);
  return pushWidgetSnapshotToAppGroup(JSON.stringify(snapshot));
}

export async function consumePendingWidgetCompletions(): Promise<string[]> {
  const ids = await readPendingWidgetCompletions();
  if (ids.length > 0) {
    await clearPendingWidgetCompletions();
  }
  return ids;
}
