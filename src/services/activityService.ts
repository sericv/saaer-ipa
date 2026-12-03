import { ref, push, onValue } from 'firebase/database';
import { database } from '../config/firebase';
import { ActivityItem } from '../types/models';

export function listenToActivity(
  userId: string,
  callback: (items: ActivityItem[]) => void,
  errorCallback?: (error: Error) => void
): () => void {
  const activityRef = ref(database, `users/${userId}/activity`);
  return onValue(
    activityRef,
    (snapshot) => {
      const data = snapshot.val() as Record<string, Omit<ActivityItem, 'id'>> | null;
      if (!data) {
        callback([]);
        return;
      }
      const list: ActivityItem[] = Object.keys(data).map((key) => ({
        id: key,
        ...data[key],
      }));
      list.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      callback(list);
    },
    (error) => {
      console.error('[ActivityService] Error fetching activity:', error);
      errorCallback?.(error);
    }
  );
}

export async function logActivity(
  userId: string,
  input: { type: string; title: string; description?: string }
): Promise<void> {
  try {
    const activityRef = ref(database, `users/${userId}/activity`);
    const now = new Date();
    const payload = {
      type: input.type,
      title: input.title,
      description: input.description || '',
      createdAt: now.toISOString(),
      date: now.toISOString().split('T')[0],
      time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };
    await push(activityRef, payload);
  } catch (err) {
    console.warn('[ActivityService] Error logging activity:', err);
  }
}
