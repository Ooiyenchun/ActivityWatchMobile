import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { formatDuration, startOfToday } from '@/lib/format';
import * as capture from '@/services/capture';
import * as eventQueue from '@/services/eventQueue';
import { useSyncStore } from '@/store/syncStore';

interface AppUsage {
  app: string;
  seconds: number;
}

function aggregateToday(): { total: number; apps: AppUsage[] } {
  const events = eventQueue.getEventsSince(startOfToday());
  const byApp = new Map<string, number>();
  let total = 0;
  for (const e of events) {
    byApp.set(e.data.app, (byApp.get(e.data.app) ?? 0) + e.duration);
    total += e.duration;
  }
  const apps = [...byApp.entries()]
    .map(([app, seconds]) => ({ app, seconds }))
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 10);
  return { total, apps };
}

export default function HomeScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const [usage, setUsage] = useState<{ total: number; apps: AppUsage[] }>({ total: 0, apps: [] });
  const [permissionGranted, setPermissionGranted] = useState(true);
  const refreshUnsyncedCount = useSyncStore((s) => s.refreshUnsyncedCount);

  useFocusEffect(
    useCallback(() => {
      const granted = capture.isPermissionGranted();
      setPermissionGranted(granted || !capture.isTrackingAvailable());
      if (granted) {
        capture.captureNewEvents();
        refreshUnsyncedCount();
      }
      setUsage(aggregateToday());
    }, [refreshUnsyncedCount]),
  );

  const maxSeconds = usage.apps[0]?.seconds ?? 1;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ThemedText type="title" style={styles.title}>
            Today
          </ThemedText>

          {!permissionGranted && (
            <Pressable onPress={() => capture.openUsageAccessSettings()}>
              <ThemedView type="backgroundElement" style={styles.banner}>
                <ThemedText type="smallBold">Usage access needed</ThemedText>
                <ThemedText type="small">
                  Tap here, then enable usage access for ActivityWatchMobile so the app can track
                  screen time.
                </ThemedText>
              </ThemedView>
            </Pressable>
          )}

          <ThemedView type="backgroundElement" style={styles.totalCard}>
            <ThemedText type="small">SCREEN TIME</ThemedText>
            <ThemedText type="title">{formatDuration(usage.total)}</ThemedText>
          </ThemedView>

          <View style={styles.appList}>
            {usage.apps.length === 0 && (
              <ThemedText type="small" style={styles.empty}>
                No activity captured yet. Open a few apps, then come back.
              </ThemedText>
            )}
            {usage.apps.map((a) => (
              <View key={a.app} style={styles.appRow}>
                <View style={styles.appHeader}>
                  <ThemedText type="smallBold" numberOfLines={1} style={styles.appName}>
                    {a.app}
                  </ThemedText>
                  <ThemedText type="small">{formatDuration(a.seconds)}</ThemedText>
                </View>
                <View style={[styles.barTrack, { backgroundColor: colors.backgroundElement }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: colors.text,
                        width: `${Math.max(4, (a.seconds / maxSeconds) * 100)}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  scroll: {
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
  },
  title: { marginBottom: Spacing.two },
  banner: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  totalCard: {
    padding: Spacing.four,
    borderRadius: Spacing.four,
    gap: Spacing.one,
  },
  appList: { gap: Spacing.three },
  empty: { textAlign: 'center', paddingVertical: Spacing.four },
  appRow: { gap: Spacing.one },
  appHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  appName: { flexShrink: 1 },
  barTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
});
