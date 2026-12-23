/**
 * Strap battery: the level now and the last 14 days of readings. The dataset
 * has no battery stream, so a fixed 15-day charge cycle seeded from the dataset
 * index produces the levels; the same day index gives the same values under
 * every anchor. The strap reads live before a sync, so the view stays `ok` on
 * the pre-sync anchor morning and reports the strap as connected.
 */
import { addDays, isoAt } from '@shared/lib/demo';
import type { DemoDataset } from '@shared/lib/demo';
import type { SeriesPoint, ViewResult } from '@shared/lib/views/types';
import { clamp, dayAt, dayIndex, seeded, strapOff } from '@shared/lib/views/day/helpers';

const SALT = 0x42415454;
const CYCLE_DAYS = 15;
const CYCLE_OFFSET = 11;
/** Percent lost per day over a charge cycle. */
const DRAIN_PER_DAY = 4.6;
const HISTORY_DAYS = 14;

export type StrapBattery = {
  level: number;
  charging: boolean;
  connected: boolean;
  drainPerDay: number;
  /** Whole days of use left at the current drain; null without a drain. */
  daysLeft: number | null;
  /** Day-end levels, oldest first, ending with the selected day. Gaps stay null. */
  history: SeriesPoint[];
  /** ISO time of the latest full charge; null when the history has none. */
  lastFullCharge: string | null;
};

function levelAt(index: number): number {
  const cycle = (index + CYCLE_OFFSET) % CYCLE_DAYS;
  const jitter = Math.round(seeded(index, SALT)() * 4) - 2;
  return clamp(100 - Math.round(cycle * DRAIN_PER_DAY) + jitter, 20, 100);
}

export function batteryView(dataset: DemoDataset, day: string): ViewResult<StrapBattery> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record)) return { status: 'no_data' };

  const level = levelAt(index);
  const history: SeriesPoint[] = [];
  for (let offset = HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
    const entryIndex = index - offset;
    const date = addDays(day, -offset);
    const entry = entryIndex >= 0 ? dataset.days[entryIndex] : undefined;
    history.push({
      date,
      value: entry && !strapOff(entry) ? levelAt(entryIndex) : null,
    });
  }

  let lastFullCharge: string | null = null;
  for (let offset = 0; offset < CYCLE_DAYS; offset += 1) {
    const entryIndex = index - offset;
    if (entryIndex < 0) break;
    if ((entryIndex + CYCLE_OFFSET) % CYCLE_DAYS === 0) {
      const entry = dataset.days[entryIndex];
      if (entry) {
        lastFullCharge = isoAt(entry.date, 20 * 60);
        break;
      }
    }
  }

  return {
    status: 'ok',
    value: {
      level,
      charging: false,
      connected: true,
      drainPerDay: DRAIN_PER_DAY,
      daysLeft: Math.floor(level / DRAIN_PER_DAY),
      history,
      lastFullCharge,
    },
  };
}
