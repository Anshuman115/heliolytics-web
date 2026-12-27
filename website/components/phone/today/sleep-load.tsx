'use client';

import { Footprints } from 'lucide-react';
import type { DemoDataset } from '@shared/lib/demo';
import { sleepScoreView, stepsView } from '@/lib/views';
import { asleepMinutes } from '@shared/lib/views/day/helpers';
import { dayAt } from '@shared/lib/dashboard/days';
import { clockTime, count, formatDurationPadded } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Pill } from '../chrome';

export type SleepLoadProps = {
  dataset: DemoDataset;
  day: string;
  onOpenNight: () => void;
  onOpenSteps: () => void;
};

const STAGES = [
  { key: 'light', tone: 'bg-dl', height: 6 },
  { key: 'rem', tone: 'bg-df', height: 10 },
  { key: 'deep', tone: 'bg-dg', height: 16 },
  { key: 'wake', tone: 'bg-ac', height: 16 },
] as const;

/** The night's sleep beside the day's step goal. */
export function SleepLoad({ dataset, day, onOpenNight, onOpenSteps }: SleepLoadProps) {
  const record = dayAt(dataset.days, day);
  const main = record?.sleep.main ?? null;
  const score = sleepScoreView(dataset, day);
  const asleep = main ? asleepMinutes(main) : null;
  const pending = record?.readiness.status === 'pending';
  const sleepWord = main ? formatDurationPadded(asleep) : pending ? 'Not yet' : 'No session';
  const sleepFoot = main ? `${clockTime(main.start)} – ${clockTime(main.end)}` : pending ? 'Sync to check' : 'No night sleep';
  const steps = stepsView(dataset, day);
  const progress = steps.status === 'ok' ? steps.value : null;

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
          <span aria-hidden className="flex h-[22px] items-end gap-0.5">
            {STAGES.map(({ key, tone, height }) => (
              <span
                key={key}
                className={`rounded-xs ${tone}`}
                hidden={main.stages[key] === 0}
                style={{ height, flexGrow: main.stages[key] }}
              />
            ))}
          </span>
        ) : (
          <span aria-hidden className="flex h-[22px] items-center gap-1">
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
        aria-label={progress ? `Steps: ${count(progress.total)} of ${count(progress.goal)}` : 'Steps: no reading'}
        className="flex min-h-[118px] flex-col gap-2.5 rounded-card bg-card px-3 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
      >
        <span className="flex h-[19px] items-center justify-between">
          <Caption>Steps</Caption>
          <Footprints aria-hidden className="size-3.5 text-acx" />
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
        </span>
        <span aria-hidden className="flex h-[22px] items-end gap-0.5">
          {Array.from({ length: 10 }, (_, index) => (
            <span key={index} className="h-4 grow overflow-hidden rounded-xs bg-well">
              {progress && (
                <span
                  className={`block h-full ${index === 9 ? 'bg-ac' : 'bg-dg'}`}
                  style={{ width: `${Math.max(0, Math.min(100, progress.percentOfGoal * 10 - index * 100))}%` }}
                />
              )}
            </span>
          ))}
        </span>
        <span className="text-caption text-mut">{progress ? `${progress.percentOfGoal}% of ${count(progress.goal)}` : 'No reading'}</span>
      </button>
    </div>
  );
}
