'use client';

import { useState } from 'react';
import type { ContributorEffect, ContributorName, DemoDataset } from '@shared/lib/demo';
import { dayAt } from '@shared/lib/dashboard/days';
import {
  ACTIVE_MINUTES_AIM,
  HEART_POINTS_AIM,
  activeMinutesView,
  allMetricBandFor,
  allMetricsView,
  distanceView,
  energyView,
  floorsView,
  habitAgeView,
  heartPointsView,
  onYourFeetView,
  recoveryTimeView,
  regularityView,
  stepsView,
  vo2MaxView,
  yourNormalView,
  type AllMetricId,
  type MetricBand,
} from '@/lib/views';
import { nightVitalsView } from '@/lib/views/day/night-vitals';
import { count, decimal, formatDayShort, formatDurationPadded, signed } from '@shared/lib/format';
import type { PhoneScreenDef } from '../screen-registry';
import { DetailCard, DetailRow, MetricPage } from './metric-page';
import { MetricChart } from './metric-chart';
import { MetricDots, coverageDays, type MetricLegend } from './metric-dots';
import { habitAgePoints, metricPoints, yourNormalPoints, type MetricPoint } from './series';

export type MetricPageProps = {
  screen: PhoneScreenDef;
  onBack: (() => void) | null;
  dataset: DemoDataset;
  day: string;
};

const GOOD: Record<MetricBand, string> = { good: 'Good', fair: 'Fair', low: 'Low' };
const MET: Record<MetricBand, string> = { good: 'Met', fair: 'Close', low: 'Low' };
const FULL: Record<MetricBand, string> = { good: 'Full', fair: 'Some', low: 'Low' };
const REGULAR: Record<MetricBand, string> = { good: 'Regular', fair: 'Fair', low: 'Irregular' };
const LONG: Record<MetricBand, string> = { good: 'Long', fair: 'Usual', low: 'Short' };
const RECOVERED: Record<MetricBand, string> = { good: 'Recovered', fair: 'Soon', low: 'Long' };
const BREATH: Record<MetricBand, string> = { good: 'In band', fair: 'Fair', low: 'Above band' };

const LEGEND_GOOD: readonly MetricLegend[] = [
  { kind: 'good', word: 'Good' },
  { kind: 'fair', word: 'Fair' },
  { kind: 'low', word: 'Low' },
];
const LEGEND_MET: readonly MetricLegend[] = [
  { kind: 'good', word: 'Met' },
  { kind: 'fair', word: 'Close' },
  { kind: 'low', word: 'Low' },
];
const LEGEND_FULL: readonly MetricLegend[] = [
  { kind: 'good', word: 'Full' },
  { kind: 'fair', word: 'Some' },
  { kind: 'low', word: 'Low' },
];
const LEGEND_REGULAR: readonly MetricLegend[] = [
  { kind: 'good', word: 'Regular' },
  { kind: 'fair', word: 'Fair' },
  { kind: 'low', word: 'Irregular' },
];
const LEGEND_LONG: readonly MetricLegend[] = [
  { kind: 'good', word: 'Long' },
  { kind: 'fair', word: 'Usual' },
  { kind: 'low', word: 'Short' },
];

const NOTHING = { title: 'Nothing to show', subtitle: 'Try again in a moment.' };

/** A chart for one metric's last 30 days. */
function chartFor(points: readonly MetricPoint[], title: string, label: string, unit: string) {
  return (
    <MetricChart
      title={title}
      unit={unit}
      series={[{ key: 'value', label, color: 'var(--ac)', points }]}
    />
  );
}

export function EnergyPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = energyView(dataset, day);
  const points = metricPoints(dataset, day, 'energy');
  const chart = chartFor(points, 'Energy · last 30 mornings', 'Energy', '%');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_FULL}
      label="Energy over the last 30 days"
      words={FULL}
      formatValue={(value) => `${Math.round(value)}%`}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="ENERGY"
        value={null}
        spoken="Energy unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'After your first night', subtitle: 'Sleep is what fills it.' }}
      />
    );
  }

  const value = view.value;
  const band = allMetricBandFor('energy', value.now);
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="ENERGY · NOW"
      value={String(value.now)}
      spoken={`Energy ${value.now} of 100`}
      unit="/100"
      chip={{ label: band === 'good' ? 'Good' : 'Running low', tone: 'accent' }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="TODAY">
        <DetailRow first label="Recharged" value={`+${value.recharged}`} />
        <DetailRow label="Drained" value={`−${value.drained}`} />
        <DetailRow label="At waking" value={String(value.now)} />
      </DetailCard>
    </MetricPage>
  );
}

export function StepsPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = stepsView(dataset, day);
  const points = metricPoints(dataset, day, 'steps');
  const chart = chartFor(points, 'Steps · last 30 days', 'Steps', '');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_MET}
      label="Steps over the last 30 days"
      words={MET}
      formatValue={count}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="STEPS · TODAY"
        value={null}
        spoken="Steps unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'No steps recorded', subtitle: 'Wear the strap to count them.' }}
      />
    );
  }

  const value = view.value;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="STEPS · TODAY"
      value={count(value.total)}
      spoken={`${count(value.total)} steps`}
      chip={{
        label: value.goalMet ? 'Goal met' : value.aheadOfUsual ? 'Ahead' : 'Behind usual',
        tone: value.goalMet || value.aheadOfUsual ? 'accent' : 'well',
      }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="TODAY">
        <DetailRow first label="Goal" value={count(value.goal)} />
        <DetailRow label="Usual by now" value={value.usualByNow === null ? '—' : count(value.usualByNow)} />
        <DetailRow label="Of goal" value={`${value.percentOfGoal}%`} />
      </DetailCard>
    </MetricPage>
  );
}

export function HeartPointsPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = heartPointsView(dataset, day);
  const points = metricPoints(dataset, day, 'heartPoints');
  const chart = chartFor(points, 'Heart points · last 30 days', 'Heart points', 'pts');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_MET}
      label="Heart points over the last 30 days"
      words={MET}
      formatValue={count}
    />
  );

  if (view.status === 'insufficient') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="HEART POINTS · TODAY"
        value={null}
        spoken="Heart points unavailable"
        chip={{ label: `Aim ${HEART_POINTS_AIM}`, tone: 'well' }}
        chart={chart}
        dots={dots}
        empty={{ title: 'No points in 7 days', subtitle: 'Raise your heart rate to earn.' }}
      />
    );
  }
  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="HEART POINTS · TODAY"
        value={null}
        spoken="Heart points unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'No points in 7 days', subtitle: 'Raise your heart rate to earn.' }}
      />
    );
  }

  const value = view.value;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="HEART POINTS · TODAY"
      value={String(value.points)}
      spoken={`${value.points} heart points`}
      unit="pts"
      chip={value.aimMet ? { label: 'Aim met', tone: 'accent' } : { label: `${value.remaining} to go`, tone: 'well' }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="THIS WEEK">
        <DetailRow first label="Aim" value={`${value.aim} a week`} />
        <DetailRow label="So far" value={`${value.total7} of ${value.aim}`} />
      </DetailCard>
      {value.sources.length > 0 && (
        <DetailCard title="TODAY'S SOURCES">
          {value.sources.map((source, index) => (
            <DetailRow
              key={`${source.kind}-${source.label}`}
              first={index === 0}
              label={source.label}
              value={`${source.points} pts`}
            />
          ))}
        </DetailCard>
      )}
    </MetricPage>
  );
}

export function ActiveMinutesPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = activeMinutesView(dataset, day);
  const points = metricPoints(dataset, day, 'activeMinutes');
  const chart = chartFor(points, 'Active minutes · last 30 days', 'Active minutes', 'min');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_MET}
      label="Active minutes over the last 30 days"
      words={MET}
      formatValue={(value) => `${Math.round(value)} min`}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="ACTIVE MIN · TODAY"
        value={null}
        spoken="Active minutes unavailable"
        chip={view.status === 'insufficient' ? { label: `Aim ${ACTIVE_MINUTES_AIM}`, tone: 'well' } : undefined}
        chart={chart}
        dots={dots}
        empty={{ title: 'No active minutes', subtitle: 'Move to earn them.' }}
      />
    );
  }

  const value = view.value;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="ACTIVE MIN · TODAY"
      value={String(value.total)}
      spoken={`${value.total} active minutes`}
      unit="min"
      chip={value.aimMet ? { label: 'Aim met', tone: 'accent' } : { label: `${value.remaining} to go`, tone: 'well' }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="TODAY">
        <DetailRow first label="Moderate" value={`${value.moderate} min`} />
        <DetailRow label="Vigorous" value={`${value.vigorous} min`} />
        <DetailRow label="This week" value={`${value.total7} of ${value.aim}`} />
      </DetailCard>
    </MetricPage>
  );
}

export function FloorsPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = floorsView(dataset, day);
  const points = metricPoints(dataset, day, 'floors');
  const chart = chartFor(points, 'Floors · last 30 days', 'Floors', '');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_MET}
      label="Floors over the last 30 days"
      words={MET}
      formatValue={count}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="FLOORS · TODAY"
        value={null}
        spoken="Floors unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'No floors counted yet' }}
      />
    );
  }

  const value = view.value;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="FLOORS · TODAY"
      value={count(value.total)}
      spoken={`${value.total} floors`}
      unit="floors"
      chip={value.goalMet ? { label: 'Goal met', tone: 'accent' } : undefined}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="TODAY">
        <DetailRow first label="Goal" value={count(value.goal)} />
        <DetailRow label="Of goal" value={`${value.percentOfGoal}%`} />
      </DetailCard>
    </MetricPage>
  );
}

export function OnYourFeetPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = onYourFeetView(dataset, day);
  const points = metricPoints(dataset, day, 'onYourFeet');
  const chart = chartFor(points, 'On your feet · last 30 days', 'On your feet', 'min');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_GOOD}
      label="Time on your feet over the last 30 days"
      words={GOOD}
      formatValue={formatDurationPadded}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="TODAY"
        value={null}
        spoken="On your feet unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'No posture data yet' }}
      />
    );
  }

  const value = view.value;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="TODAY"
      value={formatDurationPadded(value.onFeetMin)}
      spoken={`${formatDurationPadded(value.onFeetMin)} on your feet`}
      unit="on your feet"
      chip={value.longSit ? { label: 'Long sit', tone: 'well' } : undefined}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="POSTURE">
        <DetailRow first label="Walking" value={formatDurationPadded(value.walkMin)} />
        <DetailRow label="Standing" value={formatDurationPadded(value.standMin)} />
        <DetailRow label="Running" value={formatDurationPadded(value.runMin)} />
        <DetailRow label="Sitting" value={formatDurationPadded(value.sitMin)} />
        <DetailRow label="Longest sit" value={formatDurationPadded(value.longestSitMin)} />
      </DetailCard>
    </MetricPage>
  );
}

export function DistancePage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = distanceView(dataset, day);
  const points = metricPoints(dataset, day, 'distance');
  const chart = chartFor(points, 'Distance · last 30 days', 'Distance', 'km');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_LONG}
      label="Distance over the last 30 days"
      words={LONG}
      formatValue={(value) => `${decimal(value, 1)} km`}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="DISTANCE · TODAY"
        value={null}
        spoken="Distance unavailable"
        chart={chart}
        dots={dots}
        empty={NOTHING}
      />
    );
  }

  const value = view.value;
  const steps = dayAt(dataset.days, day)?.steps ?? null;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="DISTANCE · TODAY"
      value={decimal(value.km, 1)}
      spoken={`${decimal(value.km, 1)} kilometres`}
      unit="km"
      chip={{ label: 'Strap only', tone: 'well' }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="TODAY">
        <DetailRow first label="From steps" value={steps === null ? '—' : `${count(steps)} steps`} />
        <DetailRow label="Source" value="Measured by your strap" />
        <DetailRow label="Total" value={`${count(value.totalM)} m`} />
      </DetailCard>
    </MetricPage>
  );
}

export function RegularityPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = regularityView(dataset, day, 7);
  const points = metricPoints(dataset, day, 'regularity');
  const chart = chartFor(points, 'Regularity · last 30 nights', 'Regularity', '/100');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 NIGHTS"
      legend={LEGEND_REGULAR}
      label="Regularity over the last 30 nights"
      words={REGULAR}
      formatValue={(value) => `${Math.round(value)}`}
    />
  );

  if (view.status !== 'ok') {
    const have = view.status === 'insufficient' ? view.have : 0;
    const needed = view.status === 'insufficient' ? view.needed : 7;
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="REGULARITY · LAST 7 NIGHTS"
        value={null}
        spoken="Regularity unavailable"
        chip={{ label: `${have} of ${needed} nights`, tone: 'well' }}
        chart={chart}
        dots={dots}
        empty={{ title: 'No regularity scores', subtitle: `Needs ${needed} nights of wear` }}
      />
    );
  }

  const value = view.value;
  const bandWord = value.band.charAt(0).toUpperCase() + value.band.slice(1);
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="REGULARITY · LAST 7 NIGHTS"
      value={String(value.index)}
      spoken={`Regularity ${value.index} of 100, ${value.band}`}
      unit="/100"
      chip={{ label: bandWord, tone: value.band === 'regular' ? 'accent' : 'well' }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="BED AND WAKE">
        <DetailRow first label="Asleep by" value={value.usual.onset} />
        <DetailRow label="Up at" value={value.usual.wake} />
        <DetailRow label="Nights scored" value={`${value.nightsScored} of ${value.nights}`} />
      </DetailCard>
    </MetricPage>
  );
}

export function Vo2MaxPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = vo2MaxView(dataset, day);
  const points = metricPoints(dataset, day, 'vo2Max');
  const chart = chartFor(points, 'VO2 max · last 30 days', 'VO2 max', 'ml/kg/min');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_GOOD}
      label="VO2 max over the last 30 days"
      words={GOOD}
      formatValue={(value) => decimal(value, 1)}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="VO2 MAX · LATEST"
        value={null}
        spoken="VO2 max unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'After a run or brisk walk', subtitle: 'Carry your phone for pace.' }}
      />
    );
  }

  const value = view.value;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="VO2 MAX · LATEST"
      value={decimal(value.value, 1)}
      spoken={`VO2 max ${decimal(value.value, 1)} millilitres per kilogram per minute`}
      unit="ml/kg/min"
      chip={{ label: `Good for ${value.fitnessAgeYears}`, tone: 'accent' }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="ESTIMATE">
        <DetailRow first label="Band" value={value.band.label} />
        <DetailRow label="Fitness age" value={`${value.fitnessAgeYears} years`} />
        <DetailRow label="Runs behind it" value={value.runs === 1 ? '1 run' : `${value.runs} runs`} />
      </DetailCard>
    </MetricPage>
  );
}

const SIGNAL_UNIT: Record<string, string> = { hrv: 'ms', rhr: 'bpm', breath: 'rpm', temp: '°C' };

function signalValue(id: string, value: number): string {
  if (id === 'temp') return `${signed(value, 1)} °C`;
  if (id === 'breath') return `${decimal(value, 1)} rpm`;
  return `${Math.round(value)} ${SIGNAL_UNIT[id] ?? ''}`.trim();
}

function signalBand(id: string, low: number, high: number): string {
  if (id === 'temp') return `${signed(low, 1)} to ${signed(high, 1)} °C`;
  if (id === 'breath') return `${decimal(low, 1)}–${decimal(high, 1)} rpm`;
  return `${Math.round(low)}–${Math.round(high)} ${SIGNAL_UNIT[id] ?? ''}`.trim();
}

const ZONE_WORD: Record<string, string> = { low: 'Below', normal: 'Your normal', high: 'Above' };

export function YourNormalPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = yourNormalView(dataset, day);
  const points = yourNormalPoints(dataset, day);
  const chart = chartFor(points, 'Signals in range · last 30 nights', 'In range', 'of 4');

  if (view.status === 'insufficient') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="BASELINE NIGHTS"
        value={String(view.have)}
        spoken={`${view.have} of ${view.needed} baseline nights`}
        unit={`of ${view.needed} nights`}
        chip={{ label: 'Learning', tone: 'well' }}
        chart={chart}
        empty={{ title: 'Ranges so far', subtitle: `Range after ${view.needed} nights` }}
        dots={
          <MetricDots
            days={coverageDays(points)}
            caption="BASELINE NIGHTS"
            legend={[{ kind: 'good', word: 'Counted' }]}
            label="Baseline nights counted over the last 30 nights"
          />
        }
      />
    );
  }
  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="IN YOUR RANGE TODAY"
        value={null}
        spoken="Your normal unavailable"
        chart={chart}
        empty={NOTHING}
        dots={
          <MetricDots
            days={coverageDays(points)}
            caption="BASELINE NIGHTS"
            legend={[{ kind: 'good', word: 'Counted' }]}
            label="Baseline nights counted over the last 30 nights"
          />
        }
      />
    );
  }
  const value = view.value;
  const inRange = value.signals.filter((signal) => signal.zone === 'normal').length;
  const allNormal = inRange === value.signals.length;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="IN YOUR RANGE TODAY"
      value={String(inRange)}
      spoken={`${inRange} of ${value.signals.length} signals in your normal range`}
      unit={`of ${value.signals.length}`}
      chip={allNormal ? { label: 'All normal', tone: 'accent' } : undefined}
      chart={chart}
      dots={
        <MetricDots
          days={coverageDays(points)}
          caption="BUILT FROM 30 NIGHTS"
          legend={[{ kind: 'good', word: 'Counted' }]}
          label="Nights counted towards your normal"
        />
      }
    >
      <DetailCard title="PERSONAL RANGES">
        {value.signals.map((signal, index) => (
          <div
            key={signal.id}
            className={`flex min-h-9 items-center justify-between gap-2 py-1 ${index === 0 ? '' : 'border-t border-line'}`}
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm text-ink">{signal.label}</span>
              <span className="truncate text-caption text-mut">
                {signal.low === null || signal.high === null
                  ? `Range after ${14} nights`
                  : signalBand(signal.id, signal.low, signal.high)}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-sm font-semibold text-ink">
                {signal.value === null ? '—' : signalValue(signal.id, signal.value)}
              </span>
              {signal.zone && (
                <span className="block text-caption text-mut">{ZONE_WORD[signal.zone]}</span>
              )}
            </span>
          </div>
        ))}
      </DetailCard>
    </MetricPage>
  );
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The full weekday of a day key, for the app's `Next update Monday`. */
function weekdayFullOf(dayKey: string): string {
  const [year, month, date] = dayKey.split('-').map(Number);
  return WEEKDAYS_FULL[new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, date ?? 1)).getUTCDay()] ?? dayKey;
}

/** The weekday and clock of a fixed IST ISO timestamp; no clock is read. */
function isoWeekday(iso: string): string {
  const [year, month, date] = iso.slice(0, 10).split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, date ?? 1)).getUTCDay()] ?? '';
}

export function TimeToRecoverPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = recoveryTimeView(dataset, day);
  const points = metricPoints(dataset, day, 'recoveryTime');
  const chart = chartFor(points, 'Hours left · last 30 days', 'Hours left', 'h');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={[
        { kind: 'good', word: 'Recovered' },
        { kind: 'fair', word: 'Soon' },
        { kind: 'low', word: 'Long' },
      ]}
      label="Hours left to recover over the last 30 days"
      words={RECOVERED}
      formatValue={(value) => `${Math.round(value)} h`}
    />
  );

  if (view.status !== 'ok' || view.value.workoutId === null) {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="TIME TO RECOVER"
        value={null}
        spoken="No recent workout"
        chart={chart}
        dots={dots}
        empty={{ title: 'No recent workout', subtitle: 'rest counts too' }}
      />
    );
  }

  const value = view.value;
  const clock = value.readyAt ? value.readyAt.slice(11, 16) : '—';
  const weekday = value.readyAt ? isoWeekday(value.readyAt) : '';
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="TIME TO RECOVER"
      value={value.recovered ? 'Ready' : String(value.hoursLeft ?? '—')}
      valuePlain={value.recovered === true}
      spoken={value.recovered ? 'Ready to train' : `${value.hoursLeft} hours left`}
      unit={value.recovered ? undefined : 'h left'}
      chip={{
        label: value.recovered ? `Recovered ${clock}` : `Ready ${weekday} ${clock}`,
        tone: value.recovered ? 'accent' : 'well',
      }}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="WINDOW">
        <DetailRow first label="Window" value={value.windowHours === null ? '—' : `${value.windowHours} h`} />
        <DetailRow label="Ready by" value={value.readyAt ? `${weekday} ${clock}` : '—'} />
      </DetailCard>
      <p className="px-1 text-right font-hand text-hand text-mut">Longest one sets your time.</p>
    </MetricPage>
  );
}

const CONTRIBUTOR: Record<ContributorName, { label: string; format: (value: number) => string }> = {
  hrv: { label: 'HRV', format: (value) => `${Math.round(value)} ms` },
  // The value is a mean of ln(ms).
  hrv_balance: { label: 'HRV balance', format: (value) => `${Math.round(Math.exp(value))} ms` },
  sleeping_hr: { label: 'Resting HR', format: (value) => `${Math.round(value)} bpm` },
  sleep: { label: "Last night's sleep", format: (value) => `${Math.round(value)} of 100` },
  skin_temp: { label: 'Skin temperature', format: (value) => `${value.toFixed(1)} °C` },
  resp_rate: { label: 'Breathing rate', format: (value) => `${value.toFixed(1)} br/min` },
  load: { label: "Yesterday's Load", format: (value) => String(Math.round(value)) },
};

const EFFECT_WORD: Record<ContributorEffect, string> = {
  helping: 'Helping',
  normal: 'Your normal',
  holdingBackALittle: 'Holding back',
  holdingBack: 'Holding back',
};

export function RecoveryContributorsPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const readiness = dayAt(dataset.days, day)?.readiness;
  const points = metricPoints(dataset, day, 'recovery');
  const chart = chartFor(points, 'Recovery · last 30 days', 'Recovery', '%');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 DAYS"
      legend={LEGEND_GOOD}
      label="Recovery score over the last 30 days"
      words={GOOD}
      formatValue={(value) => `${Math.round(value)}`}
    />
  );

  if (!readiness || readiness.status !== 'scored' || readiness.score === null) {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="RECOVERY"
        value={null}
        spoken="Recovery contributors unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'Nothing to show.', subtitle: 'No reading' }}
      />
    );
  }

  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="RECOVERY"
      value={String(readiness.score)}
      spoken={`Recovery score ${readiness.score}`}
      chip={readiness.verdict ? { label: readiness.verdict, tone: 'well' } : undefined}
      chart={chart}
      dots={dots}
    >
      <DetailCard title="CONTRIBUTORS">
        {readiness.contributors.map((contributor, index) => (
          <div
            key={contributor.name}
            className={`flex min-h-9 items-center justify-between gap-2 py-1 ${index === 0 ? '' : 'border-t border-line'}`}
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm text-ink">{CONTRIBUTOR[contributor.name].label}</span>
              {contributor.effect ? (
                <span className="truncate text-caption text-mut">{EFFECT_WORD[contributor.effect]}</span>
              ) : null}
            </span>
            <span className="shrink-0 text-sm font-semibold text-ink">
              {contributor.value === null ? 'n/a' : CONTRIBUTOR[contributor.name].format(contributor.value)}
            </span>
          </div>
        ))}
      </DetailCard>
    </MetricPage>
  );
}

export function NightVitalsPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = nightVitalsView(dataset, day);
  const points = metricPoints(dataset, day, 'restingHr');
  const chart = chartFor(points, 'Resting heart rate · last 30 nights', 'Resting HR', 'bpm');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 NIGHTS"
      legend={LEGEND_GOOD}
      label="Resting heart rate over the last 30 nights"
      words={GOOD}
      formatValue={(value) => `${Math.round(value)} bpm`}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="RESTING HEART RATE"
        value={null}
        spoken="Night vitals unavailable"
        chart={chart}
        dots={dots}
        empty={{ title: 'No night heart rate', subtitle: 'Strap off or loose' }}
      />
    );
  }

  const value = view.value;
  const window =
    value.sleepStart && value.sleepEnd
      ? `${value.sleepStart.slice(11, 16)}–${value.sleepEnd.slice(11, 16)}`
      : null;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="RESTING HEART RATE"
      value={value.restingHr === null ? null : String(value.restingHr)}
      spoken={`Resting heart rate ${value.restingHr ?? 'unavailable'} beats per minute`}
      unit="bpm"
      chart={chart}
      dots={dots}
    >
      <DetailCard title="OVER THE NIGHT">
        <DetailRow first label="Window" value={window ?? '—'} />
        <DetailRow label="HRV" value={value.hrv === null ? '—' : `${Math.round(value.hrv)} ms`} />
        <DetailRow label="SDNN" value={value.sdnn === null ? '—' : `${Math.round(value.sdnn)} ms`} />
        <DetailRow
          label="Breathing"
          value={value.respiration === null ? '—' : `${decimal(value.respiration, 1)} rpm`}
        />
        <DetailRow
          label="SpO2"
          value={value.spo2.value === null ? '—' : `${value.spo2.value}% · ${value.spo2.samples} samples`}
        />
        <DetailRow
          label="Skin temp"
          value={value.skinTemperature.deviation === null ? '—' : `${signed(value.skinTemperature.deviation, 1)} °C`}
        />
      </DetailCard>
    </MetricPage>
  );
}

const PACE_WORD: Record<string, string> = { slower: 'Slower', same: 'Same', faster: 'Faster' };

export function HabitAgePage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = habitAgeView(dataset, day);
  const points = habitAgePoints(dataset, day);
  const chart = chartFor(points, 'Habit Age · last 30 days', 'Habit Age', 'years');

  if (view.status === 'insufficient') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="HABIT AGE"
        value={null}
        spoken="Habit Age needs more data"
        chip={{ label: 'Not enough data', tone: 'well' }}
        chart={chart}
        empty={{ title: 'Needs 30 days of wear.', subtitle: `${view.have} of ${view.needed} days worn` }}
        dots={
          <MetricDots
            days={coverageDays(points)}
            caption="DAYS WORN"
            legend={[{ kind: 'good', word: 'Worn' }]}
            label="Days worn over the last 30 days"
          />
        }
      />
    );
  }
  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="HABIT AGE"
        value={null}
        spoken="Habit Age unavailable"
        chart={chart}
        empty={{ title: 'Not enough data', subtitle: 'Needs 30 days of wear.' }}
        dots={
          <MetricDots
            days={coverageDays(points)}
            caption="DAYS WORN"
            legend={[{ kind: 'good', word: 'Worn' }]}
            label="Days worn over the last 30 days"
          />
        }
      />
    );
  }

  const value = view.value;
  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="HABIT AGE"
      value={decimal(value.age, 1)}
      spoken={`Habit Age ${decimal(value.age, 1)} years`}
      unit="years"
      chip={{ label: `Likely ${Math.round(value.low)}–${Math.round(value.high)}`, tone: 'well' }}
      chart={chart}
      dots={
        <MetricDots
          days={coverageDays(points)}
          caption="DAYS WORN"
          legend={[{ kind: 'good', word: 'Worn' }]}
          label="Days worn over the last 30 days"
        />
      }
    >
      <DetailCard title="PACE OF AGING">
        <DetailRow first label="Pace" value={`${PACE_WORD[value.paceWord]} · ${decimal(value.pace, 1)}x`} />
        <DetailRow label="You" value={`${value.realAge} years`} />
        <DetailRow label="Next update" value={weekdayFullOf(value.nextUpdate)} />
      </DetailCard>
      <DetailCard title="WHAT MOVES IT">
        {value.habits.map((habit, index) => (
          <div
            key={habit.key}
            className={`flex min-h-9 items-center justify-between gap-2 py-1 ${index === 0 ? '' : 'border-t border-line'}`}
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm text-ink">{habit.label}</span>
              {habit.input && <span className="truncate text-caption text-mut">{habit.input}</span>}
            </span>
            <span className="shrink-0 text-sm font-semibold text-ink">
              {habit.effectYears === 0
                ? 'no change'
                : `${habit.effectYears < 0 ? '−' : ''}${Math.abs(habit.effectYears).toFixed(1)} y`}
            </span>
          </div>
        ))}
      </DetailCard>
    </MetricPage>
  );
}

export function BreathingPage({ screen, onBack, dataset, day }: MetricPageProps) {
  const view = allMetricsView(dataset, day);
  const points = metricPoints(dataset, day, 'disturbances');
  const chart = chartFor(points, 'Breathing disturbances · last 30 nights', 'Disturbances', '/h');
  const dots = (
    <MetricDots
      points={points}
      caption="LAST 30 NIGHTS"
      legend={[
        { kind: 'good', word: 'In band' },
        { kind: 'fair', word: 'Fair' },
        { kind: 'low', word: 'Above band' },
      ]}
      label="Breathing disturbances over the last 30 nights"
      words={BREATH}
      formatValue={(value) => `${decimal(value, 1)}/h`}
    />
  );

  if (view.status !== 'ok') {
    return (
      <MetricPage
        screen={screen}
        onBack={onBack}
        day={day}
        caption="LAST NIGHT"
        value={null}
        spoken="Breathing disturbances unavailable"
        chip={{ label: 'No data', tone: 'well' }}
        chart={chart}
        dots={dots}
        empty={{ title: 'No summary', subtitle: 'No data' }}
      />
    );
  }

  const row = view.value.rows.find((entry) => entry.id === 'disturbances');
  const vitals = nightVitalsView(dataset, day);
  const normal = yourNormalView(dataset, day);
  const breathBand =
    normal.status === 'ok' ? normal.value.signals.find((signal) => signal.id === 'breath') : undefined;
  const bandText =
    breathBand && breathBand.low !== null && breathBand.high !== null
      ? `Your band ${decimal(breathBand.low, 1)}–${decimal(breathBand.high, 1)} rpm`
      : `Usual range needs ${normal.status === 'insufficient' ? normal.needed : 14} nights`;
  const value = row?.value ?? null;
  const band: MetricBand | null = row?.band ?? null;

  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="LAST NIGHT"
      value={value === null ? null : decimal(value, 1)}
      spoken={`Breathing disturbances ${value === null ? 'unavailable' : decimal(value, 1)} an hour`}
      unit="an hour"
      chip={
        band
          ? { label: band === 'good' ? 'In your band' : 'Above band', tone: band === 'good' ? 'accent' : 'well' }
          : undefined
      }
      chart={chart}
      dots={dots}
    >
      <DetailCard title="LAST NIGHT">
        <DetailRow first label="Disturbances" value={row?.display ? `${row.display}/h` : '—'} />
        <DetailRow
          label="Breathing rate"
          value={
            vitals.status === 'ok' && vitals.value.respiration !== null
              ? `${decimal(vitals.value.respiration, 1)} rpm`
              : '—'
          }
        />
        <DetailRow label="Band" value={bandText} />
      </DetailCard>
    </MetricPage>
  );
}

const COMPARE_OPTIONS: readonly { id: AllMetricId; label: string }[] = [
  { id: 'hrv', label: 'HRV' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'restingHr', label: 'Resting HR' },
  { id: 'stress', label: 'Stress' },
  { id: 'steps', label: 'Steps' },
  { id: 'energy', label: 'Energy' },
];

export function ComparePage({ screen, onBack, dataset, day }: MetricPageProps) {
  const [firstIndex, setFirstIndex] = useState(0);
  const [secondIndex, setSecondIndex] = useState(1);
  const first = COMPARE_OPTIONS[firstIndex] ?? COMPARE_OPTIONS[0]!;
  const second = COMPARE_OPTIONS[secondIndex] ?? COMPARE_OPTIONS[1]!;
  const firstPoints = metricPoints(dataset, day, first.id);
  const secondPoints = metricPoints(dataset, day, second.id);
  const shared = firstPoints.filter(
    (point, index) => point.value !== null && (secondPoints[index]?.value ?? null) !== null,
  ).length;

  const pairDays = firstPoints.map((point, index) => {
    const both = point.value !== null && (secondPoints[index]?.value ?? null) !== null;
    const oneOnly = point.value !== null || (secondPoints[index]?.value ?? null) !== null;
    const last = index === firstPoints.length - 1;
    return {
      date: point.date,
      kind: last ? ('today' as const) : both ? ('good' as const) : oneOnly ? ('fair' as const) : ('empty' as const),
      label: `${formatDayShort(point.date)}, ${both ? 'both metrics' : oneOnly ? 'one metric' : 'no reading'}`,
      selected: last,
      disabled: !point.exists,
    };
  });

  return (
    <MetricPage
      screen={screen}
      onBack={onBack}
      day={day}
      caption="OVERLAID"
      value={String(shared)}
      spoken={`${shared} of 30 days with both metrics`}
      unit="/30"
      chart={
        <MetricChart
          title="Overlaid · last 30 days"
          series={[
            { key: 'value', label: first.label, color: 'var(--ac)', points: firstPoints },
            { key: 'valueB', label: second.label, color: 'var(--ink)', points: secondPoints },
          ]}
        />
      }
      dots={
        <MetricDots
          days={pairDays}
          caption="LAST 30 DAYS"
          legend={[
            { kind: 'good', word: 'Both' },
            { kind: 'fair', word: 'One only' },
          ]}
          label="Days with both metrics over the last 30 days"
        />
      }
    >
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          aria-label={`Change first metric from ${first.label}`}
          onClick={() => setFirstIndex((firstIndex + 1) % COMPARE_OPTIONS.length)}
          className="rounded-pill bg-well px-3 py-1 text-sm font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
        >
          {first.label}
        </button>
        <span className="text-caption text-mut">vs</span>
        <button
          type="button"
          aria-label={`Change second metric from ${second.label}`}
          onClick={() => setSecondIndex((secondIndex + 1) % COMPARE_OPTIONS.length)}
          className="rounded-pill bg-well px-3 py-1 text-sm font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
        >
          {second.label}
        </button>
      </div>
      <DetailCard title="TODAY">
        {COMPARE_OPTIONS.slice(0, 2).length > 0 && (
          <>
            <DetailRow first label={first.label} value={todayValue(first.id, dataset, day)} />
            <DetailRow label={second.label} value={todayValue(second.id, dataset, day)} />
          </>
        )}
      </DetailCard>
    </MetricPage>
  );
}

/** One metric's list reading for the shown day. */
function todayValue(id: AllMetricId, dataset: DemoDataset, day: string): string {
  const view = allMetricsView(dataset, day);
  if (view.status !== 'ok') return '—';
  const row = view.value.rows.find((entry) => entry.id === id);
  return row?.display === null || row?.display === undefined ? '—' : `${row.display}${row.unit ? ` ${row.unit}` : ''}`;
}

/** The page for one metric registry id, or null when the id is not this package's. */
export function MetricPageFor(props: MetricPageProps) {
  switch (props.screen.id) {
    case 'health-energy':
      return <EnergyPage {...props} />;
    case 'health-steps':
      return <StepsPage {...props} />;
    case 'health-heart-points':
      return <HeartPointsPage {...props} />;
    case 'health-active-minutes':
      return <ActiveMinutesPage {...props} />;
    case 'health-floors':
      return <FloorsPage {...props} />;
    case 'health-on-your-feet':
      return <OnYourFeetPage {...props} />;
    case 'health-distance':
      return <DistancePage {...props} />;
    case 'health-regularity':
      return <RegularityPage {...props} />;
    case 'health-vo2-max':
      return <Vo2MaxPage {...props} />;
    case 'health-your-normal':
      return <YourNormalPage {...props} />;
    case 'health-time-to-recover':
      return <TimeToRecoverPage {...props} />;
    case 'health-recovery-contributors':
      return <RecoveryContributorsPage {...props} />;
    case 'health-night-vitals':
      return <NightVitalsPage {...props} />;
    case 'health-habit-age':
      return <HabitAgePage {...props} />;
    case 'health-breathing':
      return <BreathingPage {...props} />;
    case 'health-compare':
      return <ComparePage {...props} />;
    default:
      return null;
  }
}
