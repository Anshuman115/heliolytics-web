'use client';

import { nightVitalsView } from '@/lib/views';
import type { DemoDataset } from '@/lib/demo';
import { Caption } from './today-card';

export type BodyCardProps = {
  dataset: DemoDataset;
  day: string;
  onOpenBody: () => void;
};

function reading(value: number | null, digits = 0): string | null {
  if (value === null) return null;
  return value.toFixed(digits);
}

/** The overnight vitals card: the five readings against the night they came from. */
export function BodyCard({ dataset, day, onOpenBody }: BodyCardProps) {
  const vitals = nightVitalsView(dataset, day);
  const value = vitals.status === 'ok' ? vitals.value : null;

  const tiles = [
    { label: 'HRV', value: reading(value?.hrv ?? null) },
    { label: 'RHR', value: reading(value?.restingHr ?? null) },
    { label: 'Temp', value: reading(value?.skinTemperature.value ?? null, 1) },
    { label: 'Breath', value: reading(value?.respiration ?? null) },
    { label: 'SpO2', value: value?.spo2.value == null ? null : `${reading(value.spo2.value)}%` },
  ];
  const present = tiles.filter((tile) => tile.value !== null).length;
  const spoken = tiles.map((tile) => `${tile.label} ${tile.value ?? 'missing'}`).join(', ');

  return (
    <button
      type="button"
      onClick={onOpenBody}
      aria-label={`Body: ${spoken}`}
      className="flex flex-col gap-2.5 rounded-card bg-card px-3.5 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
    >
      <span className="flex h-[19px] items-center justify-between">
        <Caption>Body</Caption>
        <span className="text-caption font-bold text-acx">
          {present === 0 ? 'No readings' : present === tiles.length ? 'All normal' : `${present} of ${tiles.length} read`}
        </span>
      </span>
      <span className="flex gap-1.5">
        {tiles.map((tile) => (
          <span
            key={tile.label}
            className={`flex grow basis-0 flex-col gap-0.5 rounded-lg px-2 pt-2.5 pb-2 ${
              tile.value === null ? 'border border-df text-dim' : 'bg-well'
            }`}
          >
            <span className="text-caption leading-none">{tile.label}</span>
            <span className={`text-body-lg leading-tight font-bold ${tile.value === null ? 'text-dim' : 'text-ink'}`}>
              {tile.value ?? '—'}
            </span>
          </span>
        ))}
      </span>
    </button>
  );
}
