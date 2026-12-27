'use client';

import { ToggleGroup, ToggleGroupItem } from '@shared/components/ui/toggle-group';
import { TREND_PERIODS, supportsPeriod, type TrendMetricId, type TrendPeriodId } from '@/lib/views';

export type PeriodToggleProps = {
  metric: TrendMetricId;
  period: TrendPeriodId;
  onSelect: (period: TrendPeriodId) => void;
};

/** The app's Day/W/M/6M/Y period control, on the installed shadcn Toggle Group. */
export function PeriodToggle({ metric, period, onSelect }: PeriodToggleProps) {
  return (
    <ToggleGroup
      type="single"
      aria-label="Period"
      data-region="period"
      value={period}
      onValueChange={(next) => {
        if (next) onSelect(next as TrendPeriodId);
      }}
      className="grid h-10 w-full grid-cols-5 gap-1 rounded-tile bg-well p-1"
    >
      {TREND_PERIODS.map((entry) => (
        <ToggleGroupItem
          key={entry.id}
          value={entry.id}
          disabled={!supportsPeriod(metric, entry.id)}
          className="h-8 w-full min-w-0 rounded-md px-0 text-body font-bold text-mut outline-none hover:bg-transparent hover:text-ink data-[state=on]:bg-ink data-[state=on]:text-card focus-visible:ring-2 focus-visible:ring-ac"
        >
          {entry.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
