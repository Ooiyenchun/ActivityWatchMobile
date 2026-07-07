import { create } from 'zustand';

import * as eventQueue from '@/services/eventQueue';
import type { SyncStatus } from '@/types/aw';

interface SyncState {
  status: SyncStatus;
  /** human-readable error from the last failed sync */
  error: string | null;
  /** events pushed so far in the running sync */
  sent: number;
  /** total events the running sync will push */
  total: number;
  unsyncedCount: number;
  serverReachable: boolean | null;
  setStatus: (status: SyncStatus, error?: string | null) => void;
  setProgress: (sent: number, total: number) => void;
  setServerReachable: (reachable: boolean | null) => void;
  refreshUnsyncedCount: () => void;
}

export const useSyncStore = create<SyncState>()((set) => ({
  status: 'idle',
  error: null,
  sent: 0,
  total: 0,
  unsyncedCount: 0,
  serverReachable: null,
  setStatus: (status, error = null) => set({ status, error }),
  setProgress: (sent, total) => set({ sent, total }),
  setServerReachable: (reachable) => set({ serverReachable: reachable }),
  refreshUnsyncedCount: () => set({ unsyncedCount: eventQueue.unsyncedCount() }),
}));
