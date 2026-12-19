'use client';

import { Activity } from 'lucide-react';
import { stressView } from '@/lib/views';
import { stressZone, type StressZone } from '@/lib/demo';
import type { DemoDataset } from '@/lib/demo';
import { Caption } from './today-card';

export type StressCardProps = {
  dataset: DemoDataset;
  day: string;
  onOpenStress: () => void;
};

const WORD: Record<StressZone, string> = { low: 'Low', medium: 'Med', high: 'High' };
const TONE: Record<StressZone, string> = { low: 'bg-dl', medium: 'bg-df', high: 'bg-ac' };
const BARS = 14;
const BAR_MAX = 18;

type HourlyBar = { hour: number; value: number | null };

/** The half-hour series folded into hourly means; an hour with no reading stays empty. */
function hourly(halfHours: readonly { slot: number; value: number | null }[]): (number | null)[] {
  const hours: (number | null)[] = Array.from({ length: 24 }, () => null);
  for (let hour = 0; hour < 24; hour += 1) {
    const pair = halfHours.filter((entry) => Math.floor(entry.slot / 2) === hour);
    const known = pair.flatMap((entry) => (entry.value === null ? [] : [entry.value]));
    hours[hour] = known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0) / known.length;
  }
  return hours;
}

/** The strip's bars, oldest first, ending at the latest hour with a reading. */
function stressBars(halfHours: readonly { slot: number; value: number | null }[]): HourlyBar[] {
  const hours = hourly(halfHours);
  let end = 23;
  while (end >= 0 && hours[end] === null) end -= 1;
  if (end < 0) return [];
  return Array.from({ length: BARS }, (_, offset) => {
    const hour = (end - (BARS - 1 - offset) + 24) % 24;
    return { hour, value: hours[hour] };
  });
}

/** The day's stress: its word and average over a strip of the latest hours. */
export function StressCard({ dataset, day, onOpenStress }: StressCardProps) {
  const stress = stressView(dataset, day);
  const value = stress.status === 'ok' ? stress.value : null;
  const bars = value ? stressBars(value.halfHours) : [];
  const peak = bars.reduce((max, bar) => (bar.value !== null && bar.value > max ? bar.value : max), 0);
  const zone = value ? stressZone(value.average) : null;

  return (
    <button
      type="button"
      onClick={onOpenStress}
      aria-label={
        value
          ? `Stress: ${WORD[stressZone(value.average)]}, average ${Math.round(value.average)}`
          : 'Stress: no readings for this day'
      }
      className="flex flex-col gap-2.5 rounded-card bg-card px-3.5 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
    >
      <span className="flex h-[15px] items-center justify-between">
        <span className="flex items-center gap-1.5">
          <Activity aria-hidden className="size-3.5 text-acx" />
          <Caption>Stress</Caption>
        </span>
        <span className="text-sm font-bold text-ink">
          {value && zone ? `${WORD[zone]} · ${Math.round(value.average)}` : '—'}
        </span>
      </span>
      <span aria-hidden className="flex h-[22px] items-end gap-0.5">
        {bars.length === 0
          ? Array.from({ length: BARS }, (_, index) => <span key={index} className="grow" />)
          : bars.map((bar, index) => (
              <span
                key={index}
                className={`grow rounded-[1px] ${bar.value === null ? '' : TONE[stressZone(bar.value)]}`}
                style={{ height: bar.value === null || peak <= 0 ? 0 : (bar.value / peak) * BAR_MAX }}
              />
            ))}
      </span>
    </button>
  );
}
