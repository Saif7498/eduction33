import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, clearIndexedDbPersistence, enableIndexedDbPersistence } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

// Enable offline persistence
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    // Multiple tabs open, persistence can only be enabled in one tab at a time.
    console.warn('Firestore persistence failed: Multiple tabs open');
  } else if (err.code === 'unimplemented') {
    // The current browser doesn't support all of the features required to enable persistence
    console.warn('Firestore persistence failed: Browser not supported');
  }
});

export const storage = getStorage(app);

// Fix for Firestore INTERNAL ASSERTION FAILED cache corruption
const handleFirestoreCrash = async (errorMsg: string) => {
  if (errorMsg.includes('INTERNAL ASSERTION FAILED')) {
    console.warn('Firestore cache corruption detected. Clearing cache and reloading...');
    try {
      await clearIndexedDbPersistence(db);
    } catch (e) {
      console.error('Failed to clear Firestore cache:', e);
    }
    window.location.reload();
  }
};

window.addEventListener('error', (e) => {
  if (e.message) handleFirestoreCrash(e.message);
});

window.addEventListener('unhandledrejection', (e) => {
  if (e.reason && e.reason.message) handleFirestoreCrash(e.reason.message);
});
