import * as Network from 'expo-network';

import { getServerInfo } from '@/api/awClient';
import type { AWServerInfo } from '@/types/aw';

export interface DiscoveredServer {
  url: string;
  info: AWServerInfo;
}

const AW_PORT = 5600;
const PROBE_TIMEOUT_MS = 900;
const BATCH_SIZE = 32;

/**
 * Scan the phone's /24 Wi-Fi subnet for ActivityWatch servers by probing
 * GET /api/0/info on port 5600. AW has no mDNS/broadcast announcement, so a
 * bounded parallel sweep is the pragmatic option (~254 probes, a few seconds).
 * Returns every responding server; the caller lets the user pick.
 */
export async function discoverServers(
  onProgress?: (checked: number, total: number) => void,
): Promise<DiscoveredServer[]> {
  const state = await Network.getNetworkStateAsync();
  if (!state.isConnected || state.type !== Network.NetworkStateType.WIFI) {
    throw new Error('Connect to Wi-Fi first — scanning only works on your local network.');
  }

  const ip = await Network.getIpAddressAsync();
  if (!ip || ip === '0.0.0.0') {
    throw new Error('Could not determine the phone’s IP address.');
  }

  const prefix = ip.split('.').slice(0, 3).join('.');
  const hosts = Array.from({ length: 254 }, (_, i) => `${prefix}.${i + 1}`);

  const found: DiscoveredServer[] = [];
  for (let i = 0; i < hosts.length; i += BATCH_SIZE) {
    const batch = hosts.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async (host) => {
        const url = `http://${host}:${AW_PORT}`;
        return { url, info: await getServerInfo(url, PROBE_TIMEOUT_MS) };
      }),
    );
    for (const r of results) {
      if (r.status === 'fulfilled') found.push(r.value);
    }
    onProgress?.(Math.min(i + BATCH_SIZE, hosts.length), hosts.length);
  }
  return found;
}
