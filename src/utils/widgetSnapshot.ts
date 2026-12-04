import type {
  LanguageCode,
  Note,
  Task,
  ThemeMode,
  WidgetConfig,
} from '../types/models';
import {
  getParentProgress,
  isParentTask,
  isSubtask,
  isTaskCompleted,
} from './taskHierarchy.ts';
import {
  formatTimeString,
  getTodayIso,
  isOverdueDate,
  isTodayDate,
  parseIsoDate,
} from './dateUtils.ts';
import { getNoteColorMeta } from './noteColors.ts';

export const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
  dataMode: 'today',
  taskScope: 'today',
  showPinnedNote: true,
  privacyMode: false,
  widgetTheme: 'auto',
};

export interface WidgetTaskPayload {
  id: string;
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  dueLabel: string | null;
  priority: string;
  status: string;
  completed: boolean;
  isOverdue: boolean;
  isParent: boolean;
  canCompleteInline: boolean;
  subtasksTotal: number;
  subtasksCompleted: number;
}

export interface WidgetNotePayload {
  id: string;
  title: string;
  snippet: string;
  category: string;
  colorId: string;
}

export interface WidgetSnapshotPayload {
  version: number;
  isSignedIn: boolean;
  language: LanguageCode;
  isRTL: boolean;
  theme: string;
  dataMode: WidgetConfig['dataMode'];
  showPinnedNote: boolean;
  privacyMode: boolean;
  remainingCount: number;
  completedCount: number;
  totalCount: number;
  completionRate: number;
  tasks: WidgetTaskPayload[];
  highPriorityTasks: WidgetTaskPayload[];
  pinnedNote: WidgetNotePayload | null;
  updatedAt: string;
}

function safeString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function safeOptionalString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function safeNonNegInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : 0;
}

function formatWidgetDueLabel(task: Task, lang: LanguageCode): string | null {
  const dueDate = safeOptionalString(task.dueDate);
  if (!dueDate) return null;
  const dueTime = safeOptionalString(task.dueTime);
  if (isTodayDate(dueDate)) {
    const todayWord = lang === 'ar' ? 'اليوم' : 'Today';
    const formattedTime = dueTime ? formatTimeString(dueTime, lang) : '';
    return formattedTime ? `${todayWord} · ${formattedTime}` : todayWord;
  }
  const parsed = parseIsoDate(dueDate);
  if (!parsed) return dueDate;
  try {
    const datePart = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
      month: 'short',
      day: 'numeric',
    }).format(parsed);
    const formattedTime = dueTime ? formatTimeString(dueTime, lang) : '';
    return formattedTime ? `${datePart} · ${formattedTime}` : datePart;
  } catch {
    return dueDate;
  }
}

function toWidgetTask(
  task: Task,
  allTasks: Task[],
  lang: LanguageCode,
  privacyMode: boolean
): WidgetTaskPayload {
  const parent = isParentTask(task);
  const progress = parent ? getParentProgress(allTasks, task.id) : null;
  const completed = isTaskCompleted(task);
  const hasIncompleteSubtasks = Boolean(
    parent && progress?.hasSubtasks && progress.remaining > 0
  );
  const rawTitle = safeString(task.title).trim();
  const dueDate = safeOptionalString(task.dueDate);
  const dueTime = safeOptionalString(task.dueTime);

  return {
    id: safeString(task.id) || `task_${Math.random().toString(36).slice(2, 8)}`,
    title: privacyMode
      ? lang === 'ar'
        ? 'مهمة مجدولة'
        : 'Scheduled task'
      : rawTitle || (lang === 'ar' ? 'مهمة بدون عنوان' : 'Untitled task'),
    dueDate,
    dueTime,
    dueLabel: formatWidgetDueLabel(task, lang),
    priority: safeOptionalString(task.priority) || 'medium',
    status: safeOptionalString(task.status) || (completed ? 'completed' : 'pending'),
    completed: Boolean(completed),
    isOverdue: !completed && isOverdueDate(dueDate),
    isParent: Boolean(parent),
    canCompleteInline: !hasIncompleteSubtasks,
    subtasksTotal: safeNonNegInt(progress?.total),
    subtasksCompleted: safeNonNegInt(progress?.completed),
  };
}

export function buildWidgetSnapshot(params: {
  isSignedIn: boolean;
  tasks: Task[];
  notes: Note[];
  language: LanguageCode;
  appTheme: ThemeMode;
  config: WidgetConfig;
}): WidgetSnapshotPayload {
  const { isSignedIn, language, appTheme } = params;
  const tasks = Array.isArray(params.tasks) ? params.tasks.filter(Boolean) : [];
  const notes = Array.isArray(params.notes) ? params.notes.filter(Boolean) : [];
  const config: WidgetConfig = { ...DEFAULT_WIDGET_CONFIG, ...(params.config || {}) };
  const isRTL = language === 'ar';
  const resolvedTheme =
    config.widgetTheme === 'auto' ? appTheme : config.widgetTheme;

  if (!isSignedIn) {
    return {
      version: 1,
      isSignedIn: false,
      language,
      isRTL,
      theme: resolvedTheme,
      dataMode: config.dataMode,
      showPinnedNote: Boolean(config.showPinnedNote),
      privacyMode: Boolean(config.privacyMode),
      remainingCount: 0,
      completedCount: 0,
      totalCount: 0,
      completionRate: 0,
      tasks: [],
      highPriorityTasks: [],
      pinnedNote: null,
      updatedAt: new Date().toISOString(),
    };
  }

  const todayIso = getTodayIso();
  const topLevel = tasks.filter((t) => !isSubtask(t));
  const pendingTop = topLevel.filter((t) => !isTaskCompleted(t));
  const completedTop = topLevel.filter(isTaskCompleted);

  const todayRelevant = topLevel.filter((t) => {
    const due = safeOptionalString(t.dueDate);
    return t.bucket === 'today' || Boolean(due && due.split('T')[0] <= todayIso);
  });
  const effectivePool = todayRelevant.length > 0 ? todayRelevant : topLevel;
  const poolTotal = effectivePool.length;
  const poolCompleted = effectivePool.filter(isTaskCompleted).length;
  const poolRemaining = Math.max(0, poolTotal - poolCompleted);
  const completionRate =
    poolTotal > 0 ? safeNonNegInt((poolCompleted / poolTotal) * 100) : 0;

  const sortedPending = [...pendingTop].sort((a, b) => {
    const aDue = safeOptionalString(a.dueDate);
    const bDue = safeOptionalString(b.dueDate);
    if (aDue && bDue) return aDue.localeCompare(bDue);
    if (aDue && !bDue) return -1;
    if (!aDue && bDue) return 1;
    return safeString(b.createdAt).localeCompare(safeString(a.createdAt));
  });

  const scopedPending = sortedPending.filter((t) => {
    if (config.taskScope === 'high_priority' || config.dataMode === 'high_priority') {
      return t.priority === 'high';
    }
    if (config.taskScope === 'today' && config.dataMode === 'today') {
      const due = safeOptionalString(t.dueDate);
      return t.bucket === 'today' || !due || due.split('T')[0] <= todayIso;
    }
    return true;
  });

  const displayPool = scopedPending.length > 0 ? scopedPending : sortedPending;

  const widgetTasks = displayPool
    .slice(0, 6)
    .map((t) => toWidgetTask(t, tasks, language, Boolean(config.privacyMode)));

  const highPriorityTasks = sortedPending
    .filter((t) => t.priority === 'high')
    .slice(0, 4)
    .map((t) => toWidgetTask(t, tasks, language, Boolean(config.privacyMode)));

  const pinned = notes
    .filter((n) => !n.deleted && !n.archived && Boolean(n.pinned))
    .sort((a, b) =>
      (safeString(b.updatedAt) || safeString(b.createdAt)).localeCompare(
        safeString(a.updatedAt) || safeString(a.createdAt)
      )
    )[0];

  const fallbackNote =
    pinned ||
    notes
      .filter((n) => !n.deleted && !n.archived)
      .sort((a, b) =>
        (safeString(b.updatedAt) || safeString(b.createdAt)).localeCompare(
          safeString(a.updatedAt) || safeString(a.createdAt)
        )
      )[0];

  const pinnedNote: WidgetNotePayload | null = fallbackNote
    ? {
        id: safeString(fallbackNote.id) || 'note_pinned',
        title:
          safeString(fallbackNote.title).trim() ||
          (language === 'ar' ? 'ملاحظة مثبتة' : 'Pinned Note'),
        snippet: config.privacyMode
          ? ''
          : safeString(fallbackNote.content).replace(/\s+/g, ' ').trim().slice(0, 96),
        category: safeString(fallbackNote.category),
        colorId: getNoteColorMeta(fallbackNote.color).id,
      }
    : null;

  return {
    version: 1,
    isSignedIn: true,
    language,
    isRTL,
    theme: safeOptionalString(resolvedTheme) || 'classic',
    dataMode: config.dataMode,
    showPinnedNote: Boolean(config.showPinnedNote),
    privacyMode: Boolean(config.privacyMode),
    remainingCount: safeNonNegInt(poolRemaining || pendingTop.length),
    completedCount: safeNonNegInt(poolCompleted || completedTop.length),
    totalCount: safeNonNegInt(poolTotal || topLevel.length),
    completionRate,
    tasks: widgetTasks,
    highPriorityTasks,
    pinnedNote,
    updatedAt: new Date().toISOString(),
  };
}
