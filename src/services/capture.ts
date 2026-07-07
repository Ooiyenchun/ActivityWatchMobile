import { Platform } from 'react-native';

import * as eventQueue from '@/services/eventQueue';
import type { AWEvent } from '@/types/aw';
import { USAGE_EVENT_TYPE, UsageStatsNative, type RawUsageEvent } from '../../modules/usage-stats';

/** On first run, look back this far. */
const FIRST_RUN_LOOKBACK_MS = 24 * 60 * 60 * 1000;
/** Ignore foreground intervals shorter than this. */
const MIN_INTERVAL_MS = 1000;

export function isTrackingAvailable(): boolean {
  return Platform.OS === 'android';
}

export function isPermissionGranted(): boolean {
  if (!isTrackingAvailable()) return false;
  return UsageStatsNative.isPermissionGranted();
}

export function openUsageAccessSettings(): void {
  UsageStatsNative.openUsageAccessSettings();
}

interface Interval {
  packageName: string;
  startMs: number;
  endMs: number;
}

/**
 * Collapse raw RESUMED/PAUSED/screen events into closed foreground intervals.
 * Returns the intervals plus the timestamp up to which everything is final
 * (start of a still-open interval, or the last event seen).
 */
export function buildIntervals(
  raw: RawUsageEvent[],
  endTime: number,
): { intervals: Interval[]; finalizedUpTo: number } {
  const intervals: Interval[] = [];
  let current: { packageName: string; startMs: number } | null = null;

  for (const evt of raw) {
    switch (evt.eventType) {
      case USAGE_EVENT_TYPE.ACTIVITY_RESUMED:
        if (current && current.packageName !== evt.packageName) {
          intervals.push({ ...current, endMs: evt.timestamp });
          current = { packageName: evt.packageName, startMs: evt.timestamp };
        } else if (!current) {
          current = { packageName: evt.packageName, startMs: evt.timestamp };
        }
        // same package resumed again (e.g. activity change) -> keep interval open
        break;
      case USAGE_EVENT_TYPE.ACTIVITY_PAUSED:
        if (current && current.packageName === evt.packageName) {
          intervals.push({ ...current, endMs: evt.timestamp });
          current = null;
        }
        break;
      case USAGE_EVENT_TYPE.SCREEN_NON_INTERACTIVE:
      case USAGE_EVENT_TYPE.DEVICE_SHUTDOWN:
        if (current) {
          intervals.push({ ...current, endMs: evt.timestamp });
          current = null;
        }
        break;
      default:
        break;
    }
  }

  const finalizedUpTo = current ? current.startMs : endTime;
  return {
    intervals: intervals.filter((i) => i.endMs - i.startMs >= MIN_INTERVAL_MS),
    finalizedUpTo,
  };
}

function toAWEvents(intervals: Interval[], labels: Record<string, string>): AWEvent[] {
  return intervals.map((i) => ({
    timestamp: new Date(i.startMs).toISOString(),
    duration: (i.endMs - i.startMs) / 1000,
    data: {
      app: labels[i.packageName] ?? i.packageName,
      title: i.packageName,
    },
  }));
}

/**
 * Pull new usage events from Android since the last capture, convert them to
 * AW events and append them to the offline queue. Safe to call repeatedly:
 * only finalized (closed) intervals are stored, and the capture cursor only
 * advances past finalized data. Returns the number of new events queued.
 */
export function captureNewEvents(): number {
  if (!isTrackingAvailable() || !isPermissionGranted()) return 0;

  const now = Date.now();
  const since = eventQueue.getLastCaptureTs() ?? now - FIRST_RUN_LOOKBACK_MS;
  const raw = UsageStatsNative.queryEvents(since, now);
  const { intervals, finalizedUpTo } = buildIntervals(raw, now);

  if (intervals.length > 0) {
    const packages = [...new Set(intervals.map((i) => i.packageName))];
    const labels = UsageStatsNative.getAppLabels(packages);
    eventQueue.addEvents(toAWEvents(intervals, labels));
  }

  eventQueue.setLastCaptureTs(finalizedUpTo);
  return intervals.length;
}
