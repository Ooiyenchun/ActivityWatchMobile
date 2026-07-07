import type { AWEvent, AWServerInfo } from '@/types/aw';

const DEFAULT_TIMEOUT_MS = 4000;

async function request(
  baseUrl: string,
  path: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${baseUrl}/api/0${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...init.headers },
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Quick health check; throws if the server is unreachable. */
export async function getServerInfo(
  baseUrl: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<AWServerInfo> {
  const res = await request(baseUrl, '/info', {}, timeoutMs);
  if (!res.ok) throw new Error(`Server responded ${res.status}`);
  return (await res.json()) as AWServerInfo;
}

/**
 * Create the app's own bucket if it doesn't exist yet.
 * The server returns 304 when the bucket already exists — both are success.
 * Never touches any other bucket.
 */
export async function ensureBucket(
  baseUrl: string,
  bucketId: string,
  hostname: string,
): Promise<void> {
  const res = await request(baseUrl, `/buckets/${encodeURIComponent(bucketId)}`, {
    method: 'POST',
    body: JSON.stringify({
      client: 'aw-watcher-android',
      type: 'currentwindow',
      hostname,
    }),
  });
  if (!res.ok && res.status !== 304) {
    throw new Error(`Bucket creation failed (${res.status})`);
  }
}

/** Push a batch of events. Longer timeout since batches can be large. */
export async function postEvents(
  baseUrl: string,
  bucketId: string,
  events: AWEvent[],
): Promise<void> {
  if (events.length === 0) return;
  const res = await request(
    baseUrl,
    `/buckets/${encodeURIComponent(bucketId)}/events`,
    { method: 'POST', body: JSON.stringify(events) },
    15000,
  );
  if (!res.ok) {
    throw new Error(`Event upload failed (${res.status})`);
  }
}
