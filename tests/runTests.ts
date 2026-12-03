import assert from 'node:assert/strict';
import {
  canAddSubtaskTo,
  canManuallyCompleteTask,
  canUserEditTask,
  computeParentAutoStatus,
  computeSeparatedTaskStats,
  getParentProgress,
  getParentTask,
  getSubtasksForParent,
  isParentTask,
  isRegularTask,
  isSubtask,
} from '../src/utils/taskHierarchy.ts';
import {
  DEFAULT_NOTE_COLOR,
  STICKY_NOTE_COLORS,
  getNoteColorMeta,
  normalizeNoteColor,
} from '../src/utils/noteColors.ts';
import {
  getMonthGridDates,
  getWeekDates,
  getWeekdayLabels,
  isOverdueDate,
  toIsoDateString,
} from '../src/utils/dateUtils.ts';
import { THEME_PALETTES } from '../src/theme/tokens.ts';
import ar from '../src/i18n/translations/ar.ts';
import en from '../src/i18n/translations/en.ts';
import {
  DEFAULT_WIDGET_CONFIG,
  buildWidgetSnapshot,
} from '../src/utils/widgetSnapshot.ts';
import type { Note, Task } from '../src/types/models.ts';

function makeTask(partial: Partial<Task> & { id: string; title: string }): Task {
  return {
    description: '',
    notes: '',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    dueDate: null,
    dueTime: null,
    priority: 'medium',
    category: 'عام',
    bucket: 'today',
    completed: false,
    status: 'pending',
    completedAt: null,
    taskType: 'regular',
    parentId: null,
    order: 0,
    ...partial,
  };
}

// 1. Task Hierarchy & 1-level nesting
const regular = makeTask({ id: 'r1', title: 'Regular' });
const parent = makeTask({ id: 'p1', title: 'Parent', taskType: 'parent', status: 'todo' });
const sub1 = makeTask({
  id: 's1',
  title: 'Sub 1',
  taskType: 'subtask',
  parentId: 'p1',
  status: 'completed',
  completed: true,
  order: 1,
});
const sub2 = makeTask({
  id: 's2',
  title: 'Sub 2',
  taskType: 'subtask',
  parentId: 'p1',
  status: 'todo',
  completed: false,
  order: 0,
});
assert.equal(isRegularTask(regular), true);
assert.equal(isParentTask(parent), true);
assert.equal(canAddSubtaskTo(parent), true);
assert.equal(isSubtask(sub1), true);
assert.equal(canAddSubtaskTo(sub1), false);

const all = [regular, parent, sub1, sub2];
assert.deepEqual(
  getSubtasksForParent(all, 'p1').map((s) => s.id),
  ['s2', 's1']
);
assert.equal(getParentTask(all, sub1)?.id, 'p1');

// 2. Progress & Auto-status
const progress = getParentProgress(all, 'p1');
assert.equal(progress.completed, 1);
assert.equal(progress.total, 2);
assert.equal(progress.percentage, 50);

const manualGuard = canManuallyCompleteTask(parent, all);
assert.equal(manualGuard.allowed, false);
assert.equal(manualGuard.reason, 'incomplete_subtasks');

const autoComplete = computeParentAutoStatus(parent, [
  sub1,
  { ...sub2, status: 'completed', completed: true },
]);
assert.equal(autoComplete?.status, 'completed');
assert.equal(autoComplete?.completed, true);

const autoReopen = computeParentAutoStatus(
  { ...parent, status: 'completed', completed: true },
  [sub1, sub2]
);
assert.equal(autoReopen?.status, 'in_progress');
assert.equal(autoReopen?.completed, false);

// 3. Stats separation
const stats = computeSeparatedTaskStats(all);
assert.equal(stats.totalTopLevel, 2);
assert.equal(stats.totalSubtasks, 2);
assert.equal(stats.completedSubtasks, 1);

// 4. Personal task edit permission
assert.equal(canUserEditTask(regular, 'user_1'), true);
assert.equal(canUserEditTask(regular, null), false);

// 5. Note Colors
assert.equal(STICKY_NOTE_COLORS.length, 3);
assert.equal(normalizeNoteColor(null), DEFAULT_NOTE_COLOR);
assert.equal(normalizeNoteColor('#EF4444'), '#F4D0C7');
assert.equal(getNoteColorMeta('#F8F5EF').id, 'ivory');

// 6. Calendar Utilities
const monthGrid = getMonthGridDates(2026, 11, 'saturday');
assert.equal(monthGrid.length, 42);
assert.equal(monthGrid[0].getDay(), 6);
const weekGrid = getWeekDates(new Date(2026, 11, 3), 'sunday');
assert.equal(weekGrid.length, 7);
assert.equal(weekGrid[0].getDay(), 0);
assert.equal(getWeekdayLabels('ar', 'saturday')[0], 'سبت');
assert.equal(getWeekdayLabels('en', 'monday')[0], 'Mon');
assert.equal(toIsoDateString(new Date(2026, 0, 5)), '2026-01-05');
assert.equal(isOverdueDate('2020-01-01'), true);

// 7. Three Themes
assert.ok(THEME_PALETTES.classic && THEME_PALETTES.light && THEME_PALETTES.dark);
assert.equal(THEME_PALETTES.dark.isDark, true);
assert.equal(THEME_PALETTES.classic.isDark, false);

// 8. Bilingual Translation Parity (recursive key check)
function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

const arKeys = new Set(collectKeys(ar));
const enKeys = new Set(collectKeys(en));
for (const k of arKeys) {
  assert.ok(enKeys.has(k), `Missing English key: ${k}`);
}
for (const k of enKeys) {
  assert.ok(arKeys.has(k), `Missing Arabic key: ${k}`);
}

// 9. Widget Snapshot Builder & Privacy Mode
const sampleNote: Note = {
  id: 'n1',
  title: 'Private Note',
  content: 'Sensitive content here',
  category: 'عام',
  type: 'text',
  pinned: true,
  color: '#FFF0B8',
  createdAt: '2026-12-03T10:00:00.000Z',
  updatedAt: '2026-12-03T10:00:00.000Z',
};

const signedOutSnap = buildWidgetSnapshot({
  isSignedIn: false,
  tasks: all,
  notes: [sampleNote],
  language: 'ar',
  appTheme: 'classic',
  config: DEFAULT_WIDGET_CONFIG,
});
assert.equal(signedOutSnap.isSignedIn, false);
assert.equal(signedOutSnap.tasks.length, 0);
assert.equal(signedOutSnap.pinnedNote, null);

const signedInSnap = buildWidgetSnapshot({
  isSignedIn: true,
  tasks: all,
  notes: [sampleNote],
  language: 'ar',
  appTheme: 'classic',
  config: DEFAULT_WIDGET_CONFIG,
});
assert.equal(signedInSnap.isSignedIn, true);
assert.equal(signedInSnap.isRTL, true);
const parentInWidget = signedInSnap.tasks.find((t) => t.id === 'p1');
assert.equal(parentInWidget?.canCompleteInline, false);
assert.equal(signedInSnap.pinnedNote?.snippet, 'Sensitive content here');

const privateSnap = buildWidgetSnapshot({
  isSignedIn: true,
  tasks: all,
  notes: [sampleNote],
  language: 'en',
  appTheme: 'dark',
  config: { ...DEFAULT_WIDGET_CONFIG, privacyMode: true, widgetTheme: 'auto' },
});
assert.equal(privateSnap.theme, 'dark');
assert.equal(privateSnap.pinnedNote?.snippet, '');
assert.equal(privateSnap.tasks[0]?.title, 'Scheduled task');

console.log(`ALL SAIR-iOS TESTS PASSED (${arKeys.size} i18n keys verified)`);
