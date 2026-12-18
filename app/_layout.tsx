import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { FamilyProvider, useFamily } from '../src/context/FamilyContext';
import { configureSDK } from '../src/services/subscription.service';
import { loadPersistedLanguage } from '../src/i18n';
import { Loading } from '../src/components/ui';
import { theme } from '../src/theme';

/**
 * Decide para onde cada pessoa vai:
 *  - sem login → (auth)
 *  - médico → (doctor)
 *  - mãe sem consentimento LGPD ou sem gestação/bebê cadastrados → onboarding
 *  - mãe → (app)
 */
function RootNavigator() {
  const { user, profile, initialized } = useAuth();
  const { pregnancy, babies, loading: familyLoading } = useFamily();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    configureSDK();
    loadPersistedLanguage();
  }, []);

  const waitingProfile = !!user && !profile;
  const ready = initialized && !waitingProfile && !(profile?.role === 'mother' && familyLoading);

  useEffect(() => {
    if (!ready) return;
    const group = segments[0] as string | undefined;
    const sharedRoutes = ['settings', 'premium', 'add-document', 'access-log'];
    if (group && sharedRoutes.includes(group) && user) return;

    if (!user) {
      if (group !== '(auth)') router.replace('/(auth)/login');
      return;
    }
    if (profile?.role === 'doctor') {
      if (group !== '(doctor)') router.replace('/(doctor)');
      return;
    }
    const needsOnboarding = !profile?.health_consent_at || (!pregnancy && babies.length === 0);
    if (needsOnboarding) {
      if (group !== 'onboarding') router.replace('/onboarding');
      return;
    }
    if (group !== '(app)') router.replace('/(app)');
  }, [ready, user, profile, pregnancy, babies.length, segments]);

  if (!ready) {
    return (
      <>
        <StatusBar style="dark" />
        <Loading />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="(doctor)" />
        <Stack.Screen name="add-document" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="premium" options={{ presentation: 'modal' }} />
        <Stack.Screen name="access-log" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg }}>
      <SafeAreaProvider>
        <AuthProvider>
          <FamilyProvider>
            <RootNavigator />
          </FamilyProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
