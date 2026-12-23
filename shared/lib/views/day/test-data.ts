import { addDays, buildDemo, DEMO_SEED } from '@shared/lib/demo';
import type { DemoDataset, DemoDay } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';

export const ANCHOR = '2026-12-20';
const built = buildDemo({ seed: DEMO_SEED, anchor: ANCHOR });

export const pre = built.pre;
export const post = built.post;
export const shifted = buildDemo({ seed: DEMO_SEED, anchor: addDays(ANCHOR, 31) }).post;

/** The first of the dataset's strap-off windows. */
export const STRAP_OFF_INDEX = 57;
/** The night whose stage timeline is trimmed. */
export const TRUNCATED_NIGHT_INDEX = 188;

export function dayOf(dataset: DemoDataset, index: number): DemoDay {
  const day = dataset.days[index];
  if (!day) throw new RangeError(`No day at index ${index}`);
  return day;
}

export function okValue<T>(result: ViewResult<T>): T {
  if (result.status !== 'ok') {
    throw new Error(`Expected ok, received ${JSON.stringify(result)}`);
  }
  return result.value;
}
