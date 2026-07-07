import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getServerInfo } from '@/api/awClient';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import * as capture from '@/services/capture';
import { getBucketId, useSettingsStore } from '@/store/settingsStore';

export default function SettingsScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const settings = useSettingsStore();
  const [urlDraft, setUrlDraft] = useState(settings.serverUrl);
  const [hostDraft, setHostDraft] = useState(settings.hostname);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setPermissionGranted(capture.isPermissionGranted());
    }, []),
  );

  const onTest = async () => {
    const url = urlDraft.trim().replace(/\/+$/, '');
    settings.setServerUrl(url);
    settings.setHostname(hostDraft);
    setTestResult('Testing…');
    try {
      const info = await getServerInfo(url);
      setTestResult(`✓ Connected — ActivityWatch ${info.version} on ${info.hostname}`);
    } catch {
      setTestResult('✗ Could not reach server. Same Wi-Fi? Is aw-server listening on the LAN?');
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.backgroundElement, color: colors.text },
  ];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ThemedText type="title">Settings</ThemedText>

          <View style={styles.field}>
            <ThemedText type="small">AW SERVER URL</ThemedText>
            <TextInput
              style={inputStyle}
              value={urlDraft}
              onChangeText={setUrlDraft}
              placeholder="http://192.168.1.10:5600"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </View>

          <View style={styles.field}>
            <ThemedText type="small">DEVICE HOSTNAME</ThemedText>
            <TextInput
              style={inputStyle}
              value={hostDraft}
              onChangeText={setHostDraft}
              placeholder="my-phone"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <ThemedText type="small">
              Bucket: {getBucketId(hostDraft.trim() || 'my-phone')}
            </ThemedText>
          </View>

          <Pressable
            onPress={onTest}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: colors.text, opacity: pressed ? 0.7 : 1 },
            ]}>
            <ThemedText style={{ color: colors.background }} type="smallBold">
              Save & test connection
            </ThemedText>
          </Pressable>
          {testResult && <ThemedText type="small">{testResult}</ThemedText>}

          <ThemedView type="backgroundElement" style={styles.card}>
            <View style={styles.rowBetween}>
              <ThemedText type="smallBold">Tracking</ThemedText>
              <Switch
                value={settings.trackingEnabled}
                onValueChange={settings.setTrackingEnabled}
              />
            </View>
            <ThemedText type="small">
              Captures which apps you use via Android usage stats.
            </ThemedText>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.card}>
            <View style={styles.rowBetween}>
              <ThemedText type="smallBold">Usage access</ThemedText>
              <ThemedText type="small">{permissionGranted ? '✓ granted' : 'not granted'}</ThemedText>
            </View>
            {!permissionGranted && (
              <Pressable onPress={() => capture.openUsageAccessSettings()}>
                <ThemedText type="small" style={styles.link}>
                  Open system settings →
                </ThemedText>
              </Pressable>
            )}
          </ThemedView>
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
  field: { gap: Spacing.one },
  input: {
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  button: {
    borderRadius: Spacing.four,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  card: { padding: Spacing.four, borderRadius: Spacing.four, gap: Spacing.two },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { textDecorationLine: 'underline' },
});
