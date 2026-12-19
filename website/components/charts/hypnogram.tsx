'use client';

import { useMemo } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { hashSeed, isoAt, mulberry32, type SleepSession, type SleepStages } from '@/lib/demo';
import { cn } from '@/lib/utils';

/** The four stages, top to bottom as the app's Night timeline draws them. */
export const HYPNOGRAM_LANES = ['awake', 'rem', 'light', 'deep'] as const;

export type SleepStage = (typeof HYPNOGRAM_LANES)[number];

export type StageSegment = {
  stage: SleepStage;
  /** Timeline minutes from the session start. */
  from: number;
  to: number;
};

export type StageTimeline = {
  segments: StageSegment[];
  /** Minutes the strip spans; time in bed, less the cut part of a truncated night. */
  span: number;
  /** Clock labels at the two ends and the two thirds. */
  clocks: string[];
  /** Clock the strip stops at on a truncated night, otherwise null. */
  cutAt: string | null;
};

/** Stage word for the lane, the tooltip and the accessible name. */
export const STAGE_NAME: Record<SleepStage, string> = {
  awake: 'Awake',
  rem: 'REM',
  light: 'Light',
  deep: 'Deep',
};

const STAGE_SPOKEN: Record<SleepStage, string> = {
  awake: 'Awake',
  rem: 'REM sleep',
  light: 'Light sleep',
  deep: 'Deep sleep',
};

const STAGE_FILL: Record<SleepStage, string> = {
  awake: 'fill-ac',
  rem: 'fill-df',
  light: 'fill-dl',
  deep: 'fill-dg',
};

/** A sleep cycle; deep sits early in it, REM late. */
const CYCLE_MIN = 90;

/** Share of a truncated night the recorded stages are drawn over. */
const TRUNCATED_SPAN = 0.7;

/** `23:40`, from an IST timestamp, read from the string so no time zone applies. */
export function clockTime(iso: string): string {
  return iso.slice(11, 16);
}

/** `06:12`, `offset` minutes after an IST timestamp. */
function clockAt(start: string, offset: number): string {
  const fromMidnight = Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16));
  return clockTime(isoAt(start.slice(0, 10), fromMidnight + offset));
}

function seedOf(session: SleepSession): number {
  const parts = [session.timeInBed, session.stages.deep, session.stages.light, session.stages.rem, session.stages.wake];
  for (const char of session.start) parts.push(char.charCodeAt(0));
  return hashSeed(...parts);
}

/** Timeline minutes per stage: the dataset's stage totals, scaled onto the strip. */
function timelineTargets(stages: SleepStages, span: number): Record<SleepStage, number> {
  const total = stages.deep + stages.light + stages.rem + stages.wake;
  const scale = total > 0 ? span / total : 0;
  let deep = Math.round(stages.deep * scale);
  const rem = Math.round(stages.rem * scale);
  const awake = Math.min(span, Math.round(stages.wake * scale));
  const spare = span - deep - rem - awake;
  if (spare < 0) deep = Math.max(0, deep + spare);
  const light = Math.max(0, span - deep - rem - awake);
  return { deep, rem, light, awake };
}

/**
 * A first pass over the night: cycles of about ninety minutes, each opening with
 * a short wake bout, deep early in the cycle, REM late, light in between.
 */
function stagePattern(length: number, cycles: number, rng: () => number): SleepStage[] {
  const jitter = Array.from({ length: cycles }, () => rng() - 0.5);
  const cycleLength = length / cycles;
  const minutes: SleepStage[] = [];
  for (let minute = 0; minute < length; minute += 1) {
    const cycle = Math.min(cycles - 1, Math.floor(minute / cycleLength));
    const at = (minute - cycle * cycleLength) / cycleLength;
    const late = cycles === 1 ? 0.4 : cycle / (cycles - 1);
    const deep = Math.min(0.4, Math.max(0.06, 0.34 * (1 - 0.7 * late) + (jitter[cycle] ?? 0) * 0.08));
    const rem = 0.1 + 0.25 * late;
    const head = cycle === 0 ? 0.03 : 0.05;
    const deepEnd = Math.min(head + deep, 0.62);
    const remStart = Math.min(deepEnd + 0.1, 0.7);
    const remEnd = Math.min(remStart + rem, 0.94);
    minutes.push(
      at < head ? 'awake' : at < deepEnd ? 'deep' : at < remStart ? 'light' : at < remEnd ? 'rem' : at < 0.97 ? 'light' : 'awake',
    );
  }
  return minutes;
}

function indexesOf(minutes: readonly SleepStage[], stage: SleepStage): number[] {
  const indexes: number[] = [];
  minutes.forEach((value, index) => {
    if (value === stage) indexes.push(index);
  });
  return indexes;
}

/**
 * Move minutes between stages until the counts are the dataset's: extra deep is
 * taken from the end of the night, extra REM from the start, extra light given to
 * deep early and to REM late, so the cycles keep their shape.
 */
function repair(minutes: SleepStage[], targets: Record<SleepStage, number>): void {
  for (const stage of ['deep', 'rem', 'awake'] as const) {
    let excess = indexesOf(minutes, stage).length - targets[stage];
    if (excess > 0) {
      const indexes = indexesOf(minutes, stage);
      const order = stage === 'deep' ? [...indexes].reverse() : indexes;
      for (const index of order) {
        if (excess === 0) break;
        minutes[index] = 'light';
        excess -= 1;
      }
      continue;
    }
    if (excess === 0) continue;
    let needed = -excess;
    const light = indexesOf(minutes, 'light');
    const order = stage === 'deep' ? light : [...light].reverse();
    for (const index of order) {
      if (needed === 0) break;
      minutes[index] = stage;
      needed -= 1;
    }
  }
}

function segmentsOf(minutes: readonly SleepStage[]): StageSegment[] {
  const segments: StageSegment[] = [];
  minutes.forEach((stage, minute) => {
    const last = segments.at(-1);
    if (last && last.stage === stage) {
      last.to = minute + 1;
      return;
    }
    segments.push({ stage, from: minute, to: minute + 1 });
  });
  return segments;
}

/**
 * The stage strip for one session, derived from its stage minutes: cycle length,
 * deep early and REM late, wake bouts at the cycle edges. The totals per stage are
 * the dataset's; a truncated night is drawn over a shorter strip, as recorded.
 */
export function stageTimeline(session: SleepSession): StageTimeline {
  const total = session.timeInBed;
  const span = Math.max(1, Math.round(total * (session.truncated ? TRUNCATED_SPAN : 1)));
  const minutes = stagePattern(span, Math.max(1, Math.min(6, Math.round(span / CYCLE_MIN))), mulberry32(seedOf(session)));
  repair(minutes, timelineTargets(session.stages, span));
  const cutAt = session.truncated ? clockAt(session.start, span) : null;
  return {
    segments: segmentsOf(minutes),
    span,
    clocks: [0, 1 / 3, 2 / 3, 1].map((share) => clockAt(session.start, Math.round(span * share))),
    cutAt,
  };
}

const WIDTH = 600;

/**
 * The night's stage strip as custom SVG, one lane per stage. Hovering or focusing
 * a segment shows its stage, clock range and length in the chart tooltip style.
 * Pass `compact` for the phone's Night screen.
 */
export function Hypnogram({ session, compact = false }: { session: SleepSession; compact?: boolean }) {
  const timeline = useMemo(() => stageTimeline(session), [session]);
  const lane = compact ? 10 : 16;
  const gap = compact ? 3 : 6;
  const height = HYPNOGRAM_LANES.length * lane + (HYPNOGRAM_LANES.length - 1) * gap;
  const x = (minute: number) => (minute / timeline.span) * WIDTH;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <svg
        role="group"
        aria-label="Sleep cycle"
        viewBox={`0 0 ${WIDTH} ${height}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height }}
      >
        {HYPNOGRAM_LANES.map((stage, index) => (
          <rect
            key={stage}
            x={0}
            y={index * (lane + gap)}
            width={WIDTH}
            height={lane}
            rx={2}
            className="fill-bg"
          />
        ))}
        {timeline.segments.map((segment) => {
          const laneIndex = HYPNOGRAM_LANES.indexOf(segment.stage);
          const left = x(segment.from);
          const width = Math.max(1.5, x(segment.to) - left - 0.75);
          const length = segment.to - segment.from;
          const from = clockAt(session.start, segment.from);
          const to = clockAt(session.start, segment.to);
          return (
            <Tooltip key={`${segment.stage}-${segment.from}`}>
              <TooltipTrigger asChild>
                <rect
                  x={left}
                  y={laneIndex * (lane + gap)}
                  width={width}
                  height={lane}
                  rx={2}
                  tabIndex={0}
                  role="img"
                  aria-label={`${STAGE_SPOKEN[segment.stage]}, ${from} to ${to}, ${length} minutes`}
                  className={cn(
                    STAGE_FILL[segment.stage],
                    'outline-none transition-opacity hover:opacity-80 focus-visible:stroke-ac focus-visible:stroke-2',
                  )}
                />
              </TooltipTrigger>
              {/* Same card, type and spacing as the shadcn chart tooltip in chart-frame. */}
              <TooltipContent
                side="top"
                sideOffset={8}
                className="grid min-w-[8rem] items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs text-foreground shadow-xl [&>svg]:hidden"
              >
                <div className="font-medium">
                  {from} – {to}
                </div>
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">{STAGE_NAME[segment.stage]}</span>
                  <span className="font-mono font-medium tabular-nums text-foreground">{length} min</span>
                </div>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </svg>
      {!compact && (
        <div className="flex justify-between text-caption tabular-nums text-mut" aria-hidden>
          {timeline.clocks.map((clock, index) => (
            <span key={`${clock}-${index}`}>{clock}</span>
          ))}
        </div>
      )}
    </div>
  );
}
