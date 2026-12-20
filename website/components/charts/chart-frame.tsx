'use client';

import { useId, type ReactNode } from 'react';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { cn } from '@/lib/utils';

/**
 * The dashboard's chart card around the installed shadcn Chart (Recharts 3).
 * Charts inside use `accessibilityLayer` so points are reachable by keyboard;
 * `summary` is the text alternative read with the chart.
 */
export function ChartFrame({
  title,
  description,
  summary,
  config,
  children,
  className,
  chartClassName,
}: {
  title: string;
  description?: string;
  /** One or two sentences with the range and the key values, for screen readers. */
  summary: string;
  config: ChartConfig;
  children: React.ComponentProps<typeof ChartContainer>['children'];
  className?: string;
  chartClassName?: string;
}): ReactNode {
  const summaryId = useId();
  return (
    <figure className={cn('flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5', className)}>
      <figcaption className="flex flex-col gap-0.5">
        <span className="text-caption font-medium tracking-caps text-mut uppercase">{title}</span>
        {description && <span className="text-sm text-mut">{description}</span>}
      </figcaption>
      <ChartContainer
        config={config}
        role="group"
        aria-label={`${title} chart`}
        aria-describedby={summaryId}
        className={cn(
          'aspect-auto h-44 w-full',
          '[&_.recharts-surface:focus-visible]:outline-solid [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ac',
          chartClassName,
        )}
      >
        {children}
      </ChartContainer>
      <p id={summaryId} className="sr-only">
        {summary}
      </p>
    </figure>
  );
}

/** Axis props shared by the dashboard's charts: quiet ticks, no axis lines. */
export const frameAxis = {
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
} as const;

/**
 * The dashboard's chart tooltip: date, series name, and the value with its unit
 * ("n/a" when null). `digits` fixes the decimals, `noteKey` adds a quiet note
 * from the point (such as a sample count) and `filterNull` keeps gap points.
 */
export function frameTooltip({
  unit,
  dateKey = 'dateLabel',
  digits,
  noteKey,
  filterNull = true,
}: {
  unit?: string;
  dateKey?: string;
  digits?: number;
  noteKey?: string;
  filterNull?: boolean;
}) {
  return (
    <ChartTooltip
      filterNull={filterNull}
      cursor={{ strokeDasharray: '3 3' }}
      content={
        <ChartTooltipContent
          hideIndicator
          labelFormatter={(_, payload) => payload?.[0]?.payload?.[dateKey]}
          formatter={(value, name, item) => {
            const note = noteKey ? (item?.payload as Record<string, unknown> | undefined)?.[noteKey] : undefined;
            return (
              <div className="flex w-full items-center justify-between gap-4">
                <span className="text-muted-foreground">{name}</span>
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {typeof value === 'number'
                    ? `${value.toLocaleString('en-US', {
                        minimumFractionDigits: digits,
                        maximumFractionDigits: digits,
                      })}${unit ? ` ${unit}` : ''}`
                    : 'n/a'}
                  {typeof note === 'string' && (
                    <span className="ml-1.5 font-sans font-normal text-muted-foreground">{note}</span>
                  )}
                </span>
              </div>
            );
          }}
        />
      }
    />
  );
}
