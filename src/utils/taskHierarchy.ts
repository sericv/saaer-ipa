import type { Task, TaskStatus } from '../types/models';

export function isSubtask(task: Task | null | undefined): boolean {
  if (!task) return false;
  return Boolean(task.parentId) || task.taskType === 'subtask';
}

export function isParentTask(task: Task | null | undefined): boolean {
  if (!task) return false;
  return !isSubtask(task) && task.taskType === 'parent';
}

export function isRegularTask(task: Task | null | undefined): boolean {
  if (!task) return false;
  return !isParentTask(task) && !isSubtask(task);
}

export function isTaskCompleted(task: Task | null | undefined): boolean {
  if (!task) return false;
  return Boolean(task.completed || task.status === 'completed');
}

export function canAddSubtaskTo(task: Task | null | undefined): boolean {
  if (!task) return false;
  return isParentTask(task) && !isSubtask(task);
}

export function normalizeTaskStatus(task: Task): 'pending' | 'in_progress' | 'completed' {
  if (isTaskCompleted(task)) return 'completed';
  if (task.status === 'in_progress') return 'in_progress';
  return 'pending';
}

export function getSubtasksForParent(tasks: Task[], parentId: string | null | undefined): Task[] {
  if (!Array.isArray(tasks) || !parentId) return [];
  return tasks
    .filter((t) => t && t.parentId === parentId)
    .sort((a, b) => {
      const orderA = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    });
}

export function getParentTask(tasks: Task[], subtask: Task | null | undefined): Task | null {
  if (!Array.isArray(tasks) || !subtask || !subtask.parentId) return null;
  return tasks.find((t) => t.id === subtask.parentId) || null;
}

export interface ParentProgress {
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
  hasSubtasks: boolean;
}

export function getParentProgress(tasks: Task[], parentId: string): ParentProgress {
  const subtasks = getSubtasksForParent(tasks, parentId);
  const total = subtasks.length;
  if (total === 0) {
    return {
      total: 0,
      completed: 0,
      remaining: 0,
      percentage: 0,
      hasSubtasks: false,
    };
  }
  const completed = subtasks.filter(isTaskCompleted).length;
  const remaining = total - completed;
  const percentage = Math.round((completed / total) * 100);
  return {
    total,
    completed,
    remaining,
    percentage,
    hasSubtasks: true,
  };
}

export interface ManualCompleteCheck {
  allowed: boolean;
  reason?: 'not_found' | 'incomplete_subtasks';
  remaining?: number;
  total?: number;
}

export function canManuallyCompleteTask(task: Task | null | undefined, tasks: Task[]): ManualCompleteCheck {
  if (!task) return { allowed: false, reason: 'not_found' };
  if (isParentTask(task)) {
    const progress = getParentProgress(tasks, task.id);
    if (progress.hasSubtasks && progress.remaining > 0) {
      return {
        allowed: false,
        reason: 'incomplete_subtasks',
        remaining: progress.remaining,
        total: progress.total,
      };
    }
  }
  return { allowed: true };
}

export interface ParentAutoStatusUpdate {
  status: TaskStatus;
  completed: boolean;
  completedAt: string | null;
}

export function computeParentAutoStatus(
  parentTask: Task | null | undefined,
  subtasks: Task[],
  nowIso: string = new Date().toISOString()
): ParentAutoStatusUpdate | null {
  if (!parentTask || !Array.isArray(subtasks) || subtasks.length === 0) {
    return null;
  }

  const total = subtasks.length;
  const completedCount = subtasks.filter(isTaskCompleted).length;
  const hasAnyInProgress = subtasks.some((s) => s.status === 'in_progress');
  const parentWasCompleted = isTaskCompleted(parentTask);

  if (completedCount === total) {
    if (parentWasCompleted && parentTask.status === 'completed') return null;
    return {
      status: 'completed',
      completed: true,
      completedAt: parentTask.completedAt || nowIso,
    };
  }

  if (parentWasCompleted) {
    return {
      status: 'in_progress',
      completed: false,
      completedAt: null,
    };
  }

  if ((completedCount > 0 || hasAnyInProgress) && parentTask.status !== 'in_progress') {
    return {
      status: 'in_progress',
      completed: false,
      completedAt: null,
    };
  }

  if (completedCount === 0 && !hasAnyInProgress && parentTask.completed) {
    return {
      status: 'todo',
      completed: false,
      completedAt: null,
    };
  }

  return null;
}

export function canUserEditTask(
  task: Task | null | undefined,
  currentUserId: string | null | undefined
): boolean {
  if (!task || !currentUserId) return false;
  return true;
}

export interface SeparatedTaskStats {
  totalTopLevel: number;
  completedTopLevel: number;
  pendingTopLevel: number;
  totalParents: number;
  completedParents: number;
  totalRegular: number;
  totalSubtasks: number;
  completedSubtasks: number;
  pendingSubtasks: number;
  completionRate: number;
}

export function computeSeparatedTaskStats(tasks: Task[]): SeparatedTaskStats {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const topLevel = safeTasks.filter((t) => !isSubtask(t));
  const parents = topLevel.filter(isParentTask);
  const regular = topLevel.filter(isRegularTask);
  const subtasks = safeTasks.filter(isSubtask);

  const completedTopLevel = topLevel.filter(isTaskCompleted).length;
  const pendingTopLevel = topLevel.length - completedTopLevel;

  const completedParents = parents.filter(isTaskCompleted).length;
  const completedSubtasks = subtasks.filter(isTaskCompleted).length;
  const pendingSubtasks = subtasks.length - completedSubtasks;
  const completionRate =
    topLevel.length > 0 ? Math.round((completedTopLevel / topLevel.length) * 100) : 0;

  return {
    totalTopLevel: topLevel.length,
    completedTopLevel,
    pendingTopLevel,
    totalParents: parents.length,
    completedParents,
    totalRegular: regular.length,
    totalSubtasks: subtasks.length,
    completedSubtasks,
    pendingSubtasks,
    completionRate,
  };
}
