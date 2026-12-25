'use client';

import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { DotDigits, dotSizeForFont } from '@shared/components/dots/dot-digits';
import { Dot, type DotKind } from '@shared/components/dots/dot';
import type { NumberStyle } from '@shared/lib/dashboard/context';
import type { HealthDay, ReadinessVerdict } from '@shared/lib/health/types';
import { formatDayLong } from '@shared/lib/format';
import { BAND_LABEL, LOW_PART_LABEL, READINESS_STATUS } from './readiness-status';
import { Value } from './value';

const HERO_FONT_PX = 96;

const VERDICT_ARROW: Record<ReadinessVerdict, typeof ArrowUpRight> = {
  Push: ArrowUpRight,
  Train: ArrowUpRight,
  Easy: ArrowDownRight,
  Rest: ArrowDownRight,
};

function accessibleScore(day: HealthDay): string {
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.score !== null && readiness.band) {
    return `Readiness score: ${readiness.score} of 100, ${BAND_LABEL[readiness.band]}`;
  }
  return `Readiness score: not available, ${READINESS_STATUS[readiness.status].word.toLowerCase()}`;
}

/** The recovery hero: score, band, verdict and what holds the day back, or a labelled state with no score. */
export function ReadinessHero({ day, numberStyle }: { day: HealthDay; numberStyle: NumberStyle }) {
  const { readiness } = day;
  const scored = readiness.status === 'scored' && readiness.score !== null;
  const VerdictArrow = readiness.verdict ? VERDICT_ARROW[readiness.verdict] : null;
  const pendingKind: DotKind = readiness.status === 'pending' ? 'pending' : 'empty';

  return (
    <section aria-label="Readiness" className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Recovery</h3>
        <span className="text-sm text-mut">{formatDayLong(day.date)}</span>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          role="group"
          aria-label={accessibleScore(day)}
          className="flex h-[86px] items-center text-hero font-bold leading-none tracking-hero text-ink"
        >
          {scored && readiness.score !== null ? (
            numberStyle === 'dots' ? (
              <DotDigits value={String(readiness.score)} dotSize={dotSizeForFont(HERO_FONT_PX)} label={String(readiness.score)} />
            ) : (
              <Value value={readiness.score} />
            )
          ) : (
            <span aria-hidden className="flex flex-col gap-2">
              <span className="h-4 w-[60px] rounded-xs bg-dl" />
              <span className="h-4 w-[60px] rounded-xs bg-dl" />
            </span>
          )}
        </div>

        {scored && readiness.verdict && VerdictArrow ? (
          <span className="inline-flex h-14 items-center gap-1.5 rounded-chip bg-ac pr-4 pl-3 text-num-34 font-bold tracking-num text-onac md:h-16 md:text-verdict">
            <VerdictArrow aria-hidden className="size-7" strokeWidth={2.5} />
            {readiness.verdict}
          </span>
        ) : (
          readiness.status !== 'scored' && (
            <span className="inline-flex items-center gap-2 rounded-pill bg-well py-2 pr-4 pl-3 text-body font-bold text-ink">
              <Dot kind={pendingKind} />
              {READINESS_STATUS[readiness.status].word}
            </span>
          )
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-mut">
        {scored && readiness.band && (
          <span className="inline-flex items-center gap-2 rounded-pill bg-well py-1 pr-3 pl-2 font-medium text-ink">
            <Dot kind={readiness.band} size={12} />
            {BAND_LABEL[readiness.band]}
          </span>
        )}
        {readiness.strap?.holdingBack.map((part) => (
          <span key={part} className="rounded-pill bg-well px-3 py-1 font-medium text-ink">
            {LOW_PART_LABEL[part]}
          </span>
        ))}
        <span>{READINESS_STATUS[readiness.status].note(readiness)}</span>
      </div>
    </section>
  );
}
