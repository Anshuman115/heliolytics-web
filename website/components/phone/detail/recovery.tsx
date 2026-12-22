'use client';

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Gauge,
  HeartPulse,
  Info,
  Moon,
  Scale,
  Thermometer,
  TrendingUp,
  Wind,
} from 'lucide-react';
import type {
  ContributorEffect,
  ContributorName,
  DemoDataset,
  Readiness,
  ReadinessContributor,
  ReadinessVerdict,
} from '@shared/lib/demo';
import { demoActions, minutesAsleep, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { recoveryBaselineView } from '@/lib/views';
import { nightVitalsView } from '@/lib/views/day/night-vitals';
import { decimal, formatDayShort, formatDurationPadded } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { Caption, Card, DashRow, DetailFrame, EmptyBox, HandNote, SectionHead, WellPill } from './common';

const CALIBRATION_NIGHTS = 14;

const VERDICT_ICON: Record<ReadinessVerdict, typeof ArrowUpRight> = {
  Push: ArrowUpRight,
  Train: ArrowUpRight,
  Easy: ArrowDownRight,
  Rest: Moon,
};

const CONTRIBUTOR: Record<
  ContributorName,
  { label: string; unit?: string; icon: typeof Activity; format: (value: number) => string }
> = {
  hrv: { label: 'HRV', unit: 'ms', icon: Activity, format: (value) => String(Math.round(value)) },
  // The value is a mean of ln(ms).
  hrv_balance: { label: 'HRV balance', unit: 'ms', icon: Scale, format: (value) => String(Math.round(Math.exp(value))) },
  sleeping_hr: { label: 'Resting HR', unit: 'bpm', icon: HeartPulse, format: (value) => String(Math.round(value)) },
  sleep: { label: 'Sleep', icon: Moon, format: (value) => String(Math.round(value)) },
  skin_temp: { label: 'Skin temp', unit: '°C', icon: Thermometer, format: (value) => value.toFixed(1) },
  resp_rate: { label: 'Breathing', unit: 'br/min', icon: Wind, format: (value) => value.toFixed(1) },
  load: { label: 'Load', icon: TrendingUp, format: (value) => String(Math.round(value)) },
};

const HELD_BACK = { word: 'Holding back', icon: ArrowDownRight };
const EFFECT: Record<ContributorEffect, { word: string; icon: typeof Activity | null }> = {
  helping: { word: 'Helping', icon: ArrowUpRight },
  normal: { word: 'Even', icon: null },
  holdingBackALittle: HELD_BACK,
  holdingBack: HELD_BACK,
};

/** One contributor row: its icon, label, value and the direction it moved the score. */
function ContributorRow({ row, last }: { row: ReadinessContributor; last: boolean }) {
  const { label, unit, icon: Icon, format } = CONTRIBUTOR[row.name];
  const effect = row.effect && EFFECT[row.effect];
  const text = row.value === null ? null : format(row.value);
  return (
    <div className={`flex min-h-11 items-center gap-2 py-2 ${last ? '' : 'border-b border-line'}`}>
      <Icon aria-hidden className="size-4 shrink-0 text-mut" />
      <span className="min-w-0 flex-1 truncate text-body text-mut">{label}</span>
      <span className="flex items-baseline gap-1 text-title font-bold text-ink">
        {text === null ? (
          'n/a'
        ) : (
          <>
            <PhoneNumber value={text} fontSize={17} label={`${label} ${text}${unit ?? ''}`} className="text-title font-bold" />
            {unit ? <span className="text-caption font-medium text-mut">{unit}</span> : null}
          </>
        )}
      </span>
      {effect ? (
        <span
          className={`inline-flex min-w-[42px] items-center justify-center gap-0.5 rounded-pill bg-well px-2 py-0.5 text-caption font-bold ${
            row.effect === 'helping' ? 'text-acx' : 'text-mut'
          }`}
        >
          {effect.icon ? <effect.icon aria-hidden className="size-3" /> : null}
          {effect.word}
        </span>
      ) : (
        <span aria-hidden className="min-w-[42px]" />
      )}
    </div>
  );
}

/** The 30-day baseline track: the average tick and today's position on the same 0-100 scale. */
function BaselineCard({ average, score, head }: { average: number | null; score: number | null; head?: string }) {
  const averageShare = average === null ? null : Math.min(1, Math.max(0, average / 100));
  const scoreShare = score === null ? null : Math.min(1, Math.max(0, score / 100));
  return (
    <Card data-region="baseline" className="gap-2 px-4 py-4">
      <SectionHead right={head ? <span className="text-caption font-bold text-acx">{head}</span> : undefined}>
        <Caption>30-day baseline</Caption>
      </SectionHead>
      <div className="relative h-5 w-full">
        <span className="absolute inset-x-0 top-1.5 h-2 rounded-pill bg-well" />
        {scoreShare !== null ? (
          <span
            className="absolute top-1.5 left-0 h-2 rounded-pill bg-ac"
            style={{ width: `${scoreShare * 100}%` }}
          />
        ) : null}
        {averageShare !== null ? (
          <span
            className="absolute top-0 h-5 w-0.5 rounded-pill bg-ink"
            style={{ left: `calc(${averageShare * 100}% - 1px)` }}
          />
        ) : null}
        {scoreShare !== null ? (
          <span
            className="absolute top-0 size-5 rounded-pill border-4 border-card bg-ink"
            style={{ left: `calc(${scoreShare * 100}% - 10px)` }}
          />
        ) : null}
      </div>
      <div className="flex justify-between text-caption">
        <span className="flex items-center gap-1 text-mut">
          {average === null ? null : (
            <>
              Baseline
              <PhoneNumber value={String(average)} fontSize={11} label={`Baseline ${average}`} className="font-bold" />
            </>
          )}
        </span>
        <span className="flex items-center gap-1 font-bold text-ink">
          Today
          {score === null ? '—' : <PhoneNumber value={String(score)} fontSize={11} label={`Today ${score}`} />}
        </span>
      </div>
    </Card>
  );
}

/** The raw overnight signals, for the states where no score can be built yet. */
function RawSignals({ dataset, day }: { dataset: DemoDataset; day: string }) {
  const record = dayAt(dataset.days, day);
  const vitals = nightVitalsView(dataset, day);
  const value = vitals.status === 'ok' ? vitals.value : null;
  const asleep = record ? minutesAsleep(record) : null;
  const rows = [
    {
      label: 'HRV',
      value: value?.hrv === null || value?.hrv === undefined ? '—' : String(Math.round(value.hrv)),
      unit: 'ms',
    },
    {
      label: 'Resting HR',
      value: value?.restingHr === null || value?.restingHr === undefined ? '—' : String(Math.round(value.restingHr)),
      unit: 'bpm',
    },
    { label: 'Breath', value: decimal(record?.respiration ?? null, 1), unit: 'rpm' },
    { label: 'Sleep', value: asleep === null ? '—' : formatDurationPadded(asleep), unit: '' },
  ];
  return (
    <Card className="gap-1 px-4 py-4">
      <Caption>Raw signals</Caption>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between py-1.5">
          <span className="text-body text-mut">{row.label}</span>
          <span className="flex items-baseline gap-1 text-title font-bold text-ink">
            {row.label === 'Sleep' || row.value === '—' ? (
              row.value
            ) : (
              <PhoneNumber value={row.value} fontSize={17} label={`${row.label} ${row.value}`} className="text-title font-bold" />
            )}
            {row.unit ? <span className="text-caption font-medium text-mut">{row.unit}</span> : null}
          </span>
        </div>
      ))}
    </Card>
  );
}

/** The 14-dot baseline count during calibration. */
function CalibrationCard({ nights }: { nights: number }) {
  return (
    <Card data-region="baseline" className="gap-2 px-4 py-4">
      <SectionHead right={<span className="text-caption text-mut">{CALIBRATION_NIGHTS} nights</span>}>
        <Caption>Baseline</Caption>
      </SectionHead>
      <div className="flex items-baseline justify-between">
        <span className="flex items-baseline gap-1 text-h3 font-bold tracking-num text-ink">
          <PhoneNumber value={String(nights)} fontSize={22} label={`Night ${nights}`} className="text-h3 font-bold" />
          of {CALIBRATION_NIGHTS}
        </span>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: CALIBRATION_NIGHTS }, (_, index) => (
          <span
            key={index}
            className={`size-2.5 rounded-pill ${index < nights ? 'bg-ac' : 'border border-df'}`}
          />
        ))}
      </div>
    </Card>
  );
}

function EmptyBaseline({ hint }: { hint: string }) {
  return (
    <Card data-region="baseline" className="gap-2 px-4 py-4">
      <Caption>30-day baseline</Caption>
      <EmptyBox className="min-h-[52px]">
        <p className="text-caption text-dim">{hint}</p>
      </EmptyBox>
    </Card>
  );
}

/** The flags a scored night held the score back on: its negative contributors. */
function heldBackFlags(readiness: Readiness): string[] {
  const words: Partial<Record<ContributorName, string>> = {
    hrv: 'HRV low',
    hrv_balance: 'HRV balance low',
    sleeping_hr: 'RHR high',
    skin_temp: 'Temp off',
    resp_rate: 'Breathing high',
  };
  return readiness.contributors.flatMap((row) =>
    (row.effect === 'holdingBack' || row.effect === 'holdingBackALittle') && words[row.name] ? [words[row.name]!] : [],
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

function StrapRead() {
  return (
    <Card className="gap-2 px-4 py-3">
      <Caption>Strap&apos;s read</Caption>
      <div className="flex items-center gap-2 py-1">
        <Gauge aria-hidden className="size-4 text-mut" />
        <span className="flex-1 text-body text-mut">Strap&apos;s read</span>
        <WellPill>Not yet</WellPill>
      </div>
    </Card>
  );
}

/** The hero for a state without a score: the state's word and its pill. */
function WordHero({ day, word, note, chip }: { day: string; word: string; note?: string; chip?: string }) {
  return (
    <Card data-region="score" className="gap-2 px-5 py-4">
      <SectionHead right={<span className="text-caption text-mut">{formatDayShort(day)}</span>}>
        <Caption>Recovery</Caption>
      </SectionHead>
      <div className="flex items-center justify-between gap-2">
        <span className="text-h1 leading-none font-bold tracking-num text-ink">{word}</span>
        {chip ? (
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-well px-3 py-2 text-body font-bold text-ink">
            <span aria-hidden className="size-2 rounded-pill border-2 border-acx" />
            {chip}
          </span>
        ) : null}
      </div>
      {note ? <HandNote className="self-end">{note}</HandNote> : null}
    </Card>
  );
}

export type RecoveryScreenProps = { day: string; onBack: (() => void) | null };

/** Recovery: the score and verdict, contributors, baseline and the held-back flags. */
export function RecoveryScreen({ day, onBack }: RecoveryScreenProps) {
  const dataset = useDemoDataset();
  const record = dayAt(dataset.days, day);
  const readiness: Readiness | undefined = record?.readiness;
  const status = readiness?.status;
  const scored = status === 'scored' && readiness?.score !== null;
  const baselineResult = recoveryBaselineView(dataset, day);
  const baseline = baselineResult.status === 'ok' ? baselineResult.value : null;
  const average = baseline?.average ?? null;
  const push = (id: string) => demoActions.phonePush({ id, params: { day } });

  if (scored && readiness && readiness.score !== null) {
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
          {readiness.contributors.map((row, index) => (
            <ContributorRow
              key={`${row.name}-${index}`}
              row={row}
              last={index === readiness.contributors.length - 1}
            />
          ))}
        </Card>

        <BaselineCard average={average} score={readiness.score} head={average === null ? undefined : `${average} avg`} />

        <StatusCard text={`${baseline?.nightsScored ?? 0} nights scored.`} flags={heldBackFlags(readiness)} />

        <StrapRead />
      </DetailFrame>
    );
  }

  if (status === 'calibrating') {
    const nights = readiness?.baselineNights ?? 0;
    return (
      <DetailFrame day={day} title="Recovery" onBack={onBack}>
        <WordHero day={day} word="Learning" chip="learning you" />
        <CalibrationCard nights={nights} />
        <RawSignals dataset={dataset} day={day} />
        <EmptyBaseline hint="Not enough nights yet." />
        <StatusCard text={`Calibrating · ${nights} of ${CALIBRATION_NIGHTS} nights.`} />
        <StrapRead />
      </DetailFrame>
    );
  }

  if (status === 'no_baseline') {
    return (
      <DetailFrame day={day} title="Recovery" onBack={onBack}>
        <WordHero day={day} word="No baseline" note="no baseline to compare" />
        <RawSignals dataset={dataset} day={day} />
        <EmptyBaseline hint="No HRV nights yet." />
        <StatusCard text="No usable HRV baseline yet." />
        <StrapRead />
      </DetailFrame>
    );
  }

  return (
    <DetailFrame day={day} title="Recovery" onBack={onBack}>
      <Card data-region="score" className="gap-2 px-5 py-4">
        <SectionHead right={<span className="text-caption text-mut">{formatDayShort(day)}</span>}>
          <Caption>Recovery</Caption>
        </SectionHead>
        <span className="text-h1 leading-none font-bold tracking-num text-ink">Nothing stored</span>
        <DashRow />
        <p className="text-sm text-mut">No metrics for this day.</p>
        <button
          type="button"
          onClick={() => demoActions.phonePush({ id: 'strap' })}
          className="mt-1 h-10 w-full rounded-xl bg-ac text-body font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          Sync now
        </button>
      </Card>
      <HandNote className="self-end">nothing to score</HandNote>
    </DetailFrame>
  );
}

