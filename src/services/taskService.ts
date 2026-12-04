import { ref, set, update, remove, onValue, get } from 'firebase/database';
import { database } from '../config/firebase';
import { Task, TaskNote } from '../types/models';
import { withTimeout } from '../utils/asyncTimeout';

function mapTasksSnapshot(data: Record<string, Omit<Task, 'id'>> | null): Task[] {
  if (!data || typeof data !== 'object') {
    return [];
  }
  const list: Task[] = Object.keys(data).map((key) => ({
    id: key,
    ...data[key],
  }));
  list.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  return list;
}

export function listenToTasks(
  userId: string,
  callback: (tasks: Task[]) => void,
  errorCallback?: (error: Error) => void
): () => void {
  const tasksRef = ref(database, `users/${userId}/tasks`);
  return onValue(
    tasksRef,
    (snapshot) => {
      callback(mapTasksSnapshot(snapshot.val() as Record<string, Omit<Task, 'id'>> | null));
    },
    (error) => {
      console.error('[TaskService] Error fetching tasks:', error);
      errorCallback?.(error);
    }
  );
}

export async function fetchTasksOnce(userId: string, timeoutMs = 6000): Promise<Task[]> {
  const tasksRef = ref(database, `users/${userId}/tasks`);
  const snapshot = await withTimeout(get(tasksRef), timeoutMs, 'fetchTasksOnce');
  return mapTasksSnapshot(snapshot.val() as Record<string, Omit<Task, 'id'>> | null);
}

export async function createTask(userId: string, taskData: Partial<Task>): Promise<Task> {
  const taskId =
    taskData.id || `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const isCompleted = Boolean(taskData.completed || taskData.status === 'completed');
  const resolvedStatus = isCompleted
    ? 'completed'
    : taskData.status === 'in_progress'
    ? 'in_progress'
    : taskData.status === 'todo'
    ? 'todo'
    : 'pending';

  const resolvedParentId = taskData.parentId || null;
  const resolvedTaskType = resolvedParentId
    ? 'subtask'
    : taskData.taskType === 'parent'
    ? 'parent'
    : 'regular';

  const payload: Task = {
    id: taskId,
    title: taskData.title || '',
    description: taskData.description || taskData.notes || '',
    notes: taskData.notes || taskData.description || '',
    createdAt: taskData.createdAt || now,
    updatedAt: now,
    dueDate: taskData.dueDate || null,
    dueTime: taskData.dueTime || null,
    priority: taskData.priority || 'medium',
    category: taskData.category || 'عام',
    bucket: taskData.bucket || 'today',
    completed: isCompleted,
    status: resolvedStatus,
    completedAt: isCompleted ? taskData.completedAt || now : null,
    sourceNoteId: taskData.sourceNoteId || null,
    sourceNoteTitle: taskData.sourceNoteTitle || null,
    taskType: resolvedTaskType,
    parentId: resolvedParentId,
    order: typeof taskData.order === 'number' ? taskData.order : 0,
    assignee: taskData.assignee || null,
  };

  await set(ref(database, `users/${userId}/tasks/${taskId}`), payload);
  return payload;
}

export async function updateTask(
  userId: string,
  taskId: string,
  updates: Partial<Task>
): Promise<Partial<Task>> {
  const now = new Date().toISOString();
  const payload: Partial<Task> = {
    ...updates,
    updatedAt: now,
  };
  await update(ref(database, `users/${userId}/tasks/${taskId}`), payload);
  return payload;
}

export async function toggleTaskComplete(
  userId: string,
  taskId: string,
  currentlyCompleted: boolean
): Promise<{ completed: boolean; completedAt: string | null }> {
  const now = new Date().toISOString();
  const willBeCompleted = !currentlyCompleted;
  const payload = {
    completed: willBeCompleted,
    status: willBeCompleted ? 'completed' : 'pending',
    completedAt: willBeCompleted ? now : null,
    updatedAt: now,
  };
  await update(ref(database, `users/${userId}/tasks/${taskId}`), payload);
  return { completed: willBeCompleted, completedAt: payload.completedAt };
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  await remove(ref(database, `users/${userId}/tasks/${taskId}`));
}

export async function deleteTaskWithSubtasks(
  userId: string,
  taskId: string,
  subtaskIds: string[] = []
): Promise<void> {
  const tasksRef = ref(database, `users/${userId}/tasks`);
  const multiUpdate: Record<string, null> = { [taskId]: null };
  subtaskIds.forEach((sid) => {
    if (sid) multiUpdate[sid] = null;
  });
  await update(tasksRef, multiUpdate);
}

export async function reorderSubtasks(
  userId: string,
  orderedSubtaskIds: string[] = []
): Promise<void> {
  if (!orderedSubtaskIds.length) return;
  const now = new Date().toISOString();
  const tasksRef = ref(database, `users/${userId}/tasks`);
  const multiUpdate: Record<string, number | string> = {};
  orderedSubtaskIds.forEach((sid, index) => {
    if (sid) {
      multiUpdate[`${sid}/order`] = index;
      multiUpdate[`${sid}/updatedAt`] = now;
    }
  });
  await update(tasksRef, multiUpdate);
}

export function getTaskNotes(task: Task | null | undefined): TaskNote[] {
  if (!task || !task.taskNotes) return [];
  if (Array.isArray(task.taskNotes)) return task.taskNotes;
  return Object.keys(task.taskNotes)
    .map((key) => ({
      ...(task.taskNotes as Record<string, TaskNote>)[key],
      id: key,
    }))
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
}

export async function addTaskNote(
  userId: string,
  taskId: string,
  content: string
): Promise<TaskNote> {
  const noteId = `tnote_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const notePayload: TaskNote = {
    id: noteId,
    content: content.trim(),
    createdAt: now,
    updatedAt: now,
  };
  await set(ref(database, `users/${userId}/tasks/${taskId}/taskNotes/${noteId}`), notePayload);
  await update(ref(database, `users/${userId}/tasks/${taskId}`), { updatedAt: now });
  return notePayload;
}

export async function updateTaskNote(
  userId: string,
  taskId: string,
  noteId: string,
  content: string
): Promise<void> {
  const now = new Date().toISOString();
  await update(ref(database, `users/${userId}/tasks/${taskId}/taskNotes/${noteId}`), {
    content: content.trim(),
    updatedAt: now,
  });
  await update(ref(database, `users/${userId}/tasks/${taskId}`), { updatedAt: now });
}

export async function deleteTaskNote(
  userId: string,
  taskId: string,
  noteId: string
): Promise<void> {
  const now = new Date().toISOString();
  await remove(ref(database, `users/${userId}/tasks/${taskId}/taskNotes/${noteId}`));
  await update(ref(database, `users/${userId}/tasks/${taskId}`), { updatedAt: now });
}
