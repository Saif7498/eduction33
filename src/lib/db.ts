import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { db as firestore, auth, storage } from './firebase';
export { auth, firestore as db };
import { doc, setDoc, deleteDoc, collection, getDocs, query, where, getDocFromServer } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Connection to Firestore
async function testConnection() {
  try {
    await getDocFromServer(doc(firestore, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. The client is offline.");
    }
  }
}
testConnection();

export interface Recording {
  id: string;
  name: string;
  blob: Blob;
  duration: number;
  timestamp: number;
  translatedText?: string;
  trimStart?: number;
  trimEnd?: number;
  folderId?: string;
  isSynced?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  timestamp: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  timestamp: number;
  folderId?: string;
  color?: string;
  isSynced?: boolean;
}

interface RecorderDB extends DBSchema {
  recordings: {
    key: string;
    value: Recording;
    indexes: { 
      'by-timestamp': number;
      'by-folder': string;
    };
  };
  folders: {
    key: string;
    value: Folder;
    indexes: { 'by-timestamp': number };
  };
  notes: {
    key: string;
    value: Note;
    indexes: { 
      'by-timestamp': number;
      'by-folder': string;
    };
  };
  settings: {
    key: string;
    value: any;
  };
}

let dbPromise: Promise<IDBPDatabase<RecorderDB>> | null = null;

export async function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<RecorderDB>('audio-recorder-db', 3, {
      upgrade(db, oldVersion, newVersion, transaction) {
        if (oldVersion < 1) {
          const store = db.createObjectStore('recordings', { keyPath: 'id' });
          store.createIndex('by-timestamp', 'timestamp');
          db.createObjectStore('settings');
        }
        if (oldVersion < 2) {
          const recordingsStore = transaction.objectStore('recordings');
          if (!recordingsStore.indexNames.contains('by-folder')) {
            recordingsStore.createIndex('by-folder', 'folderId');
          }
          if (!db.objectStoreNames.contains('folders')) {
            const foldersStore = db.createObjectStore('folders', { keyPath: 'id' });
            foldersStore.createIndex('by-timestamp', 'timestamp');
          }
        }
        if (oldVersion < 3) {
          if (!db.objectStoreNames.contains('notes')) {
            const notesStore = db.createObjectStore('notes', { keyPath: 'id' });
            notesStore.createIndex('by-timestamp', 'timestamp');
            notesStore.createIndex('by-folder', 'folderId');
          }
        }
      },
    });
  }
  return dbPromise;
}

export async function saveRecording(recording: Recording) {
  const db = await getDB();
  await db.put('recordings', recording);

  // Sync to Firebase if user is logged in
  if (auth.currentUser && navigator.onLine) {
    try {
      const storagePath = `recordings/${auth.currentUser.uid}/${recording.id}.webm`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, recording.blob);
      
      const userId = auth.currentUser.uid;
      
      const recordingDoc = {
        id: recording.id,
        name: recording.name,
        duration: recording.duration,
        timestamp: recording.timestamp,
        translatedText: recording.translatedText || '',
        folderId: recording.folderId || '',
        storagePath: storagePath,
        userId: userId
      };
      
      try {
        await setDoc(doc(firestore, 'recordings', recording.id), recordingDoc);
        await db.put('recordings', { ...recording, isSynced: true });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `recordings/${recording.id}`);
        } catch (e) {
          console.error('Failed to sync recording to Firebase:', e);
        }
      }
    } catch (error) {
      console.error('Error syncing recording to Firebase:', error);
    }
  }
}

export async function getRecordings(): Promise<Recording[]> {
  const db = await getDB();
  return db.getAllFromIndex('recordings', 'by-timestamp');
}

export async function getRecordingsByFolder(folderId: string): Promise<Recording[]> {
  const db = await getDB();
  return db.getAllFromIndex('recordings', 'by-folder', folderId);
}

export async function updateRecording(id: string, updates: Partial<Recording>) {
  const db = await getDB();
  const recording = await db.get('recordings', id);
  if (recording) {
    const updated = { ...recording, ...updates };
    await db.put('recordings', updated);
    
    if (auth.currentUser && navigator.onLine) {
      try {
        const userId = auth.currentUser.uid;

        const recordingDoc = {
          id: updated.id,
          name: updated.name,
          duration: updated.duration,
          timestamp: updated.timestamp,
          translatedText: updated.translatedText || '',
          folderId: updated.folderId || '',
          userId: userId
        };
        try {
          await setDoc(doc(firestore, 'recordings', id), recordingDoc, { merge: true });
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.WRITE, `recordings/${id}`);
          } catch (e) {
            console.error('Failed to update recording in Firebase:', e);
          }
        }
      } catch (error) {
        console.error('Error updating recording in Firebase:', error);
      }
    }
  }
}

export async function deleteRecording(id: string) {
  const db = await getDB();
  const recording = await db.get('recordings', id);
  await db.delete('recordings', id);

  if (auth.currentUser && navigator.onLine) {
    try {
      try {
        await deleteDoc(doc(firestore, 'recordings', id));
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.DELETE, `recordings/${id}`);
        } catch (e) {
          console.error('Failed to delete recording from Firebase:', e);
        }
      }
      const storagePath = `recordings/${auth.currentUser.uid}/${id}.webm`;
      const storageRef = ref(storage, storagePath);
      await deleteObject(storageRef).catch(() => {}); // Ignore error if file doesn't exist
    } catch (error) {
      console.error('Error deleting recording from Firebase:', error);
    }
  }
}

export async function saveNote(note: Note) {
  const db = await getDB();
  await db.put('notes', note);

  if (auth.currentUser && navigator.onLine) {
    try {
      const userId = auth.currentUser.uid;

      const noteDoc = {
        ...note,
        userId: userId
      };
      try {
        await setDoc(doc(firestore, 'notes', note.id), noteDoc);
        await db.put('notes', { ...note, isSynced: true });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `notes/${note.id}`);
        } catch (e) {
          console.error('Failed to sync note to Firebase:', e);
        }
      }
    } catch (error) {
      console.error('Error syncing note to Firebase:', error);
    }
  }
}

export async function getNotes(): Promise<Note[]> {
  const db = await getDB();
  return db.getAllFromIndex('notes', 'by-timestamp');
}

export async function getNotesByFolder(folderId: string): Promise<Note[]> {
  const db = await getDB();
  return db.getAllFromIndex('notes', 'by-folder', folderId);
}

export async function updateNote(id: string, updates: Partial<Note>) {
  const db = await getDB();
  const note = await db.get('notes', id);
  if (note) {
    const updated = { ...note, ...updates };
    await db.put('notes', updated);
    
    if (auth.currentUser && navigator.onLine) {
      try {
        try {
          await setDoc(doc(firestore, 'notes', id), { ...updated, userId: auth.currentUser.uid }, { merge: true });
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.WRITE, `notes/${id}`);
          } catch (e) {
            console.error('Failed to update note in Firebase:', e);
          }
        }
      } catch (error) {
        console.error('Error updating note in Firebase:', error);
      }
    }
  }
}

export async function deleteNote(id: string) {
  const db = await getDB();
  await db.delete('notes', id);

  if (auth.currentUser && navigator.onLine) {
    try {
      try {
        await deleteDoc(doc(firestore, 'notes', id));
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.DELETE, `notes/${id}`);
        } catch (e) {
          console.error('Failed to delete note from Firebase:', e);
        }
      }
    } catch (error) {
      console.error('Error deleting note from Firebase:', error);
    }
  }
}

export async function saveFolder(folder: Folder) {
  const db = await getDB();
  await db.put('folders', folder);

  if (auth.currentUser && navigator.onLine) {
    try {
      const userId = auth.currentUser.uid;

      const folderDoc = {
        ...folder,
        userId: userId,
      };
      await setDoc(doc(firestore, 'folders', folder.id), folderDoc);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `folders/${folder.id}`);
      } catch (e) {
        console.error('Failed to sync folder to Firebase:', e);
      }
    }
  }
}

export async function getFolders(): Promise<Folder[]> {
  const db = await getDB();
  return db.getAllFromIndex('folders', 'by-timestamp');
}

export async function deleteFolder(id: string) {
  const db = await getDB();
  
  // Delete all recordings in this folder
  const recordings = await db.getAllFromIndex('recordings', 'by-folder', id);
  for (const rec of recordings) {
    await deleteRecording(rec.id);
  }

  // Delete all notes in this folder
  const notes = await db.getAllFromIndex('notes', 'by-folder', id);
  for (const note of notes) {
    await deleteNote(note.id);
  }

  // Delete the folder itself
  await db.delete('folders', id);

  if (auth.currentUser && navigator.onLine) {
    try {
      await deleteDoc(doc(firestore, 'folders', id));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `folders/${id}`);
      } catch (e) {
        console.error('Failed to delete folder from Firebase:', e);
      }
    }
  }
}

export async function syncFromFirebase() {
  if (!auth.currentUser || !navigator.onLine) return;
  const db = await getDB();

  try {
    const userId = auth.currentUser.uid;

    // Sync Notes
    const notesQuery = query(collection(firestore, 'notes'), where('userId', '==', userId));
    let notesSnap;
    try {
      notesSnap = await getDocs(notesQuery);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'notes');
      } catch (e) {
        console.error('Failed to sync notes from Firebase:', e);
      }
      return;
    }
    for (const doc of notesSnap.docs) {
      const note = doc.data() as Note;
      await db.put('notes', { ...note, isSynced: true });
    }

    // Sync Recordings (Metadata only, blobs need to be fetched on demand or background)
    const recordingsQuery = query(collection(firestore, 'recordings'), where('userId', '==', userId));
    let recordingsSnap;
    try {
      recordingsSnap = await getDocs(recordingsQuery);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'recordings');
      } catch (e) {
        console.error('Failed to sync recordings from Firebase:', e);
      }
      return;
    }
    for (const doc of recordingsSnap.docs) {
      const data = doc.data();
      const existing = await db.get('recordings', data.id);
      if (!existing) {
        // Fetch blob from storage
        try {
          const storageRef = ref(storage, data.storagePath);
          const url = await getDownloadURL(storageRef);
          const response = await fetch(url);
          const blob = await response.blob();
          
          const recording: Recording = {
            id: data.id,
            name: data.name,
            duration: data.duration,
            timestamp: data.timestamp,
            translatedText: data.translatedText,
            folderId: data.folderId,
            blob: blob,
            isSynced: true
          };
          await db.put('recordings', recording);
        } catch (err) {
          console.error('Error fetching recording blob from storage:', err);
        }
      }
    }

    // Sync Folders
    const foldersQuery = query(collection(firestore, 'folders'), where('userId', '==', userId));
    let foldersSnap;
    try {
      foldersSnap = await getDocs(foldersQuery);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'folders');
      } catch (e) {
        console.error('Failed to sync folders from Firebase:', e);
      }
      return;
    }
    for (const doc of foldersSnap.docs) {
      const folder = doc.data() as Folder;
      await db.put('folders', folder);
    }
  } catch (error) {
    console.error('Error syncing from Firebase:', error);
  }
}

export interface UserProfile {
  uid: string;
  name: string;
  mobile: string;
  whatsapp?: string;
  state?: string;
  district?: string;
  country?: string;
  pincode?: string;
  village?: string;
  area?: string;
  address?: string;
  isProfileComplete: boolean;
  isBlocked?: boolean;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt: string;
  walletBalance: number;
  class?: string;
  board?: string;
}

export interface BankAccount {
  id: string;
  userId: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  accountHolderName: string;
  isVerified: boolean;
  timestamp: number;
}

export interface Withdrawal {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  bankAccountId: string;
  bankDetails: Partial<BankAccount>;
  status: 'pending' | 'approved' | 'rejected';
  timestamp: number;
  processedAt?: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOption: number;
  timer: number;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  questions: QuizQuestion[];
  type: 'admin' | 'ai';
  state?: string;
  board?: string;
  class?: string;
  subject?: string;
  chapter?: string;
  createdAt: number;
  createdBy: string;
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  timestamp: number;
  adminId?: string;
}

export async function getBankAccounts(userId: string): Promise<BankAccount[]> {
  try {
    const q = query(collection(firestore, 'bank_accounts'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data() as BankAccount).sort((a, b) => b.timestamp - a.timestamp);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bank_accounts');
    throw err;
  }
}

export async function addBankAccount(account: BankAccount) {
  try {
    await setDoc(doc(firestore, 'bank_accounts', account.id), account);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bank_accounts/${account.id}`);
    throw err;
  }
}

export async function deleteBankAccount(id: string) {
  try {
    await deleteDoc(doc(firestore, 'bank_accounts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `bank_accounts/${id}`);
    throw err;
  }
}

export async function requestWithdrawal(withdrawal: Withdrawal) {
  try {
    await setDoc(doc(firestore, 'withdrawals', withdrawal.id), withdrawal);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `withdrawals/${withdrawal.id}`);
    throw err;
  }
}

export async function getWithdrawals(userId?: string): Promise<Withdrawal[]> {
  try {
    const q = userId 
      ? query(collection(firestore, 'withdrawals'), where('userId', '==', userId))
      : query(collection(firestore, 'withdrawals'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data() as Withdrawal).sort((a, b) => b.timestamp - a.timestamp);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'withdrawals');
    throw err;
  }
}

export async function updateWithdrawalStatus(id: string, status: 'approved' | 'rejected') {
  try {
    await setDoc(doc(firestore, 'withdrawals', id), { 
      status, 
      processedAt: Date.now() 
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `withdrawals/${id}`);
    throw err;
  }
}

export async function saveQuiz(quiz: Quiz) {
  try {
    await setDoc(doc(firestore, 'quizzes', quiz.id), quiz);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `quizzes/${quiz.id}`);
    throw err;
  }
}

export async function getQuizzes(filters?: Partial<Quiz>): Promise<Quiz[]> {
  try {
    let q = query(collection(firestore, 'quizzes'));
    if (filters) {
      if (filters.type) q = query(q, where('type', '==', filters.type));
      if (filters.state) q = query(q, where('state', '==', filters.state));
      if (filters.board) q = query(q, where('board', '==', filters.board));
      if (filters.class) q = query(q, where('class', '==', filters.class));
      if (filters.subject) q = query(q, where('subject', '==', filters.subject));
      if (filters.chapter) q = query(q, where('chapter', '==', filters.chapter));
    }
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data() as Quiz).sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'quizzes');
    throw err;
  }
}

export async function deleteQuiz(id: string) {
  try {
    await deleteDoc(doc(firestore, 'quizzes', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `quizzes/${id}`);
    throw err;
  }
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  try {
    const q = query(collection(firestore, 'wallet_transactions'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data() as Transaction).sort((a, b) => b.timestamp - a.timestamp);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'wallet_transactions');
    throw err;
  }
}

export async function addTransaction(transaction: Transaction) {
  try {
    await setDoc(doc(firestore, 'wallet_transactions', transaction.id), transaction);
    
    // Update user balance
    const userRef = doc(firestore, 'users', transaction.userId);
    const userSnap = await getDocFromServer(userRef);
    if (userSnap.exists()) {
      const currentBalance = userSnap.data().walletBalance || 0;
      const newBalance = transaction.type === 'credit' 
        ? currentBalance + transaction.amount 
        : currentBalance - transaction.amount;
      await setDoc(userRef, { walletBalance: newBalance }, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `wallet_transactions/${transaction.id}`);
    throw err;
  }
}

export interface Complaint {
  id: string;
  userId: string;
  name: string;
  mobile: string;
  whatsapp?: string;
  title: string;
  description: string;
  pincode?: string;
  village?: string;
  area?: string;
  district?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  timestamp: number;
  status: 'pending' | 'resolved';
  reply?: string;
  replyTimestamp?: number;
}

export async function submitComplaint(complaint: Complaint) {
  if (!auth.currentUser) {
    throw new Error('You must be logged in to submit a complaint.');
  }
  if (!navigator.onLine) {
    throw new Error('You are offline. Please check your internet connection.');
  }
  try {
    await setDoc(doc(firestore, 'complaints', complaint.id), complaint);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `complaints/${complaint.id}`);
    throw err;
  }
}

export async function getComplaints(): Promise<Complaint[]> {
  if (!auth.currentUser) throw new Error('You must be logged in to view complaints.');
  if (!navigator.onLine) throw new Error('You are offline. Please check your internet connection.');
  try {
    const q = query(collection(firestore, 'complaints'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data() as Complaint).sort((a, b) => b.timestamp - a.timestamp);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'complaints');
    throw err;
  }
}

export async function getUserComplaints(userId: string): Promise<Complaint[]> {
  if (!auth.currentUser) throw new Error('You must be logged in to view your complaints.');
  if (!navigator.onLine) throw new Error('You are offline. Please check your internet connection.');
  try {
    const q = query(collection(firestore, 'complaints'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data() as Complaint).sort((a, b) => b.timestamp - a.timestamp);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'complaints');
    throw err;
  }
}

export async function updateComplaintStatus(id: string, status: 'pending' | 'resolved') {
  if (!auth.currentUser) throw new Error('You must be logged in to update complaint status.');
  if (!navigator.onLine) throw new Error('You are offline. Please check your internet connection.');
  try {
    await setDoc(doc(firestore, 'complaints', id), { status }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `complaints/${id}`);
    throw err;
  }
}

export async function updateComplaintReply(id: string, reply: string) {
  if (!auth.currentUser) throw new Error('You must be logged in to reply to a complaint.');
  if (!navigator.onLine) throw new Error('You are offline. Please check your internet connection.');
  try {
    await setDoc(doc(firestore, 'complaints', id), { 
      reply, 
      replyTimestamp: Date.now(),
      status: 'resolved'
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `complaints/${id}`);
    throw err;
  }
}

export async function deleteComplaint(id: string) {
  if (!auth.currentUser) throw new Error('You must be logged in to delete complaints.');
  if (!navigator.onLine) throw new Error('You are offline. Please check your internet connection.');
  try {
    await deleteDoc(doc(firestore, 'complaints', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `complaints/${id}`);
    throw err;
  }
}

export async function saveSetting(key: string, value: any, syncToFirebase: boolean = true) {
  if (value === undefined) value = null;
  const db = await getDB();
  await db.put('settings', value, key);
  
  // Dispatch local event so components can update immediately
  window.dispatchEvent(new Event('settings_updated'));

  // Sync to Firebase if admin or if we want global settings
  if (syncToFirebase && auth.currentUser && navigator.onLine) {
    try {
      console.log(`Syncing setting ${key} to Firebase...`);
      await setDoc(doc(firestore, 'settings', key), { value, updatedAt: new Date().toISOString() });
      console.log(`Successfully synced setting ${key} to Firebase.`);
    } catch (err: any) {
      console.error(`Error syncing setting ${key} to Firebase:`, err);
      // Re-throw so the caller knows it failed
      throw err;
    }
  }
}

export async function getSetting(key: string, forceRemote: boolean = false): Promise<any> {
  const db = await getDB();
  const localValue = await db.get('settings', key);
  
  // If not in local DB or forceRemote is true, try to fetch from Firestore (for global settings)
  if ((localValue === undefined || forceRemote) && navigator.onLine) {
    try {
      const docRef = doc(firestore, 'settings', key);
      const docSnap = await getDocFromServer(docRef);
      if (docSnap.exists()) {
        const remoteValue = docSnap.data().value;
        await db.put('settings', remoteValue, key);
        return remoteValue;
      }
    } catch (err) {
      // Ignore errors
    }
  }
  
  return localValue;
}
