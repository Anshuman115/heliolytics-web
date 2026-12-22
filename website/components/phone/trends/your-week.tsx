'use client';

import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Dumbbell, Star } from 'lucide-react';
import { Dot } from '@shared/components/dots/dot';
import { ScrollArea } from '@shared/components/ui/scroll-area';
import { activeMinutesView, STEP_GOAL, stepsView } from '@/lib/views';
import { asleepMinutes } from '@shared/lib/views/day/helpers';
import { addDays, parseDay, type DemoDataset } from '@shared/lib/demo';
import { demoActions, useDemoDataset, useDemoState } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { count, formatDayLong, formatDayRange, formatDurationPadded, weekdayLong } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Card, ScreenBody, ScreenHeader } from '../chrome';
import { WeekRing } from './week-ring';

const WEEK_DAYS = 7;
const STEP_DOTS = 7;
const STEPS_PER_DOT = 2000;
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const WEEK_HEADER = 'flex size-6 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac disabled:opacity-40 disabled:hover:text-mut';

type WeekCell = {
  date: string;
  steps: number | null;
  goal: number;
  goalMet: boolean;
  dots: number;
};

function weekdayOf(date: string): number {
  const [year, month, day] = parseDay(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function cellsFor(dataset: DemoDataset, start: string): WeekCell[] {
  return Array.from({ length: WEEK_DAYS }, (_, offset) => {
    const date = addDays(start, offset);
    const result = stepsView(dataset, date);
    if (result.status !== 'ok') return { date, steps: null, goal: STEP_GOAL, goalMet: false, dots: 0 };
    const { total, goal, goalMet } = result.value;
    return { date, steps: total, goal, goalMet, dots: Math.min(STEP_DOTS, Math.round(total / STEPS_PER_DOT)) };
  });
}

function averageSteps(cells: readonly WeekCell[]): number | null {
  const known = cells.flatMap((cell) => (cell.steps === null ? [] : [cell.steps]));
  if (known.length === 0) return null;
  return Math.round(known.reduce((sum, value) => sum + value, 0) / known.length);
}

/** Today › Your week: the steps-a-day hero with rings and dot columns, the week in numbers and the compare card. */
export function YourWeekScreen({ onBack }: { onBack: (() => void) | null }) {
  const dataset = useDemoDataset();
  const day = useDemoState((state) => state.phone.day);
  const [shift, setShift] = useState(0);

  const offset = (weekdayOf(day) + 6) % 7;
  const start = addDays(day, -offset + shift * WEEK_DAYS);
  const end = addDays(start, WEEK_DAYS - 1);
  const cells = cellsFor(dataset, start);
  const previous = cellsFor(dataset, addDays(start, -WEEK_DAYS));

  const stepsPerDay = averageSteps(cells);
  const previousSteps = averageSteps(previous);
  const changePct = stepsPerDay === null || previousSteps === null || previousSteps === 0
    ? null
    : Math.round((stepsPerDay / previousSteps - 1) * 100);

  const workouts = cells.reduce((sum, cell) => sum + (dayAt(dataset.days, cell.date)?.workouts.length ?? 0), 0);
  const previousWorkouts = previous.reduce((sum, cell) => sum + (dayAt(dataset.days, cell.date)?.workouts.length ?? 0), 0);
  const workoutsDelta = previousWorkouts === 0 ? null : workouts - previousWorkouts;

  const activeMin = cells.reduce((sum, cell) => {
    const result = activeMinutesView(dataset, cell.date);
    return sum + (result.status === 'ok' ? result.value.total : 0);
  }, 0);

  // Sleep is keyed by the morning it ended, so a day holds the night that ended on it.
  const nights = cells.flatMap((cell) => {
    const main = dayAt(dataset.days, cell.date)?.sleep.main;
    return main ? [asleepMinutes(main)] : [];
  });
  const avgAsleep = nights.length === 0
    ? null
    : Math.round(nights.reduce((sum, minutes) => sum + minutes, 0) / nights.length);

  const withSteps = cells.filter((cell) => cell.steps !== null);
  const busiest = withSteps.reduce<WeekCell | null>(
    (best, cell) => (best === null || (cell.steps ?? 0) > (best.steps ?? 0) ? cell : best),
    null,
  );
  const busiestIndex = busiest ? cells.indexOf(busiest) : -1;

  const lines: { icon: typeof ArrowUpRight; text: string }[] = [];
  if (changePct !== null && changePct !== 0) {
    lines.push({
      icon: changePct > 0 ? ArrowUpRight : ArrowDownRight,
      text: changePct > 0 ? `Steps up ${changePct}%` : `Steps down ${Math.abs(changePct)}%`,
    });
  }
  if (workoutsDelta !== null && workoutsDelta !== 0) {
    lines.push({
      icon: Dumbbell,
      text:
        workoutsDelta > 0
          ? workoutsDelta === 1
            ? 'One more workout'
            : `${workoutsDelta} more workouts`
          : workoutsDelta === -1
            ? 'One fewer workout'
            : `${Math.abs(workoutsDelta)} fewer workouts`,
    });
  }
  if (busiest) lines.push({ icon: Star, text: `Busiest on ${weekdayLong(busiest.date)}` });

  return (
    <ScreenBody>
      <ScreenHeader title="Your week" onBack={onBack} />

      <ScrollArea className="-mx-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 px-4 pb-1">
          <Card className="gap-2 px-3.5 py-3">
            <div className="flex h-[22px] items-center justify-between gap-2">
              <Caption>Steps a day</Caption>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Previous week" onClick={() => setShift((value) => value - 1)} className={WEEK_HEADER}>
                  <ChevronLeft aria-hidden className="size-3.5" />
                </button>
                <span className="text-caption font-bold whitespace-nowrap text-ink">{formatDayRange(start, end)}</span>
                <button
                  type="button"
                  aria-label="Next week"
                  disabled={shift >= 0}
                  onClick={() => setShift((value) => value + 1)}
                  className={WEEK_HEADER}
                >
                  <ChevronRight aria-hidden className="size-3.5" />
                </button>
              </div>
            </div>

            <div
              role="group"
              aria-label={stepsPerDay === null ? 'No steps recorded' : `${count(stepsPerDay)} steps a day`}
              className="flex items-end justify-between gap-2"
            >
              <PhoneNumber
                value={stepsPerDay === null ? '—' : count(stepsPerDay)}
                fontSize={34}
                label={stepsPerDay === null ? 'No steps recorded' : `${count(stepsPerDay)} steps a day`}
                className="text-num-34 leading-none font-bold tracking-num text-ink"
              />
              {changePct !== null && changePct !== 0 && (
                <span className="inline-flex items-center gap-1 rounded-pill bg-ac px-2 py-0.5 text-caption font-bold text-onac">
                  {changePct > 0 ? <ArrowUpRight aria-hidden className="size-3" /> : <ArrowDownRight aria-hidden className="size-3" />}
                  {changePct > 0 ? '+' : '−'}
                  {Math.abs(changePct)}%
                </span>
              )}
            </div>

            <div role="group" aria-label="Steps a day over the week" className="flex justify-between">
              {cells.map((cell, index) => (
                <div
                  key={cell.date}
                  role="group"
                  aria-label={`${formatDayLong(cell.date)}, ${cell.steps === null ? 'no reading' : `${count(cell.steps)} steps`}${cell.goalMet ? ', goal met' : ''}`}
                  className="flex w-9 flex-col items-center gap-1"
                >
                  <WeekRing steps={cell.steps} goal={cell.goal} goalMet={cell.goalMet} />
                  <div className="flex h-[81px] flex-col items-center gap-[3px]">
                    {Array.from({ length: STEP_DOTS }, (_, dot) =>
                      dot < cell.dots ? (
                        index === busiestIndex ? (
                          <span key={dot} aria-hidden className="size-[9px] rounded-pill bg-ac" />
                        ) : (
                          <Dot key={dot} kind="good" size={9} />
                        )
                      ) : (
                        <span key={dot} aria-hidden className="size-[9px]" />
                      ),
                    )}
                  </div>
                  <span className="text-caption text-mut">{DAY_LETTERS[index]}</span>
                </div>
              ))}
            </div>
            <span className="text-caption text-mut">1 dot = 2,000 steps</span>
          </Card>

          <Card className="gap-2 px-3.5 py-3">
            <Caption>The week in numbers</Caption>
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col gap-0.5 rounded-tile bg-well px-2.5 py-2">
                <span className="text-caption text-mut">Active min</span>
                <PhoneNumber
                  value={String(activeMin)}
                  fontSize={19}
                  label={`${activeMin} active minutes`}
                  className="text-value leading-none font-bold tracking-num text-ink"
                />
              </div>
              <button
                type="button"
                aria-label="All workouts"
                onClick={() => demoActions.phonePush({ id: 'all-workouts' })}
                className="flex flex-col gap-0.5 rounded-tile bg-well px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
              >
                <span className="text-caption text-mut">Workouts</span>
                <PhoneNumber
                  value={String(workouts)}
                  fontSize={19}
                  label={`${workouts} workouts, open all workouts`}
                  className="text-value leading-none font-bold tracking-num text-ink"
                />
              </button>
              <div className="flex flex-col gap-0.5 rounded-tile bg-well px-2.5 py-2">
                <span className="text-caption text-mut">Avg asleep</span>
                <span className="truncate text-value leading-none font-bold text-ink">{formatDurationPadded(avgAsleep)}</span>
              </div>
            </div>
          </Card>

          <Card className="gap-2 px-3.5 py-3">
            <Caption>Against last week</Caption>
            {lines.length === 0 ? (
              <span className="text-caption text-mut">Too few days to compare</span>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {lines.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2">
                    <Icon aria-hidden className="size-3.5 shrink-0 text-acx" />
                    <span className="text-label font-semibold text-ink">{text}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </ScrollArea>
    </ScreenBody>
  );
}
