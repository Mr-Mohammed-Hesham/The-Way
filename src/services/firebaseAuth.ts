import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  User as FirebaseUser
} from 'firebase/auth';

import { auth } from './firebase';

export { auth };

const persistenceReady = setPersistence(auth, browserLocalPersistence).catch(() =>
  setPersistence(auth, browserSessionPersistence).catch(() => {
    // Fallback safely if browser blocks web storage persistence
  })
);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

const INVISIBLE_DIR_MARKS_REGEX = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export const normalizeEmail = (email: string): string => {
  return email
    .replace(INVISIBLE_DIR_MARKS_REGEX, '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
};

export const extractUsernameFromEmail = (email: string): string => {
  const clean = normalizeEmail(email);
  if (clean.includes('@')) {
    return clean.split('@')[0] || clean;
  }
  return clean;
};

/**
 * Signs the user in using Google / Gmail popup authentication only.
 */
export const firebaseSignInWithGoogle = async (): Promise<FirebaseUser> => {
  await persistenceReady;
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
};

export const firebaseLogout = async (): Promise<void> => {
  await signOut(auth);
};

export const subscribeToFirebaseAuth = (
  callback: (user: FirebaseUser | null) => void
) => {
  return onAuthStateChanged(auth, callback);
};