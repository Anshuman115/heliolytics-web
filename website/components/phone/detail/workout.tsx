'use client';

import { Dumbbell, Footprints, Share2 } from 'lucide-react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import type { ChartConfig } from '@shared/components/ui/chart';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import type { DemoDataset, DemoDay, Movement, Workout } from '@shared/lib/demo';
import { demoActions, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { workoutZonesView } from '@/lib/views';
import { clockAt, clockTime, count, formatDayLong, minuteOf } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Card, DetailFrame, EmptyBox, SectionHead, StatTile } from './common';

const HEART_CONFIG = { value: { label: 'Heart rate', color: 'var(--ac)' } } satisfies ChartConfig;

type Point = { minute: number; label: string; value: number };

type Found =
  | { kind: 'workout'; workout: Workout; owner: DemoDay }
  | { kind: 'movement'; movement: Movement; owner: DemoDay };

/** The activity the route names, anywhere in the dataset; a bare open takes the day's newest. */
function findActivity(dataset: DemoDataset, day: string, id?: string): Found | null {
  if (id) {
    for (const entry of dataset.days) {
      const workout = entry.workouts.find((candidate) => candidate.id === id);
      if (workout) return { kind: 'workout', workout, owner: entry };
      const movement = entry.movement.find((candidate) => candidate.id === id);
      if (movement) return { kind: 'movement', movement, owner: entry };
    }
    return null;
  }
  const record = dayAt(dataset.days, day);
  if (!record) return null;
  let newest: Workout | null = null;
  for (const workout of record.workouts) {
    if (newest === null || workout.start > newest.start) newest = workout;
  }
  if (newest) return { kind: 'workout', workout: newest, owner: record };
  let movement: Movement | null = null;
  for (const candidate of record.movement) {
    if (movement === null || candidate.start > movement.start) movement = candidate;
  }
  return movement ? { kind: 'movement', movement, owner: record } : null;
}

export type WorkoutScreenProps = { day: string; id?: string; onBack: (() => void) | null };

/** Workout detail: the effort, the heart-rate line inside it, the zones and the key stats. */
export function WorkoutScreen({ day, id, onBack }: WorkoutScreenProps) {
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const found = findActivity(dataset, day, id);

  if (found === null) {
    return (
      <DetailFrame day={day} title="Workout" onBack={onBack}>
        <Card className="items-center gap-2 px-4 py-6">
          <EmptyBox className="min-h-[96px] w-full">
            <p className="text-sm font-bold text-mut">No workout recorded</p>
            <p className="text-caption text-dim">Pick one from Today&apos;s activities.</p>
          </EmptyBox>
        </Card>
      </DetailFrame>
    );
  }

  const { owner } = found;
  const title = found.kind === 'workout' ? found.workout.sport : `${found.movement.kind} detected`;
  const start = minuteOf(found.kind === 'workout' ? found.workout.start : found.movement.start);
  const minutes = found.kind === 'workout' ? found.workout.durationMin : found.movement.durationMin;
  const kindWord = found.kind === 'workout' ? 'Workout' : 'Auto';
  const Icon = found.kind === 'workout' ? Dumbbell : Footprints;

  const zonesResult = found.kind === 'workout' ? workoutZonesView(dataset, found.workout.id) : null;
  const zones = zonesResult?.status === 'ok' ? zonesResult.value.zones : [];
  const zoneMax = Math.max(1, ...zones.map((zone) => zone.minutes));
  const chart = found.kind === 'workout' ? owner.heartRate : null;
  const end = start + minutes;
  const points: Point[] =
    chart === null
      ? []
      : chart.offsets
          .map((offset, index) => ({ minute: offset, label: clockAt(offset), value: chart.values[index] ?? 0 }))
          .filter((point) => point.minute >= start && point.minute <= end);
  const values = points.map((point) => point.value);

  return (
    <DetailFrame
      day={owner.date}
      title="Workout"
      onBack={onBack}
      actions={
        <span aria-hidden className="flex size-8 items-center justify-center rounded-xl bg-card text-mut">
          <Share2 className="size-4" />
        </span>
      }
    >
      <div className="flex items-center gap-3 px-1">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[15px] bg-ac">
          <Icon aria-hidden className="size-5 text-onac" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-value font-bold text-ink">{title}</span>
          <span className="text-caption text-mut">{`${kindWord} · ${clockTime(found.kind === 'workout' ? found.workout.start : found.movement.start)} · ${formatDayLong(owner.date)}`}</span>
        </span>
      </div>

      {found.kind === 'movement' ? (
        <>
          <Card className="gap-2 px-5 py-3.5">
            <div className="flex items-end justify-between gap-3">
              <span className="flex flex-col gap-1">
                <Caption>Duration</Caption>
                <span className="flex items-baseline gap-0.5">
                  <PhoneNumber
                    value={String(minutes)}
                    fontSize={86}
                    label={`Duration ${minutes} minutes`}
                    className="text-display leading-none font-bold tracking-num text-ink"
                  />
                  <span className="text-label font-bold text-mut">m</span>
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <Caption>Steps</Caption>
                <PhoneNumber
                  value={count(found.movement.steps)}
                  fontSize={28}
                  label={`${found.movement.steps} steps`}
                  className="text-num-34 leading-none font-bold tracking-num text-ink"
                />
              </span>
            </div>
          </Card>
          <Card className="gap-2 px-4 py-3.5">
            <Caption>Heart rate</Caption>
            <EmptyBox className="min-h-[62px]">
              <p className="text-sm font-bold text-mut">No heart rate</p>
              <p className="text-caption text-dim">Auto sessions keep steps and time only.</p>
            </EmptyBox>
          </Card>
        </>
      ) : (
        <>
          <Card className="gap-1 px-5 py-3.5">
            <div className="flex items-end justify-between gap-3">
              <span className="flex flex-col gap-1">
                <Caption>Avg HR</Caption>
                <span className="flex items-baseline gap-1.5">
                  <PhoneNumber
                    value={String(found.workout.hr.avg)}
                    fontSize={86}
                    label={`Average heart rate ${found.workout.hr.avg} bpm`}
                    className="text-display leading-none font-bold tracking-num text-ink"
                  />
                  <span className="text-label font-bold text-mut">bpm</span>
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <Caption>Duration</Caption>
                <span className="flex items-baseline gap-0.5 text-num-34 leading-none font-bold tracking-num text-ink">
                  <PhoneNumber
                    value={String(found.workout.durationMin)}
                    fontSize={28}
                    label={`Duration ${found.workout.durationMin} minutes`}
                    className="text-num-34 leading-none font-bold tracking-num"
                  />
                  <span>m</span>
                </span>
              </span>
            </div>
          </Card>

          {points.length >= 2 ? (
            <ChartFrame
              title="Heart rate"
              description={`${minutes}m, ${clockAt(start)} to ${clockAt(end)}`}
              summary={`${found.workout.sport} heart rate: ${points.length} readings, from ${Math.min(...values)} to ${Math.max(...values)} bpm, average ${found.workout.hr.avg}.`}
              config={HEART_CONFIG}
              className="px-4 py-3.5"
              chartClassName="h-32"
            >
              <LineChart accessibilityLayer data={points} margin={{ left: 0, right: 6, top: 6 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="minute"
                  type="number"
                  domain={[start, end]}
                  tickFormatter={(minute: number) => clockAt(minute)}
                  interval="preserveStartEnd"
                  minTickGap={28}
                  {...frameAxis}
                />
                <YAxis width={28} domain={['auto', 'auto']} {...frameAxis} />
                {frameTooltip({ unit: 'bpm', dateKey: 'label' })}
                <Line
                  dataKey="value"
                  name="Heart rate"
                  type="monotone"
                  stroke="var(--color-value)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={!reduced}
                />
              </LineChart>
            </ChartFrame>
          ) : (
            <Card className="gap-2 px-4 py-3.5">
              <Caption>Heart rate</Caption>
              <EmptyBox className="min-h-[72px]">
                <p className="text-caption text-dim">Not enough heart rate</p>
              </EmptyBox>
            </Card>
          )}

          <Card className="gap-2.5 px-4 py-3.5">
            <SectionHead
              right={
                <button
                  type="button"
                  onClick={() => demoActions.phonePush({ id: 'hr-zones' })}
                  className="text-caption font-bold text-acx outline-none focus-visible:ring-2 focus-visible:ring-ac"
                >
                  Edit zones ›
                </button>
              }
            >
              <Caption>Time in zones</Caption>
            </SectionHead>
            {zones.length === 0 ? (
              <p className="text-caption text-dim">No zones</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {zones.map((zone) => (
                  <div
                    key={zone.zone}
                    aria-label={`Zone ${zone.zone}, ${zone.lowBpm}${zone.highBpm === null ? ' and above' : ` to ${zone.highBpm}`} bpm, ${zone.minutes} minutes`}
                    className="flex items-center gap-2"
                  >
                    <span className="w-6 text-caption font-bold tracking-caps text-mut">Z{zone.zone}</span>
                    <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-pill bg-well">
                      <span
                        className="block h-full rounded-pill bg-ac"
                        style={{ width: `${Math.round((zone.minutes / zoneMax) * 100)}%` }}
                      />
                    </span>
                    <span className="w-8 text-right text-caption text-dim">{zone.minutes}m</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-2 gap-2">
            <StatTile label="KCAL" value={count(found.workout.calories)} unit="kcal" numeric />
            <StatTile label="PEAK" value={String(found.workout.hr.max)} unit="bpm" numeric />
            <StatTile label="STEPS" value={count(found.workout.steps)} numeric />
            <StatTile label="AVG HR" value={String(found.workout.hr.avg)} unit="bpm" numeric />
          </div>
        </>
      )}

      <button
        type="button"
        onClick={onBack ?? undefined}
        className="h-10 w-full rounded-xl bg-ac text-body font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
      >
        Done
      </button>
    </DetailFrame>
  );
}
