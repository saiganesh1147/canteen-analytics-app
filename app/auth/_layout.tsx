import { Stack } from 'expo-router';
import { theme } from '../../components/Theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="wrapper" options={{ headerShown: false }} />
    </Stack>
  );
}
