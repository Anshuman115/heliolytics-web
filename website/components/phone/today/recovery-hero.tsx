'use client';

import { ArrowDownRight, ArrowUpRight, Moon } from 'lucide-react';
import { Dot } from '@/components/dots/dot';
import { DotDigits, dotSizeForFont } from '@/components/dots/dot-digits';
import { SlidingNumber } from '@/components/motion/sliding-number';
import type { DemoDataset, ReadinessVerdict } from '@/lib/demo';
import { useDemoState } from '@/lib/store';
import { formatDayShort } from '@/lib/format';
import { Caption, Chip, TodayCard } from './today-card';
import { TodayDotGrid } from './today-dots';

const SCORE_FONT = 64;

const VERDICT_ICON: Record<ReadinessVerdict, typeof ArrowUpRight> = {
  Push: ArrowUpRight,
  Train: ArrowUpRight,
  Easy: ArrowDownRight,
  Rest: Moon,
};

/** The withheld score, as the app draws it: seven short bars on the value row. */
function placeholderBars() {
  return (
    <span aria-hidden className="flex items-center gap-1">
      {Array.from({ length: 7 }, (_, index) => (
        <span key={index} className="h-[7px] w-5 rounded-pill bg-dl" />
      ))}
    </span>
  );
}

export type RecoveryHeroProps = {
  dataset: DemoDataset;
  day: string;
  isLatest: boolean;
  onOpenRecovery: () => void;
  onSelectDay: (date: string) => void;
  onOpenCalendar: () => void;
};

/**
 * The recovery hero: the score and its verdict, the 30 dots and the legend,
 * with the day's hand note under them.
 */
export function RecoveryHero({ dataset, day, isLatest, onOpenRecovery, onSelectDay, onOpenCalendar }: RecoveryHeroProps) {
  const numberStyle = useDemoState((state) => state.numberStyle);
  const record = dataset.days.find((entry) => entry.date === day);
  const readiness = record?.readiness;
  const scored = readiness?.status === 'scored' && readiness.score !== null;
  const VerdictIcon = readiness?.verdict ? VERDICT_ICON[readiness.verdict] : null;
  const band = readiness?.band;
  const spoken = scored
    ? `Readiness score: ${readiness.score} of 100${band ? `, ${band}` : ''}`
    : `Readiness score: not available${readiness ? `, ${readiness.status.replace('_', ' ')}` : ''}`;

  return (
    <TodayCard aria-label="Recovery" className="gap-1.5 px-4 py-3">
      <div className="flex h-[22px] items-center justify-between">
        <Caption>Recovery</Caption>
        <span className="text-caption font-medium tracking-wider text-mut">
          {isLatest ? 'Today' : formatDayShort(day)}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenRecovery}
        aria-label={`Open Recovery for ${formatDayShort(day)}`}
        className="flex h-16 items-end justify-between text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
      >
        <span role="group" aria-label={spoken} className="flex h-16 items-center">
          {scored && readiness.score !== null ? (
            numberStyle === 'dots' ? (
              <DotDigits
                value={String(readiness.score)}
                dotSize={dotSizeForFont(SCORE_FONT)}
                label={`Readiness ${readiness.score}`}
              />
            ) : (
              <span aria-hidden className="text-display leading-[0.9] font-bold tracking-num text-ink">
                <SlidingNumber value={readiness.score} />
              </span>
            )
          ) : (
            placeholderBars()
          )}
        </span>

        {scored && readiness.verdict && VerdictIcon ? (
          <span
            aria-hidden
            className="inline-flex h-16 items-center gap-1.5 rounded-chip bg-ac pr-4 pl-3 text-verdict font-bold tracking-num text-onac"
          >
            <VerdictIcon className="size-7" strokeWidth={2.5} />
            {readiness.verdict}
          </span>
        ) : (
          <Chip>{readiness?.status === 'calibrating' ? 'Calibrating' : readiness?.status === 'pending' ? 'Scoring soon' : 'No score'}</Chip>
        )}
      </button>

      <TodayDotGrid dataset={dataset} day={day} onSelect={onSelectDay} onLongPress={onOpenCalendar} />

      <div className="flex h-7 items-center justify-between gap-2">
        {scored && readiness?.dailyRead ? (
          <p className="min-w-0 flex-1 truncate font-hand text-body text-mut">{readiness.dailyRead}</p>
        ) : (
          <span className="flex items-center gap-1.5 text-caption text-mut">
            <Dot kind="empty" size={10} />
            {readiness?.status === 'pending' ? 'Today is still counting' : 'No score for this day'}
          </span>
        )}
      </div>
    </TodayCard>
  );
}
