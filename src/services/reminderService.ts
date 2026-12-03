import { ref, set, update, remove, onValue, get } from 'firebase/database';
import { auth, database, WORKER_BASE_URL } from '../config/firebase';
import { AppNotification, LanguageCode, Reminder } from '../types/models';

export function generateReminderId(): string {
  return `rem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

export function getPresetDateTime(preset: 'hour' | 'today_evening' | 'tomorrow_morning'): string {
  const now = new Date();
  if (preset === 'hour') {
    return new Date(now.getTime() + 60 * 60 * 1000).toISOString();
  }
  if (preset === 'today_evening') {
    const evening = new Date(now);
    evening.setHours(20, 0, 0, 0);
    if (evening <= now) {
      evening.setTime(now.getTime() + 2 * 60 * 60 * 1000);
    }
    return evening.toISOString();
  }
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return tomorrow.toISOString();
}

export function formatReminderDateTime(isoString: string, lang: LanguageCode = 'ar'): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';

    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow =
      date.getDate() === tomorrow.getDate() &&
      date.getMonth() === tomorrow.getMonth() &&
      date.getFullYear() === tomorrow.getFullYear();

    const locale = lang === 'en' ? 'en-US' : 'ar-SA';
    const timeStr = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);

    if (lang === 'en') {
      if (isToday) return `Today at ${timeStr}`;
      if (isTomorrow) return `Tomorrow at ${timeStr}`;
      const dStr = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        weekday: 'short',
      }).format(date);
      return `${dStr} at ${timeStr}`;
    }

    if (isToday) return `اليوم عند ${timeStr}`;
    if (isTomorrow) return `غداً عند ${timeStr}`;
    const dStr = new Intl.DateTimeFormat('ar-SA', {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
    }).format(date);
    return `${dStr} عند ${timeStr}`;
  } catch {
    return isoString;
  }
}

export async function createReminder(
  userId: string,
  reminderData: {
    id?: string;
    targetType?: 'task' | 'note';
    targetId?: string | null;
    title: string;
    body?: string;
    dueAt: string;
    preset?: Reminder['preset'];
    scope?: 'personal';
    localNotificationId?: string | null;
  }
): Promise<Reminder> {
  if (!userId) throw new Error('User ID is required');
  const dueMs = new Date(reminderData.dueAt).getTime();
  if (!reminderData.dueAt || Number.isNaN(dueMs) || dueMs <= Date.now()) {
    throw new Error('Reminder time must be in the future');
  }

  const reminderId = reminderData.id || generateReminderId();
  const now = new Date().toISOString();

  const payload: Reminder = {
    id: reminderId,
    userId,
    targetType: reminderData.targetType || 'task',
    targetId: reminderData.targetId || null,
    title: reminderData.title || 'سير',
    body: reminderData.body || '',
    dueAt: reminderData.dueAt,
    preset: reminderData.preset || 'custom',
    status: 'scheduled',
    scope: reminderData.scope || 'personal',
    localNotificationId: reminderData.localNotificationId || null,
    createdAt: now,
    updatedAt: now,
  };

  await set(ref(database, `users/${userId}/reminders/${reminderId}`), payload);
  await set(ref(database, `reminders_queue/${reminderId}`), {
    reminderId,
    userId,
    dueAt: payload.dueAt,
    targetType: payload.targetType,
    targetId: payload.targetId,
    title: payload.title,
    body: payload.body,
    scope: payload.scope,
    createdAt: now,
  });

  try {
    const user = auth.currentUser;
    if (user) {
      const idToken = await user.getIdToken();
      fetch(`${WORKER_BASE_URL}/api/reminders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      }).catch(() => null);
    }
  } catch {}

  return payload;
}

export async function updateReminder(
  userId: string,
  reminderId: string,
  updates: Partial<Reminder>
): Promise<void> {
  if (!userId || !reminderId) return;
  const now = new Date().toISOString();
  await update(ref(database, `users/${userId}/reminders/${reminderId}`), {
    ...updates,
    updatedAt: now,
  });

  if (updates.status === 'cancelled' || updates.status === 'sent') {
    await remove(ref(database, `reminders_queue/${reminderId}`)).catch(() => null);
  } else if (updates.dueAt || updates.title || updates.body) {
    const qUpdates: Record<string, string> = { updatedAt: now };
    if (updates.dueAt) qUpdates.dueAt = updates.dueAt;
    if (updates.title) qUpdates.title = updates.title;
    if (updates.body) qUpdates.body = updates.body;
    await update(ref(database, `reminders_queue/${reminderId}`), qUpdates).catch(() => null);
  }
}

export async function cancelReminder(userId: string, reminderId: string): Promise<void> {
  if (!userId || !reminderId) return;
  const now = new Date().toISOString();
  await update(ref(database, `users/${userId}/reminders/${reminderId}`), {
    status: 'cancelled',
    cancelledAt: now,
    updatedAt: now,
  });
  await remove(ref(database, `reminders_queue/${reminderId}`)).catch(() => null);

  try {
    const user = auth.currentUser;
    if (user) {
      const idToken = await user.getIdToken();
      fetch(`${WORKER_BASE_URL}/api/reminders/${reminderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      }).catch(() => null);
    }
  } catch {}
}

export async function deleteReminder(userId: string, reminderId: string): Promise<void> {
  if (!userId || !reminderId) return;
  await remove(ref(database, `users/${userId}/reminders/${reminderId}`));
  await remove(ref(database, `reminders_queue/${reminderId}`)).catch(() => null);
}

export async function getScheduledRemindersForTarget(
  userId: string,
  targetId: string
): Promise<Reminder[]> {
  if (!userId || !targetId) return [];
  try {
    const snap = await get(ref(database, `users/${userId}/reminders`));
    if (!snap.exists()) return [];
    const data = snap.val() as Record<string, Reminder>;
    return Object.entries(data)
      .map(([id, item]) => ({ ...item, id }))
      .filter((r) => r.targetId === targetId && r.status === 'scheduled');
  } catch {
    return [];
  }
}

export function listenToReminders(
  userId: string,
  callback: (reminders: Reminder[]) => void
): () => void {
  if (!userId) {
    callback([]);
    return () => {};
  }
  const remindersRef = ref(database, `users/${userId}/reminders`);
  return onValue(remindersRef, (snapshot) => {
    const data = snapshot.val() as Record<string, Omit<Reminder, 'id'>> | null;
    if (!data) {
      callback([]);
      return;
    }
    const list: Reminder[] = Object.keys(data).map((key) => ({
      id: key,
      ...data[key],
    }));
    list.sort((a, b) => new Date(a.dueAt || 0).getTime() - new Date(b.dueAt || 0).getTime());
    callback(list);
  });
}

export function listenToNotifications(
  userId: string,
  callback: (notifications: AppNotification[]) => void
): () => void {
  if (!userId) {
    callback([]);
    return () => {};
  }
  const notifsRef = ref(database, `users/${userId}/notifications`);
  return onValue(notifsRef, (snapshot) => {
    const data = snapshot.val() as Record<string, Omit<AppNotification, 'id'>> | null;
    if (!data) {
      callback([]);
      return;
    }
    const list: AppNotification[] = Object.keys(data).map((key) => ({
      id: key,
      ...data[key],
    }));
    list.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    callback(list);
  });
}

export async function pushInAppNotification(
  userId: string,
  notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>
): Promise<void> {
  if (!userId) return;
  const notifId = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const payload: AppNotification = {
    id: notifId,
    ...notif,
    read: false,
    createdAt: new Date().toISOString(),
  };
  await set(ref(database, `users/${userId}/notifications/${notifId}`), payload);
}

export async function markNotificationAsRead(userId: string, notificationId: string): Promise<void> {
  if (!userId || !notificationId) return;
  await update(ref(database, `users/${userId}/notifications/${notificationId}`), {
    read: true,
    readAt: new Date().toISOString(),
  });
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  if (!userId) return;
  const notifsRef = ref(database, `users/${userId}/notifications`);
  const snap = await get(notifsRef);
  if (!snap.exists()) return;
  const data = snap.val() as Record<string, AppNotification>;
  const updates: Record<string, boolean | string> = {};
  const now = new Date().toISOString();
  for (const key of Object.keys(data)) {
    if (!data[key].read) {
      updates[`${key}/read`] = true;
      updates[`${key}/readAt`] = now;
    }
  }
  if (Object.keys(updates).length > 0) {
    await update(notifsRef, updates);
  }
}

export async function deleteNotification(userId: string, notificationId: string): Promise<void> {
  if (!userId || !notificationId) return;
  await remove(ref(database, `users/${userId}/notifications/${notificationId}`));
}

export async function clearAllNotifications(userId: string): Promise<void> {
  if (!userId) return;
  await remove(ref(database, `users/${userId}/notifications`));
}
