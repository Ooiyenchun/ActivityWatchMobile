import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandMMKVStorage } from '@/lib/storage';

interface SettingsState {
  /** e.g. "http://192.168.1.10:5600" (no trailing slash) */
  serverUrl: string;
  /** hostname used in the bucket id, e.g. "my-phone" */
  hostname: string;
  trackingEnabled: boolean;
  /** epoch ms of last successful sync, null if never */
  lastSyncAt: number | null;
  setServerUrl: (url: string) => void;
  setHostname: (hostname: string) => void;
  setTrackingEnabled: (enabled: boolean) => void;
  setLastSyncAt: (ts: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      serverUrl: '',
      hostname: 'my-phone',
      trackingEnabled: true,
      lastSyncAt: null,
      setServerUrl: (url) => set({ serverUrl: url.replace(/\/+$/, '') }),
      setHostname: (hostname) =>
        set({ hostname: hostname.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'my-phone' }),
      setTrackingEnabled: (enabled) => set({ trackingEnabled: enabled }),
      setLastSyncAt: (ts) => set({ lastSyncAt: ts }),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => zustandMMKVStorage),
    },
  ),
);

export function getBucketId(hostname: string): string {
  return `aw-watcher-android_${hostname}`;
}
