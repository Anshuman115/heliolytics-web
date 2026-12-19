'use client';

import type { ReactNode } from 'react';
import { usePrefersReducedMotion } from '@/components/home/hero-media';
import { Area, AreaChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartFrame, frameAxis } from '@/components/charts/chart-frame';
import { ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import type { DemoDay } from '@/lib/demo';
import { cn } from '@/lib/utils';
import { formatDayLong } from './format';
import {
  axisTicks,
  clockLabel,
  clockPoints,
  formatDeviation,
  rangeLabel,
  rangeSeries,
  seriesSummary,
  type RangePoint,
} from './vitals-data';

const HEART_RATE_CONFIG = { bpm: { label: 'Heart rate', color: 'var(--ac)' } } satisfies ChartConfig;
const SKIN_CONFIG = { temp: { label: 'Skin temperature', color: 'var(--ac)' } } satisfies ChartConfig;

/** A titled card for a day or range that has nothing to plot. */
function ChartNotice({ title, text, className }: { title: string; text: string; className?: string }) {
  return (
    <figure className={cn('flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5', className)}>
      <figcaption className="text-caption font-medium tracking-caps text-mut uppercase">{title}</figcaption>
      <p className="flex min-h-24 items-center text-sm text-mut">{text}</p>
    </figure>
  );
}

/**
 * A tooltip that keeps null points: a strap-off day reads "n/a" rather than
 * disappearing, and its sample count stays visible where one exists.
 */
function seriesTooltip(unit: string): ReactNode {
  return (
    <ChartTooltip
      filterNull={false}
      cursor={{ strokeDasharray: '3 3' }}
      content={
        <ChartTooltipContent
          hideIndicator
          labelFormatter={(_, payload) => payload?.[0]?.payload?.dateLabel}
          formatter={(value, name, item) => {
            const note = (item?.payload as RangePoint | undefined)?.note;
            return (
              <div className="flex w-full items-center justify-between gap-3">
                <span className="text-muted-foreground">{name}</span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {typeof value === 'number' ? `${value} ${unit}` : 'n/a'}
                  {note && <span className="ml-1.5 font-sans font-normal text-muted-foreground">{note}</span>}
                </span>
              </div>
            );
          }}
        />
      }
    />
  );
}

/** One series over the selected window; a missing day stays a visible break. */
function SeriesChart({
  title,
  name,
  unit,
  color,
  points,
  label,
  height = 'h-40',
  step,
}: {
  title: string;
  name: string;
  unit: string;
  color: '--ac' | '--dg';
  points: RangePoint[];
  label: string;
  height?: string;
  /** Axis tick spacing; the domain rounds out to it. */
  step: number;
}) {
  const reduced = usePrefersReducedMotion();
  const config = { value: { label: name, color: `var(${color})` } } satisfies ChartConfig;
  const ticks = axisTicks(points.map((point) => point.value), step);
  return (
    <ChartFrame
      title={title}
      description={unit === 'of 100' ? `Out of 100, ${label}` : `${unit}, ${label}`}
      summary={seriesSummary(name, unit, points, label)}
      config={config}
      chartClassName={height}
    >
      <LineChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 14 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="tick" interval="preserveStartEnd" minTickGap={24} {...frameAxis} />
        <YAxis width={34} domain={ticks ? [ticks[0]!, ticks.at(-1)!] : undefined} ticks={ticks ?? undefined} {...frameAxis} />
        {seriesTooltip(unit)}
        <Line
          dataKey="value"
          name={name}
          type="monotone"
          connectNulls={false}
          stroke={`var(${color})`}
          strokeWidth={2}
          dot={{ r: 2, fill: `var(${color})`, stroke: 'none' }}
          activeDot={{ r: 4 }}
          isAnimationActive={!reduced}
        />
      </LineChart>
    </ChartFrame>
  );
}

/** The selected day's heart rate: 288 five-minute samples, or a labelled state with none. */
export function VitalsHeartRate({ day }: { day: DemoDay }) {
  if (!day.heartRate) {
    return (
      <ChartNotice
        title="Heart rate"
        text={`No heart-rate samples on ${formatDayLong(day.date)}. The strap was off, or the night has not synced yet.`}
      />
    );
  }
  const points = clockPoints(day.heartRate);
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const ticks = axisTicks(values, 10) ?? [40, 60, 80, 100];
  const description = `Five-minute samples on ${formatDayLong(day.date)}`;

  return (
    <ChartFrame
      title="Heart rate"
      description={description}
      summary={`Heart rate on ${formatDayLong(day.date)}: ${points.length} five-minute samples from ${min} to ${max} bpm.`}
      config={HEART_RATE_CONFIG}
      chartClassName="h-44 md:h-52"
    >
      <AreaChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 14 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="minute"
          type="number"
          domain={[0, 1435]}
          ticks={[0, 360, 720, 1080, 1435]}
          tickFormatter={(minute: number) => clockLabel(minute)}
          {...frameAxis}
        />
        <YAxis width={30} domain={[ticks[0]!, ticks.at(-1)!]} ticks={ticks} {...frameAxis} />
        <ChartTooltip
          cursor={{ strokeDasharray: '3 3' }}
          content={
            <ChartTooltipContent
              hideIndicator
              labelFormatter={(_, payload) => payload?.[0]?.payload?.clock}
              formatter={(value, name) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">{name}</span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {typeof value === 'number' ? `${value} bpm` : 'n/a'}
                  </span>
                </div>
              )}
            />
          }
        />
        <Area
          dataKey="value"
          name="Heart rate"
          type="monotone"
          stroke="var(--color-bpm)"
          strokeWidth={2}
          fill="var(--color-bpm)"
          fillOpacity={0.16}
          dot={false}
          activeDot={{ r: 3 }}
        />
      </AreaChart>
    </ChartFrame>
  );
}

/** HRV, stress, respiration and SpO2 over the selected window, gaps included. */
export function VitalsSeriesCharts({ days, windowEnd }: { days: readonly DemoDay[]; windowEnd: string }) {
  const label = rangeLabel(days, windowEnd);
  const hrv = rangeSeries(days, (day) => ({ value: day.hrv }));
  const stress = rangeSeries(days, (day) => ({ value: day.stress?.average ?? null }));
  const respiration = rangeSeries(days, (day) => ({ value: day.respiration }));
  const spo2 = rangeSeries(days, (day) => ({
    value: day.spo2.value,
    note: day.spo2.samples > 0 ? `${day.spo2.samples} samples` : undefined,
  }));

  return (
    <div className="grid min-w-0 gap-3 md:grid-cols-2">
      <SeriesChart title="HRV" name="HRV" unit="ms" color="--ac" points={hrv} label={label} step={20} />
      <SeriesChart title="Stress" name="Stress" unit="of 100" color="--dg" points={stress} label={label} step={20} />
      <SeriesChart title="Respiration" name="Respiration" unit="br/min" color="--ac" points={respiration} label={label} step={2} />
      <SeriesChart title="SpO2" name="SpO2" unit="%" color="--dg" points={spo2} label={label} step={5} />
    </div>
  );
}

/** The selected night's skin temperature; the card states its deviation from normal. */
export function VitalsSkinTemperature({ day }: { day: DemoDay }) {
  const series = day.skinTemperatureSeries;
  const { value, deviation } = day.skinTemperature;
  if (!series) {
    return (
      <ChartNotice
        title="Skin temperature"
        text={`No overnight skin-temperature samples on ${formatDayLong(day.date)}. The strap was off, or the night has not synced yet.`}
      />
    );
  }
  const points = clockPoints(series);
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const firstMinute = points[0]?.minute ?? 0;
  const lastMinute = points.at(-1)?.minute ?? firstMinute;
  const clockTicks = Array.from(
    { length: Math.floor((lastMinute - firstMinute) / 120) + 1 },
    (_, index) => firstMinute + index * 120,
  );
  const temperatureTicks = axisTicks(values, 0.5) ?? undefined;
  const deviationText = deviation === null ? 'no usual reading to compare' : formatDeviation(deviation);
  const description = `Nightly samples, ${value === null ? 'no value' : `${value} °C`}, ${deviationText}`;

  return (
    <ChartFrame
      title="Skin temperature"
      description={description}
      summary={`Skin temperature on ${formatDayLong(day.date)}: ${points.length} overnight samples from ${min} to ${max} °C, ${deviationText}.`}
      config={SKIN_CONFIG}
      chartClassName="h-40"
    >
      <LineChart accessibilityLayer data={points} margin={{ left: 0, right: 8, top: 14 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="minute"
          type="number"
          domain={['dataMin', 'dataMax']}
          ticks={clockTicks}
          tickFormatter={(minute: number) => clockLabel(minute)}
          interval="preserveStartEnd"
          {...frameAxis}
        />
        <YAxis
          width={38}
          domain={temperatureTicks ? [temperatureTicks[0]!, temperatureTicks.at(-1)!] : undefined}
          ticks={temperatureTicks}
          tickFormatter={(next: number) => next.toFixed(1)}
          {...frameAxis}
        />
        <ChartTooltip
          cursor={{ strokeDasharray: '3 3' }}
          content={
            <ChartTooltipContent
              hideIndicator
              labelFormatter={(_, payload) => payload?.[0]?.payload?.clock}
              formatter={(next) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">Skin temperature</span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {typeof next === 'number' ? `${next.toFixed(1)} °C` : 'n/a'}
                  </span>
                </div>
              )}
            />
          }
        />
        <Line
          dataKey="value"
          name="Skin temperature"
          type="monotone"
          stroke="var(--color-temp)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 3 }}
        />
      </LineChart>
    </ChartFrame>
  );
}
