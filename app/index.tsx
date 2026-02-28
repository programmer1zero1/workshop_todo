/**
 * Main Todo List screen
 *
 * - How the UI works:
 *   - Uses `TodoInput` for adding new todos.
 *   - Uses `TodoList` to display all todos, each rendered as a `TodoItem`.
 *   - Shows loading and error states so users get feedback while data
 *     is loading from or being written to Firestore.
 *
 * - How it uses `@functions/firebaseTodo.js`:
 *   - On mount, calls `subscribeToTodos` to open a real-time listener
 *     to the Firestore `todos` collection, updating local state whenever
 *     changes arrive from the server.
 *   - When the user adds a todo, calls `addTodo` to write a new document.
 *   - When the user toggles completion or edits a todo, calls `updateTodo`.
 *   - When the user deletes a todo, calls `deleteTodo`.
 *
 * The screen itself does not know the details of the Firestore schema.
 * It delegates all database work to the helper functions in
 * `@functions/firebaseTodo.js` and focuses on orchestrating state and UI.
 */

import { useNavigation } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TodoInput } from "../components/TodoInput";
import type { Todo } from "../components/TodoItem";
import { TodoList } from "../components/TodoList";
import { Colors } from "../constants/theme";
import {
  addTodo,
  deleteTodo,
  subscribeToTodos,
  updateTodo,
} from '../functions/firebaseTodo';

export default function TodoScreen() {
  // Local UI state for the todo text input.
  const [newTodoText, setNewTodoText] = useState('');

  // Collection of todos kept in sync with Firestore via `subscribeToTodos`.
  const [todos, setTodos] = useState<Todo[]>([]);

  // Flags to show user feedback during async operations.
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const navigation = useNavigation();

  // useLayoutEffect(() => {
  //   navigation.setOptions({
  //     header: () => <CustomHeader title="Todo List" />,
  //   });
  // }, [navigation]);

  /**
   * Real-time Firestore subscription:
   *
   * - On mount, calls `subscribeToTodos` from `@functions/firebaseTodo.js`
   *   to start listening to the `todos` collection.
   * - The subscription pushes updates into local React state (`setTodos`),
   *   which automatically re-renders the list.
   * - On unmount, calls the unsubscribe function returned by
   *   `subscribeToTodos` to avoid memory leaks.
   */
  useEffect(() => {
    const unsubscribe = subscribeToTodos(
      (nextTodos: Todo[]) => {
        setTodos(nextTodos);
        setInitialLoading(false);
        setErrorMessage(null);
      },
      (error: Error) => {
        console.error('Todo subscription error', error);
        setErrorMessage('Could not load todos. Pull to refresh or try again.');
        setInitialLoading(false);
      },
    );

    return () => {
      unsubscribe?.();
    };
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setErrorMessage(null);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  /**
   * Handler to add a new todo:
   * - Validates the input.
   * - Uses `addTodo` to create a new document in Firestore.
   * - Relies on the real-time listener to show the new item in the list.
   */
  const handleAddTodo = useCallback(async () => {
    const trimmed = newTodoText.trim();
    if (!trimmed) {
      return;
    }

    try {
      setSaving(true);
      await addTodo(trimmed);
      setNewTodoText('');
    } catch (error) {
      console.error('Error adding todo', error);
      Alert.alert('Error', 'Unable to add todo. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [newTodoText]);

  /**
   * Handler to toggle a todo's completion:
   * - Calls `updateTodo` with the opposite `completed` value.
   * - Firestore triggers the subscription, which updates the list.
   */
  const handleToggleComplete = useCallback(async (todo: Todo) => {
    try {
      await updateTodo(todo.id, { completed: !todo.completed });
    } catch (error) {
      console.error('Error updating todo', error);
      Alert.alert('Error', 'Unable to update todo. Please try again.');
    }
  }, []);

  /**
   * Handler to delete a todo:
   * - Confirms with the user.
   * - Calls `deleteTodo` to remove the document from Firestore.
   */
  const handleDeleteTodo = useCallback((todo: Todo) => {
    Alert.alert('Delete todo', 'Are you sure you want to delete this todo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTodo(todo.id);
          } catch (error) {
            console.error('Error deleting todo', error);
            Alert.alert('Error', 'Unable to delete todo. Please try again.');
          }
        },
      },
    ]);
  }, []);

  const backgroundColor = isDark
    ? Colors.dark.background
    : Colors.light.background;
  const textColor = isDark ? Colors.dark.text : Colors.light.text;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Pressable
        pointerEvents="box-none"
        onPress={() => Keyboard.dismiss()}
        style={styles.container}
      >
        <Text style={[styles.title, { color: textColor }]}>My Todos</Text>
        <Text style={[styles.subtitle, { color: textColor }]}>
          Stay on top of your tasks. All changes sync in real-time via
          Firestore.
        </Text>

        <TodoInput
          value={newTodoText}
          onChangeText={setNewTodoText}
          onSubmit={handleAddTodo}
          loading={saving}
        />

        {initialLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0a7ea4" />
            <Text style={styles.loadingText}>Loading your todos...</Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {errorMessage ? (
              <Text style={styles.errorText}>{errorMessage}</Text>
            ) : null}

            <TodoList
              todos={todos}
              onToggleComplete={handleToggleComplete}
              onDelete={handleDeleteTodo}
              refreshing={refreshing}
              onRefresh={onRefresh}
              refreshTintColor={isDark ? Colors.dark.tint : Colors.light.tint}
            />
          </View>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 12,
    opacity: 0.8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#687076',
  },
  listContainer: {
    flex: 1,
  },
  errorText: {
    color: '#d11a2a',
    marginBottom: 8,
    textAlign: 'center',
  },
});

