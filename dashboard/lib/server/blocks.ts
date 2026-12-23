/** The year of history, read in fixed pieces so that each is asked for once. */
import { addDays } from '@shared/lib/dates';

export const HISTORY_DAYS = 365;
const BLOCK_DAYS = 30;
export const BLOCK_COUNT = Math.ceil(HISTORY_DAYS / BLOCK_DAYS);

export type Block = { from: string; to: string };

/**
 * Newest first, counted back from `anchor` so that they stay the same when the data
 * moves on. The newest one also takes the days after the anchor, up to `latest`.
 */
export function historyBlocks(anchor: string, latest: string): Block[] {
  return Array.from({ length: BLOCK_COUNT }, (_, index) => {
    const end = addDays(anchor, -BLOCK_DAYS * index);
    const length = Math.min(BLOCK_DAYS, HISTORY_DAYS - BLOCK_DAYS * index);
    return { from: addDays(end, 1 - length), to: index === 0 && latest > anchor ? latest : end };
  });
}

export function overlaps(block: Block, from: string, to: string): boolean {
  return block.from <= to && block.to >= from;
}
