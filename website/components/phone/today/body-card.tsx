'use client';

import type { DemoDataset } from '@shared/lib/demo';
import { decimal, signed } from '@shared/lib/format';
import { yourNormalView } from '@/lib/views';
import { nightVitalsView } from '@/lib/views/day/night-vitals';
import { Caption } from '../chrome';

export type BodyCardProps = {
  dataset: DemoDataset;
  day: string;
  onOpenBody: () => void;
};

type VitalId = 'hrv' | 'rhr' | 'temp' | 'breath' | 'spo2';
type VitalStatus = 'normal' | 'low' | 'high' | 'missing' | 'unassessed' | 'measurement';

/** The overnight vitals card: the five readings against the user's usual band. */
export function BodyCard({ dataset, day, onOpenBody }: BodyCardProps) {
  const vitals = nightVitalsView(dataset, day);
  const value = vitals.status === 'ok' ? vitals.value : null;
  const normal = yourNormalView(dataset, day);
  const bands = normal.status === 'ok' ? normal.value.signals : null;

  const statusOf = (id: VitalId, reading: number | null): VitalStatus => {
    if (reading === null) return 'missing';
    if (id === 'spo2') return 'measurement';
    return bands?.find((signal) => signal.id === id)?.zone ?? 'unassessed';
  };

  const deviation = value?.skinTemperature.deviation ?? null;
  const readings: { id: VitalId; label: string; value: number | null; text: string | null }[] = [
    { id: 'hrv', label: 'HRV', value: value?.hrv ?? null, text: decimal(value?.hrv) },
    { id: 'rhr', label: 'RHR', value: value?.restingHr ?? null, text: decimal(value?.restingHr) },
    { id: 'temp', label: 'Temp', value: deviation, text: deviation === null ? null : signed(deviation, 1) },
    {
      id: 'breath',
      label: 'Breath',
      value: value?.respiration ?? null,
      text: decimal(value?.respiration, 1),
    },
    {
      id: 'spo2',
      label: 'SpO2',
      value: value?.spo2.value ?? null,
      text: value?.spo2.value == null ? null : `${decimal(value.spo2.value)}%`,
    },
  ];

  const tiles = readings.map((reading) => {
    const status = statusOf(reading.id, reading.value);
    const arrow = status === 'low' ? '↓' : status === 'high' ? '↑' : '';
    return { ...reading, status, arrow };
  });
  const missing = tiles.filter((tile) => tile.status === 'missing').length;
  const off = tiles.filter((tile) => tile.status === 'low' || tile.status === 'high').length;
  const summary = off > 0
    ? `${off} out of range`
    : missing === tiles.length
      ? 'No readings'
      : missing > 0
        ? `${missing} missing`
        : tiles.some((tile) => tile.status === 'unassessed') ? 'No baseline yet' : 'In range';
  const spoken = tiles.map((tile) => `${tile.label} ${tile.text ?? 'missing'}`).join(', ');

  return (
    <button
      type="button"
      onClick={onOpenBody}
      aria-label={`Body: ${spoken}`}
      className="flex flex-col gap-2.5 rounded-card bg-card px-3.5 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
    >
      <span className="flex h-[19px] items-center justify-between">
        <Caption>Body</Caption>
        <span className="text-caption font-bold text-acx">{summary}</span>
      </span>
      <span className="flex gap-1.5">
        {tiles.map((tile) => {
          const accent = tile.status === 'low' || tile.status === 'high';
          const missingTile = tile.status === 'missing';
          return (
            <span
              key={tile.label}
              className={`flex grow basis-0 flex-col gap-0.5 rounded-lg px-2 pt-2.5 pb-2 ${
                missingTile ? 'border border-df text-dim' : accent ? 'bg-ac text-onac' : 'bg-well'
              }`}
            >
              <span className={`text-caption leading-none ${accent ? 'text-onac' : ''}`}>{tile.label}</span>
              <span
                className={`text-body-lg leading-tight font-bold ${
                  missingTile ? 'text-dim' : accent ? 'text-onac' : 'text-ink'
                }`}
              >
                {tile.text === null ? '—' : `${tile.text}${tile.arrow}`}
              </span>
            </span>
          );
        })}
      </span>
    </button>
  );
}
