'use client';

import { TrendingUp } from 'lucide-react';
import type { DemoDataset } from '@shared/lib/demo';
import { sleepScoreView } from '@/lib/views';
import { asleepMinutes } from '@shared/lib/views/day/helpers';
import { dayAt, windowDays } from '@shared/lib/dashboard/days';
import { clockTime, count, decimal, formatDurationPadded } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Pill } from '../chrome';

export type SleepLoadProps = {
  dataset: DemoDataset;
  day: string;
  onOpenNight: () => void;
  onOpenSteps: () => void;
};

const BAR_MIN = 4;
const BAR_MAX = 20;
const BAR_PER_LOAD = 1.6;

const STAGES = [
  { key: 'light', tone: 'bg-dl', height: 6 },
  { key: 'rem', tone: 'bg-df', height: 10 },
  { key: 'deep', tone: 'bg-dg', height: 16 },
  { key: 'wake', tone: 'bg-ac', height: 16 },
] as const;

/** The night's score, length and stage strip beside the week's load bars and the day's steps. */
export function SleepLoad({ dataset, day, onOpenNight, onOpenSteps }: SleepLoadProps) {
  const record = dayAt(dataset.days, day);
  const main = record?.sleep.main ?? null;
  const score = sleepScoreView(dataset, day);
  const asleep = main ? asleepMinutes(main) : null;
  const pending = record?.readiness.status === 'pending';
  const sleepWord = main ? formatDurationPadded(asleep) : pending ? 'Not yet' : record ? 'Not worn' : 'No session';
  const sleepFoot = main
    ? `${clockTime(main.start)} – ${clockTime(main.end)}`
    : pending
      ? 'Your night is still syncing.'
      : 'No session';

  const heights = windowDays(dataset.days, day, 7).map((entry) => {
    const value = entry?.trimp ?? null;
    return value === null ? BAR_MIN : Math.min(BAR_MAX, Math.max(BAR_MIN, value * BAR_PER_LOAD));
  });
  const tallest = Math.max(...heights);
  const highlighted = heights.indexOf(tallest);

  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={onOpenNight}
        aria-label={`Sleep: ${sleepWord}${score.status === 'ok' ? `, score ${score.value.score}` : ''}`}
        className="flex min-h-[118px] flex-col gap-2.5 rounded-card bg-card px-3 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
      >
        <span className="flex h-[19px] items-center justify-between">
          <Caption>Sleep</Caption>
          <Pill>{score.status === 'ok' ? score.value.score : '—'}</Pill>
        </span>
        <span className="text-h3 leading-none font-bold tracking-num text-ink">{sleepWord}</span>
        {main ? (
          <span aria-hidden className="flex h-4 items-end gap-0.5">
            {STAGES.map(({ key, tone, height }) => (
              <span
                key={key}
                className={`rounded-xs ${tone}`}
                style={{ height, flexGrow: Math.max(1, main.stages[key]) }}
              />
            ))}
          </span>
        ) : (
          <span aria-hidden className="flex h-2 items-center gap-1">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index} className="h-1.5 w-2.5 rounded-pill bg-dl" />
            ))}
          </span>
        )}
        <span className={`text-caption ${main ? 'text-mut' : 'text-acx'}`}>{sleepFoot}</span>
      </button>

      <button
        type="button"
        onClick={onOpenSteps}
        aria-label={`Load: ${record?.steps == null ? 'no steps' : `${count(record.steps)} steps`}, training load ${decimal(record?.trimp, 1)}`}
        className="flex min-h-[118px] flex-col gap-2.5 rounded-card bg-card px-3 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
      >
        <span className="flex h-[19px] items-center justify-between">
          <Caption>Load</Caption>
          <TrendingUp aria-hidden className="size-3.5 text-acx" />
        </span>
        <span className="flex items-baseline gap-1">
          {record?.steps == null ? (
            <span aria-hidden className="text-h3 leading-none font-bold tracking-num text-dim">—</span>
          ) : (
            <PhoneNumber
              value={count(record.steps)}
              fontSize={22}
              label={`${count(record.steps)} steps`}
              className="text-h3 leading-none font-bold tracking-num text-ink"
            />
          )}
          <span className="text-caption text-mut">steps</span>
        </span>
        <span aria-hidden className="flex h-[22px] items-end gap-0.5">
          {heights.map((height, index) => (
            <span
              key={index}
              className={`grow rounded-[2px] ${index === highlighted && tallest >= 14 ? 'bg-ac' : height >= 11 ? 'bg-df' : 'bg-dl'}`}
              style={{ height }}
            />
          ))}
        </span>
        <span className="text-caption text-mut">TRIMP {decimal(record?.trimp, 1)}</span>
      </button>
    </div>
  );
}
