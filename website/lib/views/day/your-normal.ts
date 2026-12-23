/**
 * Your normal: each overnight signal against the user's own usual band. The
 * band is the 25th to 75th percentile of the previous 30 nights, as the
 * backend builds it, and needs at least 14 recorded nights.
 */
import type { DemoDataset, DemoDay } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import {
  dayAt,
  dayIndex,
  precedingDays,
  percentileBand,
  restingHeartRate,
  round1,
  round2,
  strapOff,
} from '@shared/lib/views/day/helpers';

/** The backend's percentile band needs this many nights. */
export const NORMAL_BAND_MIN_NIGHTS = 14;
const WINDOW_NIGHTS = 30;

export type YourNormalZone = 'low' | 'normal' | 'high';

export type YourNormalSignal = {
  id: 'hrv' | 'rhr' | 'breath' | 'temp';
  label: string;
  value: number | null;
  low: number | null;
  high: number | null;
  /** Where the value sits against the band; null without a value or a band. */
  zone: YourNormalZone | null;
};

export type YourNormalDay = {
  baseline: { nights: number; of: number };
  signals: YourNormalSignal[];
};

type SignalSpec = {
  id: YourNormalSignal['id'];
  label: string;
  value: (day: DemoDay) => number | null;
  round: (value: number) => number;
};

const SPECS: readonly SignalSpec[] = [
  { id: 'hrv', label: 'HRV', value: (day) => day.hrv, round: round1 },
  { id: 'rhr', label: 'Resting HR', value: (day) => restingHeartRate(day), round: round1 },
  { id: 'breath', label: 'Breath', value: (day) => day.respiration, round: round1 },
  {
    id: 'temp',
    label: 'Skin temperature',
    value: (day) => day.skinTemperature.deviation,
    round: round2,
  },
];

export function normalZoneFor(
  value: number | null,
  low: number | null,
  high: number | null,
): YourNormalZone | null {
  if (value === null || low === null || high === null) return null;
  if (value < low) return 'low';
  if (value > high) return 'high';
  return 'normal';
}

export function yourNormalView(dataset: DemoDataset, day: string): ViewResult<YourNormalDay> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  if (!record || index < 0 || strapOff(record) || record.sleep.main === null) {
    return { status: 'no_data' };
  }

  const previous = precedingDays(dataset, index, WINDOW_NIGHTS);
  const nights = previous.filter((entry) => entry.sleep.main !== null).length;
  if (nights < NORMAL_BAND_MIN_NIGHTS) {
    return { status: 'insufficient', needed: NORMAL_BAND_MIN_NIGHTS, have: nights };
  }

  const signals = SPECS.map((spec): YourNormalSignal => {
    const today = spec.value(record);
    const values: number[] = [];
    for (const entry of previous) {
      const value = spec.value(entry);
      if (value !== null) values.push(value);
    }
    const band = percentileBand(values, NORMAL_BAND_MIN_NIGHTS);
    const low = band ? spec.round(band.low) : null;
    const high = band ? spec.round(band.high) : null;
    const value = today === null ? null : spec.round(today);
    return {
      id: spec.id,
      label: spec.label,
      value,
      low,
      high,
      zone: normalZoneFor(value, low, high),
    };
  });

  return { status: 'ok', value: { baseline: { nights, of: WINDOW_NIGHTS }, signals } };
}
