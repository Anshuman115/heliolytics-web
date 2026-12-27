'use client';

import { useState } from 'react';
import { BatteryMedium, CalendarDays, ChevronLeft, ChevronRight, LayoutGrid, Play } from 'lucide-react';
import { ScrollArea } from '@shared/components/ui/scroll-area';
import { batteryView } from '@/lib/views';
import { demoActions, useDemoDataset, useDemoState } from '@/lib/store';
import { formatDayLong } from '@shared/lib/format';
import { BodyCard } from './body-card';
import { CalendarSheet } from './calendar-sheet';
import { DayCard } from './day-card';
import { RecoveryHero } from './recovery-hero';
import { SleepLoad } from './sleep-load';
import { StrapStrip, SyncRunBanner } from './strap-strip';
import { StressCard } from './stress-card';

const HeaderButton =
  'flex size-7 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac disabled:opacity-40 disabled:hover:text-mut';

/** The Today tab: readiness, sleep, steps, body, stress, activities and strap. */
export function TodayScreen() {
  const phone = useDemoState((state) => state.phone);
  const dataset = useDemoDataset();
  const [calendarOpen, setCalendarOpen] = useState(false);

  const day = phone.day;
  const first = dataset.days[0]?.date ?? dataset.anchor;
  const latest = dataset.anchor;
  const battery = batteryView(dataset, day);
  const level = battery.status === 'ok' ? battery.value.level : null;

  const push = (id: string, params?: Record<string, string>) => demoActions.phonePush({ id, params });
  const openDay = (date: string) => {
    demoActions.setPhoneDay(date);
    setCalendarOpen(false);
  };

  return (
    <div className="flex h-full flex-col gap-2.5 bg-bg px-4 pt-13 pb-3">
      <SyncRunBanner />
      <header className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            aria-label="Previous day"
            disabled={day <= first}
            onClick={() => demoActions.stepPhoneDay(-1)}
            className={HeaderButton}
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <p className="truncate text-title font-bold whitespace-nowrap text-ink">{formatDayLong(day)}</p>
          <button
            type="button"
            aria-label="Next day"
            disabled={day >= latest}
            onClick={() => demoActions.stepPhoneDay(1)}
            className={HeaderButton}
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Choose a day from the calendar"
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen(true)}
            className={HeaderButton}
          >
            <CalendarDays aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Strap battery ${level === null ? 'unavailable' : `${level}%`}`}
            onClick={() => push('strap')}
            className="flex h-7 items-center gap-1 rounded-pill bg-well px-2 text-caption font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <BatteryMedium aria-hidden className="size-3.5 text-acx" />
            {level === null ? '—' : `${level}%`}
          </button>
        </div>
      </header>

      <ScrollArea className="-mx-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 px-4 pb-1">
          <RecoveryHero
            dataset={dataset}
            day={day}
            isLatest={day === latest}
            onOpenRecovery={() => push('recovery', { day })}
            onSelectDay={(date) => push('day', { day: date })}
            onOpenCalendar={() => setCalendarOpen(true)}
          />
          <SleepLoad
            dataset={dataset}
            day={day}
            onOpenNight={() => push('night', { day })}
            onOpenSteps={() => push('health-steps', { day })}
          />
          <BodyCard dataset={dataset} day={day} onOpenBody={() => push('body', { day })} />
          <StressCard dataset={dataset} day={day} onOpenStress={() => push('stress', { day })} />
          <DayCard
            dataset={dataset}
            day={day}
            isLatest={day === latest}
            onOpenWorkout={(id) => push('workout', { id })}
            onAdd={() => push('workout-sport')}
          />
          <button
            type="button"
            onClick={() => push('all-metrics', { day })}
            className="flex items-center gap-2.5 rounded-card bg-card px-3.5 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <LayoutGrid aria-hidden className="size-4 text-acx" />
            <span className="flex-1 text-sm font-semibold text-ink">All metrics</span>
            <ChevronRight aria-hidden className="size-4 text-mut" />
          </button>
          <StrapStrip dataset={dataset} day={day} onOpenStrap={() => push('strap')} />
        </div>
      </ScrollArea>

      {day === latest && (
        <button
          type="button"
          onClick={() => push('workout-sport')}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-tile bg-well text-body font-bold text-ink focus-visible:ring-2 focus-visible:ring-ac"
        >
          <Play aria-hidden className="size-4" />
          Start workout
        </button>
      )}

      <CalendarSheet
        dataset={dataset}
        open={calendarOpen}
        day={day}
        first={first}
        latest={latest}
        onSelect={openDay}
        onClose={() => setCalendarOpen(false)}
      />
    </div>
  );
}
