import { Stack } from 'expo-router';
import { theme } from '../../src/theme';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="pregnancy" options={{ presentation: 'modal' }} />
      <Stack.Screen name="add-baby" options={{ presentation: 'modal' }} />
      <Stack.Screen name="add-measurement" options={{ presentation: 'modal' }} />
      <Stack.Screen name="share" options={{ presentation: 'modal' }} />
      <Stack.Screen name="alerts" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
