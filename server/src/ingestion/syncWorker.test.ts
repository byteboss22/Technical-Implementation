import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, expect, it } from 'vitest';
import request from 'supertest';
import type { Pool } from 'pg';
import { createApp } from '../app';
import { checkFeed } from './syncWorker';

let fixture: Server;
let url: string;
beforeAll(async () => {
  fixture = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/500') res.writeHead(500).end('{"error":"intentional"}');
    else if (req.url === '/malformed') res.end('{"unexpected":[]}');
    else res.end('{"value":[{"ListingKey":"fixture-101"}]}');
  });
  await new Promise<void>((resolve) => fixture.listen(0, '127.0.0.1', resolve));
  const address = fixture.address();
  if (!address || typeof address === 'string') throw new Error('No fixture address');
  url = `http://127.0.0.1:${address.port}`;
});
afterAll(() => new Promise<void>((resolve, reject) => fixture.close(e => e ? reject(e) : resolve())));

it('throws on HTTP 500 so BullMQ can retry it', async () => {
  await expect(checkFeed(`${url}/500`, AbortSignal.timeout(1000))).rejects.toThrow('HTTP 500');
});
it('validates the upstream response without writing listings', async () => {
  await expect(checkFeed(`${url}/Property`, AbortSignal.timeout(1000))).resolves.toEqual({
    mode: 'read-only-feed-check', received: 1,
  });
  await expect(checkFeed(`${url}/malformed`, AbortSignal.timeout(1000))).rejects.toThrow('value array');
});
it('requires admin authentication, queues a job, and bounds manual triggers', async () => {
  let queued = 0;
  const app = createApp({ pool: {} as Pool, adminToken: 'test-token', enqueueSync: async () => String(++queued) });
  await request(app).post('/api/admin/trigger-sync').expect(401);
  expect(queued).toBe(0);
  for (let i = 0; i < 5; i++) {
    await request(app).post('/api/admin/trigger-sync').set('x-admin-api-key', 'test-token').expect(202);
  }
  await request(app).post('/api/admin/trigger-sync').set('x-admin-api-key', 'test-token').expect(429);
  expect(queued).toBe(5);
});
it('returns 503 when Redis cannot accept a job', async () => {
  const app = createApp({ pool: {} as Pool, adminToken: 'test-token', enqueueSync: async () => { throw new Error('redis unavailable'); } });
  await request(app).post('/api/admin/trigger-sync').set('x-admin-api-key', 'test-token').expect(503);
});
