import { CustomHeader } from '@/components/CustomHeader';
import { Stack } from 'expo-router';
import React from 'react';
import { useColorScheme } from 'react-native';

/**
 * Root navigation layout for the Expo Router app.
 *
 * This layout:
 * - Provides a single-stack navigator for the Todo List screen.
 * - Applies light/dark themed background colors based on the system theme.
 *
 * The actual Todo List UI lives in `app/index.tsx`, which is pushed into
 * this stack as the initial route.
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <Stack
      // screenOptions={{
      //   headerStyle: {
      //     backgroundColor:
      //       colorScheme === 'dark'
      //         ? Colors.dark.background
      //         : Colors.light.background,
      //   },
      //   headerTitleStyle: {
      //     color: colorScheme === 'dark' ? Colors.dark.text : Colors.light.text,
      //   },
      //   contentStyle: {
      //     backgroundColor:
      //       colorScheme === 'dark'
      //         ? Colors.dark.background
      //         : Colors.light.background,
      //   },
      // }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Todo List',
          header: ({ options }) => (
            <CustomHeader title={options.title ?? 'Todo List'} />
          ),
        }}
      />
    </Stack>
  );
}

