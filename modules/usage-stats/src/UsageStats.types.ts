/**
 * Raw usage event from Android's UsageStatsManager.
 * eventType values (android.app.usage.UsageEvents.Event):
 *  1 = ACTIVITY_RESUMED (app moved to foreground)
 *  2 = ACTIVITY_PAUSED  (app moved to background)
 * 15 = SCREEN_INTERACTIVE (screen on)
 * 16 = SCREEN_NON_INTERACTIVE (screen off)
 * 26 = DEVICE_SHUTDOWN
 */
export interface RawUsageEvent {
  packageName: string;
  className: string;
  /** epoch millis */
  timestamp: number;
  eventType: number;
}

export const USAGE_EVENT_TYPE = {
  ACTIVITY_RESUMED: 1,
  ACTIVITY_PAUSED: 2,
  SCREEN_INTERACTIVE: 15,
  SCREEN_NON_INTERACTIVE: 16,
  DEVICE_SHUTDOWN: 26,
} as const;
