'use client';

import { Moon, Pencil, Trash2 } from 'lucide-react';
import { Hypnogram, stageTimeline } from '@shared/components/charts/hypnogram';
import { healthDay } from '@shared/lib/demo';
import { demoActions, minutesAsleep, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { sleepScoreView } from '@/lib/views';
import { clockTime, compactDuration, formatDayShort } from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import {
  Caption,
  Card,
  DashRow,
  DetailFrame,
  EmptyBox,
  HandNote,
  SectionHead,
  StatTile,
} from './common';

const STAGES = [
  { key: 'deep', label: 'Deep', tone: 'bg-dg' },
  { key: 'rem', label: 'REM', tone: 'bg-df' },
  { key: 'light', label: 'Light', tone: 'bg-dl' },
  { key: 'wake', label: 'Awake', tone: 'bg-ac' },
] as const;

const NAP_TONES = ['bg-dl', 'bg-dg', 'bg-df', 'bg-ac'];

const LINKS: { label: string; id: string }[] = [
  { label: 'Vitals', id: 'health-night-vitals' },
  { label: 'Breathing', id: 'health-breathing' },
  { label: 'Regularity', id: 'health-regularity' },
  { label: 'Plan', id: 'sleep-plan' },
  { label: 'What shaped it', id: 'sleep-score' },
  { label: 'Morning', id: 'sleep-morning' },
];

export type NightScreenProps = { day: string; onBack: (() => void) | null };

/** The Night screen: the score, the stage timeline and stages, signals, nap list and links. */
export function NightScreen({ day, onBack }: NightScreenProps) {
  const dataset = useDemoDataset();
  const record = dayAt(dataset.days, day);
  const main = record?.sleep.main ?? null;
  const naps = record?.sleep.naps ?? [];
  const score = sleepScoreView(dataset, day);
  const asleep = record ? minutesAsleep(record) : null;
  const session = record ? healthDay(record).sleep.main : null;
  const timeline = session ? stageTimeline(session) : null;

  const push = (id: string, params?: Record<string, string>) => demoActions.phonePush({ id, params });

  return (
    <DetailFrame
      day={day}
      title="Night"
      onBack={onBack}
      actions={
        <>
          <button
            type="button"
            aria-label="Adjust sleep times"
            data-region="sleep-times"
            onClick={() => push('sleep-adjust', { day })}
            className="flex size-8 items-center justify-center rounded-xl bg-card text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <Pencil aria-hidden className="size-4" />
          </button>
          {main ? (
            <button
              type="button"
              aria-label="Delete this sleep"
              onClick={() => push('sleep-delete', { day })}
              className="flex size-8 items-center justify-center rounded-xl bg-card text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
            >
              <Trash2 aria-hidden className="size-4" />
            </button>
          ) : null}
        </>
      }
    >
      <Card className="gap-2 px-5 py-4">
        <div className="flex h-[19px] items-center gap-4">
          <span className="w-10 shrink-0">
            <Caption>Sleep</Caption>
          </span>
          <span className="ml-auto text-sm text-mut">{formatDayShort(day)}</span>
        </div>

        {main ? (
          <div className="flex items-end justify-between gap-3">
            {score.status === 'ok' ? (
              <PhoneNumber
                value={String(score.value.score)}
                fontSize={96}
                label={`Sleep score ${score.value.score}`}
                className="text-hero leading-none font-bold tracking-hero text-ink"
              />
            ) : (
              <span className="text-hero leading-none font-bold tracking-hero text-dim">—</span>
            )}
            <span className="flex flex-col items-end gap-1 pb-1">
              <Caption>Slept</Caption>
              <span className="text-num-28 leading-none font-bold tracking-num text-ink">
                {asleep === null ? '—' : compactDuration(asleep)}
              </span>
              <span className="text-sm text-mut">{main.efficiency}% efficient</span>
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-2 py-1">
            <span className="text-h1 leading-none font-bold tracking-num text-ink">Not worn</span>
            <DashRow />
            <p className="text-sm text-mut">No sleep recorded this night.</p>
            <HandNote className="self-end">strap stayed on the desk</HandNote>
          </div>
        )}
      </Card>

      <Card data-region="stage-timeline" className="gap-2 px-4 py-4">
        <SectionHead right={main ? <span className="text-caption text-mut">{clockTime(main.start)}</span> : undefined}>
          <Caption>Sleep cycle</Caption>
        </SectionHead>
        {session && timeline ? (
          <>
            <Hypnogram session={session} compact />
            <div aria-hidden className="flex justify-between text-caption tabular-nums text-mut">
              {timeline.clocks.map((clock, index) => (
                <span key={`${clock}-${index}`}>{clock}</span>
              ))}
            </div>
            {timeline.cutAt ? (
              <p className="text-caption text-acx">Timeline ends {timeline.cutAt}</p>
            ) : null}
          </>
        ) : (
          <EmptyBox className="min-h-[96px]">
            <Moon aria-hidden className="size-4 text-dim" />
            <p className="text-caption text-dim">No stage timeline</p>
          </EmptyBox>
        )}
      </Card>

      <Card className="gap-2.5 px-4 py-3">
        <Caption>Stages</Caption>
        {STAGES.map((stage) => {
          const minutes = main ? main.stages[stage.key] : null;
          const share = main && main.timeInBed > 0 && minutes !== null ? (minutes / main.timeInBed) * 100 : 0;
          return (
            <div key={stage.key} className="flex items-center gap-2">
              <span className="w-11 shrink-0 text-caption text-mut">{stage.label}</span>
              <span className="h-2.5 min-w-0 flex-1 rounded-pill bg-well">
                <span
                  className={`block h-2.5 rounded-pill ${stage.tone}`}
                  style={{ width: `${share}%` }}
                />
              </span>
              <span className="w-14 shrink-0 text-right text-label font-bold text-ink">
                {minutes === null ? '—' : compactDuration(minutes)}
              </span>
            </div>
          );
        })}
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <StatTile label="In bed" value={main ? compactDuration(main.timeInBed) : '—'} tone={main ? 'well' : 'missing'} />
        <StatTile label="Wakes" value="—" tone="missing" />
        <StatTile
          label="Naps"
          value={naps.length === 0 ? 'None' : String(naps.length)}
          tone={naps.length === 0 && !main ? 'missing' : 'well'}
          numeric={naps.length > 0}
        />
      </div>

      <Card className="gap-2.5 px-4 py-3">
        <SectionHead right={<span className="text-caption text-mut">During sleep</span>}>
          <Caption>Sleep stress</Caption>
        </SectionHead>
        <EmptyBox className="min-h-[34px] py-1.5">
          <p className="text-caption text-dim">No sleep readings</p>
        </EmptyBox>
      </Card>

      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          {LINKS.slice(0, 4).map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => push(link.id, { day })}
              className="h-7 flex-1 rounded-pill bg-well text-caption font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
            >
              {link.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {LINKS.slice(4).map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => push(link.id, { day })}
              className="h-7 flex-1 rounded-pill bg-well text-caption font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
            >
              {link.label}
            </button>
          ))}
        </div>
      </div>

      {naps.length > 0 ? (
        <Card data-region="naps" className="gap-2 px-4 py-3.5">
          <SectionHead right={<span className="text-caption text-mut">{naps.length}</span>}>
            <Caption>Naps</Caption>
          </SectionHead>
          {naps.map((nap, index) => {
            return (
              <div key={`${nap.start}-${index}`} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-label font-bold text-ink">{clockTime(nap.start)}</span>
                  <span className="text-caption font-semibold text-mut">{compactDuration(nap.timeInBed)}</span>
                </div>
                <span aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-pill">
                  {(['light', 'deep', 'rem', 'wake'] as const).map((key, part) => (
                    <span
                      key={key}
                      className={`h-2.5 ${NAP_TONES[part]}`}
                      style={{ flexGrow: Math.max(1, nap.stages[key]) }}
                    />
                  ))}
                </span>
              </div>
            );
          })}
        </Card>
      ) : null}

    </DetailFrame>
  );
}
