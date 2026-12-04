import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { User } from 'firebase/auth';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import {
  ActivityItem,
  AppNotification,
  Note,
  Reminder,
  SubtaskDraft,
  Task,
  TaskPriority,
  TaskStatus,
  UserPreferences,
  UserProfile,
  WeekStartDay,
  WidgetConfig,
} from '../types/models';
import {
  CACHE_KEYS,
  getCachedJson,
  setCachedJson,
  setSecureItem,
  deleteSecureItem,
} from '../services/storageService';
import { listenToConnectionState } from '../services/connectionService';
import {
  subscribeToAuth,
  syncUserProfile,
  logoutUser,
  updateUserProfileData,
  updateUserPreferences,
  changeUserPassword,
  deleteUserAccount,
} from '../services/authService';
import {
  listenToTasks,
  fetchTasksOnce,
  createTask as fbCreateTask,
  updateTask as fbUpdateTask,
  deleteTask as fbDeleteTask,
  deleteTaskWithSubtasks as fbDeleteTaskWithSubtasks,
  toggleTaskComplete as fbToggleTaskComplete,
  reorderSubtasks as fbReorderSubtasks,
  addTaskNote as fbAddTaskNote,
  updateTaskNote as fbUpdateTaskNote,
  deleteTaskNote as fbDeleteTaskNote,
} from '../services/taskService';
import {
  listenToNotes,
  fetchNotesOnce,
  createNote as fbCreateNote,
  updateNote as fbUpdateNote,
  deleteNote as fbDeleteNote,
  togglePinNote as fbTogglePinNote,
  toggleArchiveNote as fbToggleArchiveNote,
} from '../services/noteService';
import { listenToActivity, logActivity as fbLogActivity } from '../services/activityService';
import {
  listenToReminders,
  listenToNotifications,
  createReminder as fbCreateReminder,
  cancelReminder as fbCancelReminder,
  deleteReminder as fbDeleteReminder,
  getScheduledRemindersForTarget,
  markNotificationAsRead as fbMarkNotificationRead,
  markAllNotificationsAsRead as fbMarkAllNotificationsRead,
  deleteNotification as fbDeleteNotification,
  clearAllNotifications as fbClearAllNotifications,
} from '../services/reminderService';
import {
  cancelLocalNotification,
  configureNotificationHandler,
  getNativeNotificationPermission,
  NotificationPermissionState,
  requestNativeNotificationPermission,
  scheduleLocalNotification,
  scheduleTestLocalNotification,
} from '../services/notificationService';
import {
  canManuallyCompleteTask,
  canUserEditTask,
  computeParentAutoStatus,
  computeSeparatedTaskStats,
  getSubtasksForParent,
  isParentTask,
  isSubtask,
  isTaskCompleted,
  SeparatedTaskStats,
} from '../utils/taskHierarchy';
import { normalizeNoteColor } from '../utils/noteColors';
import { combineDateAndTime } from '../utils/dateUtils';
import {
  DEFAULT_WIDGET_CONFIG,
  consumePendingWidgetCompletions,
  syncWidgetSnapshot,
  syncWidgetSnapshotDetailed,
  type WidgetBridgeSyncResult,
} from '../services/widgetService';

export interface WidgetSyncOutcome {
  ok: boolean;
  source: 'firebase' | 'cache' | 'signed_out';
  tasksCount: number;
  hasPinnedNote: boolean;
  updatedAt: string;
  reason?: WidgetBridgeSyncResult['reason'] | 'not_signed_in';
  errorMessage?: string;
}

interface ToastState {
  message: string;
  type: 'info' | 'success' | 'error';
}

interface SairContextValue {
  currentUser: User | null;
  userId: string | null;
  userProfile: UserProfile | null;
  authLoading: boolean;
  isLoading: boolean;
  isOnline: boolean;
  tasks: Task[];
  notes: Note[];
  activity: ActivityItem[];
  reminders: Reminder[];
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  stats: SeparatedTaskStats;
  preferences: UserPreferences;
  widgetConfig: WidgetConfig;
  notificationPermission: NotificationPermissionState;
  toast: ToastState | null;
  showToast: (message: string, type?: ToastState['type']) => void;
  triggerHaptic: (kind?: 'light' | 'medium' | 'success' | 'warning') => void;
  updatePreferences: (next: Partial<UserPreferences>) => Promise<void>;
  updateWidgetConfig: (next: Partial<WidgetConfig>) => Promise<void>;
  syncWidgetsNow: (options?: {
    configOverride?: WidgetConfig;
    forceFetch?: boolean;
  }) => Promise<WidgetSyncOutcome>;
  handleSignOut: () => Promise<void>;
  handleUpdateProfile: (displayName?: string, photoURL?: string | null) => Promise<UserProfile | null>;
  handleChangePassword: (newPassword: string) => Promise<void>;
  handleDeleteAccount: () => Promise<void>;
  addTask: (
    data: Partial<Task> & { initialSubtasks?: SubtaskDraft[]; autoScheduleReminder?: boolean }
  ) => Promise<Task | null>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<{ blocked: boolean; reason?: string }>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskComplete: (id: string) => Promise<{ blocked: boolean; completed?: boolean }>;
  reorderSubtasks: (parentId: string, orderedIds: string[]) => Promise<void>;
  addTaskNote: (taskId: string, content: string) => Promise<void>;
  updateTaskNote: (taskId: string, noteId: string, content: string) => Promise<void>;
  deleteTaskNote: (taskId: string, noteId: string) => Promise<void>;
  addNote: (data: Partial<Note>) => Promise<Note | null>;
  updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  togglePinNote: (id: string) => Promise<void>;
  toggleArchiveNote: (id: string) => Promise<void>;
  convertNoteToTask: (note: Note, options?: { title?: string; completed?: boolean }) => Promise<Task | null>;
  scheduleReminder: (input: {
    targetType: 'task' | 'note';
    targetId: string | null;
    title: string;
    body?: string;
    dueAt: string;
    preset?: Reminder['preset'];
  }) => Promise<Reminder | null>;
  cancelReminder: (reminderId: string) => Promise<void>;
  deleteReminder: (reminderId: string) => Promise<void>;
  enableNotifications: () => Promise<NotificationPermissionState>;
  sendTestNotification: () => Promise<void>;
  refreshNotificationPermission: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotificationItem: (id: string) => Promise<void>;
  clearAllNotificationsItems: () => Promise<void>;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  weekStart: 'saturday',
  defaultPriority: 'medium',
  hapticsEnabled: true,
  showDailyQuote: true,
  reminderLeadMinutes: 15,
  notificationsEnabled: true,
};

const SairContext = createContext<SairContextValue | null>(null);

export function SairProvider({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);

  const [tasks, setTasks] = useState<Task[]>([]);
  const tasksRef = useRef<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const notesRef = useRef<Note[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [widgetConfig, setWidgetConfig] = useState<WidgetConfig>(DEFAULT_WIDGET_CONFIG);
  const widgetConfigRef = useRef<WidgetConfig>(DEFAULT_WIDGET_CONFIG);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>('undetermined');
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightOpsRef = useRef<Set<string>>(new Set());

  const userId = currentUser?.uid ?? null;

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    widgetConfigRef.current = widgetConfig;
  }, [widgetConfig]);

  useEffect(() => {
    configureNotificationHandler();
    getNativeNotificationPermission().then(setNotificationPermission).catch(() => {});
    getCachedJson<UserPreferences>(CACHE_KEYS.preferences).then((cached) => {
      if (cached) setPreferences((prev) => ({ ...prev, ...cached }));
    });
    getCachedJson<WidgetConfig>(CACHE_KEYS.widgetConfig).then((cached) => {
      if (cached) {
        setWidgetConfig((prev) => {
          const merged = { ...prev, ...cached };
          widgetConfigRef.current = merged;
          return merged;
        });
      }
    });
  }, []);

  const showToast = useCallback((message: string, type: ToastState['type'] = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  const triggerHaptic = useCallback(
    (kind: 'light' | 'medium' | 'success' | 'warning' = 'light') => {
      if (preferences.hapticsEnabled === false) return;
      try {
        if (kind === 'success') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (kind === 'warning') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } else if (kind === 'medium') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      } catch {}
    },
    [preferences.hapticsEnabled]
  );

  // Firebase connection state
  useEffect(() => {
    const unsub = listenToConnectionState((online) => {
      setIsOnline(online);
    });
    return () => unsub();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = subscribeToAuth(async (user) => {
      if (user) {
        setCurrentUser(user);
        setSecureItem(CACHE_KEYS.lastUid, user.uid);

        const [cachedTasks, cachedNotes, cachedActivity] = await Promise.all([
          getCachedJson<Task[]>(CACHE_KEYS.tasks(user.uid)),
          getCachedJson<Note[]>(CACHE_KEYS.notes(user.uid)),
          getCachedJson<ActivityItem[]>(CACHE_KEYS.activity(user.uid)),
        ]);

        if (cachedTasks) {
          tasksRef.current = cachedTasks;
          setTasks(cachedTasks);
        }
        if (cachedNotes) {
          notesRef.current = cachedNotes;
          setNotes(cachedNotes);
        }
        if (cachedActivity) setActivity(cachedActivity);

        try {
          const profile = await syncUserProfile(user);
          setUserProfile(profile);
          if (profile?.preferences) {
            setPreferences((prev) => {
              const merged = { ...prev, ...profile.preferences };
              setCachedJson(CACHE_KEYS.preferences, merged);
              return merged;
            });
            if (profile.preferences.theme && profile.preferences.theme !== theme) {
              setTheme(profile.preferences.theme);
            }
            if (profile.preferences.language && profile.preferences.language !== language) {
              setLanguage(profile.preferences.language);
            }
          }
        } catch (err) {
          console.warn('[SairContext] Profile sync warning:', err);
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        tasksRef.current = [];
        notesRef.current = [];
        setTasks([]);
        setNotes([]);
        setActivity([]);
        setReminders([]);
        setNotifications([]);
        setIsLoading(false);
        deleteSecureItem(CACHE_KEYS.lastUid);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Real-time listeners for signed-in user
  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    const hasWarmCache = tasksRef.current.length > 0 || notesRef.current.length > 0;
    setIsLoading(!hasWarmCache);
    let tasksLoaded = false;
    let notesLoaded = false;
    let cancelled = false;

    const finishIfReady = () => {
      if (!cancelled && tasksLoaded && notesLoaded) {
        setIsLoading(false);
      }
    };

    // Never leave the app on an infinite loading spinner if Firebase RTDB is slow/offline
    const loadingFallbackTimer = setTimeout(() => {
      if (!cancelled) {
        setIsLoading(false);
      }
    }, 5000);

    const unsubTasks = listenToTasks(
      userId,
      (fetched) => {
        if (cancelled) return;
        tasksRef.current = fetched;
        setTasks(fetched);
        setCachedJson(CACHE_KEYS.tasks(userId), fetched);
        tasksLoaded = true;
        finishIfReady();
      },
      () => {
        tasksLoaded = true;
        finishIfReady();
      }
    );

    const unsubNotes = listenToNotes(
      userId,
      (fetched) => {
        if (cancelled) return;
        notesRef.current = fetched;
        setNotes(fetched);
        setCachedJson(CACHE_KEYS.notes(userId), fetched);
        notesLoaded = true;
        finishIfReady();
      },
      () => {
        notesLoaded = true;
        finishIfReady();
      }
    );

    const unsubActivity = listenToActivity(userId, (fetched) => {
      if (!cancelled) {
        setActivity(fetched);
        setCachedJson(CACHE_KEYS.activity(userId), fetched);
      }
    });

    const unsubReminders = listenToReminders(userId, (fetched) => {
      if (!cancelled) {
        setReminders(fetched);
        setCachedJson(CACHE_KEYS.reminders(userId), fetched);
      }
    });

    const unsubNotifs = listenToNotifications(userId, (fetched) => {
      if (!cancelled) {
        setNotifications(fetched);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(loadingFallbackTimer);
      unsubTasks();
      unsubNotes();
      unsubActivity();
      unsubReminders();
      unsubNotifs();
    };
  }, [userId]);

  const updatePreferences = useCallback(
    async (next: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const merged = { ...prev, ...next };
        setCachedJson(CACHE_KEYS.preferences, merged);
        return merged;
      });
      if (next.theme) setTheme(next.theme);
      if (next.language) setLanguage(next.language);
      if (currentUser) {
        await updateUserPreferences(next);
      }
    },
    [currentUser, setTheme, setLanguage]
  );

  const updateWidgetConfig = useCallback(async (next: Partial<WidgetConfig>) => {
    const merged = { ...widgetConfigRef.current, ...next };
    widgetConfigRef.current = merged;
    setWidgetConfig(merged);
    await setCachedJson(CACHE_KEYS.widgetConfig, merged);
  }, []);

  const syncWidgetsNow = useCallback(
    async (options?: {
      configOverride?: WidgetConfig;
      forceFetch?: boolean;
    }): Promise<WidgetSyncOutcome> => {
      const effectiveConfig = options?.configOverride || widgetConfigRef.current;

      if (!userId) {
        const res = await syncWidgetSnapshotDetailed({
          isSignedIn: false,
          tasks: [],
          notes: [],
          language,
          appTheme: theme,
          config: effectiveConfig,
        });
        return {
          ok: false,
          source: 'signed_out',
          tasksCount: 0,
          hasPinnedNote: false,
          updatedAt: res.snapshot.updatedAt,
          reason: 'not_signed_in',
          errorMessage: res.bridgeResult.message,
        };
      }

      let effectiveTasks = tasksRef.current;
      let effectiveNotes = notesRef.current;
      let source: 'firebase' | 'cache' = 'cache';

      if (options?.forceFetch !== false) {
        try {
          const [freshTasks, freshNotes] = await Promise.all([
            fetchTasksOnce(userId, 5000),
            fetchNotesOnce(userId, 5000),
          ]);
          effectiveTasks = freshTasks;
          effectiveNotes = freshNotes;
          tasksRef.current = freshTasks;
          notesRef.current = freshNotes;
          setTasks(freshTasks);
          setNotes(freshNotes);
          setCachedJson(CACHE_KEYS.tasks(userId), freshTasks).catch(() => null);
          setCachedJson(CACHE_KEYS.notes(userId), freshNotes).catch(() => null);
          source = 'firebase';
        } catch (err) {
          console.warn('[SairContext] Firebase widget fetch fallback to cache:', err);
          if (effectiveTasks.length === 0) {
            const cachedT = await getCachedJson<Task[]>(CACHE_KEYS.tasks(userId));
            if (cachedT) {
              effectiveTasks = cachedT;
              tasksRef.current = cachedT;
            }
          }
          if (effectiveNotes.length === 0) {
            const cachedN = await getCachedJson<Note[]>(CACHE_KEYS.notes(userId));
            if (cachedN) {
              effectiveNotes = cachedN;
              notesRef.current = cachedN;
            }
          }
        }
      }

      const result = await syncWidgetSnapshotDetailed({
        isSignedIn: true,
        tasks: effectiveTasks,
        notes: effectiveNotes,
        language,
        appTheme: theme,
        config: effectiveConfig,
      });

      return {
        ok: result.ok,
        source,
        tasksCount: result.snapshot.tasks.length,
        hasPinnedNote: Boolean(result.snapshot.pinnedNote),
        updatedAt: result.snapshot.updatedAt,
        reason: result.bridgeResult.reason,
        errorMessage: result.bridgeResult.message,
      };
    },
    [userId, language, theme]
  );

  // Debounced background sync to keep App Group Widget snapshot up to date without flooding native XPC
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      syncWidgetSnapshot({
        isSignedIn: Boolean(userId),
        tasks,
        notes,
        language,
        appTheme: theme,
        config: widgetConfig,
      }).catch((err) => {
        console.warn('[SairContext] Auto widget sync warning:', err);
      });
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [authLoading, userId, tasks, notes, language, theme, widgetConfig]);

  // Reconcile any tasks completed directly from iOS Widget when returning to the app
  useEffect(() => {
    if (!userId) return;

    const reconcileWidgetCompletions = async () => {
      const pendingIds = await consumePendingWidgetCompletions();
      if (!pendingIds.length) return;
      for (const taskId of pendingIds) {
        const existing = tasksRef.current.find((t) => t.id === taskId);
        if (existing && !isTaskCompleted(existing)) {
          await toggleTaskComplete(taskId).catch(() => null);
        }
      }
    };

    reconcileWidgetCompletions().catch(() => null);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        reconcileWidgetCompletions().catch(() => null);
      }
    });
    return () => sub.remove();
  }, [userId]);

  const handleSignOut = useCallback(async () => {
    await logoutUser();
  }, []);

  const handleUpdateProfile = useCallback(
    async (displayName?: string, photoURL?: string | null) => {
      const updated = await updateUserProfileData(displayName, photoURL);
      if (updated) setUserProfile(updated);
      return updated;
    },
    []
  );

  const handleChangePassword = useCallback(async (newPassword: string) => {
    await changeUserPassword(newPassword);
  }, []);

  const handleDeleteAccount = useCallback(async () => {
    await deleteUserAccount();
  }, []);

  const cancelTargetReminders = useCallback(
    async (targetId: string) => {
      if (!userId) return;
      const scheduled = await getScheduledRemindersForTarget(userId, targetId);
      await Promise.all(
        scheduled.map(async (rem) => {
          if (rem.localNotificationId) {
            await cancelLocalNotification(rem.localNotificationId);
          }
          await fbCancelReminder(userId, rem.id);
        })
      );
    },
    [userId]
  );

  const scheduleReminder = useCallback(
    async (input: {
      targetType: 'task' | 'note';
      targetId: string | null;
      title: string;
      body?: string;
      dueAt: string;
      preset?: Reminder['preset'];
    }) => {
      if (!userId) return null;
      const dueDate = new Date(input.dueAt);
      if (Number.isNaN(dueDate.getTime()) || dueDate.getTime() <= Date.now()) {
        return null;
      }

      let perm = await getNativeNotificationPermission();
      if (perm === 'undetermined') {
        perm = await requestNativeNotificationPermission(userId);
        setNotificationPermission(perm);
      }

      const localNotificationId =
        perm === 'granted'
          ? await scheduleLocalNotification({
              title: input.title,
              body: input.body || t('notifications.title'),
              date: dueDate,
              data: {
                targetType: input.targetType,
                targetId: input.targetId,
              },
            })
          : null;

      return fbCreateReminder(userId, {
        ...input,
        localNotificationId,
      });
    },
    [userId, t]
  );

  const reconcileParentStatus = useCallback(
    async (parentId: string, nextTasksList: Task[]) => {
      if (!userId || !parentId) return;
      const parentTask = nextTasksList.find((item) => item.id === parentId);
      if (!parentTask || !isParentTask(parentTask)) return;

      const subtasks = getSubtasksForParent(nextTasksList, parentId);
      const now = new Date().toISOString();
      const autoUpdate = computeParentAutoStatus(parentTask, subtasks, now);
      if (!autoUpdate) return;

      if (autoUpdate.completed) {
        triggerHaptic('success');
      }

      const updatedList = nextTasksList.map((item) =>
        item.id === parentId ? { ...item, ...autoUpdate, updatedAt: now } : item
      );
      tasksRef.current = updatedList;
      setTasks(updatedList);
      setCachedJson(CACHE_KEYS.tasks(userId), updatedList);

      try {
        await fbUpdateTask(userId, parentId, autoUpdate);
      } catch (err) {
        console.warn('[SairContext] Parent auto-status sync warning:', err);
      }
    },
    [userId, triggerHaptic]
  );

  const addTask = useCallback(
    async (
      taskData: Partial<Task> & { initialSubtasks?: SubtaskDraft[]; autoScheduleReminder?: boolean }
    ): Promise<Task | null> => {
      if (!userId) return null;
      const opKey = `addTask_${taskData.title}_${Date.now() >> 9}`;
      if (inFlightOpsRef.current.has(opKey)) return null;
      inFlightOpsRef.current.add(opKey);

      try {
        const currentTasks = tasksRef.current;
        const resolvedParentId = taskData.parentId || null;

        if (resolvedParentId) {
          const parentTask = currentTasks.find((t) => t.id === resolvedParentId);
          if (parentTask && isSubtask(parentTask)) {
            showToast(t('tasks.subtasks.noNestedSubtasks'), 'error');
            return null;
          }
          if (parentTask && !canUserEditTask(parentTask, userId)) {
            showToast(t('tasks.subtasks.noPermission'), 'error');
            return null;
          }
        }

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

        const resolvedTaskType = resolvedParentId
          ? 'subtask'
          : taskData.taskType === 'parent'
          ? 'parent'
          : 'regular';

        const siblingCount = resolvedParentId
          ? getSubtasksForParent(currentTasks, resolvedParentId).length
          : 0;

        const newTask: Task = {
          id: taskId,
          title: (taskData.title || '').trim(),
          description: (taskData.description || taskData.notes || '').trim(),
          notes: (taskData.notes || taskData.description || '').trim(),
          createdAt: taskData.createdAt || now,
          updatedAt: now,
          dueDate: taskData.dueDate || null,
          dueTime: taskData.dueTime || null,
          priority: taskData.priority || (preferences.defaultPriority as TaskPriority) || 'medium',
          category: taskData.category || (language === 'ar' ? 'عام' : 'General'),
          bucket: taskData.bucket || (taskData.dueDate ? 'today' : 'someday'),
          completed: isCompleted,
          status: resolvedStatus,
          completedAt: isCompleted ? taskData.completedAt || now : null,
          sourceNoteId: taskData.sourceNoteId || null,
          sourceNoteTitle: taskData.sourceNoteTitle || null,
          taskType: resolvedTaskType,
          parentId: resolvedParentId,
          order: typeof taskData.order === 'number' ? taskData.order : siblingCount,
          assignee: taskData.assignee || null,
        };

        const initialSubtasks: Task[] =
          resolvedTaskType === 'parent' && Array.isArray(taskData.initialSubtasks)
            ? taskData.initialSubtasks
                .filter((s) => s && s.title && s.title.trim())
                .map((s, idx) => ({
                  id: `task_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
                  title: s.title.trim(),
                  description: (s.description || '').trim(),
                  notes: (s.description || '').trim(),
                  createdAt: now,
                  updatedAt: now,
                  dueDate: s.dueDate || null,
                  dueTime: s.dueTime || null,
                  priority: s.priority || 'medium',
                  category: newTask.category,
                  bucket: s.dueDate ? 'today' : 'someday',
                  completed: Boolean(s.completed || s.status === 'completed'),
                  status: s.completed ? 'completed' : s.status || 'todo',
                  completedAt: s.completed ? now : null,
                  sourceNoteId: null,
                  sourceNoteTitle: null,
                  taskType: 'subtask',
                  parentId: taskId,
                  order: idx,
                  assignee: s.assignee || null,
                }))
            : [];

        let finalParent = newTask;
        if (initialSubtasks.length > 0) {
          const autoStatus = computeParentAutoStatus(newTask, initialSubtasks, now);
          if (autoStatus) finalParent = { ...newTask, ...autoStatus };
        }

        const nextList = [finalParent, ...initialSubtasks, ...currentTasks];
        tasksRef.current = nextList;
        setTasks(nextList);
        setCachedJson(CACHE_KEYS.tasks(userId), nextList);
        triggerHaptic('light');

        try {
          await fbCreateTask(userId, finalParent);
          for (const sub of initialSubtasks) {
            await fbCreateTask(userId, sub);
          }
          await fbLogActivity(userId, {
            type: finalParent.completed ? 'task_completed' : 'task_created',
            title: finalParent.completed ? 'إنجاز مهمة' : 'إنشاء مهمة',
            description: finalParent.title,
          });
        } catch (err) {
          console.warn('[SairContext] Task write offline fallback:', err);
          showToast(t('common.offlineBanner'), 'info');
        }

        if (taskData.autoScheduleReminder && finalParent.dueDate) {
          const dueDt = combineDateAndTime(finalParent.dueDate, finalParent.dueTime);
          if (dueDt) {
            const leadMin = preferences.reminderLeadMinutes ?? 15;
            const remindAt = new Date(dueDt.getTime() - leadMin * 60 * 1000);
            if (remindAt.getTime() > Date.now()) {
              scheduleReminder({
                targetType: 'task',
                targetId: finalParent.id,
                title: finalParent.title,
                body: finalParent.description || t('notifications.title'),
                dueAt: remindAt.toISOString(),
                preset: 'before_due',
              }).catch(() => null);
            }
          }
        }

        if (resolvedParentId) {
          await reconcileParentStatus(resolvedParentId, nextList);
        }

        return finalParent;
      } finally {
        inFlightOpsRef.current.delete(opKey);
      }
    },
    [
      userId,
      preferences.defaultPriority,
      preferences.reminderLeadMinutes,
      language,
      showToast,
      t,
      triggerHaptic,
      scheduleReminder,
      reconcileParentStatus,
    ]
  );

  const updateTask = useCallback(
    async (id: string, updates: Partial<Task>) => {
      if (!userId) return { blocked: true };
      const currentTasks = tasksRef.current;
      const existing = currentTasks.find((t) => t.id === id);

      if (existing && !canUserEditTask(existing, userId)) {
        showToast(t('tasks.subtasks.noPermission'), 'error');
        return { blocked: true };
      }

      const attemptingComplete = updates.completed === true || updates.status === 'completed';
      if (existing && attemptingComplete) {
        const check = canManuallyCompleteTask(existing, currentTasks);
        if (!check.allowed) {
          showToast(t('tasks.subtasks.cannotCompleteParent'), 'error');
          triggerHaptic('warning');
          return { blocked: true, reason: check.reason };
        }
      }

      const now = new Date().toISOString();
      const nextList = currentTasks.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: now } : t
      );
      tasksRef.current = nextList;
      setTasks(nextList);
      setCachedJson(CACHE_KEYS.tasks(userId), nextList);

      try {
        await fbUpdateTask(userId, id, updates);
      } catch {
        showToast(t('common.offlineBanner'), 'info');
      }

      if (attemptingComplete) {
        cancelTargetReminders(id).catch(() => null);
      }

      if (
        existing &&
        existing.parentId &&
        (updates.status !== undefined || updates.completed !== undefined)
      ) {
        await reconcileParentStatus(existing.parentId, nextList);
      }

      return { blocked: false };
    },
    [userId, showToast, t, triggerHaptic, cancelTargetReminders, reconcileParentStatus]
  );

  const toggleTaskComplete = useCallback(
    async (id: string) => {
      if (!userId) return { blocked: true };
      const currentTasks = tasksRef.current;
      const task = currentTasks.find((t) => t.id === id);
      if (!task) return { blocked: true };

      if (!canUserEditTask(task, userId)) {
        showToast(t('tasks.subtasks.noPermission'), 'error');
        return { blocked: true };
      }

      const willBeCompleted = !isTaskCompleted(task);
      if (willBeCompleted) {
        const check = canManuallyCompleteTask(task, currentTasks);
        if (!check.allowed) {
          showToast(t('tasks.subtasks.cannotCompleteParent'), 'error');
          triggerHaptic('warning');
          return { blocked: true };
        }
      }

      const now = new Date().toISOString();
      const nextStatus: TaskStatus = willBeCompleted ? 'completed' : 'todo';
      const nextList = currentTasks.map((item) =>
        item.id === id
          ? {
              ...item,
              completed: willBeCompleted,
              status: nextStatus,
              completedAt: willBeCompleted ? now : null,
              updatedAt: now,
            }
          : item
      );

      tasksRef.current = nextList;
      setTasks(nextList);
      setCachedJson(CACHE_KEYS.tasks(userId), nextList);
      triggerHaptic(willBeCompleted ? 'success' : 'light');

      try {
        await fbToggleTaskComplete(userId, id, isTaskCompleted(task));
        if (willBeCompleted) {
          cancelTargetReminders(id).catch(() => null);
        }
      } catch {
        showToast(t('common.offlineBanner'), 'info');
      }

      if (task.parentId) {
        await reconcileParentStatus(task.parentId, nextList);
      }

      return { blocked: false, completed: willBeCompleted };
    },
    [userId, showToast, t, triggerHaptic, cancelTargetReminders, reconcileParentStatus]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      if (!userId) return;
      const currentTasks = tasksRef.current;
      const taskToDelete = currentTasks.find((t) => t.id === id);
      if (taskToDelete && !canUserEditTask(taskToDelete, userId)) {
        showToast(t('tasks.subtasks.noPermission'), 'error');
        return;
      }

      const childIds =
        taskToDelete && isParentTask(taskToDelete)
          ? getSubtasksForParent(currentTasks, id).map((s) => s.id)
          : [];
      const toRemove = new Set([id, ...childIds]);
      const nextList = currentTasks.filter((t) => !toRemove.has(t.id));

      tasksRef.current = nextList;
      setTasks(nextList);
      setCachedJson(CACHE_KEYS.tasks(userId), nextList);
      triggerHaptic('medium');

      try {
        if (childIds.length > 0) {
          await fbDeleteTaskWithSubtasks(userId, id, childIds);
        } else {
          await fbDeleteTask(userId, id);
        }
        for (const remId of toRemove) {
          cancelTargetReminders(remId).catch(() => null);
        }
      } catch {
        showToast(t('common.offlineBanner'), 'info');
      }

      if (taskToDelete?.parentId) {
        await reconcileParentStatus(taskToDelete.parentId, nextList);
      }
    },
    [userId, showToast, t, triggerHaptic, cancelTargetReminders, reconcileParentStatus]
  );

  const reorderSubtasks = useCallback(
    async (parentId: string, orderedIds: string[]) => {
      if (!userId || !parentId || !orderedIds.length) return;
      const now = new Date().toISOString();
      const orderMap = new Map(orderedIds.map((sid, idx) => [sid, idx]));
      const nextList = tasksRef.current.map((item) =>
        orderMap.has(item.id)
          ? { ...item, order: orderMap.get(item.id) as number, updatedAt: now }
          : item
      );
      tasksRef.current = nextList;
      setTasks(nextList);
      setCachedJson(CACHE_KEYS.tasks(userId), nextList);
      try {
        await fbReorderSubtasks(userId, orderedIds);
      } catch {}
    },
    [userId]
  );

  const addTaskNote = useCallback(
    async (taskId: string, content: string) => {
      if (!userId || !content.trim()) return;
      const created = await fbAddTaskNote(userId, taskId, content);
      const nextList = tasksRef.current.map((t) => {
        if (t.id !== taskId) return t;
        const existingNotes =
          t.taskNotes && !Array.isArray(t.taskNotes) ? t.taskNotes : {};
        return {
          ...t,
          taskNotes: { ...existingNotes, [created.id]: created },
        };
      });
      tasksRef.current = nextList;
      setTasks(nextList);
    },
    [userId]
  );

  const updateTaskNote = useCallback(
    async (taskId: string, noteId: string, content: string) => {
      if (!userId || !content.trim()) return;
      await fbUpdateTaskNote(userId, taskId, noteId, content);
    },
    [userId]
  );

  const deleteTaskNote = useCallback(
    async (taskId: string, noteId: string) => {
      if (!userId) return;
      await fbDeleteTaskNote(userId, taskId, noteId);
    },
    [userId]
  );

  const addNote = useCallback(
    async (noteData: Partial<Note>): Promise<Note | null> => {
      if (!userId) return null;
      const noteId =
        noteData.id || `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const now = new Date().toISOString();
      const newNote: Note = {
        id: noteId,
        title: (noteData.title || '').trim(),
        content: noteData.content || '',
        category: noteData.category || (language === 'ar' ? 'عام' : 'General'),
        type: noteData.type || 'text',
        pinned: Boolean(noteData.pinned),
        archived: Boolean(noteData.archived),
        color: normalizeNoteColor(noteData.color),
        createdAt: now,
        updatedAt: now,
        linkedTaskId: noteData.linkedTaskId || null,
        items: noteData.items || [],
      };

      setNotes((prev) => {
        const updated = [newNote, ...prev];
        setCachedJson(CACHE_KEYS.notes(userId), updated);
        return updated;
      });
      triggerHaptic('light');

      try {
        await fbCreateNote(userId, newNote);
        await fbLogActivity(userId, {
          type: 'note_created',
          title: 'إنشاء ملاحظة',
          description: newNote.title,
        });
      } catch {
        showToast(t('common.offlineBanner'), 'info');
      }

      return newNote;
    },
    [userId, language, triggerHaptic, showToast, t]
  );

  const updateNote = useCallback(
    async (id: string, updates: Partial<Note>) => {
      if (!userId) return;
      const now = new Date().toISOString();
      const sanitized: Partial<Note> = {
        ...updates,
        ...(updates.color ? { color: normalizeNoteColor(updates.color) } : {}),
        updatedAt: now,
      };
      setNotes((prev) => {
        const updated = prev.map((n) => (n.id === id ? { ...n, ...sanitized } : n));
        setCachedJson(CACHE_KEYS.notes(userId), updated);
        return updated;
      });
      try {
        await fbUpdateNote(userId, id, sanitized);
      } catch {
        showToast(t('common.offlineBanner'), 'info');
      }
    },
    [userId, showToast, t]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      if (!userId) return;
      setNotes((prev) => {
        const updated = prev.filter((n) => n.id !== id);
        setCachedJson(CACHE_KEYS.notes(userId), updated);
        return updated;
      });
      triggerHaptic('medium');
      try {
        await fbDeleteNote(userId, id);
        cancelTargetReminders(id).catch(() => null);
      } catch {
        showToast(t('common.offlineBanner'), 'info');
      }
    },
    [userId, triggerHaptic, cancelTargetReminders, showToast, t]
  );

  const togglePinNote = useCallback(
    async (id: string) => {
      if (!userId) return;
      const note = notes.find((n) => n.id === id);
      if (!note) return;
      triggerHaptic('light');
      setNotes((prev) => {
        const updated = prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
        setCachedJson(CACHE_KEYS.notes(userId), updated);
        return updated;
      });
      await fbTogglePinNote(userId, id, note.pinned).catch(() => null);
    },
    [userId, notes, triggerHaptic]
  );

  const toggleArchiveNote = useCallback(
    async (id: string) => {
      if (!userId) return;
      const note = notes.find((n) => n.id === id);
      if (!note) return;
      triggerHaptic('light');
      setNotes((prev) => {
        const updated = prev.map((n) => (n.id === id ? { ...n, archived: !n.archived } : n));
        setCachedJson(CACHE_KEYS.notes(userId), updated);
        return updated;
      });
      await fbToggleArchiveNote(userId, id, Boolean(note.archived)).catch(() => null);
    },
    [userId, notes, triggerHaptic]
  );

  const convertNoteToTask = useCallback(
    async (note: Note, options?: { title?: string; completed?: boolean }) => {
      if (!userId || !note) return null;
      const fallbackTitle =
        note.title?.trim() ||
        note.content?.trim().split('\n')[0]?.trim() ||
        t('home.untitledNote');
      const title = options?.title?.trim() || fallbackTitle;
      return addTask({
        title,
        description: note.content || '',
        category: note.category,
        priority: 'medium',
        dueDate: new Date().toISOString().slice(0, 10),
        bucket: 'today',
        completed: Boolean(options?.completed),
        status: options?.completed ? 'completed' : 'pending',
        sourceNoteId: note.id,
        sourceNoteTitle: note.title || title,
      });
    },
    [userId, addTask, t]
  );

  const cancelReminder = useCallback(
    async (reminderId: string) => {
      if (!userId) return;
      const rem = reminders.find((r) => r.id === reminderId);
      if (rem?.localNotificationId) {
        await cancelLocalNotification(rem.localNotificationId);
      }
      await fbCancelReminder(userId, reminderId);
    },
    [userId, reminders]
  );

  const deleteReminder = useCallback(
    async (reminderId: string) => {
      if (!userId) return;
      const rem = reminders.find((r) => r.id === reminderId);
      if (rem?.localNotificationId) {
        await cancelLocalNotification(rem.localNotificationId);
      }
      await fbDeleteReminder(userId, reminderId);
    },
    [userId, reminders]
  );

  const enableNotifications = useCallback(async () => {
    const perm = await requestNativeNotificationPermission(userId);
    setNotificationPermission(perm);
    return perm;
  }, [userId]);

  const refreshNotificationPermission = useCallback(async () => {
    const perm = await getNativeNotificationPermission();
    setNotificationPermission(perm);
  }, []);

  const sendTestNotification = useCallback(async () => {
    let perm = await getNativeNotificationPermission();
    if (perm !== 'granted') {
      perm = await requestNativeNotificationPermission(userId);
      setNotificationPermission(perm);
    }
    if (perm === 'granted') {
      await scheduleTestLocalNotification(
        t('notifications.testNotificationTitle'),
        t('notifications.testNotificationBody')
      );
      showToast(t('notifications.testSent'), 'success');
    } else {
      showToast(t('notifications.permissionDenied'), 'error');
    }
  }, [userId, t, showToast]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!userId) return;
      await fbMarkNotificationRead(userId, id);
    },
    [userId]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!userId) return;
    await fbMarkAllNotificationsRead(userId);
  }, [userId]);

  const deleteNotificationItem = useCallback(
    async (id: string) => {
      if (!userId) return;
      await fbDeleteNotification(userId, id);
    },
    [userId]
  );

  const clearAllNotificationsItems = useCallback(async () => {
    if (!userId) return;
    await fbClearAllNotifications(userId);
  }, [userId]);

  const stats = useMemo(() => computeSeparatedTaskStats(tasks), [tasks]);
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo<SairContextValue>(
    () => ({
      currentUser,
      userId,
      userProfile,
      authLoading,
      isLoading,
      isOnline,
      tasks,
      notes,
      activity,
      reminders,
      notifications,
      unreadNotificationsCount,
      stats,
      preferences,
      widgetConfig,
      notificationPermission,
      toast,
      showToast,
      triggerHaptic,
      updatePreferences,
      updateWidgetConfig,
      syncWidgetsNow,
      handleSignOut,
      handleUpdateProfile,
      handleChangePassword,
      handleDeleteAccount,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      reorderSubtasks,
      addTaskNote,
      updateTaskNote,
      deleteTaskNote,
      addNote,
      updateNote,
      deleteNote,
      togglePinNote,
      toggleArchiveNote,
      convertNoteToTask,
      scheduleReminder,
      cancelReminder,
      deleteReminder,
      enableNotifications,
      sendTestNotification,
      refreshNotificationPermission,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotificationItem,
      clearAllNotificationsItems,
    }),
    [
      currentUser,
      userId,
      userProfile,
      authLoading,
      isLoading,
      isOnline,
      tasks,
      notes,
      activity,
      reminders,
      notifications,
      unreadNotificationsCount,
      stats,
      preferences,
      widgetConfig,
      notificationPermission,
      toast,
      showToast,
      triggerHaptic,
      updatePreferences,
      updateWidgetConfig,
      syncWidgetsNow,
      handleSignOut,
      handleUpdateProfile,
      handleChangePassword,
      handleDeleteAccount,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
      reorderSubtasks,
      addTaskNote,
      updateTaskNote,
      deleteTaskNote,
      addNote,
      updateNote,
      deleteNote,
      togglePinNote,
      toggleArchiveNote,
      convertNoteToTask,
      scheduleReminder,
      cancelReminder,
      deleteReminder,
      enableNotifications,
      sendTestNotification,
      refreshNotificationPermission,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotificationItem,
      clearAllNotificationsItems,
    ]
  );

  return <SairContext.Provider value={value}>{children}</SairContext.Provider>;
}

export function useSair(): SairContextValue {
  const ctx = useContext(SairContext);
  if (!ctx) {
    throw new Error('useSair must be used within SairProvider');
  }
  return ctx;
}
