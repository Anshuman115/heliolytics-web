/**
 * Static, chart-library-free previews of the capability charts.
 *
 * They are what the exported HTML and a visitor without scripts see: the same
 * card size, axes, colours and data, drawn as plain SVG. The interactive chart
 * replaces one in place, at the same height, once its module is near the
 * viewport, so nothing shifts and the plot is never blank.
 */

import type { ReactNode } from 'react';

const LABEL = 'text-[10px] leading-none text-mut';

/** The capability charts' point shapes, shared by the static preview and the chart. */
export type ActivityPoint = {
  date: string;
  tick: string;
  dateLabel: string;
  moderate: number;
  vigorous: number;
};

export type TrendPoint = {
  date: string;
  tick: string;
  dateLabel: string;
  value: number | null;
};

export type BandTrendPoint = TrendPoint & { band: readonly [number, number] | null };

export type ZonePoint = { zone: string; minutes: number; dateLabel: string };

/** Plot geometry in a 0-100 square; strokes stay 1-2px at any card width. */
const W = 100;
const H = 100;

/** The rounded axis maximum the previews and their real charts share, so the swap keeps the scale. */
export function niceMax(value: number): number {
  if (!(value > 0)) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = magnitude / 2;
  return Math.ceil(value / step) * step;
}

function Grid({ rows = 4 }: { rows?: number }) {
  return (
    <g stroke="var(--line)" strokeOpacity={0.5} vectorEffect="non-scaling-stroke">
      {Array.from({ length: rows }, (_, index) => {
        const y = (index / (rows - 1)) * H;
        return <line key={index} x1={0} x2={W} y1={y} y2={y} />;
      })}
    </g>
  );
}

function Plot({
  yTicks,
  xTicks,
  children,
}: {
  yTicks: string[];
  xTicks: string[];
  children: ReactNode;
}) {
  return (
    <div aria-hidden className="relative h-full w-full">
      <div className="absolute inset-y-0 left-0 flex w-[34px] flex-col justify-between pt-1.5 pr-1 pb-4 text-right">
        {yTicks.map((tick) => (
          <span key={tick} className={LABEL}>
            {tick}
          </span>
        ))}
      </div>
      <div className="absolute inset-y-0 right-2 left-[34px] pt-1.5 pb-4">
        <svg className="h-full w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none">
          {children}
        </svg>
      </div>
      <div className="absolute right-2 bottom-0 left-[34px] flex justify-between">
        {xTicks.map((tick) => (
          <span key={tick} className={LABEL}>
            {tick}
          </span>
        ))}
      </div>
    </div>
  );
}

function barPath(from: number, to: number, width: number, radius = 1.5) {
  return `M ${from},${H} V ${to + radius} Q ${from},${to} ${from + radius},${to} H ${from + width - radius} Q ${from + width},${to} ${from + width},${to + radius} V ${H} Z`;
}

/** Activity: seven days of stacked moderate and vigorous minutes. */
export function ActivityPreview({ points }: { points: readonly ActivityPoint[] }) {
  const max = niceMax(Math.max(...points.map((point) => point.moderate + point.vigorous), 1));
  const slot = W / points.length;
  const width = slot * 0.6;
  return (
    <Plot yTicks={[String(max), String(Math.round(max / 2)), '0']} xTicks={points.map((point) => point.tick)}>
      <Grid rows={3} />
      {points.map((point, index) => {
        const x = index * slot + (slot - width) / 2;
        const moderate = (point.moderate / max) * H;
        const vigorous = (point.vigorous / max) * H;
        return (
          <g key={point.tick}>
            <rect x={x} y={H - moderate} width={width} height={moderate} fill="var(--df)" rx={1.5} />
            <path d={barPath(x, H - moderate - vigorous, width)} fill="var(--ac)" />
          </g>
        );
      })}
    </Plot>
  );
}

function lineD(points: readonly TrendPoint[], toY: (value: number) => number): string {
  const slot = W / Math.max(points.length - 1, 1);
  let d = '';
  points.forEach((point, index) => {
    if (point.value === null) return;
    d += `${d ? ' L' : 'M'} ${index * slot},${toY(point.value)}`;
  });
  return d;
}

/** Sleep: the score line over the month. */
export function SleepPreview({ points }: { points: readonly TrendPoint[] }) {
  const toY = (value: number) => H - (value / 100) * H;
  const ticks = [points[0], points[Math.floor(points.length / 2)], points.at(-1)].filter(
    (point): point is TrendPoint => point !== undefined,
  );
  return (
    <Plot yTicks={['100', '50', '0']} xTicks={ticks.map((point) => point.tick)}>
      <Grid />
      <path d={lineD(points, toY)} stroke="var(--ac)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      {points.map((point, index) => {
        if (point.value === null) return null;
        const x = (index / Math.max(points.length - 1, 1)) * W;
        return <rect key={point.tick} x={x - 1} y={toY(point.value) - 1} width={2} height={2} fill="var(--ac)" />;
      })}
    </Plot>
  );
}

/** Heart: overnight HRV with the usual-range band behind it. */
export function HeartPreview({ points }: { points: readonly BandTrendPoint[] }) {
  const values = points.flatMap((point) => [
    ...(point.value === null ? [] : [point.value]),
    ...(point.band ?? []),
  ]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max(Math.round((max - min) * 0.1), 1);
  const low = Math.max(min - pad, 0);
  const high = max + pad;
  const toY = (value: number) => H - ((value - low) / Math.max(high - low, 1)) * H;
  const slot = W / Math.max(points.length - 1, 1);

  const band = points.map((point, index) => ({ x: index * slot, band: point.band })).filter(
    (entry): entry is { x: number; band: readonly [number, number] } => entry.band !== null,
  );
  const bandD =
    band.length > 0
      ? `M ${band[0]!.x},${toY(band[0]!.band[1])} ${band.map((entry) => `L ${entry.x},${toY(entry.band[1])}`).join(' ')} ${[...band]
          .reverse()
          .map((entry) => `L ${entry.x},${toY(entry.band[0])}`)
          .join(' ')} Z`
      : '';

  const ticks = [points[0], points[Math.floor(points.length / 2)], points.at(-1)].filter(
    (point): point is BandTrendPoint => point !== undefined,
  );

  return (
    <Plot yTicks={[String(high), String(Math.round((high + low) / 2)), String(low)]} xTicks={ticks.map((point) => point.tick)}>
      <Grid />
      {bandD && (
        <path
          d={bandD}
          fill="var(--df)"
          fillOpacity={0.14}
          stroke="var(--df)"
          strokeOpacity={0.55}
          strokeWidth={1}
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <path d={lineD(points, toY)} stroke="var(--ac)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </Plot>
  );
}

const ZONE_COLOUR = ['var(--dg)', 'var(--df)', 'var(--ac)'] as const;

/** Stress: the three zones as horizontal bars. */
export function StressPreview({ points }: { points: readonly ZonePoint[] }) {
  const max = niceMax(Math.max(...points.map((point) => point.minutes), 1));
  const rowHeight = 100 / Math.max(points.length, 1);
  const barHeight = rowHeight * 0.34;
  return (
    <div aria-hidden className="relative h-full w-full">
      <div className="absolute inset-y-0 left-0 flex w-[62px] flex-col justify-between pt-2 pb-4">
        {points.map((point) => (
          <span key={point.zone} className="flex items-center text-[10px] leading-none text-mut">
            {point.zone}
          </span>
        ))}
      </div>
      <div className="absolute inset-y-0 right-2 left-[62px] pt-2 pb-4">
        <svg className="h-full w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none">
          <g stroke="var(--line)" strokeOpacity={0.5} vectorEffect="non-scaling-stroke">
            <line x1={0} x2={W} y1={H} y2={H} />
          </g>
          {points.map((point, index) => (
            <rect
              key={point.zone}
              x={0}
              y={index * rowHeight + (rowHeight - barHeight) / 2}
              width={Math.max((point.minutes / max) * W, 0.6)}
              height={barHeight}
              rx={1.5}
              fill={ZONE_COLOUR[index] ?? 'var(--dg)'}
            />
          ))}
        </svg>
      </div>
      <div className="absolute right-2 bottom-0 left-[62px] flex justify-between">
        <span className={LABEL}>0</span>
        <span className={LABEL}>{max}</span>
      </div>
    </div>
  );
}
