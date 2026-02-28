/**
 * `TodoItem` component
 *
 * - Purpose:
 *   Renders a single todo row with its text, completion state, and actions
 *   so that the main Todo List screen can stay small and focused.
 *
 * - Props and functionality:
 *   - `todo`: the todo data (id, text, completed) to display.
 *   - `onToggleComplete`: called when the user taps the row to toggle
 *     its completed state.
 *   - `onDelete`: called when the user taps the delete button.
 *
 * - Interaction with other components:
 *   This component does not talk to Firebase directly. Instead, it
 *   notifies its parent list/screen via the callback props, and the
 *   parent decides how to update Firestore using the helpers from
 *   `@functions/firebaseTodo.js`.
 */

import React from 'react';
import {
    GestureResponderEvent,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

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

export const TodoItem: React.FC<Props> = ({
  todo,
  onToggleComplete,
  onDelete,
}) => {
  const handleToggle = (event: GestureResponderEvent) => {
    event.stopPropagation();
    onToggleComplete(todo);
  };

  const handleDelete = (event: GestureResponderEvent) => {
    event.stopPropagation();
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
      <Text
        style={[styles.text, todo.completed && styles.completedText]}
        numberOfLines={2}
      >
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
  completedContainer: {
    opacity: 0.7,
  },
  pressedContainer: {
    opacity: 0.92,
  },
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
  text: {
    flex: 1,
    fontSize: 16,
    color: '#11181C',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#687076',
  },
  deleteButton: {
    marginLeft: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  deleteText: {
    fontSize: 16,
    color: '#d11a2a',
  },
});

