/**
 * `TodoList` component
 *
 * - Purpose:
 *   Displays a scrollable list of todos using `FlatList`. It is responsible
 *   only for layout and rendering each row via `TodoItem`, not for data
 *   fetching or Firestore logic.
 *
 * - Props and functionality:
 *   - `todos`: array of todo objects to render.
 *   - `onToggleComplete`: callback to toggle a todo's completion state.
 *   - `onDelete`: callback to delete a todo.
 *
 * - Interaction with other components:
 *   - Uses the `TodoItem` component to render each row.
 *   - Consumed by the main Todo List screen, which passes down the todo data
 *     that comes from Firestore through the helpers in `@functions/firebaseTodo.js`.
 */

import React from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Todo, TodoItem } from './TodoItem';

type Props = {
  todos: Todo[];
  onToggleComplete: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  refreshTintColor?: string;
};

export const TodoList: React.FC<Props> = ({
  todos,
  onToggleComplete,
  onDelete,
  refreshing = false,
  onRefresh,
  refreshTintColor,
}) => {
  const refreshControl =
    onRefresh && refreshTintColor ? (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={refreshTintColor}
      />
    ) : undefined;

  if (!todos.length) {
    return (
      <ScrollView
        contentContainerStyle={styles.emptyScrollContent}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>No todos yet</Text>
          <Text style={styles.emptySubtitle}>
            Add your first task to get started.
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <FlatList
      data={todos}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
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
  listContent: {
    paddingTop: 4,
    paddingHorizontal: 2,
    paddingBottom: 24,
  },
  emptyScrollContent: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#11181C',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#687076',
    textAlign: 'center',
  },
});

