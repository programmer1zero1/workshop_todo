/**
 * Firebase-powered helper functions for the Todo feature.
 *
 * - Initializes a Firebase app (if it is not already initialized)
 * - Exposes small, focused helpers to:
 *   - add a todo
 *   - update a todo
 *   - delete a todo
 *   - subscribe to todos in real-time
 *
 * This file is intentionally written in plain JavaScript so it can be
 * imported from both JavaScript and TypeScript files in a React Native app.
 */

import { getApps, initializeApp } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';

/**
 * Firebase configuration is read from (in order):
 * 1. Expo env: EXPO_PUBLIC_FIREBASE_* (e.g. from .env or EAS env vars)
 * 2. expo.extra.firebase: loaded from google-services.json by app.config.js
 */
function getFirebaseConfig() {
  const fromEnv = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  };
  const envHasValues = Object.values(fromEnv).every(Boolean);
  if (envHasValues) return fromEnv;

  try {
    const Constants = require('expo-constants').default;
    const extra = Constants.expoConfig?.extra?.firebase;
    if (extra && extra.apiKey && extra.projectId && extra.appId) return extra;
  } catch (_) {}
  return fromEnv;
}

const firebaseConfig = getFirebaseConfig();

// Only initialize the app once, even if this file is imported multiple times.
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// A shared Firestore instance used by all helper functions in this file.
const db = getFirestore(app);

// Name of the Firestore collection where todos are stored.
export const TODOS_COLLECTION = 'todos';

/**
 * Shape of a todo object as it is used inside the application.
 *
 * @typedef {Object} Todo
 * @property {string} id - Firestore document ID.
 * @property {string} text - The text content of the todo.
 * @property {boolean} completed - Whether the todo has been completed.
 * @property {Date | null} createdAt - Creation time (converted from Firestore timestamp).
 */

/**
 * addTodo
 *
 * - What it does:
 *   Creates a new todo document in the `todos` Firestore collection.
 *
 * - How it connects with Firestore:
 *   Uses `addDoc` on a `collection(db, TODOS_COLLECTION)` reference and
 *   stores the todo text, a `completed` flag, and a server timestamp.
 *
 * - Expected input:
 *   @param {string} text - The text the user typed for the new todo.
 *
 * - Expected output:
 *   @returns {Promise<string>} Resolves to the new todo's Firestore document ID.
 */
export async function addTodo(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('addTodo: `text` must be a non-empty string');
  }

  const docRef = await addDoc(collection(db, TODOS_COLLECTION), {
    text: text.trim(),
    completed: false,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

/**
 * updateTodo
 *
 * - What it does:
 *   Updates an existing todo document with one or more fields, such as
 *   toggling `completed` or editing the todo text.
 *
 * - How it connects with Firestore:
 *   Builds a document reference with `doc(db, TODOS_COLLECTION, id)` and
 *   calls `updateDoc` with the provided partial fields.
 *
 * - Expected input:
 *   @param {string} id - The Firestore document ID of the todo to update.
 *   @param {Partial<{ text: string; completed: boolean }>} updates - Fields to merge.
 *
 * - Expected output:
 *   @returns {Promise<void>} Resolves when the update has been written.
 */
export async function updateTodo(id, updates) {
  if (!id) {
    throw new Error('updateTodo: `id` is required');
  }

  const ref = doc(db, TODOS_COLLECTION, id);
  await updateDoc(ref, updates);
}

/**
 * deleteTodo
 *
 * - What it does:
 *   Permanently removes a todo document from Firestore.
 *
 * - How it connects with Firestore:
 *   Resolves the document reference using `doc(db, TODOS_COLLECTION, id)`
 *   and calls `deleteDoc` to remove it.
 *
 * - Expected input:
 *   @param {string} id - The Firestore document ID of the todo to delete.
 *
 * - Expected output:
 *   @returns {Promise<void>} Resolves when the document has been deleted.
 */
export async function deleteTodo(id) {
  if (!id) {
    throw new Error('deleteTodo: `id` is required');
  }

  const ref = doc(db, TODOS_COLLECTION, id);
  await deleteDoc(ref);
}

/**
 * subscribeToTodos
 *
 * - What it does:
 *   Opens a real-time subscription to the `todos` collection and notifies
 *   your callback whenever the data changes (added/updated/deleted).
 *
 * - How it connects with Firestore:
 *   Uses `onSnapshot` on a `query(collection(db, TODOS_COLLECTION), orderBy('createdAt', 'desc'))`
 *   so that updates stream from Firestore to the client instantly.
 *
 * - Expected input:
 *   @param {(todos: Todo[]) => void} onTodos - Callback invoked with the
 *     latest array of todos every time Firestore sends an update.
 *   @param {(error: Error) => void} [onError] - Optional callback for errors.
 *
 * - Expected output:
 *   @returns {() => void} A function that you should call to unsubscribe
 *   from the Firestore listener (for example, in `useEffect` cleanup).
 */
export function subscribeToTodos(onTodos, onError) {
  const todosQuery = query(
    collection(db, TODOS_COLLECTION),
    orderBy('createdAt', 'desc'),
  );

  const unsubscribe = onSnapshot(
    todosQuery,
    (snapshot) => {
      const todos = snapshot.docs.map((snap) => {
        const data = snap.data();
        return {
          id: snap.id,
          text: data.text ?? '',
          completed: Boolean(data.completed),
          createdAt: data.createdAt?.toDate?.() ?? null,
        };
      });

      onTodos(todos);
    },
    (error) => {
      console.error('subscribeToTodos error:', error);
      if (onError) {
        onError(error);
      }
    },
  );

  return unsubscribe;
}

