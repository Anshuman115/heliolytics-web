import type { TrendMetricId, TrendPeriodId, TrendsValue } from '@/lib/views';
import { count, decimal } from '@shared/lib/format';

/** Metrics the app prints with one decimal; the rest are whole readings. */
const DECIMALS: Partial<Record<TrendMetricId, true>> = {
  spo2: true,
  breath: true,
  temp: true,
  load: true,
  sleepHrs: true,
  inBed: true,
};

/** The app's number for one Trends reading; a gap stays the em dash. */
export function trendValue(metric: TrendMetricId, value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return DECIMALS[metric] ? decimal(value, 1) : count(value);
}

const PERIOD_CAPTION: Record<TrendPeriodId, string> = {
  day: 'TODAY',
  week: '7-DAY AVERAGE',
  month: '30-DAY AVERAGE',
  sixMonths: '6-MONTH AVERAGE',
  year: '12-MONTH AVERAGE',
};

/** `RECOVERY · 7-DAY AVERAGE`, as the app's frames caption a body. */
export function metricCaption(label: string, period: TrendPeriodId): string {
  if (period === 'day') return label;
  return `${label} · ${PERIOD_CAPTION[period]}`;
}

/** What the view actually holds: days, weekly averages or minute readings. */
export function trendCoverage(value: TrendsValue): string {
  if (value.period === 'day' && (value.metric === 'heartRate' || value.metric === 'avgHr')) {
    return `${value.summary.withData} readings`;
  }
  if (value.period === 'year') {
    return `${value.summary.withData} weekly averages over ${value.summary.days} days`;
  }
  return `${value.summary.withData} of ${value.summary.days} days with a reading`;
}

/** The period name the frame writes out: Day, Week, Month, 6 months or Year. */
export const PERIOD_NAME: Record<TrendPeriodId, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  sixMonths: '6 months',
  year: 'Year',
};
