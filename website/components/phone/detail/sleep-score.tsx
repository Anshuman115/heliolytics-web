'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { demoActions, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { SLEEP_NEED_MIN, sleepScoreView, type SleepFactorRating, type SleepScoreFactor } from '@/lib/views';
import { formatDayShort, formatDurationPadded } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import {
  AccentPill,
  Caption,
  Card,
  DashedMeter,
  DetailFrame,
  Meter,
  SectionHead,
  WellPill,
} from './common';

const RATING_WORD: Record<SleepFactorRating, string> = {
  helping: 'Helping',
  onTrack: 'On track',
  holdingBackALittle: 'Holding back a little',
  holdingBack: 'Holding back',
};

const RATING_DOTS: Record<SleepFactorRating, number> = {
  helping: 4,
  onTrack: 3,
  holdingBackALittle: 2,
  holdingBack: 1,
};

const BAND_WORD = { good: 'Good', fair: 'Fair', low: 'Low' } as const;

/** The four-dot scale beside a rating: filled dots are the rating, empty ones follow. */
function RatingDots({ filled }: { filled: number }) {
  return (
    <span aria-hidden className="flex items-center gap-1">
      {Array.from({ length: 4 }, (_, index) => (
        <span
          key={index}
          className={`size-[9px] rounded-pill ${index < filled ? 'bg-dg' : 'bg-well'}`}
        />
      ))}
    </span>
  );
}

function factorValue(factor: SleepScoreFactor): string {
  if (factor.key === 'awakeAfterOnset') return `${factor.value}m awake after falling asleep`;
  return `${formatDurationPadded(factor.value)} of ${formatDurationPadded(factor.need ?? SLEEP_NEED_MIN)}`;
}

/** One rated factor: the word, the value line, the dots and the meter with its axis. */
function FactorRow({ factor, last }: { factor: SleepScoreFactor; last: boolean }) {
  const awake = factor.key === 'awakeAfterOnset';
  const max = awake ? 60 : 540;
  const target = awake ? 30 : factor.need;
  return (
    <div className={`flex flex-col gap-2 py-3 ${last ? '' : 'border-b border-line'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-body-lg font-bold text-ink">{factor.label}</span>
        <span
          className={`rounded-pill px-2 py-0.5 text-caption font-bold ${
            factor.rating === 'onTrack' ? 'bg-well text-ink' : 'bg-ac text-onac'
          }`}
        >
          {RATING_WORD[factor.rating]}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-label text-mut">{factorValue(factor)}</span>
        <RatingDots filled={RATING_DOTS[factor.rating]} />
      </div>
      <Meter value={factor.value} max={max} target={target} />
      <div aria-hidden className="flex justify-between text-caption text-dim">
        <span>{awake ? '0m' : '0h'}</span>
        <span>{awake ? '60m' : '9h'}</span>
      </div>
    </div>
  );
}

/** A factor on a night with no score: no rating, no night, a dashed meter. */
function UnratedFactor({ label, last }: { label: string; last: boolean }) {
  return (
    <div className={`flex flex-col gap-2 py-3 ${last ? '' : 'border-b border-line'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-body-lg font-bold text-ink">{label}</span>
        <WellPill>no rating</WellPill>
      </div>
      <span className="text-label text-mut">No night found</span>
      <DashedMeter />
    </div>
  );
}

export type SleepScoreScreenProps = { day: string; onBack: (() => void) | null };

/** Sleep score: the night's score and the two factors the app rates. */
export function SleepScoreScreen({ day, onBack }: SleepScoreScreenProps) {
  const dataset = useDemoDataset();
  const record = dayAt(dataset.days, day);
  const main = record?.sleep.main ?? null;
  const view = sleepScoreView(dataset, day);
  const scored = view.status === 'ok';
  const tone = scored && view.value.band === 'good' ? 'on' : 'off';

  const push = (id: string) => demoActions.phonePush({ id, params: { day } });

  return (
    <DetailFrame day={day} tone={tone} title="Sleep score" onBack={onBack}>
      <div className="flex flex-col gap-1 px-1 pt-1">
        {scored ? (
          <PhoneNumber
            value={String(view.value.score)}
            fontSize={96}
            label={`Sleep score ${view.value.score}, ${BAND_WORD[view.value.band]}`}
            className="text-hero leading-none font-bold tracking-hero text-ink"
          />
        ) : (
          <span className="text-hero leading-none font-bold tracking-hero text-dim">–</span>
        )}
        <span className="flex items-center gap-2">
          {scored ? (
            <AccentPill>{BAND_WORD[view.value.band]}</AccentPill>
          ) : (
            <WellPill>No score</WellPill>
          )}
          <span className="text-body text-mut">{formatDayShort(day)}</span>
        </span>
        {!scored ? <p className="text-body text-ink">Strap wasn&apos;t worn</p> : null}
      </div>

      <Card className="gap-0 px-5 py-2">
        <div className="py-2">
          <SectionHead right={<span className="text-label text-mut">{formatDayShort(day)}</span>}>
            <Caption>What shaped it</Caption>
          </SectionHead>
        </div>
        {scored ? (
          view.value.factors.map((factor, index) => (
            <FactorRow
              key={factor.key}
              factor={factor}
              last={index === view.value.factors.length - 1}
            />
          ))
        ) : (
          <>
            <UnratedFactor label="Time asleep" last={false} />
            <UnratedFactor label="Staying asleep" last />
          </>
        )}
      </Card>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={!main}
          onClick={() => push('sleep-adjust')}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-pill bg-well text-caption font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac disabled:opacity-50"
        >
          <Pencil aria-hidden className="size-3.5" />
          Adjust times
        </button>
        <button
          type="button"
          disabled={!main}
          onClick={() => push('sleep-delete')}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-pill bg-well text-caption font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac disabled:opacity-50"
        >
          <Trash2 aria-hidden className="size-3.5" />
          Delete
        </button>
      </div>
    </DetailFrame>
  );
}
