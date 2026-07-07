import { registerWebModule, NativeModule } from 'expo';

import type { RawUsageEvent } from './UsageStats.types';

class UsageStatsModule extends NativeModule<{}> {
  isPermissionGranted(): boolean {
    return false;
  }
  openUsageAccessSettings(): void {}
  queryEvents(_beginTime: number, _endTime: number): RawUsageEvent[] {
    return [];
  }
  getAppLabels(packageNames: string[]): Record<string, string> {
    return Object.fromEntries(packageNames.map((p) => [p, p]));
  }
}

export default registerWebModule(UsageStatsModule, 'UsageStatsModule');
