import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import * as Linking from 'expo-linking';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import {
  Alexandria_400Regular,
  Alexandria_500Medium,
  Alexandria_600SemiBold,
  Alexandria_700Bold,
} from '@expo-google-fonts/alexandria';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';
import { LanguageProvider } from '../src/i18n/LanguageContext';
import { SairProvider, useSair } from '../src/contexts/SairContext';
import { ToastBanner } from '../src/components/ToastBanner';

SplashScreen.preventAutoHideAsync().catch(() => null);

function RootNavigator() {
  const { colors } = useTheme();
  const { currentUser, authLoading } = useSair();
  const segments = useSegments();

  useEffect(() => {
    if (authLoading) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!currentUser && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (currentUser && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [currentUser, authLoading, segments]);

  // Deep-link when tapping an iOS notification
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      if (!data || !currentUser) return;
      const targetType = data.targetType;
      const targetId = typeof data.targetId === 'string' ? data.targetId : null;
      if (targetType === 'task' && targetId) {
        router.push({ pathname: '/task/[id]', params: { id: targetId } });
      } else if (targetType === 'note' && targetId) {
        router.push({ pathname: '/note/[id]', params: { id: targetId } });
      } else if (targetType === 'tasks') {
        router.push('/(tabs)/tasks');
      }
    });
    return () => sub.remove();
  }, [currentUser]);

  // Deep-link from iOS Widgets (sair://task/<id>, sair://note/<id>, sair://tasks, sair://notes)
  useEffect(() => {
    const handleDeepLink = (url: string | null) => {
      if (!url || !currentUser) return;
      const parsed = Linking.parse(url);
      const host = parsed.hostname || '';
      const path = (parsed.path || '').replace(/^\/+/, '');
      const segmentsList = [host, ...path.split('/')].filter(Boolean);
      const kind = segmentsList[0];
      const targetId = segmentsList[1];

      if (kind === 'task' && targetId) {
        router.push({ pathname: '/task/[id]', params: { id: targetId } });
      } else if (kind === 'note' && targetId) {
        router.push({ pathname: '/note/[id]', params: { id: targetId } });
      } else if (kind === 'tasks') {
        router.push('/(tabs)/tasks');
      } else if (kind === 'notes') {
        router.push('/(tabs)/notes');
      }
    };

    Linking.getInitialURL().then(handleDeepLink).catch(() => null);
    const sub = Linking.addEventListener('url', (event) => handleDeepLink(event.url));
    return () => sub.remove();
  }, [currentUser]);

  if (authLoading) {
    return (
      <View style={[styles.loadingWrap, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <StatusBar style={colors.statusBarStyle} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
          animation: 'default',
        }}
      >
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="task/[id]" />
        <Stack.Screen name="note/[id]" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="widget-settings" />
        <Stack.Screen
          name="task-form"
          options={{ presentation: 'modal', gestureEnabled: true }}
        />
        <Stack.Screen
          name="note-form"
          options={{ presentation: 'modal', gestureEnabled: true }}
        />
        <Stack.Screen
          name="notifications"
          options={{ presentation: 'modal', gestureEnabled: true }}
        />
      </Stack>
      <ToastBanner />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
    Alexandria_400Regular,
    Alexandria_500Medium,
    Alexandria_600SemiBold,
    Alexandria_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => null);
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <SairProvider>
              <RootNavigator />
            </SairProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
