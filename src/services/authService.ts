import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  updatePassword,
  deleteUser,
  User,
} from 'firebase/auth';
import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';
import { ref, set, get, remove } from 'firebase/database';
import { auth, database } from '../config/firebase';
import { LanguageCode, UserPreferences, UserProfile } from '../types/models';
import { translate } from '../i18n/LanguageContext';
import { withTimeout } from '../utils/asyncTimeout';

let googleConfigured = false;

function getGoogleSignInModule() {
  if (Platform.OS === 'web') return null;
  if (!NativeModules?.RNGoogleSignin) return null;
  try {
    return require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

export function isGoogleSignInConfigured(): boolean {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const hasPlist = Boolean(Constants.expoConfig?.ios?.googleServicesFile);
  return Boolean(iosClientId || webClientId || hasPlist);
}

export function configureGoogleSignIn(): boolean {
  const mod = getGoogleSignInModule();
  if (!mod) return false;
  if (googleConfigured) return true;

  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined;
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined;

  if (!iosClientId && !webClientId && !Constants.expoConfig?.ios?.googleServicesFile) {
    return false;
  }

  mod.GoogleSignin.configure({
    iosClientId,
    webClientId,
    offlineAccess: false,
  });
  googleConfigured = true;
  return true;
}

export function getLocalizedAuthError(error: unknown, lang: LanguageCode = 'ar'): string {
  if (!error || typeof error !== 'object') {
    return translate(lang, 'auth.errors.generic');
  }
  const code = (error as { code?: string }).code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return translate(lang, 'auth.errors.emailInUse');
    case 'auth/invalid-email':
      return translate(lang, 'auth.errors.invalidEmail');
    case 'auth/weak-password':
      return translate(lang, 'auth.errors.weakPassword');
    case 'auth/user-not-found':
      return translate(lang, 'auth.errors.userNotFound');
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return translate(lang, 'auth.errors.invalidCredential');
    case 'auth/user-disabled':
      return translate(lang, 'auth.errors.userDisabled');
    case 'auth/too-many-requests':
      return translate(lang, 'auth.errors.tooManyRequests');
    case 'auth/network-request-failed':
      return translate(lang, 'auth.errors.networkFailed');
    case 'auth/requires-recent-login':
      return translate(lang, 'auth.errors.requiresRecentLogin');
    case 'auth/account-exists-with-different-credential':
      return translate(lang, 'auth.errors.googleAccountExists');
    case 'sair/google-unavailable':
      return translate(lang, 'auth.errors.googleUnavailable');
    case 'sair/google-not-configured':
      return translate(lang, 'auth.errors.googleNotConfigured');
    case 'sair/google-cancelled':
      return translate(lang, 'auth.errors.googleCancelled');
    case 'sair/google-in-progress':
      return translate(lang, 'auth.errors.googleInProgress');
    default:
      return (error as { message?: string }).message || translate(lang, 'auth.errors.generic');
  }
}

export async function syncUserProfile(
  user: User,
  additionalData: Partial<UserProfile> = {}
): Promise<UserProfile | null> {
  if (!user || !user.uid) return null;

  try {
    const profileRef = ref(database, `users/${user.uid}/profile`);
    const snapshot = await withTimeout(get(profileRef), 6000, 'syncUserProfile.get');
    const existing = snapshot.exists() ? (snapshot.val() as Partial<UserProfile>) : null;
    const now = new Date().toISOString();

    const profileData: UserProfile = {
      uid: user.uid,
      email: user.email || additionalData.email || '',
      displayName:
        additionalData.displayName ||
        user.displayName ||
        existing?.displayName ||
        (user.email ? user.email.split('@')[0] : 'SAIR'),
      photoURL:
        additionalData.photoURL !== undefined
          ? additionalData.photoURL
          : user.photoURL || existing?.photoURL || null,
      createdAt: existing?.createdAt || now,
      lastLoginAt: now,
      ...(existing?.preferences ? { preferences: existing.preferences } : {}),
    };

    await withTimeout(set(profileRef, profileData), 6000, 'syncUserProfile.set');
    return profileData;
  } catch (err) {
    console.warn('[AuthService] Could not sync user profile:', err);
    return {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'SAIR'),
      photoURL: user.photoURL || null,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!uid) return null;
  try {
    const profileRef = ref(database, `users/${uid}/profile`);
    const snapshot = await get(profileRef);
    return snapshot.exists() ? (snapshot.val() as UserProfile) : null;
  } catch (err) {
    console.warn('[AuthService] Could not fetch user profile:', err);
    return null;
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string = ''
): Promise<{ user: User; profile: UserProfile | null }> {
  const cleanEmail = email.trim();
  const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const user = result.user;
  const finalName = displayName.trim() || cleanEmail.split('@')[0];

  try {
    await updateProfile(user, { displayName: finalName });
  } catch (err) {
    console.warn('[AuthService] Could not update displayName:', err);
  }

  const profile = await syncUserProfile(user, { displayName: finalName });
  return { user, profile };
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<{ user: User; profile: UserProfile | null }> {
  const cleanEmail = email.trim();
  const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const profile = await syncUserProfile(result.user);
  return { user: result.user, profile };
}

export async function loginWithGoogle(): Promise<
  | { cancelled: true }
  | { cancelled: false; user: User; profile: UserProfile | null }
> {
  const mod = getGoogleSignInModule();
  if (!mod) {
    throw Object.assign(new Error('Native Google Sign-In unavailable'), {
      code: 'sair/google-unavailable',
    });
  }

  const ready = configureGoogleSignIn();
  if (!ready) {
    throw Object.assign(new Error('Google OAuth Client ID is not configured'), {
      code: 'sair/google-not-configured',
    });
  }

  try {
    const response = await mod.GoogleSignin.signIn();
    if (mod.isCancelledResponse(response)) {
      return { cancelled: true };
    }
    if (!mod.isSuccessResponse(response) || !response.data.idToken) {
      throw Object.assign(new Error('Missing Google ID token'), {
        code: 'sair/google-not-configured',
      });
    }

    const credential = GoogleAuthProvider.credential(response.data.idToken);
    const result = await signInWithCredential(auth, credential);
    const profile = await syncUserProfile(result.user, {
      displayName: result.user.displayName || response.data.user.name || undefined,
      photoURL: result.user.photoURL || response.data.user.photo || null,
    });
    return { cancelled: false, user: result.user, profile };
  } catch (err) {
    if (mod.isErrorWithCode(err)) {
      if (err.code === mod.statusCodes.SIGN_IN_CANCELLED) {
        return { cancelled: true };
      }
      if (err.code === mod.statusCodes.IN_PROGRESS) {
        throw Object.assign(new Error('Google sign-in already in progress'), {
          code: 'sair/google-in-progress',
        });
      }
    }
    throw err;
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser(): Promise<void> {
  const mod = getGoogleSignInModule();
  if (mod) {
    await mod.GoogleSignin.signOut().catch(() => null);
  }
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function updateUserProfileData(
  displayName?: string,
  photoURL?: string | null
): Promise<UserProfile | null> {
  if (!auth.currentUser) throw new Error('No authenticated user');
  const updates: { displayName?: string; photoURL?: string | null } = {};
  if (displayName !== undefined) updates.displayName = displayName.trim();
  if (photoURL !== undefined) updates.photoURL = photoURL;

  await updateProfile(auth.currentUser, {
    displayName: updates.displayName,
    photoURL: updates.photoURL ?? undefined,
  });
  return syncUserProfile(auth.currentUser, updates);
}

export async function updateUserPreferences(
  preferences: Partial<UserPreferences>
): Promise<UserPreferences> {
  if (!auth.currentUser) return preferences;
  const uid = auth.currentUser.uid;
  try {
    const prefRef = ref(database, `users/${uid}/profile/preferences`);
    const snapshot = await get(prefRef);
    const existing = snapshot.exists() ? (snapshot.val() as UserPreferences) : {};
    const merged: UserPreferences = {
      ...existing,
      ...preferences,
      updatedAt: new Date().toISOString(),
    };
    await set(prefRef, merged);
    return merged;
  } catch (err) {
    console.warn('[AuthService] Could not update preferences:', err);
    return preferences;
  }
}

export async function changeUserPassword(newPassword: string): Promise<void> {
  if (!auth.currentUser) throw new Error('No authenticated user');
  await updatePassword(auth.currentUser, newPassword);
}

export async function deleteUserAccount(): Promise<void> {
  if (!auth.currentUser) throw new Error('No authenticated user');
  const uid = auth.currentUser.uid;
  try {
    await remove(ref(database, `users/${uid}`));
  } catch (err) {
    console.warn('[AuthService] Could not clean up user database records:', err);
  }
  await deleteUser(auth.currentUser);
}
