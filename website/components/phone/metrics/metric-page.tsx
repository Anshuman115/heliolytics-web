'use client';

import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { formatDayLong } from '@/lib/format';
import { PhoneNumber } from '../phone-number';
import type { PhoneScreenDef } from '../screen-registry';
import { Caption, Chip, TodayCard } from '../today/today-card';

const HEADER_BUTTON =
  'flex size-7 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac';

export type MetricChip = { label: string; tone?: 'accent' | 'well' };

export type MetricPageProps = {
  screen: PhoneScreenDef;
  onBack: (() => void) | null;
  day: string;
  /** The tracked caption above the number, e.g. `STEPS · TODAY`. */
  caption: string;
  /** The hero number; null draws the app's six dashes. */
  value: string | null;
  /** Spoken form of the number for dot digits. */
  spoken: string;
  /** Text values such as "Ready" stay plain; dot digits cannot draw letters. */
  valuePlain?: boolean;
  unit?: string;
  chip?: MetricChip;
  /** Replaces the number row entirely, for a page that counts its own coverage. */
  chart?: ReactNode;
  dots?: ReactNode;
  /** The page's detail cards under the dots. */
  children?: ReactNode;
  /** The app's empty words when the page has nothing to draw. */
  empty?: { title: string; subtitle?: string };
};

/** Six 20 × 6 dashes in place of a number the app has no reading for. */
function DashedNumber() {
  return (
    <span aria-hidden className="flex items-center gap-1.5">
      {Array.from({ length: 6 }, (_, index) => (
        <span key={index} className="h-1.5 w-5 rounded-pill bg-dl" />
      ))}
    </span>
  );
}

/** The dashed box the app draws over a card with nothing to show. */
function EmptyCard({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-card border border-dashed border-dl px-6 text-center">
      <span aria-hidden className="flex items-center gap-1">
        {Array.from({ length: 9 }, (_, index) => (
          <span key={index} className="h-[3px] w-[18px] rounded-bar bg-df" />
        ))}
      </span>
      <p className="text-body font-bold text-ink">{title}</p>
      {subtitle && <p className="text-sm text-mut">{subtitle}</p>}
    </div>
  );
}

/** A card of labelled rows under a metric page's dots. */
export function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <TodayCard className="gap-1.5 px-3.5 py-2.5">
      <Caption>{title}</Caption>
      <div className="flex flex-col">{children}</div>
    </TodayCard>
  );
}

/** One labelled row of a detail card. */
export function DetailRow({
  label,
  value,
  first,
}: {
  label: ReactNode;
  value: ReactNode;
  first?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-h-7 items-center justify-between gap-2 py-1 text-sm',
        !first && 'border-t border-line',
      )}
    >
      <span className="truncate text-mut">{label}</span>
      <span className="shrink-0 font-semibold text-ink">{value}</span>
    </div>
  );
}

/**
 * The page every health metric shares: the back bar, the hero number, one
 * chart frame, the 30 dots and the metric's own detail cards. A page never
 * draws chart chrome of its own.
 */
export function MetricPage({
  screen,
  onBack,
  day,
  caption,
  value,
  spoken,
  valuePlain = false,
  unit,
  chip,
  chart,
  dots,
  children,
  empty,
}: MetricPageProps) {
  return (
    <div className="flex h-full flex-col gap-2.5 bg-bg px-4 pt-13 pb-3">
      <header className="flex h-7 items-center gap-1">
        {onBack ? (
          <button type="button" aria-label="Back" onClick={onBack} className={cn('-ml-1', HEADER_BUTTON)}>
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        ) : null}
        <p className="truncate text-title font-bold text-ink">{screen.title}</p>
        <span className="ml-auto shrink-0 text-caption font-medium tracking-wider text-mut">
          {formatDayLong(day)}
        </span>
      </header>

      <ScrollArea className="-mx-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 px-4 pb-1">
          <div className="flex flex-col gap-0.5">
            <div className="flex h-[14px] items-center justify-between gap-2">
              <Caption>{caption}</Caption>
            </div>
            <div className="flex min-h-11 items-end justify-between gap-2">
              {value === null ? (
                <DashedNumber />
              ) : (
                <span className="flex min-w-0 items-end gap-1">
                  {valuePlain ? (
                    <span className="text-num-34 leading-none font-bold tracking-num text-ink">{value}</span>
                  ) : (
                    <PhoneNumber
                      value={value}
                      fontSize={34}
                      label={spoken}
                      className="text-num-34 leading-none font-bold tracking-num text-ink"
                    />
                  )}
                  {unit && <span className="pb-1 text-sm font-semibold text-mut">{unit}</span>}
                </span>
              )}
              {chip && (
                <Chip className={cn('mb-1', chip.tone === 'accent' && 'bg-ac text-onac')}>{chip.label}</Chip>
              )}
            </div>
          </div>

          {empty ? <EmptyCard title={empty.title} subtitle={empty.subtitle} /> : chart}
          {dots}
          {children}
        </div>
      </ScrollArea>
    </div>
  );
}
