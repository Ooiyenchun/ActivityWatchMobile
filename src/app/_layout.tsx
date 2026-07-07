import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import * as capture from '@/services/capture';
import { maybeAutoSync } from '@/services/sync';
import { useSettingsStore } from '@/store/settingsStore';
import { useSyncStore } from '@/store/syncStore';

SplashScreen.preventAutoHideAsync();

function onAppForeground() {
  if (useSettingsStore.getState().trackingEnabled) {
    capture.captureNewEvents();
  }
  useSyncStore.getState().refreshUnsyncedCount();
  void maybeAutoSync();
}

export default function TabLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    onAppForeground();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') onAppForeground();
    });
    return () => sub.remove();
  }, []);
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AppTabs />
    </ThemeProvider>
  );
}
