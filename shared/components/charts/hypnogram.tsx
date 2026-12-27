'use client';

import { useMemo } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import { istStamp } from '@shared/lib/dates';
import { clockTime } from '@shared/lib/format';
import type { SleepSession, SleepStage } from '@shared/lib/health/types';
import { cn } from '@shared/lib/utils';

/** The four stages, top to bottom as the app's Night timeline draws them. */
export const HYPNOGRAM_LANES = ['awake', 'rem', 'light', 'deep'] as const;

export type StageSegment = {
  stage: SleepStage;
  /** Minutes from the session start. */
  from: number;
  to: number;
};

export type StageTimeline = {
  segments: StageSegment[];
  /** Full session, including time with no stage readings. */
  span: number;
  /** Clock labels at the two ends and the two thirds. */
  clocks: string[];
  /** End of the last recorded stage on a truncated night. */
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

const MINUTE_MS = 60_000;

const clockOf = (time: number) => clockTime(istStamp(time));

/** The session's stage spans as minutes on the strip, at their real times. */
export function stageTimeline(session: SleepSession): StageTimeline {
  const segments = session.stages.map(({ stage, start, end }) => ({
    stage,
    from: (start - session.start) / MINUTE_MS,
    to: (end - session.start) / MINUTE_MS,
  }));
  const cut = session.truncated ? segments.at(-1)?.to : undefined;
  const span = Math.max(1, (session.end - session.start) / MINUTE_MS);
  const clockAfter = (minutes: number) => clockOf(session.start + minutes * MINUTE_MS);
  return {
    segments,
    span,
    clocks: [0, 1 / 3, 2 / 3, 1].map((share) => clockAfter(Math.round(span * share))),
    cutAt: cut === undefined ? null : clockAfter(cut),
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
  const lane = compact ? 14 : 16;
  const gap = compact ? 3 : 6;
  const height = HYPNOGRAM_LANES.length * lane + (HYPNOGRAM_LANES.length - 1) * gap;
  const x = (minute: number) => (minute / timeline.span) * WIDTH;

  return (
    <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-2">
      <div aria-hidden className="flex flex-col text-caption text-mut" style={{ gap }}>
        {HYPNOGRAM_LANES.map((stage) => (
          <span key={stage} className="flex items-center" style={{ height: lane }}>{STAGE_NAME[stage]}</span>
        ))}
      </div>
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
          const length = Math.round(segment.to - segment.from);
          const from = clockOf(session.start + segment.from * MINUTE_MS);
          const to = clockOf(session.start + segment.to * MINUTE_MS);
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
      <div className="col-start-2 flex justify-between text-caption tabular-nums text-mut" aria-hidden>
        {timeline.clocks.map((clock, index) => (
          <span key={`${clock}-${index}`}>{clock}</span>
        ))}
      </div>
    </div>
  );
}
