'use client';

import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { DotDigits, dotSizeForFont } from '@/components/dots/dot-digits';
import { Dot, type DotKind } from '@/components/dots/dot';
import type { DemoDay, ReadinessVerdict } from '@/lib/demo';
import { MIN_BASELINE_NIGHTS } from '@/lib/demo';
import { useDemoState } from '@/lib/store';
import { BAND_LABEL, formatDayLong, STATUS_WORD } from './format';
import { Value } from './value';

const HERO_FONT_PX = 96;

const VERDICT_ARROW: Record<ReadinessVerdict, typeof ArrowUpRight> = {
  Push: ArrowUpRight,
  Train: ArrowUpRight,
  Easy: ArrowDownRight,
  Rest: ArrowDownRight,
};

function statusNote(day: DemoDay): string {
  const { readiness } = day;
  switch (readiness.status) {
    case 'scored':
      return `${readiness.baselineNights} baseline nights`;
    case 'calibrating':
      return `Calibrating · ${readiness.baselineNights} of ${MIN_BASELINE_NIGHTS} nights.`;
    case 'no_baseline':
      return 'No usable HRV baseline yet.';
    case 'no_data':
      return 'No overnight HRV this night.';
    case 'pending':
      return readiness.dailyRead;
  }
}

function accessibleScore(day: DemoDay): string {
  const { readiness } = day;
  if (readiness.status === 'scored' && readiness.score !== null && readiness.band) {
    return `Readiness score: ${readiness.score} of 100, ${BAND_LABEL[readiness.band]}`;
  }
  return `Readiness score: not available, ${STATUS_WORD[readiness.status].toLowerCase()}`;
}

/** The recovery hero: score, band, verdict and baseline nights, or a labelled state with no score. */
export function ReadinessHero({ day }: { day: DemoDay }) {
  const numberStyle = useDemoState((state) => state.numberStyle);
  const { readiness } = day;
  const scored = readiness.status === 'scored' && readiness.score !== null;
  const VerdictArrow = readiness.verdict ? VERDICT_ARROW[readiness.verdict] : null;
  const pendingKind: DotKind = readiness.status === 'pending' || readiness.status === 'calibrating' ? 'pending' : 'empty';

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
          <span className="inline-flex h-14 items-center gap-1.5 rounded-chip bg-ac pr-4 pl-3 text-[34px] font-bold tracking-[-0.03em] text-onac md:h-16 md:text-verdict">
            <VerdictArrow aria-hidden className="size-7" strokeWidth={2.5} />
            {readiness.verdict}
          </span>
        ) : (
          readiness.status !== 'scored' && (
            <span className="inline-flex items-center gap-2 rounded-pill bg-well py-2 pr-4 pl-3 text-body font-bold text-ink">
              <Dot kind={pendingKind} />
              {STATUS_WORD[readiness.status]}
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
        <span>{statusNote(day)}</span>
      </div>
    </section>
  );
}
