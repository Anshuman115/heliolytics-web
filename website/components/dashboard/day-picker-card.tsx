'use client';

import { useId } from 'react';
import { MiniCalendar, MiniCalendarDay, MiniCalendarDays, MiniCalendarNavigation } from '@/components/charts/mini-calendar';
import { Dot, type DotKind } from '@/components/dots/dot';
import { ThirtyDots, type ThirtyDotsDay } from '@/components/dots/thirty-dots';
import { addDays, type DemoDay } from '@/lib/demo';
import {
  demoActions,
  DOT_COUNT,
  dayAt,
  minWindowEnd,
  useDemoDataset,
  useDemoState,
  windowDays,
} from '@/lib/store';
import { BAND_LABEL, formatDayShort } from './format';

const STRIP_DAYS = 7;

function dotKindFor(day: DemoDay | undefined): DotKind {
  if (!day) return 'empty';
  if (day.readiness.status === 'pending') return 'pending';
  return day.readiness.band ?? 'empty';
}

function dayLabel(date: string, day: DemoDay | undefined): string {
  const short = formatDayShort(date);
  if (!day) return `${short}, before the history starts`;
  const { readiness } = day;
  switch (readiness.status) {
    case 'scored':
      return `${short}, readiness ${readiness.score}, ${readiness.band ? BAND_LABEL[readiness.band].toLowerCase() : 'scored'}`;
    case 'calibrating':
      return `${short}, readiness calibrating`;
    case 'no_baseline':
      return `${short}, no baseline`;
    case 'no_data':
      return `${short}, no data`;
    case 'pending':
      return `${short}, readiness scoring soon`;
  }
}

/** Local-midnight Date for a day key; only its calendar fields are read back. */
function toDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
}

function toKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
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
      kind: dotKindFor(entry),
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
          startDate={toDate(stripStart)}
          value={toDate(day)}
          onValueChange={(date) => date && demoActions.setDay(toKey(date))}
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
              const key = toKey(date);
              const entry = dayAt(dataset, key);
              const selected = key === day;
              return (
                <MiniCalendarDay
                  key={key}
                  date={date}
                  aria-label={`Select ${dayLabel(key, entry)}`}
                  marker={<Dot kind={selected && dotKindFor(entry) !== 'pending' ? 'today' : dotKindFor(entry)} size={8} halo={selected} className="mt-1.5" />}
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
