'use client';

import { Info } from 'lucide-react';
import { Dot, type DotKind } from '@shared/components/dots/dot';
import { Progress } from '@shared/components/ui/progress';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import {
  CONTRIBUTOR_NAMES,
  type Contributor,
  type ContributorEffect,
  type ContributorName,
  type HealthDay,
} from '@shared/lib/health/types';
import { cn } from '@shared/lib/utils';

const ROWS: Record<ContributorName, { label: string; format: (value: number) => string }> = {
  hrv: { label: 'HRV', format: (value) => `${Math.round(value)} ms` },
  // The backend's value is a mean of ln(ms).
  hrv_balance: { label: 'HRV balance', format: (value) => `${Math.round(Math.exp(value))} ms` },
  sleeping_hr: { label: 'Resting HR', format: (value) => `${Math.round(value)} bpm` },
  sleep: { label: "Last night's sleep", format: (value) => `${Math.round(value)} of 100` },
  skin_temp: { label: 'Skin temperature', format: (value) => `${value.toFixed(1)} °C` },
  resp_rate: { label: 'Breathing rate', format: (value) => `${value.toFixed(1)} br/min` },
  load: { label: "Yesterday's training load", format: (value) => `${Math.round(value)} TRIMP` },
};

const HOLDING_BACK = { word: 'Holding back', dot: 'low' } as const;
const EFFECT: Record<ContributorEffect, { word: string; dot: DotKind }> = {
  helping: { word: 'Helping', dot: 'good' },
  normal: { word: 'Your normal', dot: 'fair' },
  holdingBackALittle: HOLDING_BACK,
  holdingBack: HOLDING_BACK,
};

/** What the contributor added, in whole points out of its share; null when the day does not say. */
function scoring({ value, weight, points }: Contributor): { share: number; points: number; percent: number } | null {
  if (value === null || weight === null || points === null) return null;
  const share = Math.round(weight * 100);
  return { share, points: Math.round(points), percent: weight === 0 ? 0 : points / weight };
}

function ContributorRow({ contributor }: { contributor: Contributor }) {
  const row = ROWS[contributor.name];
  const effect = contributor.effect && EFFECT[contributor.effect];
  const score = scoring(contributor);
  return (
    <li className="flex flex-col gap-2 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex items-center gap-3">
        {effect ? <Dot kind={effect.dot} size={12} /> : <span aria-hidden className="size-3 shrink-0" />}
        <span className="min-w-0 flex-1 text-body text-mut">{row.label}</span>
        <span className="text-title font-bold whitespace-nowrap tabular-nums text-ink">
          {contributor.value === null ? 'n/a' : row.format(contributor.value)}
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={effect ? undefined : `About ${row.label}`}
              className={cn(
                'rounded-pill text-caption font-bold outline-none focus-visible:ring-2 focus-visible:ring-ac',
                effect ? 'bg-well px-2.5 py-1' : 'p-1',
                contributor.effect === 'helping' ? 'text-acx' : 'text-mut',
              )}
            >
              {effect ? effect.word : <Info aria-hidden className="size-4" />}
            </button>
          </TooltipTrigger>
          <TooltipContent>
            {score
              ? `${row.label} carries ${score.share}% of the score and added ${score.points} of ${score.share} points.`
              : `${row.label} did not add to this day's score.`}
          </TooltipContent>
        </Tooltip>
      </div>
      {score && (
        <div className="flex items-center gap-3 pl-[24px]">
          <Progress
            value={score.percent}
            aria-label={`${row.label}: ${score.points} of ${score.share} points`}
            className="h-1.5 bg-well"
          />
          <span className="shrink-0 text-caption text-mut tabular-nums">
            {score.points} / {score.share} pts
          </span>
        </div>
      )}
    </li>
  );
}

const missing = (name: ContributorName): Contributor => ({
  name,
  value: null,
  delta: null,
  weight: null,
  points: null,
  effect: null,
});

/** Every readiness contributor with its value and effect; nothing is listed for a day without a score. */
export function ContributorsCard({ day }: { day: HealthDay }) {
  const { status, contributors } = day.readiness;
  return (
    <section aria-label="Contributors" className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
      <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Contributors</h3>
      {status === 'scored' && contributors.length > 0 ? (
        <ul className="flex flex-col">
          {CONTRIBUTOR_NAMES.map((name) => (
            <ContributorRow key={name} contributor={contributors.find((entry) => entry.name === name) ?? missing(name)} />
          ))}
        </ul>
      ) : (
        <p className="text-body text-mut">No score for this day, so no contributors are shown.</p>
      )}
    </section>
  );
}
