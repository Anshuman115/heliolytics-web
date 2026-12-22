'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatedBackground } from '@shared/components/motion/animated-background';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { TREND_METRICS, type TrendMetricId } from '@/lib/views';

const ARROW =
  'flex size-7 shrink-0 items-center justify-center rounded-tile bg-well text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac';

export type MetricSwitcherProps = {
  metric: TrendMetricId;
  onSelect: (metric: TrendMetricId) => void;
};

/**
 * The app's three-chip metric switcher: the selected metric sits in the middle
 * row of neighbours, and the arrows step through all fifteen. The active chip's
 * fill is the Animated Background indicator.
 */
export function MetricSwitcher({ metric, onSelect }: MetricSwitcherProps) {
  const reduced = usePrefersReducedMotion();
  const selected = TREND_METRICS.findIndex((entry) => entry.id === metric);
  const index = selected < 0 ? 0 : selected;
  const start = index <= 1 ? 0 : index - 1;
  const chips = [0, 1, 2].map((offset) => TREND_METRICS[(start + offset) % TREND_METRICS.length]!);

  const step = (delta: number) => {
    const next = (index + delta + TREND_METRICS.length) % TREND_METRICS.length;
    onSelect(TREND_METRICS[next]!.id);
  };

  return (
    <div data-region="metric" className="flex items-center justify-between gap-1">
      <button type="button" aria-label="Previous metric" onClick={() => step(-1)} className={ARROW}>
        <ChevronLeft aria-hidden className="size-4" />
      </button>
      <div className="flex min-w-0 items-center justify-center gap-1">
        <AnimatedBackground
          className="rounded-pill bg-navon"
          defaultValue={metric}
          transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
          onValueChange={(id) => {
            if (id) onSelect(id as TrendMetricId);
          }}
        >
          {chips.map((entry) => (
            <button
              key={entry.id}
              type="button"
              data-id={entry.id}
              aria-pressed={entry.id === metric}
              className="h-8 max-w-24 truncate rounded-pill px-2.5 text-label font-medium whitespace-nowrap text-mut outline-none data-[checked=true]:font-bold data-[checked=true]:text-ac focus-visible:ring-2 focus-visible:ring-ac"
            >
              {entry.label}
            </button>
          ))}
        </AnimatedBackground>
      </div>
      <button type="button" aria-label="Next metric" onClick={() => step(1)} className={ARROW}>
        <ChevronRight aria-hidden className="size-4" />
      </button>
    </div>
  );
}
