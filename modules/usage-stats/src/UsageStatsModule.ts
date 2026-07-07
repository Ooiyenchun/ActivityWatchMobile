import { NativeModule, requireNativeModule } from 'expo';

import type { RawUsageEvent } from './UsageStats.types';

declare class UsageStatsModule extends NativeModule<{}> {
  isPermissionGranted(): boolean;
  openUsageAccessSettings(): void;
  queryEvents(beginTime: number, endTime: number): RawUsageEvent[];
  getAppLabels(packageNames: string[]): Record<string, string>;
}

export default requireNativeModule<UsageStatsModule>('UsageStats');
