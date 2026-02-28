# Todo App — Step-by-Step Demo Guide for Students

This guide builds the Todo app **from start to end in chunks**. Each chunk has **steps**, **the file to create or edit**, and **full code to copy-paste**. Follow the order; at the end you will have a working app with Firebase, add/complete/delete, pull-to-refresh, and bulk actions (complete all, delete all, selection mode).

---

## Prerequisites

- **Node.js** (v18 or later)
- **Expo CLI**: `npm install -g expo-cli` (or use `npx expo`)
- **Firebase project** with Firestore enabled
- **Android Studio** or **Xcode** (for device/emulator), or use **Expo Go** on your phone

---

## Chunk 0: Project setup

### Steps

1. Create a new Expo app with Expo Router:
   ```bash
   npx create-expo-app@latest workshop --template tabs
   ```
   Then remove the tabs and keep a single screen, or create a blank app and add router:
   ```bash
   cd workshop
   npx expo install expo-router react-native-safe-area-context react-native-screens
   ```

2. Install Firebase and dependencies:
   ```bash
   npm install firebase
   npx expo install expo-constants
   ```

3. Folder structure (create if missing):
   ```
   app/
     _layout.tsx
     index.tsx
   components/
   constants/
   functions/
   ```

---

## Chunk 1: Theme (colors)

**What we do:** Define light/dark colors so the app looks consistent.

### File to create: `constants/theme.ts`

**Steps:** Create the file and paste the code below.

```ts
import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
  },
};

export const Fonts = Platform.select({
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'system-ui', serif: 'Georgia', rounded: 'normal', mono: 'monospace' },
});
```

---

## Chunk 2: App layout (root navigator)

**What we do:** Set up the root Stack so the Todo screen has a header and correct background.

### File to edit: `app/_layout.tsx`

**Steps:** Replace the contents with the code below.

```tsx
import { Stack } from 'expo-router';
import React from 'react';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/theme';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colorScheme === 'dark' ? Colors.dark.background : Colors.light.background,
        },
        headerTitleStyle: {
          color: colorScheme === 'dark' ? Colors.dark.text : Colors.light.text,
        },
        contentStyle: {
          backgroundColor: colorScheme === 'dark' ? Colors.dark.background : Colors.light.background,
        },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Todo List' }} />
    </Stack>
  );
}
```

**CSS note:** No separate CSS file; React Native uses `StyleSheet` and inline styles. Colors come from `theme.ts`.

---

## Chunk 3: Firebase config (app.config.js + google-services.json)

**What we do:** Let the app read Firebase config from `google-services.json` so we don’t hardcode keys.

### Step 1: Get `google-services.json`

1. Open [Firebase Console](https://console.firebase.google.com) → your project.
2. Project settings → Your apps → Add app → Android (or use existing).
3. Download `google-services.json` and put it in the **project root** (same folder as `app/`).

### Step 2: Create `app.config.js`

**File to create:** `app.config.js` (in project root)

```js
const path = require('path');
const fs = require('fs');

function loadFirebaseConfigFromGoogleServices() {
  const filePath = path.resolve(__dirname, 'google-services.json');
  if (!fs.existsSync(filePath)) return null;
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const project = data.project_info;
  const client = data.client?.[0];
  if (!project || !client) return null;

  const projectId = project.project_id;
  const apiKey = client.api_key?.[0]?.current_key;
  const appId = client.client_info?.mobilesdk_app_id;
  if (!projectId || !apiKey || !appId) return null;

  return {
    apiKey,
    authDomain: `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: project.storage_bucket || `${projectId}.firebasestorage.app`,
    messagingSenderId: project.project_number || '',
    appId,
  };
}

const firebaseConfig = loadFirebaseConfigFromGoogleServices();

module.exports = ({ config }) => ({
  ...config,
  extra: { ...config?.extra, firebase: firebaseConfig },
});
```

---

## Chunk 4: Firestore helpers (add, update, delete, subscribe)

**What we do:** One place that talks to Firestore: add todo, update todo, delete todo, and subscribe to the list in real time.

### File to create: `functions/firebaseTodo.js`

**Steps:** Create the folder `functions/` if needed, then create `firebaseTodo.js` and paste the code below.

```js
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

function getFirebaseConfig() {
  try {
    const Constants = require('expo-constants').default;
    const extra = Constants.expoConfig?.extra?.firebase;
    if (extra?.apiKey && extra?.projectId && extra?.appId) return extra;
  } catch (_) {}
  return {};
}

const firebaseConfig = getFirebaseConfig();
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

export const TODOS_COLLECTION = 'todos';

export async function addTodo(text) {
  if (!text || typeof text !== 'string') throw new Error('addTodo: text must be a non-empty string');
  const docRef = await addDoc(collection(db, TODOS_COLLECTION), {
    text: text.trim(),
    completed: false,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateTodo(id, updates) {
  if (!id) throw new Error('updateTodo: id is required');
  await updateDoc(doc(db, TODOS_COLLECTION, id), updates);
}

export async function deleteTodo(id) {
  if (!id) throw new Error('deleteTodo: id is required');
  await deleteDoc(doc(db, TODOS_COLLECTION, id));
}

export function subscribeToTodos(onTodos, onError) {
  const q = query(collection(db, TODOS_COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const todos = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          text: data.text ?? '',
          completed: Boolean(data.completed),
          createdAt: data.createdAt?.toDate?.() ?? null,
        };
      });
      onTodos(todos);
    },
    (err) => {
      console.error('subscribeToTodos error:', err);
      if (onError) onError(err);
    }
  );
}
```

**Firestore rules:** In Firebase Console → Firestore → Rules, use for development:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /todos/{todoId} {
      allow read, write: if true;
    }
  }
}
```

---

## Chunk 5: Todo type and TodoItem component

**What we do:** Define the Todo shape and a single row: checkbox, text, delete button. Later we’ll add selection mode (circle).

### File to create: `components/TodoItem.tsx`

**Steps:** Create the file and paste the code below. This is the **basic** version (no selection mode yet).

```tsx
import React from 'react';
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native';

export type Todo = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date | null;
};

type Props = {
  todo: Todo;
  onToggleComplete: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
};

export const TodoItem: React.FC<Props> = ({ todo, onToggleComplete, onDelete }) => {
  const handleToggle = (e: GestureResponderEvent) => {
    e.stopPropagation();
    onToggleComplete(todo);
  };
  const handleDelete = (e: GestureResponderEvent) => {
    e.stopPropagation();
    onDelete(todo);
  };

  return (
    <Pressable
      onPress={handleToggle}
      style={({ pressed }) => [
        styles.container,
        todo.completed && styles.completedContainer,
        pressed && styles.pressedContainer,
      ]}
    >
      <View style={styles.checkbox}>
        {todo.completed && <View style={styles.checkboxInner} />}
      </View>
      <Text style={[styles.text, todo.completed && styles.completedText]} numberOfLines={2}>
        {todo.text}
      </Text>
      <Pressable onPress={handleDelete} style={styles.deleteButton}>
        <Text style={styles.deleteText}>✕</Text>
      </Pressable>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  completedContainer: { opacity: 0.7 },
  pressedContainer: { opacity: 0.92 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0a7ea4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxInner: {
    width: 12,
    height: 12,
    borderRadius: 4,
    backgroundColor: '#0a7ea4',
  },
  text: { flex: 1, fontSize: 16, color: '#11181C' },
  completedText: { textDecorationLine: 'line-through', color: '#687076' },
  deleteButton: { marginLeft: 12, paddingHorizontal: 8, paddingVertical: 4 },
  deleteText: { fontSize: 16, color: '#d11a2a' },
});
```

---

## Chunk 6: TodoInput component

**What we do:** Input field + “Add” button; parent controls the value and submit handler.

### File to create: `components/TodoInput.tsx`

```tsx
import React from 'react';
import { View, TextInput, StyleSheet, Pressable, Text, ActivityIndicator } from 'react-native';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  loading?: boolean;
};

export const TodoInput: React.FC<Props> = ({ value, onChangeText, onSubmit, loading = false }) => {
  const canSubmit = value.trim().length > 0 && !loading;

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Add a new todo..."
        placeholderTextColor="#9BA1A6"
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={canSubmit ? onSubmit : undefined}
        returnKeyType="done"
      />
      <Pressable
        onPress={onSubmit}
        disabled={!canSubmit}
        style={({ pressed }) => [
          styles.button,
          (!canSubmit || loading) && styles.buttonDisabled,
          pressed && canSubmit && styles.buttonPressed,
        ]}
      >
        {loading ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.buttonText}>Add</Text>}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E3E6',
    paddingHorizontal: 12,
    marginRight: 8,
    fontSize: 16,
    color: '#11181C',
    backgroundColor: '#ffffff',
  },
  button: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#0a7ea4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { backgroundColor: '#9BA1A6' },
  buttonPressed: { transform: [{ scale: 0.97 }] },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
```

---

## Chunk 7: TodoList component (basic)

**What we do:** Show a list of todos with `FlatList`; empty state when there are no todos.

### File to create: `components/TodoList.tsx`

```tsx
import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Todo, TodoItem } from './TodoItem';

type Props = {
  todos: Todo[];
  onToggleComplete: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
};

export const TodoList: React.FC<Props> = ({ todos, onToggleComplete, onDelete }) => {
  if (!todos.length) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>No todos yet</Text>
        <Text style={styles.emptySubtitle}>Add your first task to get started.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={todos}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      renderItem={({ item }) => (
        <TodoItem
          todo={item}
          onToggleComplete={onToggleComplete}
          onDelete={onDelete}
        />
      )}
    />
  );
};

const styles = StyleSheet.create({
  listContent: { paddingTop: 4, paddingHorizontal: 2, paddingBottom: 24 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#11181C', marginBottom: 4 },
  emptySubtitle: { fontSize: 14, color: '#687076', textAlign: 'center' },
});
```

---

## Chunk 8: Main screen — subscription, add, complete, delete

**What we do:** Connect the UI to Firestore: subscribe to todos, add new ones, toggle complete, delete with confirmation.

### File to edit: `app/index.tsx`

**Steps:** Replace the contents with the code below. Imports use paths relative to `app/` (e.g. `../components/`, `../functions/`).

```tsx
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TodoInput } from '../components/TodoInput';
import type { Todo } from '../components/TodoItem';
import { TodoList } from '../components/TodoList';
import { Colors } from '../constants/theme';
import { addTodo, deleteTodo, subscribeToTodos, updateTodo } from '../functions/firebaseTodo';

export default function TodoScreen() {
  const [newTodoText, setNewTodoText] = useState('');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isDark = useColorScheme() === 'dark';

  useEffect(() => {
    const unsubscribe = subscribeToTodos(
      (nextTodos: Todo[]) => {
        setTodos(nextTodos);
        setInitialLoading(false);
        setErrorMessage(null);
      },
      (error: Error) => {
        setErrorMessage('Could not load todos. Try again.');
        setInitialLoading(false);
      }
    );
    return () => unsubscribe?.();
  }, []);

  const handleAddTodo = useCallback(async () => {
    const trimmed = newTodoText.trim();
    if (!trimmed) return;
    try {
      setSaving(true);
      await addTodo(trimmed);
      setNewTodoText('');
    } catch (e) {
      Alert.alert('Error', 'Unable to add todo.');
    } finally {
      setSaving(false);
    }
  }, [newTodoText]);

  const handleToggleComplete = useCallback(async (todo: Todo) => {
    try {
      await updateTodo(todo.id, { completed: !todo.completed });
    } catch (e) {
      Alert.alert('Error', 'Unable to update todo.');
    }
  }, []);

  const handleDeleteTodo = useCallback((todo: Todo) => {
    Alert.alert('Delete todo', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTodo(todo.id);
          } catch (e) {
            Alert.alert('Error', 'Unable to delete todo.');
          }
        },
      },
    ]);
  }, []);

  const backgroundColor = isDark ? Colors.dark.background : Colors.light.background;
  const textColor = isDark ? Colors.dark.text : Colors.light.text;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Pressable style={styles.container} onPress={() => Keyboard.dismiss()} pointerEvents="box-none">
        <Text style={[styles.title, { color: textColor }]}>My Todos</Text>
        <Text style={[styles.subtitle, { color: textColor }]}>All changes sync in real-time via Firestore.</Text>

        <TodoInput
          value={newTodoText}
          onChangeText={setNewTodoText}
          onSubmit={handleAddTodo}
          loading={saving}
        />

        {initialLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0a7ea4" />
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
            <TodoList
              todos={todos}
              onToggleComplete={handleToggleComplete}
              onDelete={handleDeleteTodo}
            />
          </View>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 14, marginBottom: 12, opacity: 0.8 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14, color: '#687076' },
  listContainer: { flex: 1 },
  errorText: { color: '#d11a2a', marginBottom: 8, textAlign: 'center' },
});
```

**Run the app:** `npx expo start`. You should see add, complete, and delete working with Firestore.

---

## Chunk 9: Pull to refresh

**What we do:** Add `RefreshControl` to the list and a short “refreshing” state.

### Step 1: Update `app/index.tsx`

- Add state: `const [refreshing, setRefreshing] = useState(false);`
- Add handler:
  ```ts
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setErrorMessage(null);
    setTimeout(() => setRefreshing(false), 800);
  }, []);
  ```
- Pass to `TodoList`: `refreshing={refreshing} onRefresh={onRefresh} refreshTintColor={isDark ? Colors.dark.tint : Colors.light.tint}`

### Step 2: Update `components/TodoList.tsx`

- Add props: `refreshing?: boolean; onRefresh?: () => void; refreshTintColor?: string;`
- Import: `RefreshControl` from `react-native`.
- Before the `FlatList`, define:
  ```tsx
  const refreshControl = onRefresh && refreshTintColor
    ? <RefreshControl refreshing={refreshing!} onRefresh={onRefresh!} tintColor={refreshTintColor} />
    : undefined;
  ```
- Add to `FlatList`: `refreshControl={refreshControl}`

For empty state, wrap the empty view in a `ScrollView` and pass the same `refreshControl` so pull-to-refresh works when the list is empty.

---

## Chunk 10: Selection mode (long-press, circles on all rows)

**What we do:** Long-press any row → show a **circle** on every row (hide checkbox and delete). Tap row or circle to select/deselect. One global “selection mode” flag.

### Step 1: State and handlers in `app/index.tsx`

Add state:

```ts
const [selectionModeActive, setSelectionModeActive] = useState(false);
const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
```

Add handlers:

```ts
const handleLongPressItem = useCallback(() => setSelectionModeActive(true), []);

const toggleSelect = useCallback((id: string) => {
  setSelectedIds((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
}, []);
```

Pass to `TodoList`: `selectionModeActive`, `selectedIds`, `onLongPressItem={handleLongPressItem}`, `onToggleSelect={toggleSelect}`.

### Step 2: Update `components/TodoList.tsx`

- Add props: `selectionModeActive?: boolean`, `selectedIds?: Set<string>`, `onLongPressItem?: () => void`, `onToggleSelect?: (id: string) => void`.
- In `renderItem`, pass to each `TodoItem`:
  - `selectionModeActive={selectionModeActive}`
  - `selected={selectedIds.has(item.id)}`
  - `onLongPress={onLongPressItem}`
  - `onToggleSelect={onToggleSelect ? (t) => onToggleSelect(t.id) : undefined}`

### Step 3: Update `components/TodoItem.tsx`

- Add props: `selectionModeActive?: boolean`, `selected?: boolean`, `onLongPress?: () => void`, `onToggleSelect?: (todo: Todo) => void`.
- On the main `Pressable`: add `onLongPress={onLongPress}`, `delayLongPress={400}`.
- `onPress`: if `selectionModeActive` call `onToggleSelect?.(todo)`, else call `onToggleComplete(todo)`.
- **When `selectionModeActive`:** render only a **circle** (left) + **text** (no checkbox, no delete). Circle: empty circle; when `selected`, fill it and add a border to the card.
- **When not `selectionModeActive`:** render checkbox + text + delete as before.

**Styles to add in TodoItem:** `selectWrap`, `selectCircle`, `selectCircleFilled`, `selectCircleInner`, `selectedContainer` (e.g. `borderColor: '#0a7ea4'` when selected). Keep `container` with `borderWidth: 2, borderColor: 'transparent'` so selected state only changes the border color.

---

## Chunk 11: Bulk actions (Complete all, Delete all, selected) + Done

**What we do:** Two buttons above the list: “Complete all” and “Delete all”. When any item is selected, labels become “Complete selected (n)” and “Delete selected (n)”. When in selection mode, show a “Done” button to exit and clear selection.

### In `app/index.tsx`

1. Compute which ids to complete/delete:
   - If `selectedIds.size > 0`: use selected ids; else use all todo ids.
2. `handleCompleteAllOrSelected`: loop over those ids and call `updateTodo(id, { completed: true })` for each incomplete todo; then `setSelectedIds(new Set())`.
3. `handleDeleteAllOrSelected`: `Alert.alert` with title/message “Delete all” or “Delete selected (n)”; on confirm, loop and `deleteTodo(id)`, then clear selection.
4. In the JSX (when `todos.length > 0`), add a row above `TodoList`:
   - If `selectionModeActive`, a **Done** button that calls `setSelectionModeActive(false)` and `setSelectedIds(new Set())`.
   - **Complete all** / **Complete selected (n)** button: `onPress={handleCompleteAllOrSelected}`.
   - **Delete all** / **Delete selected (n)** button: `onPress={handleDeleteAllOrSelected}`.

**Styles:** e.g. `actionsRow` (flexDirection: 'row', gap: 10), `doneButton` (border only), `actionButton` (flex: 1, background color), `actionButtonText` (white, bold).

---

## Chunk 12 (optional): Custom header

**What we do:** Replace the default Stack header with a custom component that has padding and safe area.

### File to create: `components/CustomHeader.tsx`

```tsx
import React from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/theme';

export function CustomHeader({ title = 'Todo List' }: { title?: string }) {
  const isDark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const backgroundColor = isDark ? Colors.dark.background : Colors.light.background;
  const textColor = isDark ? Colors.dark.text : Colors.light.text;

  return (
    <View style={[styles.header, { backgroundColor, paddingTop: insets.top + 4 }]}>
      <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 4, paddingHorizontal: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  title: { fontSize: 22, fontWeight: '600' },
});
```

In `app/_layout.tsx`, for the index screen set:

```ts
options={{
  title: 'Todo List',
  header: () => <CustomHeader title="Todo List" />,
}}
```

(Use the correct import path for `CustomHeader`, e.g. `../components/CustomHeader`.)

---

## Quick checklist

| Chunk | What you get |
|-------|----------------|
| 0 | Project + Firebase deps |
| 1 | Theme colors |
| 2 | Root layout with header |
| 3 | Firebase config from google-services.json |
| 4 | Firestore helpers (add, update, delete, subscribe) |
| 5 | TodoItem (checkbox, text, delete) |
| 6 | TodoInput (input + Add button) |
| 7 | TodoList (FlatList + empty state) |
| 8 | Main screen wired to Firestore (full CRUD) |
| 9 | Pull to refresh |
| 10 | Selection mode (long-press → circles; tap to select) |
| 11 | Complete all / Delete all / selected + Done button |
| 12 | Custom header (optional) |

---

## Running the app

1. Ensure `google-services.json` is in the project root and Firestore rules allow read/write for `todos` (e.g. the rule in Chunk 4).
2. Start: `npx expo start`.
3. Press `a` for Android or `i` for iOS (or scan with Expo Go).

If you hit “Missing or insufficient permissions”, check Firestore rules. If the app doesn’t load config, check that `app.config.js` and `google-services.json` are correct.

This completes the step-by-step demo guide. Each chunk has the exact steps and code so students can copy-paste and run the app from start to end.
