'use client';

import { Dot, type DotKind } from '@shared/components/dots/dot';
import { Progress } from '@shared/components/ui/progress';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import type { DemoDay, ReadinessContributor, ReadinessContributorEffect } from '@shared/lib/demo';
import { cn } from '@shared/lib/utils';
import { formatDuration } from '@shared/lib/format';

type Row = {
  label: string;
  format: (value: number) => string;
};

/** The app's contributor order, with the demo's four contributors. */
const ROWS: Record<string, Row> = {
  hrv: { label: 'HRV', format: (value) => `${value} ms` },
  sleeping_hr: { label: 'Resting HR', format: (value) => `${value} bpm` },
  sleep: { label: "Last night's sleep", format: formatDuration },
  load: { label: 'Training load', format: (value) => `${value} TRIMP` },
};
const ORDER = ['hrv', 'sleeping_hr', 'sleep', 'load'] as const;

const EFFECT: Record<ReadinessContributorEffect, { word: string; dot: DotKind }> = {
  positive: { word: 'Helping', dot: 'good' },
  neutral: { word: 'Your normal', dot: 'fair' },
  negative: { word: 'Holding back', dot: 'low' },
};

function ContributorRow({ contributor }: { contributor: ReadinessContributor }) {
  const row = ROWS[contributor.name];
  const effect = EFFECT[contributor.effect];
  const share = Math.round(contributor.weight * 100);
  const label = row?.label ?? contributor.name;
  return (
    <li className="flex flex-col gap-2 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex items-center gap-3">
        <Dot kind={effect.dot} size={12} />
        <span className="min-w-0 flex-1 truncate text-body text-mut">{label}</span>
        <span className="text-title font-bold tabular-nums text-ink">{row ? row.format(contributor.value) : contributor.value}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className={cn(
                'rounded-pill bg-well px-2.5 py-1 text-caption font-bold outline-none focus-visible:ring-2 focus-visible:ring-ac',
                contributor.effect === 'positive' ? 'text-acx' : 'text-mut',
              )}
            >
              {effect.word}
            </button>
          </TooltipTrigger>
          <TooltipContent>
            {label} carries {share}% of the score and added {contributor.points} of {share} points.
          </TooltipContent>
        </Tooltip>
      </div>
      <div className="flex items-center gap-3 pl-[24px]">
        <Progress
          value={share === 0 ? 0 : (contributor.points / share) * 100}
          aria-label={`${label}: ${contributor.points} of ${share} points`}
          className="h-1.5 bg-well"
        />
        <span className="shrink-0 text-caption text-mut tabular-nums">
          {contributor.points} / {share} pts
        </span>
      </div>
    </li>
  );
}

/** Every readiness contributor with its value and effect; nothing is listed for a day without a score. */
export function ContributorsCard({ day }: { day: DemoDay }) {
  const contributors = ORDER.flatMap((name) => day.readiness.contributors.filter((entry) => entry.name === name));
  return (
    <section aria-label="Contributors" className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
      <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Contributors</h3>
      {contributors.length > 0 ? (
        <ul className="flex flex-col">
          {contributors.map((contributor) => (
            <ContributorRow key={contributor.name} contributor={contributor} />
          ))}
        </ul>
      ) : (
        <p className="text-body text-mut">No score for this day, so no contributors are shown.</p>
      )}
    </section>
  );
}
