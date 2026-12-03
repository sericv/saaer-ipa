import { ref, onValue } from 'firebase/database';
import { database } from '../config/firebase';

export function listenToConnectionState(callback: (isConnected: boolean) => void): () => void {
  const connectedRef = ref(database, '.info/connected');
  return onValue(connectedRef, (snap) => {
    callback(Boolean(snap.val()));
  });
}
