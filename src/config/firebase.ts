import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';

const firebaseConfig = {
  apiKey:
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyDKWlgsLaGJH_sCuRm--cd-ZsDINdyr-P0',
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'shasha-37224.firebaseapp.com',
  databaseURL:
    process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL ||
    'https://shasha-37224-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'shasha-37224',
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'shasha-37224.firebasestorage.app',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '428718764667',
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ||
    '1:428718764667:web:af9a53711bc9e30845e8de',
};

export const WORKER_BASE_URL =
  process.env.EXPO_PUBLIC_WORKER_BASE_URL ||
  'https://athar-mcp-server.2falilh2.workers.dev';

export const app: FirebaseApp =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

function createFirebaseAuth(): FirebaseAuth.Auth {
  if (Platform.OS === 'web') {
    return FirebaseAuth.getAuth(app);
  }
  try {
    const authModule = FirebaseAuth as typeof FirebaseAuth & {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
    };
    if (typeof authModule.getReactNativePersistence === 'function') {
      return FirebaseAuth.initializeAuth(app, {
        persistence: authModule.getReactNativePersistence(AsyncStorage),
      });
    }
  } catch (err) {
    // If auth was already initialized during Fast Refresh, reuse existing instance
    const message = err instanceof Error ? err.message : '';
    if (!message.includes('already-initialized')) {
      console.warn('[Firebase] initializeAuth fallback:', message);
    }
  }
  return FirebaseAuth.getAuth(app);
}

export const auth: FirebaseAuth.Auth = createFirebaseAuth();
export const database: Database = getDatabase(app);
