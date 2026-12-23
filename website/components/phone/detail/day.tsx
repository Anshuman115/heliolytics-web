'use client';

import { useState } from 'react';
import {
  Activity,
  ChevronRight,
  Dumbbell,
  Footprints,
  Info,
  Sparkles,
} from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { DemoDataset } from '@shared/lib/demo';
import { demoActions, useDemoDataset } from '@/lib/store';
import { dayAt, windowDays } from '@shared/lib/dashboard/days';
import { loadView, trendsView } from '@/lib/views';
import { clockTime, count, decimal, formatDayLong, formatDayShort } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { usePhonePortal } from '../phone-portal';
import { Caption, Card, DetailFrame, EmptyBox, SectionHead, StatTile, toneAttr, toneOf } from './common';

type Period = 'week' | 'month' | 'sixMonths';

const PERIODS: { id: Period; label: string; caption: string }[] = [
  { id: 'week', label: 'W', caption: 'WEEKLY LOAD' },
  { id: 'month', label: 'M', caption: '30-DAY LOAD' },
  { id: 'sixMonths', label: '6M', caption: '6-MONTH LOAD' },
];

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function barHeight(value: number | null, max: number, min: number, top: number): number {
  if (value === null || max <= 0) return min;
  return Math.max(min, Math.round((value / max) * top));
}


/** The 30-bar comparison behind the load: the window ending on this day, this day lit. */
function LoadBars({ dataset, day }: { dataset: DemoDataset; day: string }) {
  const values = windowDays(dataset.days, day, 30).map((entry) => entry?.trimp ?? null);
  const max = Math.max(1, ...values.map((value) => value ?? 0));
  return (
    <div aria-hidden className="flex h-10 items-end justify-between">
      {values.map((value, index) => (
        <span
          key={index}
          className={`w-1.5 rounded-[3px] ${index === values.length - 1 && value !== null ? 'bg-ac' : value === null ? 'bg-well' : 'bg-dl'}`}
          style={{ height: barHeight(value, max, 6, 40) }}
        />
      ))}
    </div>
  );
}

/** The strain sheet: what the training-load number counts. */
function StrainSheet({ open, onClose, tone }: { open: boolean; onClose: () => void; tone: 'on' | 'off' }) {
  const portal = usePhonePortal();
  return (
    <Sheet open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <SheetContent
        side="bottom"
        container={portal}
        showCloseButton={false}
        {...toneAttr(tone)}
        className="rounded-t-card border-line bg-card px-5 pt-3 pb-5"
      >
        <span aria-hidden className="mx-auto h-1 w-10 rounded-pill bg-dl" />
        <SheetHeader className="gap-1 p-0">
          <span className="flex items-center gap-1.5">
            <Caption>Strain</Caption>
            <Info aria-hidden className="size-3.5 text-mut" />
          </span>
          <SheetTitle className="text-h2 leading-tight font-bold tracking-num text-ink">
            Effort, not distance.
          </SheetTitle>
          <SheetDescription className="flex flex-col gap-2 text-label leading-relaxed text-mut">
            <span>Strain counts heart-rate effort over time.</span>
            <span>Read the zone split with the weekly pattern.</span>
          </SheetDescription>
        </SheetHeader>
        <p className="flex items-center gap-1.5 text-label font-medium text-acx">
          <Sparkles aria-hidden className="size-4" />
          Zones + weekly pattern, together.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-1 h-11 w-full rounded-xl bg-ac text-body font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          Got it
        </button>
      </SheetContent>
    </Sheet>
  );
}

/** The load series for the chosen period, from the history view's own points. */
function LoadTrend({ dataset, day, period }: { dataset: DemoDataset; day: string; period: Period }) {
  const trend = trendsView(dataset, day, 'load', period);

  if (trend.status !== 'ok') {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm font-bold text-mut">No trend data yet.</p>
        <p className="text-caption text-dim">Load builds over the week.</p>
      </div>
    );
  }

  const points = trend.value.points;
  const max = Math.max(1, ...points.map((point) => point.value ?? 0));
  const known = points.filter((point) => point.value !== null);
  const spoken = `Load: ${known.length} of ${points.length} values, highest ${known.length > 0 ? decimal(Math.max(...known.map((point) => point.value ?? 0)), 1) : 'none'}.`;

  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden className={period === 'week' ? 'flex h-12 items-end justify-between' : 'flex h-12 items-end gap-px'}>
        {points.map((point, index) => {
          const last = index === points.length - 1;
          const width = period === 'week' ? 'w-[26px]' : 'flex-1';
          return (
            <span
              key={`${point.date}-${index}`}
              className={`${width} rounded-[2px] ${last && point.value !== null ? 'bg-ac' : point.value === null ? 'bg-transparent' : 'bg-dim'}`}
              style={{ height: barHeight(point.value, max, period === 'week' ? 16 : 6, 48) }}
            />
          );
        })}
      </div>
      {period === 'week' ? (
        <div aria-hidden className="flex justify-between text-caption text-mut">
          {points.map((point) => (
            <span key={point.date} className="w-[26px] text-center">
              {WEEKDAYS[new Date(`${point.date}T00:00:00Z`).getUTCDay()]}
            </span>
          ))}
        </div>
      ) : (
        <div className="flex justify-between text-caption text-mut">
          <span>{formatDayShort(points[0]?.date ?? day)}</span>
          <span>{formatDayShort(points[points.length - 1]?.date ?? day)}</span>
        </div>
      )}
      <p className="sr-only">{spoken}</p>
    </div>
  );
}

export type DayScreenProps = { day: string; onBack: (() => void) | null };

/** The Day screen: training load, the day's signals, activities and the load trend. */
export function DayScreen({ day, onBack }: DayScreenProps) {
  const dataset = useDemoDataset();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [period, setPeriod] = useState<Period>('week');
  const record = dayAt(dataset.days, day);
  const tone = toneOf(dataset, day);
  const latest = dataset.anchor;

  const load = loadView(dataset, day);
  const loadDay = load.status === 'ok' ? load.value : null;
  const value = loadDay?.trimp ?? null;
  const average = loadDay?.average ?? null;
  const bigDay = loadDay?.bigDay ?? false;
  const steps = record?.steps ?? null;
  const kcal = record?.workoutCalories ?? null;

  const activities = record
    ? [
        ...record.workouts.map((workout) => ({
          id: workout.id,
          title: workout.sport,
          start: workout.start,
          meta: `Workout · ${clockTime(workout.start)}`,
          minutes: workout.durationMin,
          workout: true,
        })),
        ...record.movement.map((movement) => ({
          id: movement.id,
          title: `${movement.kind} detected`,
          start: movement.start,
          meta: `Auto · ${clockTime(movement.start)}`,
          minutes: movement.durationMin,
          workout: false,
        })),
      ].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
    : [];

  const push = (id: string, params?: Record<string, string>) => demoActions.phonePush({ id, params });

  return (
    <>
      <DetailFrame
        day={day}
        title={formatDayLong(day)}
        onBack={onBack}
        actions={
          <button
            type="button"
            onClick={() => push('workout-ready')}
            className="rounded-pill bg-ac px-3 py-1 text-caption font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            Start
          </button>
        }
      >
        <Card data-region="strain" className="gap-1.5 px-5 py-3">
          <SectionHead
            right={
              <button
                type="button"
                aria-label="What strain counts"
                onClick={() => setSheetOpen(true)}
                className="flex size-6 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
              >
                <Info aria-hidden className="size-4" />
              </button>
            }
          >
            <span className="flex items-center gap-1.5">
              <Caption>Training load</Caption>
              {value === null ? null : (
                <span
                  className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-caption font-bold ${bigDay ? 'bg-ac text-onac' : 'bg-well text-ink'}`}
                >
                  {bigDay ? 'BIG DAY' : 'STEADY'}
                </span>
              )}
            </span>
          </SectionHead>

          <div className="flex items-end justify-between gap-3">
            {value === null ? (
              <span className="text-display leading-none font-bold tracking-num text-dim">—</span>
            ) : (
              <PhoneNumber
                value={decimal(value, 1)}
                fontSize={86}
                label={`Training load ${decimal(value, 1)}`}
                className="text-display leading-none font-bold tracking-num text-ink"
              />
            )}
            <span className="flex flex-col items-end gap-1 pb-1">
              <Caption>30-day avg</Caption>
              {average === null ? (
                <span className="text-value leading-none font-bold text-mut">—</span>
              ) : (
                <PhoneNumber
                  value={decimal(average, 1)}
                  fontSize={19}
                  label={`30-day average ${decimal(average, 1)}`}
                  className="text-value leading-none font-bold text-mut"
                />
              )}
            </span>
          </div>

          <LoadBars dataset={dataset} day={day} />

          <div className="flex items-center justify-between text-caption">
            <span className="text-dim">30 days</span>
            <span className="font-semibold text-mut">today</span>
          </div>
        </Card>

        <div data-region="day-summary" className="grid grid-cols-4 gap-2">
          <StatTile label="ZONES 1–3" value="—" tone="missing" />
          <StatTile label="ZONES 4–5" value="—" tone="missing" />
          <StatTile
            label="STEPS"
            value={steps === null ? '—' : count(steps)}
            tone={steps === null ? 'missing' : 'well'}
            numeric
          />
          <StatTile
            label="KCAL"
            value={kcal === null ? '—' : count(kcal)}
            tone={kcal === null ? 'missing' : 'well'}
            numeric
          />
        </div>

        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => push('health-steps', { day })}
            className="flex-1 rounded-pill bg-well py-1.5 text-center text-sm font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            Steps
          </button>
          <span className="flex-1 rounded-pill bg-well py-1.5 text-center text-sm font-bold text-dim">
            Heart pts
          </span>
          <span className="flex-1 rounded-pill bg-well py-1.5 text-center text-sm font-bold text-dim">
            Active min
          </span>
          <span className="flex-1 rounded-pill bg-well py-1.5 text-center text-sm font-bold text-dim">
            Distance
          </span>
          <button
            type="button"
            onClick={() => push('goals')}
            className="flex-1 rounded-pill bg-well py-1.5 text-center text-sm font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            Goals
          </button>
        </div>

        <Card className="gap-1 px-4 py-3.5">
          <SectionHead
            right={
              <span className="flex items-center gap-1.5">
                <span className="text-caption font-semibold text-mut">{activities.length === 0 ? '—' : activities.length}</span>
                <button
                  type="button"
                  onClick={() => push('all-workouts')}
                  className="rounded-pill bg-well px-2 py-0.5 text-caption font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
                >
                  All
                </button>
              </span>
            }
          >
            <Caption>{day === latest ? "Today's activities" : 'Activities'}</Caption>
          </SectionHead>

          {activities.length === 0 ? (
            <EmptyBox className="min-h-[100px]">
              <Footprints aria-hidden className="size-5 text-dim" />
              <p className="text-sm font-bold text-mut">No activities recorded</p>
              <p className="text-caption text-dim">Workouts and auto sessions land here.</p>
            </EmptyBox>
          ) : (
            <div className="flex flex-col">
              {activities.map((entry, index) => {
                const Icon = entry.workout ? Dumbbell : Activity;
                const body = (
                  <>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-well">
                      <Icon aria-hidden className="size-4 text-acx" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-body-lg font-bold text-ink">{entry.title}</span>
                      <span className="text-caption text-mut">{entry.meta}</span>
                    </span>
                    <span className="text-caption font-semibold text-ink">{entry.minutes}m</span>
                    {entry.workout ? <ChevronRight aria-hidden className="size-4 text-mut" /> : null}
                  </>
                );
                return entry.workout ? (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => push('workout', { id: entry.id, day })}
                    className={`flex items-center gap-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac ${index > 0 ? 'border-t border-line' : ''}`}
                  >
                    {body}
                  </button>
                ) : (
                  <div
                    key={entry.id}
                    className={`flex items-center gap-2.5 py-2 ${index > 0 ? 'border-t border-line' : ''}`}
                  >
                    {body}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="gap-2 px-4 py-3">
          <SectionHead
            right={
              <span className="flex gap-1">
                {PERIODS.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={period === entry.id}
                    onClick={() => setPeriod(entry.id)}
                    className={`rounded-pill px-2 py-0.5 text-caption font-bold outline-none focus-visible:ring-2 focus-visible:ring-ac ${
                      period === entry.id ? 'bg-ac text-onac' : 'text-mut'
                    }`}
                  >
                    {entry.label}
                  </button>
                ))}
              </span>
            }
          >
            <Caption>{PERIODS.find((entry) => entry.id === period)!.caption}</Caption>
          </SectionHead>
          <LoadTrend dataset={dataset} day={day} period={period} />
        </Card>
      </DetailFrame>

      <StrainSheet open={sheetOpen} onClose={() => setSheetOpen(false)} tone={tone} />
    </>
  );
}

