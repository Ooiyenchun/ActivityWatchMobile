import { eventsStorage } from '@/lib/storage';
import type { AWEvent, CachedEvent } from '@/types/aw';

/**
 * MMKV layout:
 *   evt:<id>      -> JSON CachedEvent
 *   idx:unsynced  -> JSON string[] of unsynced event ids (chronological)
 *   lastCaptureTs -> number (epoch ms up to which usage events were captured)
 */
const EVENT_PREFIX = 'evt:';
const UNSYNCED_INDEX_KEY = 'idx:unsynced';
const LAST_CAPTURE_KEY = 'lastCaptureTs';

let idCounter = 0;

function nextId(): string {
  idCounter += 1;
  return `${Date.now().toString(36)}-${idCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

function readUnsyncedIndex(): string[] {
  const raw = eventsStorage.getString(UNSYNCED_INDEX_KEY);
  return raw ? (JSON.parse(raw) as string[]) : [];
}

function writeUnsyncedIndex(ids: string[]): void {
  eventsStorage.set(UNSYNCED_INDEX_KEY, JSON.stringify(ids));
}

export function addEvents(events: AWEvent[]): CachedEvent[] {
  if (events.length === 0) return [];
  const cached: CachedEvent[] = events.map((e) => ({ ...e, id: nextId(), synced: false }));
  const index = readUnsyncedIndex();
  for (const evt of cached) {
    eventsStorage.set(EVENT_PREFIX + evt.id, JSON.stringify(evt));
    index.push(evt.id);
  }
  writeUnsyncedIndex(index);
  return cached;
}

export function getEvent(id: string): CachedEvent | null {
  const raw = eventsStorage.getString(EVENT_PREFIX + id);
  return raw ? (JSON.parse(raw) as CachedEvent) : null;
}

/** Unsynced events in chronological order, up to `limit`. */
export function getUnsyncedEvents(limit = Infinity): CachedEvent[] {
  const ids = readUnsyncedIndex();
  const out: CachedEvent[] = [];
  for (const id of ids) {
    if (out.length >= limit) break;
    const evt = getEvent(id);
    if (evt) out.push(evt);
  }
  return out;
}

export function unsyncedCount(): number {
  return readUnsyncedIndex().length;
}

/** Mark events synced after the server confirmed the batch. */
export function markSynced(ids: string[]): void {
  if (ids.length === 0) return;
  const idSet = new Set(ids);
  for (const id of ids) {
    const evt = getEvent(id);
    if (evt) {
      evt.synced = true;
      eventsStorage.set(EVENT_PREFIX + id, JSON.stringify(evt));
    }
  }
  writeUnsyncedIndex(readUnsyncedIndex().filter((id) => !idSet.has(id)));
}

/** Delete synced events older than `days`. Unsynced events are never pruned. */
export function pruneSynced(days = 30): number {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const unsynced = new Set(readUnsyncedIndex());
  let removed = 0;
  for (const key of eventsStorage.getAllKeys()) {
    if (!key.startsWith(EVENT_PREFIX)) continue;
    const id = key.slice(EVENT_PREFIX.length);
    if (unsynced.has(id)) continue;
    const raw = eventsStorage.getString(key);
    if (!raw) continue;
    const evt = JSON.parse(raw) as CachedEvent;
    if (new Date(evt.timestamp).getTime() < cutoff) {
      eventsStorage.remove(key);
      removed += 1;
    }
  }
  return removed;
}

/** All cached events starting at or after `sinceMs`, sorted chronologically. */
export function getEventsSince(sinceMs: number): CachedEvent[] {
  const out: CachedEvent[] = [];
  for (const key of eventsStorage.getAllKeys()) {
    if (!key.startsWith(EVENT_PREFIX)) continue;
    const raw = eventsStorage.getString(key);
    if (!raw) continue;
    const evt = JSON.parse(raw) as CachedEvent;
    if (new Date(evt.timestamp).getTime() >= sinceMs) out.push(evt);
  }
  out.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return out;
}

export function getLastCaptureTs(): number | null {
  const v = eventsStorage.getNumber(LAST_CAPTURE_KEY);
  return v === undefined || v === 0 ? null : v;
}

export function setLastCaptureTs(ts: number): void {
  eventsStorage.set(LAST_CAPTURE_KEY, ts);
}
