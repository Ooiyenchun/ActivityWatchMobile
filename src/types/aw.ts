/** Event as the ActivityWatch server expects it (type: currentwindow). */
export interface AWEvent {
  /** ISO 8601 UTC timestamp of when the interval started */
  timestamp: string;
  /** duration in seconds */
  duration: number;
  data: {
    /** app identifier shown in the AW timeline (human-readable label) */
    app: string;
    /** window title; we use the Android package name here */
    title: string;
  };
}

/** Event as stored in the local MMKV queue. */
export interface CachedEvent extends AWEvent {
  /** locally generated unique id */
  id: string;
  synced: boolean;
}

export interface AWBucketInfo {
  id: string;
  created: string;
  name: string | null;
  type: string;
  client: string;
  hostname: string;
}

export interface AWServerInfo {
  hostname: string;
  version: string;
  testing: boolean;
  device_id: string;
}

export type SyncStatus = 'idle' | 'checking' | 'syncing' | 'success' | 'error';
