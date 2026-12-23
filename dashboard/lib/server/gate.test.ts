import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ServerError } from './api';
import { gated, type Reader } from './gate';

beforeEach(() => vi.useFakeTimers({ now: 0 }));
afterEach(() => vi.useRealTimers());

test('no read is sent until the wait is over', async () => {
  const sent: string[] = [];
  const read = gated((async (path: string) => {
    sent.push(path);
    if (sent.length === 1) throw new ServerError('limited', 30);
    return path;
  }) as Reader);
  const { signal } = new AbortController();

  await expect(read('/a', signal)).rejects.toMatchObject({ kind: 'limited', retryAfter: 30 });
  vi.advanceTimersByTime(20_500);
  await expect(read('/b', signal)).rejects.toMatchObject({ kind: 'limited', retryAfter: 10 });
  vi.advanceTimersByTime(9_500);
  await expect(read('/c', signal)).resolves.toBe('/c');
  expect(sent).toEqual(['/a', '/c']);
});

test('other failures do not close the gate', async () => {
  let calls = 0;
  const read = gated((async () => {
    calls++;
    throw new ServerError('failed');
  }) as Reader);
  const { signal } = new AbortController();

  await expect(read('/a', signal)).rejects.toMatchObject({ kind: 'failed' });
  await expect(read('/a', signal)).rejects.toMatchObject({ kind: 'failed' });
  expect(calls).toBe(2);
});
