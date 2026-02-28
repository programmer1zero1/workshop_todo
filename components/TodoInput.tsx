/**
 * `TodoInput` component
 *
 * - Purpose:
 *   Provides a reusable input row (text field + button) for creating new todos.
 *
 * - Props and functionality:
 *   - `value`: the current text value for the new todo.
 *   - `onChangeText`: called whenever the user types in the input.
 *   - `onSubmit`: called when the user presses the "Add" button or submits
 *     from the keyboard, so the parent can actually create the todo.
 *   - `loading`: optional flag to show a spinner while a todo is being saved.
 *
 * - Interaction with other components:
 *   This component is used by the main Todo List screen. It does not know
 *   about Firestore itself; the parent passes `onSubmit` which will call
 *   into the helpers from `@functions/firebaseTodo.js`.
 */

import React from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  Text,
  ActivityIndicator,
} from 'react-native';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  loading?: boolean;
};

export const TodoInput: React.FC<Props> = ({
  value,
  onChangeText,
  onSubmit,
  loading = false,
}) => {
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
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Add</Text>
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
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
  buttonDisabled: {
    backgroundColor: '#9BA1A6',
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

