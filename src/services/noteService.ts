import { ref, set, update, remove, onValue, get } from 'firebase/database';
import { database } from '../config/firebase';
import { Note } from '../types/models';
import { normalizeNoteColor } from '../utils/noteColors';
import { withTimeout } from '../utils/asyncTimeout';

function mapNotesSnapshot(data: Record<string, Omit<Note, 'id'>> | null): Note[] {
  if (!data || typeof data !== 'object') {
    return [];
  }
  const list: Note[] = Object.keys(data)
    .map((key) => ({
      id: key,
      ...data[key],
    }))
    .filter((n) => !n.deleted);

  list.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return (
      new Date(b.updatedAt || b.createdAt || 0).getTime() -
      new Date(a.updatedAt || a.createdAt || 0).getTime()
    );
  });
  return list;
}

export function listenToNotes(
  userId: string,
  callback: (notes: Note[]) => void,
  errorCallback?: (error: Error) => void
): () => void {
  const notesRef = ref(database, `users/${userId}/notes`);
  return onValue(
    notesRef,
    (snapshot) => {
      callback(mapNotesSnapshot(snapshot.val() as Record<string, Omit<Note, 'id'>> | null));
    },
    (error) => {
      console.error('[NoteService] Error fetching notes:', error);
      errorCallback?.(error);
    }
  );
}

export async function fetchNotesOnce(userId: string, timeoutMs = 6000): Promise<Note[]> {
  const notesRef = ref(database, `users/${userId}/notes`);
  const snapshot = await withTimeout(get(notesRef), timeoutMs, 'fetchNotesOnce');
  return mapNotesSnapshot(snapshot.val() as Record<string, Omit<Note, 'id'>> | null);
}

export async function createNote(userId: string, noteData: Partial<Note>): Promise<Note> {
  const noteId =
    noteData.id || `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const payload: Note = {
    id: noteId,
    title: noteData.title || '',
    content: noteData.content || '',
    category: noteData.category || 'عام',
    type: noteData.type || 'text',
    pinned: Boolean(noteData.pinned),
    archived: Boolean(noteData.archived),
    color: normalizeNoteColor(noteData.color),
    createdAt: noteData.createdAt || now,
    updatedAt: now,
    linkedTaskId: noteData.linkedTaskId || null,
    items: noteData.items || [],
  };

  await set(ref(database, `users/${userId}/notes/${noteId}`), payload);
  return payload;
}

export async function updateNote(
  userId: string,
  noteId: string,
  updates: Partial<Note>
): Promise<Partial<Note>> {
  const now = new Date().toISOString();
  const payload: Partial<Note> = {
    ...updates,
    ...(updates.color ? { color: normalizeNoteColor(updates.color) } : {}),
    updatedAt: now,
  };
  await update(ref(database, `users/${userId}/notes/${noteId}`), payload);
  return payload;
}

export async function togglePinNote(
  userId: string,
  noteId: string,
  currentPinned: boolean
): Promise<void> {
  await update(ref(database, `users/${userId}/notes/${noteId}`), {
    pinned: !currentPinned,
    updatedAt: new Date().toISOString(),
  });
}

export async function toggleArchiveNote(
  userId: string,
  noteId: string,
  currentArchived: boolean
): Promise<void> {
  await update(ref(database, `users/${userId}/notes/${noteId}`), {
    archived: !currentArchived,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteNote(userId: string, noteId: string): Promise<void> {
  await remove(ref(database, `users/${userId}/notes/${noteId}`));
}
