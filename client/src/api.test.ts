import { afterEach, expect, it, vi } from 'vitest';
import { fetchProperties, REQUEST_TIMEOUT_MS } from './api';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('bounds a hanging request and permits a subsequent retry', async () => {
  vi.useFakeTimers();
  const fetchMock = vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  }));
  vi.stubGlobal('fetch', fetchMock);
  const failed = expect(fetchProperties('')).rejects.toMatchObject({ kind: 'network' });
  await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
  await failed;
  fetchMock.mockImplementationOnce(() => Promise.resolve({ ok: true, status: 200, json: async () => [] }) as never);
  await expect(fetchProperties('')).resolves.toEqual([]);
});
