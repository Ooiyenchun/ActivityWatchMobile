import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { timeAgo } from '@/lib/format';
import { checkServer, syncNow } from '@/services/sync';
import { useSettingsStore } from '@/store/settingsStore';
import { useSyncStore } from '@/store/syncStore';

export default function SyncScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const { status, error, sent, total, unsyncedCount, serverReachable, refreshUnsyncedCount } =
    useSyncStore();
  const lastSyncAt = useSettingsStore((s) => s.lastSyncAt);
  const serverUrl = useSettingsStore((s) => s.serverUrl);

  useFocusEffect(
    useCallback(() => {
      refreshUnsyncedCount();
      void checkServer();
    }, [refreshUnsyncedCount]),
  );

  const busy = status === 'checking' || status === 'syncing';

  const onSync = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await syncNow();
    const finalStatus = useSyncStore.getState().status;
    await Haptics.notificationAsync(
      finalStatus === 'success'
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error,
    );
  };

  const reachColor = serverReachable === true ? '#30A46C' : serverReachable === false ? '#E5484D' : colors.textSecondary;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <ThemedText type="title">Sync</ThemedText>

          <ThemedView type="backgroundElement" style={styles.card}>
            <View style={styles.row}>
              <ThemedText type="small">SERVER</ThemedText>
              <View style={[styles.dot, { backgroundColor: reachColor }]} />
            </View>
            <ThemedText type="smallBold" numberOfLines={1}>
              {serverUrl || 'Not configured — see Settings'}
            </ThemedText>
            <ThemedText type="small">
              {serverReachable === true
                ? 'Reachable'
                : serverReachable === false
                  ? 'Unreachable — events stay cached on the phone'
                  : 'Unknown'}
            </ThemedText>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="small">PENDING EVENTS</ThemedText>
            <ThemedText type="title">{unsyncedCount}</ThemedText>
            {lastSyncAt != null && (
              <ThemedText type="small">Last synced {timeAgo(lastSyncAt)}</ThemedText>
            )}
          </ThemedView>

          <Pressable
            onPress={onSync}
            disabled={busy || !serverUrl}
            style={({ pressed }) => [
              styles.syncButton,
              { backgroundColor: colors.text, opacity: busy || !serverUrl ? 0.4 : pressed ? 0.7 : 1 },
            ]}>
            {busy ? (
              <View style={styles.buttonInner}>
                <ActivityIndicator color={colors.background} />
                <ThemedText style={{ color: colors.background }} type="smallBold">
                  {status === 'checking' ? 'Checking…' : `Syncing ${sent}/${total}`}
                </ThemedText>
              </View>
            ) : (
              <ThemedText style={{ color: colors.background }} type="smallBold">
                Sync now
              </ThemedText>
            )}
          </Pressable>

          {status === 'success' && (
            <ThemedText type="small" style={styles.centered}>
              ✓ All events synced
            </ThemedText>
          )}
          {status === 'error' && error && (
            <ThemedText type="small" style={[styles.centered, { color: '#E5484D' }]}>
              {error}
            </ThemedText>
          )}
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  content: {
    flex: 1,
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
  },
  card: { padding: Spacing.four, borderRadius: Spacing.four, gap: Spacing.one },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  syncButton: {
    borderRadius: Spacing.four,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  buttonInner: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  centered: { textAlign: 'center' },
});
