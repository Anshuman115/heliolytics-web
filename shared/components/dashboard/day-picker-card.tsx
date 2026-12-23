'use client';

import { useId } from 'react';
import { format } from 'date-fns';
import { MiniCalendar, MiniCalendarDay, MiniCalendarDays, MiniCalendarNavigation } from '@shared/components/charts/mini-calendar';
import { Dot, type DotKind } from '@shared/components/dots/dot';
import { ThirtyDots, type ThirtyDotsDay } from '@shared/components/dots/thirty-dots';
import { Button } from '@shared/components/ui/button';
import { useDashboard, type LoadState } from '@shared/lib/dashboard/context';
import { dayAt, windowDays } from '@shared/lib/dashboard/days';
import { DOT_COUNT, minWindowEnd } from '@shared/lib/dashboard/selection';
import { addDays, dayToLocalDate, localDateToDay } from '@shared/lib/dates';
import { formatDayShort } from '@shared/lib/format';
import type { HealthDay } from '@shared/lib/health/types';
import { READINESS_STATUS } from './readiness-status';

const STRIP_DAYS = 7;

function dotKindFor(day: HealthDay | undefined): DotKind {
  if (!day) return 'empty';
  if (day.readiness.status === 'pending') return 'pending';
  return day.readiness.band ?? 'empty';
}

function statusLabel(day: HealthDay | undefined, daily: LoadState): string {
  if (!day) return 'before the history starts';
  if (day.unloaded) return daily.status === 'loading' ? 'loading' : 'not loaded';
  return READINESS_STATUS[day.readiness.status].spoken(day.readiness);
}

/** `14 Dec, readiness 68, good`: the dot grid's label. */
function dayLabel(date: string, day: HealthDay | undefined, daily: LoadState): string {
  return `${formatDayShort(date)}, ${statusLabel(day, daily)}`;
}

/**
 * `Dec 14, readiness 68, good`: the mini calendar's button says the month and
 * day on two lines, so its accessible name starts with the same words.
 */
function calendarLabel(date: Date, day: HealthDay | undefined, daily: LoadState): string {
  return `${format(date, 'MMM d')}, ${statusLabel(day, daily)}`;
}

/** The 30-dot day picker with the window stepper (previous/next by the range length, a 7-day strip). */
export function DayPickerCard() {
  const { days, selection, actions, load } = useDashboard();
  const { day, range, windowEnd } = selection;
  const first = days[0]?.date ?? day;
  const latest = days.at(-1)?.date ?? day;
  const reasonId = useId();

  const dots: ThirtyDotsDay[] = windowDays(days, windowEnd, DOT_COUNT).map((entry, index) => {
    const date = addDays(windowEnd, index - (DOT_COUNT - 1));
    return {
      date,
      kind: date === day ? 'today' : dotKindFor(entry),
      label: dayLabel(date, entry, load.daily),
      selected: date === day,
      disabled: !entry,
    };
  });

  const atStart = windowEnd <= minWindowEnd(first, latest, range);
  const atLatest = windowEnd >= latest;
  const reason = atLatest ? 'Latest day reached' : atStart ? 'Start of history' : null;
  const stripStart = addDays(windowEnd, -(STRIP_DAYS - 1));
  const rangeLabel = `${formatDayShort(addDays(windowEnd, -(range - 1)))} to ${formatDayShort(windowEnd)}`;

  return (
    <section aria-label="Pick a day" className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Last 30 days</h3>
        <span className="text-sm text-mut">
          {formatDayShort(addDays(windowEnd, -(DOT_COUNT - 1)))} to {formatDayShort(windowEnd)}
        </span>
      </div>

      <ThirtyDots days={dots} label="Last 30 days of readiness, pick a day" onSelect={(date) => actions.setDay(date)} />

      {load.daily.status === 'failed' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-mut">These days could not be loaded.</p>
          <Button type="button" variant="outline" size="sm" onClick={load.daily.retry}>
            Try again
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-mut">Window {rangeLabel}</span>
          {reason && (
            <span id={reasonId} className="text-sm font-medium text-ink">
              {reason}
            </span>
          )}
        </div>
        <MiniCalendar
          days={STRIP_DAYS}
          startDate={dayToLocalDate(stripStart)}
          value={dayToLocalDate(day)}
          onValueChange={(date) => date && actions.setDay(localDateToDay(date))}
          className="border-line bg-transparent p-1"
        >
          <MiniCalendarNavigation
            direction="prev"
            aria-label={`Previous ${range} days`}
            aria-describedby={atStart ? reasonId : undefined}
            disabled={atStart}
            className="size-8 shrink-0"
            onClick={() => actions.stepWindow('prev')}
          />
          <MiniCalendarDays className="min-w-0 flex-1">
            {(date) => {
              const key = localDateToDay(date);
              const entry = dayAt(days, key);
              const selected = key === day;
              return (
                <MiniCalendarDay
                  key={key}
                  date={date}
                  aria-label={`Select ${calendarLabel(date, entry, load.daily)}`}
                  marker={<Dot kind={selected ? 'today' : dotKindFor(entry)} size={8} className="mt-1.5" />}
                />
              );
            }}
          </MiniCalendarDays>
          <MiniCalendarNavigation
            direction="next"
            aria-label={`Next ${range} days`}
            aria-describedby={atLatest ? reasonId : undefined}
            disabled={atLatest}
            className="size-8 shrink-0"
            onClick={() => actions.stepWindow('next')}
          />
        </MiniCalendar>
      </div>
    </section>
  );
}
