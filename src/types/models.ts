export type ThemeMode = 'classic' | 'light' | 'dark';
export type LanguageCode = 'ar' | 'en';
export type WeekStartDay = 'saturday' | 'sunday' | 'monday';

export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'todo' | 'in_progress' | 'completed';
export type TaskBucket = 'today' | 'upcoming' | 'someday';
export type TaskType = 'regular' | 'parent' | 'subtask';

export interface TaskNote {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  dueDate: string | null;
  dueTime: string | null;
  priority: TaskPriority;
  category: string;
  bucket: TaskBucket;
  completed: boolean;
  status: TaskStatus;
  completedAt: string | null;
  sourceNoteId?: string | null;
  sourceNoteTitle?: string | null;
  taskType: TaskType;
  parentId: string | null;
  order: number;
  assignee?: string | null;
  assignedTo?: string | null;
  taskNotes?: Record<string, TaskNote> | TaskNote[];
}

export interface SubtaskDraft {
  id?: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  dueTime?: string | null;
  assignee?: string | null;
  status?: TaskStatus;
  completed?: boolean;
}

export interface NoteChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  type: 'text' | 'list' | 'idea';
  pinned: boolean;
  archived?: boolean;
  deleted?: boolean;
  color: string;
  createdAt: string;
  updatedAt: string;
  linkedTaskId?: string | null;
  items?: NoteChecklistItem[];
}

export interface Reminder {
  id: string;
  userId: string;
  targetType: 'task' | 'note';
  targetId: string | null;
  title: string;
  body: string;
  dueAt: string;
  preset: 'hour' | 'today_evening' | 'tomorrow_morning' | 'custom' | 'before_due';
  status: 'scheduled' | 'sent' | 'cancelled';
  scope: 'personal';
  localNotificationId?: string | null;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type?: 'reminder' | 'system';
  targetType?: 'task' | 'note';
  targetId?: string | null;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: string;
  title: string;
  description: string;
  createdAt: string;
  date?: string;
  time?: string;
  uid?: string;
  displayName?: string;
}

export interface UserPreferences {
  theme?: ThemeMode;
  language?: LanguageCode;
  weekStart?: WeekStartDay;
  defaultPriority?: TaskPriority;
  hapticsEnabled?: boolean;
  showDailyQuote?: boolean;
  reminderLeadMinutes?: number;
  notificationsEnabled?: boolean;
  updatedAt?: string;
}

export type WidgetDataMode =
  | 'today'
  | 'upcoming'
  | 'high_priority'
  | 'pinned_note'
  | 'summary';

export type WidgetTaskScope = 'today' | 'all_pending' | 'high_priority';
export type WidgetThemeChoice = 'auto' | ThemeMode;

export interface WidgetConfig {
  dataMode: WidgetDataMode;
  taskScope: WidgetTaskScope;
  showPinnedNote: boolean;
  privacyMode: boolean;
  widgetTheme: WidgetThemeChoice;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  createdAt: string;
  lastLoginAt: string;
  preferences?: UserPreferences;
}
