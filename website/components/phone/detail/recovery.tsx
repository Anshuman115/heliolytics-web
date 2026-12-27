'use client';

import { Activity, ArrowDownRight, ArrowUpRight, HeartPulse, Info, Moon, Thermometer, Wind } from 'lucide-react';
import { LOW_PART_LABEL } from '@shared/components/dashboard/readiness-status';
import type { ReadinessVerdict } from '@shared/lib/demo';
import { STRAP_PARTS, type StrapPart } from '@shared/lib/health/types';
import { demoActions, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { recoveryBaselineView } from '@/lib/views';
import { formatDayShort } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Card, DashRow, DetailFrame, SectionHead } from './common';

const VERDICT_ICON: Record<ReadinessVerdict, typeof ArrowUpRight> = {
  Push: ArrowUpRight,
  Train: ArrowUpRight,
  Easy: ArrowDownRight,
  Rest: Moon,
};

const PART: Record<StrapPart, { label: string; icon: typeof Activity }> = {
  hrv: { label: 'HRV', icon: Activity },
  skinTemp: { label: 'Skin temp', icon: Thermometer },
  restingHr: { label: 'Resting HR', icon: HeartPulse },
  breathing: { label: 'Breathing', icon: Wind },
};

/** One part of the strap's score, out of 100, over its bar. */
function PartRow({ part, value }: { part: StrapPart; value: number | null }) {
  const { label, icon: Icon } = PART[part];
  return (
    <div className="flex flex-col gap-1.5 py-2">
      <div className="flex items-center gap-2">
        <Icon aria-hidden className="size-4 shrink-0 text-mut" />
        <span className="min-w-0 flex-1 truncate text-body text-mut">{label}</span>
        {value === null ? (
          <span className="text-title font-bold text-ink">—</span>
        ) : (
          <span className="text-title font-bold tabular-nums text-ink">{value}/100</span>
        )}
      </div>
      <span aria-hidden className="h-1.5 w-full overflow-hidden rounded-pill bg-well">
        <span className="block h-full rounded-pill bg-ac" style={{ width: `${value ?? 0}%` }} />
      </span>
    </div>
  );
}

function BaselineCard({ average, score, label }: { average: number | null; score: number; label: string }) {
  return (
    <Card data-region="baseline" className="gap-2 px-4 py-4">
      <Caption>30-day baseline</Caption>
      <div aria-hidden className="relative mx-2 h-5">
        <span className="absolute inset-x-0 top-1.5 h-2 rounded-pill bg-well" />
        {average !== null && (
          <span className="absolute top-0 h-5 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${average}%` }} />
        )}
        <span
          className="absolute top-0.5 size-4 -translate-x-1/2 rounded-full border-2 border-acx"
          style={{ left: `${score}%` }}
        />
      </div>
      <div className="flex justify-between text-caption">
        <span className="text-mut">{average === null ? 'No baseline yet' : `Usual ${average}`}</span>
        <span className="font-bold text-ink">{label} {score}</span>
      </div>
    </Card>
  );
}

function StatusCard({ text, flags }: { text: string; flags?: readonly string[] }) {
  return (
    <Card className="gap-2 px-4 py-3">
      <div className="flex items-center gap-1.5">
        <Info aria-hidden className="size-3.5 shrink-0 text-mut" />
        <p className="text-sm text-mut">{text}</p>
      </div>
      {flags && flags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {flags.map((flag) => (
            <span key={flag} className="rounded-pill bg-ac px-2 py-0.5 text-caption font-bold text-onac">
              {flag}
            </span>
          ))}
        </div>
      ) : null}
    </Card>
  );
}

export type RecoveryScreenProps = { day: string; onBack: (() => void) | null };

/** Recovery: the strap's score and verdict, its four parts, the baseline and what holds the day back. */
export function RecoveryScreen({ day, onBack }: RecoveryScreenProps) {
  const dataset = useDemoDataset();
  const record = dayAt(dataset.days, day);
  const readiness = record?.readiness;
  const baselineResult = recoveryBaselineView(dataset, day);
  const baseline = baselineResult.status === 'ok' ? baselineResult.value : null;
  const average = baseline?.average ?? null;
  const push = (id: string) => demoActions.phonePush({ id, params: { day } });

  if (readiness?.status === 'scored' && readiness.score !== null) {
    const measured = [
      readiness.strap?.sleepHrv != null && `Sleep HRV ${readiness.strap.sleepHrv} ms`,
      readiness.strap?.sleepRhr != null && `RHR ${readiness.strap.sleepRhr} bpm`,
    ].filter(Boolean);
    const verdict = readiness.verdict;
    const VerdictIcon = verdict ? VERDICT_ICON[verdict] : null;
    return (
      <DetailFrame
        day={day}
        title="Recovery"
        onBack={onBack}
        actions={
          <button
            type="button"
            aria-label="Recovery contributors"
            onClick={() => push('health-recovery-contributors')}
            className="flex size-8 items-center justify-center rounded-xl bg-card text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <Activity aria-hidden className="size-4" />
          </button>
        }
      >
        <Card data-region="score" className="gap-2 px-5 py-4">
          <SectionHead right={<span className="text-caption text-mut">{formatDayShort(day)}</span>}>
            <Caption>Recovery</Caption>
          </SectionHead>
          <div className="flex items-center justify-between gap-3">
            <PhoneNumber
              value={String(readiness.score)}
              fontSize={96}
              label={`Recovery ${readiness.score}${verdict ? `, ${verdict}` : ''}`}
              className="text-hero leading-none font-bold tracking-hero text-ink"
            />
            {verdict && VerdictIcon ? (
              <span className="inline-flex h-16 items-center gap-1.5 rounded-chip bg-ac pr-4 pl-3 text-verdict font-bold tracking-num text-onac">
                <VerdictIcon aria-hidden className="size-7" strokeWidth={2.5} />
                {verdict}
              </span>
            ) : null}
          </div>
          {readiness.dailyRead ? (
            <p className="text-caption leading-snug text-mut">{readiness.dailyRead}</p>
          ) : null}
        </Card>

        <Card data-region="contributors" className="gap-0 px-4 py-2">
          <div className="py-2">
            <Caption>Contributors</Caption>
          </div>
          {STRAP_PARTS.map((part) => (
            <PartRow key={part} part={part} value={readiness.strap?.parts[part] ?? null} />
          ))}
          {measured.length > 0 && <p className="py-2 text-caption text-mut">Measured: {measured.join(' · ')}</p>}
        </Card>

        <BaselineCard average={average} score={readiness.score} label={day === dataset.anchor ? 'Today' : formatDayShort(day)} />

        <StatusCard
          text={`${baseline?.nightsScored ?? 0} nights scored.`}
          flags={readiness.strap?.holdingBack.map((part) => LOW_PART_LABEL[part])}
        />
      </DetailFrame>
    );
  }

  return (
    <DetailFrame day={day} title="Recovery" onBack={onBack}>
      <Card data-region="score" className="gap-2 px-5 py-4">
        <SectionHead right={<span className="text-caption text-mut">{formatDayShort(day)}</span>}>
          <Caption>Recovery</Caption>
        </SectionHead>
        <span className="text-h1 leading-none font-bold tracking-num text-ink">No recovery score</span>
        <DashRow />
        <p className="text-sm text-mut">No strap score is available for this night.</p>
        <button
          type="button"
          onClick={() => demoActions.phonePush({ id: 'strap' })}
          className="mt-1 h-10 w-full rounded-xl bg-ac text-body font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          Sync now
        </button>
      </Card>
    </DetailFrame>
  );
}

