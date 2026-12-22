import type { DayMetric, ReadinessStatus } from '@/lib/api/types';
import { formatDayKey } from '@/lib/dates';
import { formatNumber, READINESS_BANDS } from './model';
import { ScoreRing } from './ScoreRing';

const STATUS_BADGE: Record<ReadinessStatus, string | null> = {
  scored: 'Scored',
  calibrating: 'Calibrating',
  no_baseline: null,
  no_data: null,
};

const STEP_GOAL = 10_000;

export function HeroRings({
  day,
  dayKey,
  isToday,
}: {
  day?: DayMetric;
  dayKey: string | null;
  isToday: boolean;
}) {
  if (!day || dayKey === null) {
    return <section className="card mb-6 p-10 text-center text-sm text-slate-400">No daily record for this day.</section>;
  }

  const readinessLabel = day.readinessStatus === null ? null : STATUS_BADGE[day.readinessStatus];
  const band = day.readinessBand === null ? null : READINESS_BANDS[day.readinessBand];
  const steps = day.steps;

  return (
    <section className="card grid-surface mb-6 overflow-hidden p-5 sm:p-7">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-2">{isToday ? 'Today' : 'Selected day'}</p>
          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">{formatDayKey(dayKey, 'long')}</h2>
        </div>
        <p className="text-sm text-slate-400">
          {readinessLabel ? (
            <span className="mr-2 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-200">{readinessLabel}</span>
          ) : null}
          Persisted values for this day.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-3">
        <div className="flex items-center justify-center rounded-2xl bg-black/10 py-4 sm:py-5">
          <ScoreRing value={day.sleepScore} label="Sleep" color="#7fa8c2" sub="score" />
        </div>
        <div className="flex items-center justify-center rounded-2xl bg-black/10 py-4 sm:py-5">
          <ScoreRing
            value={day.readiness}
            label="Readiness"
            color={band?.color ?? '#707b81'}
            sub="readiness"
            band={band?.label}
          />
        </div>
        <div className="flex items-center justify-center rounded-2xl bg-black/10 py-4 sm:py-5">
          <ScoreRing value={day.paiScore} label="PAI" color="#009de5" sub="points" />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
        {steps === null ? (
          <span className="text-slate-400">No step data for this day.</span>
        ) : (
          <>
            <span className="text-slate-400">Movement goal <strong className="text-white">{formatNumber(steps, 0)} / {formatNumber(STEP_GOAL, 0)} steps</strong></span>
            <span className="font-semibold text-emerald-200">{Math.round((steps / STEP_GOAL) * 100)}% complete</span>
          </>
        )}
      </div>
    </section>
  );
}
