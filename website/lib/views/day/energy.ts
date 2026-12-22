/**
 * Energy: the battery level, what the night refilled, what the day drained and
 * the morning level of the last 30 days. The dataset has no energy model, so
 * the values come from the night's sleep, steps and high-stress minutes plus a
 * seeded share; they depend only on the dataset index.
 */
import { addDays } from '@shared/lib/demo';
import type { DemoDataset, DemoDay } from '@shared/lib/demo';
import type { SeriesPoint, ViewResult } from '@shared/lib/views/types';
import { asleepMinutes, clamp, dayIndex, seeded, strapOff } from '@shared/lib/views/day/helpers';

export type EnergyDrainSplit = { movement: number; stress: number; awake: number };
export type EnergyRechargeSplit = { sleep: number; calmRest: number };

export type EnergyDay = {
  /** Battery level now, 0 to 100. */
  now: number;
  recharged: number;
  drained: number;
  rechargeSplit: EnergyRechargeSplit;
  drainSplit: EnergyDrainSplit;
  /** One morning per day, oldest first, ending with the selected day. */
  waking30: SeriesPoint[];
};

const SALT = 0x454e4552;
const STRIP_DAYS = 30;

type EnergyOfDay = Omit<EnergyDay, 'waking30'>;

function energyOf(day: DemoDay, index: number): EnergyOfDay | null {
  const main = day.sleep.main;
  if (!main || day.steps === null) return null;

  const rng = seeded(index, SALT);
  const recharged = clamp(Math.round(asleepMinutes(main) / 6), 0, 100);
  const movement = Math.round(day.steps / 800);
  const stress = Math.round((day.stress?.zones.high ?? 0) / 120);
  const awake = 3 + Math.floor(rng() * 9);
  const drained = movement + stress + awake;
  const now = clamp(recharged - drained, 0, 100);
  const sleepRecharge = Math.round(recharged * 0.85);

  return {
    now,
    recharged,
    drained,
    rechargeSplit: { sleep: sleepRecharge, calmRest: recharged - sleepRecharge },
    drainSplit: { movement, stress, awake },
  };
}

export function energyView(dataset: DemoDataset, day: string): ViewResult<EnergyDay> {
  const index = dayIndex(dataset, day);
  if (index < 0) return { status: 'no_data' };
  const record = dataset.days[index];
  if (!record || strapOff(record) || record.sleep.main === null) return { status: 'no_data' };

  const current = energyOf(record, index);
  if (!current) return { status: 'no_data' };

  const waking30: SeriesPoint[] = [];
  for (let offset = STRIP_DAYS - 1; offset >= 0; offset -= 1) {
    const entryIndex = index - offset;
    const date = addDays(day, -offset);
    if (entryIndex < 0) {
      waking30.push({ date, value: null });
      continue;
    }
    const entry = dataset.days[entryIndex];
    const energy = entry ? energyOf(entry, entryIndex) : null;
    waking30.push({ date, value: energy?.now ?? null });
  }

  return { status: 'ok', value: { ...current, waking30 } };
}
