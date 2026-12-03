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

function formatWidgetDueLabel(task: Task, lang: LanguageCode): string | null {
  if (!task.dueDate) return null;
  if (isTodayDate(task.dueDate)) {
    const todayWord = lang === 'ar' ? 'اليوم' : 'Today';
    return task.dueTime ? `${todayWord} · ${formatTimeString(task.dueTime, lang)}` : todayWord;
  }
  const parsed = parseIsoDate(task.dueDate);
  if (!parsed) return task.dueDate;
  try {
    const datePart = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
      month: 'short',
      day: 'numeric',
    }).format(parsed);
    return task.dueTime
      ? `${datePart} · ${formatTimeString(task.dueTime, lang)}`
      : datePart;
  } catch {
    return task.dueDate;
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

  return {
    id: task.id,
    title: privacyMode
      ? lang === 'ar'
        ? 'مهمة مجدولة'
        : 'Scheduled task'
      : task.title,
    dueDate: task.dueDate,
    dueTime: task.dueTime,
    dueLabel: formatWidgetDueLabel(task, lang),
    priority: task.priority || 'medium',
    status: task.status || 'pending',
    completed,
    isOverdue: !completed && isOverdueDate(task.dueDate),
    isParent: parent,
    canCompleteInline: !hasIncompleteSubtasks,
    subtasksTotal: progress?.total ?? 0,
    subtasksCompleted: progress?.completed ?? 0,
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
  const { isSignedIn, tasks, notes, language, appTheme, config } = params;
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
      showPinnedNote: config.showPinnedNote,
      privacyMode: config.privacyMode,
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

  const todayRelevant = topLevel.filter(
    (t) => t.bucket === 'today' || (t.dueDate && t.dueDate.split('T')[0] <= todayIso)
  );
  const effectivePool = todayRelevant.length > 0 ? todayRelevant : topLevel;
  const poolTotal = effectivePool.length;
  const poolCompleted = effectivePool.filter(isTaskCompleted).length;
  const poolRemaining = Math.max(0, poolTotal - poolCompleted);
  const completionRate =
    poolTotal > 0 ? Math.round((poolCompleted / poolTotal) * 100) : 0;

  const sortedPending = [...pendingTop].sort((a, b) => {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });

  const scopedPending = sortedPending.filter((t) => {
    if (config.taskScope === 'high_priority' || config.dataMode === 'high_priority') {
      return t.priority === 'high';
    }
    if (config.taskScope === 'today' && config.dataMode === 'today') {
      return (
        t.bucket === 'today' ||
        !t.dueDate ||
        t.dueDate.split('T')[0] <= todayIso
      );
    }
    return true;
  });

  const displayPool = scopedPending.length > 0 ? scopedPending : sortedPending;

  const widgetTasks = displayPool
    .slice(0, 6)
    .map((t) => toWidgetTask(t, tasks, language, config.privacyMode));

  const highPriorityTasks = sortedPending
    .filter((t) => t.priority === 'high')
    .slice(0, 4)
    .map((t) => toWidgetTask(t, tasks, language, config.privacyMode));

  const pinned = notes
    .filter((n) => !n.deleted && !n.archived && n.pinned)
    .sort((a, b) =>
      (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
    )[0];

  const fallbackNote =
    pinned ||
    notes
      .filter((n) => !n.deleted && !n.archived)
      .sort((a, b) =>
        (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
      )[0];

  const pinnedNote: WidgetNotePayload | null = fallbackNote
    ? {
        id: fallbackNote.id,
        title:
          fallbackNote.title?.trim() ||
          (language === 'ar' ? 'ملاحظة مثبتة' : 'Pinned Note'),
        snippet: config.privacyMode
          ? ''
          : (fallbackNote.content || '').replace(/\s+/g, ' ').trim().slice(0, 96),
        category: fallbackNote.category || '',
        colorId: getNoteColorMeta(fallbackNote.color).id,
      }
    : null;

  return {
    version: 1,
    isSignedIn: true,
    language,
    isRTL,
    theme: resolvedTheme,
    dataMode: config.dataMode,
    showPinnedNote: config.showPinnedNote,
    privacyMode: config.privacyMode,
    remainingCount: poolRemaining || pendingTop.length,
    completedCount: poolCompleted || completedTop.length,
    totalCount: poolTotal || topLevel.length,
    completionRate,
    tasks: widgetTasks,
    highPriorityTasks,
    pinnedNote,
    updatedAt: new Date().toISOString(),
  };
}
