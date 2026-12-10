import { Queue, Worker } from 'bullmq';

export const SYNC_QUEUE_NAME = 'mls-sync-queue';
export const SYNC_JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: 50,
  removeOnFail: false,
};

/** Read-only feed validation for the course drill, not a licensed MLS importer.
 * Fetch and validate the whole response before any future ingestion work.
 * This worker deliberately has no database handle and cannot delete listings.
 */
export async function checkFeed(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, redirect: 'error' });
  if (!response.ok) throw new Error(`RESO upstream returned HTTP ${response.status}`);
  const feed: unknown = await response.json();
  if (!feed || typeof feed !== 'object' || !('value' in feed) || !Array.isArray(feed.value)) {
    throw new Error('RESO response must contain a value array');
  }
  return { mode: 'read-only-feed-check', received: feed.value.length };
}

export function createSyncService() {
  const connection = {
    host: process.env.REDIS_HOST || 'redis',
    port: Number(process.env.REDIS_PORT || 6379),
  };
  const syncQueue = new Queue(SYNC_QUEUE_NAME, {
    connection: { ...connection, maxRetriesPerRequest: 1, enableOfflineQueue: false },
    defaultJobOptions: SYNC_JOB_OPTIONS,
  });
  const worker = new Worker(SYNC_QUEUE_NAME, async (job) => {
    console.info(`[sync] ${new Date().toISOString()} job=${job.id} attempt=${job.attemptsMade + 1}/3 started`);
    const url = process.env.RESO_API_BASE_URL;
    if (!url) throw new Error('RESO_API_BASE_URL is not configured');
    return checkFeed(url, AbortSignal.timeout(10_000));
  }, { connection: { ...connection, maxRetriesPerRequest: null }, concurrency: 1 });

  worker.on('failed', (job, error) => {
    const attempts = job?.attemptsMade ?? 0;
    const state = attempts >= 3 ? 'retained in failed queue' : `retry in ${2000 * 2 ** (attempts - 1)}ms`;
    // Never print upstream URLs, credentials, response bodies or request headers.
    console.warn(`[sync] ${new Date().toISOString()} job=${job?.id} attempt=${attempts}/3 failed; ${state}; ${error.message.startsWith('RESO ') ? error.message : 'feed request failed'}`);
  });
  worker.on('completed', (job) => console.info(`[sync] job=${job.id} completed read-only feed check`));
  worker.on('error', () => console.error('[sync] Worker connection error; waiting for reconnect.'));
  syncQueue.on('error', () => console.error('[sync] Queue connection unavailable.'));

  return {
    syncQueue,
    async enqueue() {
      const job = await syncQueue.add('manual-reso-sync', { triggeredBy: 'admin' });
      return job.id;
    },
    async close() {
      await worker.close();
      await syncQueue.close();
    },
  };
}
