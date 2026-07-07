import * as Network from 'expo-network';

import * as awClient from '@/api/awClient';
import * as capture from '@/services/capture';
import * as eventQueue from '@/services/eventQueue';
import { getBucketId, useSettingsStore } from '@/store/settingsStore';
import { useSyncStore } from '@/store/syncStore';

const BATCH_SIZE = 100;

/** Ping the configured server; updates the reachability indicator. */
export async function checkServer(): Promise<boolean> {
  const { serverUrl } = useSettingsStore.getState();
  const sync = useSyncStore.getState();
  if (!serverUrl) {
    sync.setServerReachable(null);
    return false;
  }
  try {
    await awClient.getServerInfo(serverUrl);
    sync.setServerReachable(true);
    return true;
  } catch {
    sync.setServerReachable(false);
    return false;
  }
}

/**
 * Capture fresh usage data, then push all unsynced events in batches.
 * Events are only marked synced after the server confirms each batch,
 * so a failure mid-way never loses data (at-least-once delivery).
 */
export async function syncNow(): Promise<void> {
  const settings = useSettingsStore.getState();
  const sync = useSyncStore.getState();

  if (sync.status === 'syncing' || sync.status === 'checking') return;
  if (!settings.serverUrl) {
    sync.setStatus('error', 'No server URL configured');
    return;
  }

  try {
    sync.setStatus('checking');
    capture.captureNewEvents();
    sync.refreshUnsyncedCount();

    await awClient.getServerInfo(settings.serverUrl);
    sync.setServerReachable(true);

    const bucketId = getBucketId(settings.hostname);
    await awClient.ensureBucket(settings.serverUrl, bucketId, settings.hostname);

    const total = eventQueue.unsyncedCount();
    sync.setStatus('syncing');
    sync.setProgress(0, total);

    let sent = 0;
    while (true) {
      const batch = eventQueue.getUnsyncedEvents(BATCH_SIZE);
      if (batch.length === 0) break;
      await awClient.postEvents(
        settings.serverUrl,
        bucketId,
        batch.map(({ id, synced, ...awEvent }) => awEvent),
      );
      eventQueue.markSynced(batch.map((e) => e.id));
      sent += batch.length;
      sync.setProgress(sent, total);
      sync.refreshUnsyncedCount();
    }

    eventQueue.pruneSynced();
    settings.setLastSyncAt(Date.now());
    sync.setStatus('success');
  } catch (err) {
    sync.setServerReachable(false);
    sync.setStatus('error', err instanceof Error ? err.message : String(err));
  } finally {
    sync.refreshUnsyncedCount();
  }
}

/**
 * Opportunistic sync: only when on Wi-Fi and the server answers the ping.
 * Called on app foreground — silently does nothing when away from home.
 */
export async function maybeAutoSync(): Promise<void> {
  const { serverUrl } = useSettingsStore.getState();
  if (!serverUrl) return;
  const state = await Network.getNetworkStateAsync();
  if (!state.isConnected || state.type !== Network.NetworkStateType.WIFI) return;
  if (await checkServer()) {
    await syncNow();
  }
}
