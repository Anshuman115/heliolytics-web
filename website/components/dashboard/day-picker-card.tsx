'use client';

import { useId } from 'react';
import { MiniCalendar, MiniCalendarDay, MiniCalendarDays, MiniCalendarNavigation } from '@/components/charts/mini-calendar';
import { Dot, type DotKind } from '@/components/dots/dot';
import { ThirtyDots, type ThirtyDotsDay } from '@/components/dots/thirty-dots';
import { addDays, dayToLocalDate, localDateToDay, type DemoDay } from '@/lib/demo';
import {
  demoActions,
  DOT_COUNT,
  dayAt,
  minWindowEnd,
  useDemoDataset,
  useDemoState,
  windowDays,
} from '@/lib/store';
import { formatDayShort } from '@/lib/format';
import { READINESS_STATUS } from './readiness-status';

const STRIP_DAYS = 7;

function dotKindFor(day: DemoDay | undefined): DotKind {
  if (!day) return 'empty';
  if (day.readiness.status === 'pending') return 'pending';
  return day.readiness.band ?? 'empty';
}

function dayLabel(date: string, day: DemoDay | undefined): string {
  const short = formatDayShort(date);
  if (!day) return `${short}, before the history starts`;
  return `${short}, ${READINESS_STATUS[day.readiness.status].spoken(day.readiness)}`;
}

/** The 30-dot day picker with the window stepper (previous/next by the range length, a 7-day strip). */
export function DayPickerCard() {
  const dataset = useDemoDataset();
  const { day, range, windowEnd } = useDemoState((state) => state.dashboard);
  const reasonId = useId();

  const dots: ThirtyDotsDay[] = windowDays(dataset, windowEnd, DOT_COUNT).map((entry, index) => {
    const date = addDays(windowEnd, index - (DOT_COUNT - 1));
    return {
      date,
      kind: date === day ? 'today' : dotKindFor(entry),
      label: dayLabel(date, entry),
      selected: date === day,
      disabled: !entry,
    };
  });

  const atStart = windowEnd <= minWindowEnd(dataset, range);
  const atLatest = windowEnd >= dataset.anchor;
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

      <ThirtyDots days={dots} label="Last 30 days of readiness, pick a day" onSelect={(date) => demoActions.setDay(date)} />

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
          onValueChange={(date) => date && demoActions.setDay(localDateToDay(date))}
          className="border-line bg-transparent p-1"
        >
          <MiniCalendarNavigation
            direction="prev"
            aria-label={`Previous ${range} days`}
            aria-describedby={atStart ? reasonId : undefined}
            disabled={atStart}
            className="size-8 shrink-0"
            onClick={() => demoActions.stepWindow('prev')}
          />
          <MiniCalendarDays className="min-w-0 flex-1">
            {(date) => {
              const key = localDateToDay(date);
              const entry = dayAt(dataset, key);
              const selected = key === day;
              return (
                <MiniCalendarDay
                  key={key}
                  date={date}
                  aria-label={`Select ${dayLabel(key, entry)}`}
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
            onClick={() => demoActions.stepWindow('next')}
          />
        </MiniCalendar>
      </div>
    </section>
  );
}
