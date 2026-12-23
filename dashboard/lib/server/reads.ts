/** One read from the server as the page tells its state. */
import type { LoadState } from '@shared/lib/dashboard/context';

export type Read = {
  /** When the data on screen was loaded; 0 without data. */
  loadedAt: number;
  error: Error | null;
  retry: () => void;
};

export function readOf(result: { dataUpdatedAt: number; error: Error | null; refetch: () => unknown }): Read {
  return { loadedAt: result.dataUpdatedAt, error: result.error, retry: () => void result.refetch() };
}

/** What a card shows for the reads it needs. Data that is on screen stays, whatever happens to a later read. */
export function loadState(reads: readonly Read[]): LoadState {
  const missing = reads.filter((read) => !read.loadedAt);
  const failed = missing.filter((read) => read.error);
  if (failed.length > 0) return { status: 'failed', retry: () => failed.forEach((read) => read.retry()) };
  return { status: missing.length > 0 ? 'loading' : 'ready' };
}
