'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@shared/lib/utils';

/** The plot's focus ring, shared by the chart cards and the dashboard frame. */
export const chartFocusClass =
  '[&_.recharts-surface:focus-visible]:outline-solid [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ac';

/**
 * The chart card without the chart library: caption, the labelled group the
 * chart mounts into, and the text alternative. The exported HTML keeps this
 * frame and a static preview, so the card stays readable before (and without)
 * the chart module.
 */
export function ChartCard({
  title,
  description,
  summary,
  className,
  chartClassName,
  children,
}: {
  title: string;
  description?: string;
  /** One or two sentences with the range and the key values, for screen readers. */
  summary: string;
  className?: string;
  /** The plot's height, which the preview and the chart both fill. */
  chartClassName?: string;
  children: ReactNode;
}) {
  const summaryId = useId();
  return (
    <figure className={cn('flex min-w-0 flex-col gap-3 rounded-card bg-card p-4 md:p-5', className)}>
      <figcaption className="flex flex-col gap-0.5">
        <span className="text-caption font-medium tracking-caps text-mut uppercase">{title}</span>
        {description && <span className="text-sm text-mut">{description}</span>}
      </figcaption>
      <div
        role="group"
        aria-label={`${title} chart`}
        aria-describedby={summaryId}
        className={cn('relative flex w-full justify-center text-xs', chartClassName)}
      >
        {children}
      </div>
      <p id={summaryId} className="sr-only">
        {summary}
      </p>
    </figure>
  );
}
