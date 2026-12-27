'use client';

import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { ScrollArea } from '@shared/components/ui/scroll-area';
import {
  TREND_METRICS,
  TREND_PERIODS,
  supportsPeriod,
  trendsView,
  type TrendMetricId,
  type TrendPeriodId,
  type TrendsValue,
} from '@/lib/views';
import { demoActions, useDemoDataset, useDemoState } from '@/lib/store';
import { formatDayLong } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Card, ScreenBody, ScreenHeader } from '../chrome';
import { MetricSwitcher } from './metric-switcher';
import { PeriodToggle } from './period-toggle';
import { TrendChart } from './trend-chart';
import { PERIOD_NAME, metricCaption, trendCoverage, trendValue } from './format';

/** Bands the app counts for the five banded metrics, in good/fair/low order. */
const BAND_LABELS: Partial<Record<TrendMetricId, readonly [string, string, string]>> = {
  temp: ['In range', 'High', 'Low'],
  load: ['Hard', 'Steady', 'Easy'],
  calories: ['500 +', '300–500', '< 300'],
  sleepHrs: ['8h +', '7-8h', '< 7h'],
  inBed: ['8h +', '7-8h', '< 7h'],
};

const BAND_TITLES: Record<TrendPeriodId, string> = {
  day: 'TODAY IN DOTS',
  week: 'THE WEEK IN DOTS',
  month: 'THE MONTH IN DOTS',
  sixMonths: '6 MONTHS IN DOTS',
  year: 'THE YEAR IN DOTS',
};

/**
 * The visit's Trends selection. It lives outside the screen so leaving the tab
 * and coming back keeps the metric and the period; a reload starts it fresh.
 */
const saved: { metric: TrendMetricId; period: TrendPeriodId } = {
  metric: 'recovery',
  period: 'week',
};

export type TrendsScreenProps = {
  onBack: (() => void) | null;
};

/** The Trends tab: metric switcher, period control, the selected metric body. */
export function TrendsScreen({ onBack }: TrendsScreenProps) {
  const dataset = useDemoDataset();
  const route = useDemoState((state) => state.phone.stack.at(-1));
  const phoneDay = useDemoState((state) => state.phone.day);
  // A screen that opens Trends hands it its metric, period and day; the tab
  // itself falls back to the visit's saved selection and the phone's day.
  const params = route?.id === 'trends' ? route.params : undefined;
  const day = params?.day ?? phoneDay;
  const [metric, setMetric] = useState<TrendMetricId>(() =>
    TREND_METRICS.some((entry) => entry.id === params?.metric) ? (params?.metric as TrendMetricId) : saved.metric,
  );
  const [period, setPeriod] = useState<TrendPeriodId>(() => {
    const requested = TREND_PERIODS.find((entry) => entry.id === params?.period)?.id ?? saved.period;
    return supportsPeriod(metric, requested) ? requested : 'day';
  });

  const selectPeriod = (next: TrendPeriodId) => {
    saved.period = next;
    setPeriod(next);
  };
  const selectMetric = (next: TrendMetricId) => {
    saved.metric = next;
    setMetric(next);
    selectPeriod(supportsPeriod(next, period) ? period : 'day');
  };

  const view = trendsView(dataset, day, metric, period);
  const isLatest = day === dataset.anchor;

  return (
    <ScreenBody>
      <ScreenHeader
        title="Trends"
        onBack={onBack}
        action={
          <button
            type="button"
            aria-label="Your week"
            onClick={() => demoActions.phonePush({ id: 'your-week', params: { day } })}
            className="flex size-7 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
          >
            <CalendarDays aria-hidden className="size-4" />
          </button>
        }
      />

      <MetricSwitcher metric={metric} onSelect={selectMetric} />
      <PeriodToggle metric={metric} period={period} onSelect={selectPeriod} />

      <ScrollArea className="-mx-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 px-4 pb-1">
          {view.status !== 'ok' ? (
            <Card className="items-center gap-2 py-6 text-center">
              <span className="text-title font-bold text-ink">No trend data yet</span>
              <span className="text-body text-mut">A few more nights will fill this.</span>
            </Card>
          ) : (
            <TrendBody
              value={view.value}
              day={day}
              isLatest={isLatest}
              label={metricCaption(view.value.label, period)}
            />
          )}
        </div>
      </ScrollArea>
    </ScreenBody>
  );
}

function TrendBody({
  value,
  day,
  isLatest,
  label,
}: {
  value: TrendsValue;
  day: string;
  isLatest: boolean;
  label: string;
}) {
  const hero = value.period === 'day' ? value.summary.today : value.summary.average;
  const heroText = trendValue(value.metric, hero);
  const unit = value.unit;
  const caption =
    value.period === 'day'
      ? `${value.label} · ${isLatest ? 'TODAY' : formatDayLong(day).toUpperCase()}`
      : label;
  const stats = [
    ['Avg', trendValue(value.metric, value.summary.average)],
    ['Min', trendValue(value.metric, value.summary.min)],
    ['Max', trendValue(value.metric, value.summary.max)],
  ] as const;
  const bandLabels = BAND_LABELS[value.metric];
  const bandCounts = value.bandCounts;

  return (
    <>
      <div
        role="group"
        aria-label={`${value.label}, ${PERIOD_NAME[value.period].toLowerCase()}, ${heroText}${unit ? ` ${unit}` : ''}`}
        className="flex items-end justify-between gap-2"
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-caption font-medium tracking-caps text-mut uppercase">{caption}</span>
          <span className="flex items-end gap-1.5">
            <PhoneNumber
              value={heroText}
              fontSize={86}
              label={`${value.label} ${heroText}`}
              className="text-display leading-[0.95] font-bold tracking-num text-ink"
            />
            {unit && heroText !== '—' && <span className="pb-2 text-body font-semibold text-mut">{unit}</span>}
          </span>
        </div>
        {value.period !== 'day' && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-ink px-2 py-1 text-caption font-bold text-card">
            <span className="font-medium tracking-caps text-mut">{isLatest ? 'TODAY' : formatDayLong(day)}</span>
            {trendValue(value.metric, value.summary.today)}
          </span>
        )}
      </div>

      <div data-region="chart">
        <TrendChart value={value} />
      </div>

      <Card className="gap-2 px-3.5 py-3">
        <span className="text-caption font-medium tracking-caps text-mut uppercase">Summary</span>
        <div className="grid grid-cols-3 gap-2">
          {stats.map(([name, reading]) => (
            <div key={name} className="flex min-w-0 flex-col gap-0.5 rounded-tile bg-well px-2.5 py-2">
              <span className="text-caption text-mut">{name}</span>
              <span className="flex items-baseline gap-1 truncate">
                <PhoneNumber
                  value={reading}
                  fontSize={19}
                  label={`${value.label} ${name.toLowerCase()} ${reading}`}
                  className="text-value leading-none font-bold tracking-num text-ink"
                />
                {unit && reading !== '—' && <span className="text-caption text-mut">{unit}</span>}
              </span>
            </div>
          ))}
        </div>
        <span className="text-caption text-mut">{trendCoverage(value)}</span>
      </Card>

      {bandLabels && bandCounts && (
        <Card className="gap-2 px-3.5 py-3">
          <span className="text-caption font-medium tracking-caps text-mut uppercase">
            {BAND_TITLES[value.period]}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {bandLabels.map((name, index) => {
              const count = [bandCounts.good, bandCounts.fair, bandCounts.low][index] ?? 0;
              return (
                <div key={name} className="flex min-w-0 flex-col gap-0.5 rounded-tile bg-well px-2.5 py-2">
                  <span className="truncate text-caption text-mut">{name}</span>
                  <PhoneNumber
                    value={String(count)}
                    fontSize={19}
                    label={`${name} ${count} ${count === 1 ? 'day' : 'days'}`}
                    className="text-value leading-none font-bold tracking-num text-ink"
                  />
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </>
  );
}
