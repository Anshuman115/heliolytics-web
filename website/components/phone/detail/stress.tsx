'use client';

import { useState } from 'react';
import { Flame, Info, Moon, Waves, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceArea,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts';
import { ChartFrame, frameAxis, frameTooltip } from '@shared/components/charts/chart-frame';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { ChartConfig } from '@shared/components/ui/chart';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { stressZone, type StressZone } from '@shared/lib/demo';
import { demoActions, useDemoDataset } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { energyView, stressView } from '@/lib/views';
import {
  clockAt,
  clockTime,
  formatDayLong,
  formatDayShort,
  formatDurationPadded,
  minuteOf,
} from '@shared/lib/format';
import { PhoneNumber } from '../phone-number';
import { usePhonePortal } from '../phone-portal';
import { Caption, Card, DetailFrame, EmptyBox, HandNote, SectionHead } from './common';

const CHART_CONFIG = { value: { label: 'Stress', color: 'var(--ink)' } } satisfies ChartConfig;

const ZONE_WORD: Record<StressZone, string> = { low: 'Low', medium: 'Medium', high: 'High' };
const ZONE_FILL: Record<StressZone, string> = { low: 'var(--dl)', medium: 'var(--df)', high: 'var(--ink)' };
const ZONE_LEGEND: Record<StressZone, string> = { low: 'bg-dl', medium: 'bg-df', high: 'bg-ink' };

/** The three-segment zone strip with the latest reading's marker. */
function ZoneStrip({ average }: { average: number }) {
  const position = Math.max(0, Math.min(100, average));
  return (
    <div className="flex flex-col gap-1">
      <div className="relative h-5">
        <span className="absolute inset-x-0 top-1 flex h-3 overflow-hidden rounded-pill">
          <span className="h-3 bg-dl" style={{ flexGrow: 40 }} />
          <span className="h-3 bg-df" style={{ flexGrow: 40 }} />
          <span className="h-3 bg-ink" style={{ flexGrow: 20 }} />
        </span>
        <span
          className="absolute top-0 size-4 rounded-pill border-2 border-bg bg-ac"
          style={{ left: `calc(${position}% - 8px)` }}
        />
      </div>
      <div aria-hidden className="relative h-3 text-caption text-dim">
        {['0', '40', '80', '100'].map((label, index) => (
          <span
            key={label}
            className="absolute top-0"
            style={{ left: `${index === 3 ? 100 : index * 40}%`, transform: index === 3 ? 'translateX(-100%)' : 'translateX(-50%)' }}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The stress-scale sheet, opened from the header's info control. */
function ScaleSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const portal = usePhonePortal();
  return (
    <Sheet open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <SheetContent
        side="bottom"
        container={portal}
        showCloseButton={false}
        className="rounded-t-card border-line bg-card px-5 pt-3 pb-5"
      >
        <span aria-hidden className="mx-auto h-1 w-10 rounded-pill bg-dl" />
        <SheetHeader className="gap-1 p-0">
          <span className="flex items-center justify-between">
            <SheetTitle className="text-value font-bold text-ink">Stress scale</SheetTitle>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex size-8 items-center justify-center rounded-pill text-mut outline-none focus-visible:ring-2 focus-visible:ring-ac"
            >
              <X aria-hidden className="size-4" />
            </button>
          </span>
          <SheetDescription className="font-hand text-h2 leading-tight text-acx">Lower is calmer.</SheetDescription>
        </SheetHeader>
        <span aria-hidden className="flex h-4 overflow-hidden rounded-pill">
          <span className="h-4 flex-[40] bg-dl" />
          <span className="h-4 flex-[40] bg-df" />
          <span className="h-4 flex-[20] bg-ink" />
        </span>
        <div className="flex flex-col gap-2">
          {[
            { range: '0-40', zone: 'Low' },
            { range: '40-80', zone: 'Medium' },
            { range: '80-100', zone: 'High' },
          ].map((row) => (
            <div key={row.range} className="flex items-center gap-3">
              <span className="w-16 text-label font-bold text-ink">{row.range}</span>
              <span className="text-label text-mut">{row.zone}</span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-1 h-11 w-full rounded-xl bg-ac text-body font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          Got it
        </button>
      </SheetContent>
    </Sheet>
  );
}

export type StressScreenProps = { day: string; onBack: (() => void) | null };

/** Stress: the latest reading, its zone, the half-hour chart, sleep and whole-day splits. */
export function StressScreen({ day, onBack }: StressScreenProps) {
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const [sheetOpen, setSheetOpen] = useState(false);
  const record = dayAt(dataset.days, day);
  const stress = stressView(dataset, day);
  const energy = energyView(dataset, day);
  const energyLevel = energy.status === 'ok' ? energy.value.now : null;
  const value = stress.status === 'ok' ? stress.value : null;
  const main = record?.sleep.main ?? null;

  const push = (id: string, params?: Record<string, string>) => demoActions.phonePush({ id, params });

  if (value === null) {
    return (
      <DetailFrame
        day={day}
        title="Stress"
        subtitle={`${formatDayLong(day)}${energyLevel === null ? '' : ` · ${energyLevel}%`}`}
        onBack={onBack}
      >
        <Card className="items-center gap-3 px-4 py-8">
          <span aria-hidden className="grid grid-cols-10 gap-1.5">
            {Array.from({ length: 30 }, (_, index) => (
              <span key={index} className="size-[15px] rounded-pill border border-df" />
            ))}
          </span>
          <HandNote className="text-h3">No stress data</HandNote>
          <p className="text-sm text-mut">Nothing recorded on {formatDayShort(day)}.</p>
          <button
            type="button"
            onClick={() => push('strap')}
            className="h-10 w-full rounded-xl bg-ac text-body font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            Sync now
          </button>
        </Card>
      </DetailFrame>
    );
  }

  const known = value.halfHours.filter((slot) => slot.value !== null);
  const latest = known.at(-1) ?? null;
  const zone = latest === null ? null : stressZone(latest.value ?? 0);
  const VerdictIcon = zone === 'high' ? Flame : Waves;
  const average = Math.round(value.average);
  const chartData = value.halfHours.map((slot) => ({
    slot: slot.slot,
    label: clockAt(slot.slot * 30),
    value: slot.value,
  }));
  const lastFilledSlot = latest?.slot ?? null;
  const counted =
    value.minutesCounted < 60
      ? { digits: String(value.minutesCounted), suffix: 'm' }
      : { digits: String(Math.round(value.minutesCounted / 60)), suffix: 'h' };
  const sleepStart = main ? Math.floor(minuteOf(main.start) / 30) : null;
  const sleepEnd = main ? Math.ceil(minuteOf(main.end) / 30) : null;
  const spans = sleepStart === null || sleepEnd === null ? [] : sleepEnd >= sleepStart ? [[sleepStart, sleepEnd]] : [[0, sleepEnd], [sleepStart, 47]];

  return (
    <>
      <DetailFrame
        day={day}
        title="Stress"
        subtitle={`${formatDayLong(day)}${energyLevel === null ? '' : ` · ${energyLevel}%`}`}
        onBack={onBack}
        actions={
          <button
            type="button"
            aria-label="What the stress scale means"
            onClick={() => setSheetOpen(true)}
            className="flex size-8 items-center justify-center rounded-xl bg-card text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <Info aria-hidden className="size-4" />
          </button>
        }
      >
        <Card className="gap-2 px-5 py-3.5">
          <SectionHead
            right={
              <span className="text-caption font-bold tracking-wider text-mut">
                {latest ? `Latest · ${clockAt(latest.slot * 30)}` : 'Latest'}
              </span>
            }
          >
            <Caption>Stress</Caption>
          </SectionHead>
          <div className="flex items-end justify-between gap-2">
            <span className="flex items-baseline gap-1.5">
              {latest === null ? (
                <span className="text-hero leading-none font-bold tracking-hero text-dim">—</span>
              ) : (
                <PhoneNumber
                  value={String(latest.value)}
                  fontSize={96}
                  label={`Latest stress ${latest.value}, ${zone ? ZONE_WORD[zone] : ''}`}
                  className="text-hero leading-none font-bold tracking-hero text-ink"
                />
              )}
            </span>
            {zone ? (
              <span className="inline-flex items-center gap-1 rounded-button bg-ac px-3 py-2 text-num-34 font-bold text-onac">
                <VerdictIcon aria-hidden className="size-5" strokeWidth={2.4} />
                {ZONE_WORD[zone]}
              </span>
            ) : null}
          </div>
          <ZoneStrip average={value.average} />
        </Card>

        <ChartFrame
          title="Today"
          description={main ? `Half-hour readings, sleep from ${clockTime(main.start)} to ${clockTime(main.end)}.` : 'Half-hour readings through the day.'}
          summary={`Stress through ${formatDayLong(day)}: average ${average}, from ${value.halfHours.find((slot) => slot.value !== null)?.value ?? 'no'} to ${Math.max(...known.map((slot) => slot.value ?? 0))}.`}
          config={CHART_CONFIG}
          className="px-4 py-3.5"
          chartClassName="h-28"
        >
          <BarChart accessibilityLayer data={chartData} margin={{ left: 0, right: 6, top: 6 }} barCategoryGap={0}>
            <CartesianGrid vertical={false} />
            {spans.map(([from, to], index) => (
              <ReferenceArea
                key={index}
                x1={clockAt(from * 30)}
                x2={clockAt(to * 30)}
                fill="var(--well)"
                fillOpacity={0.7}
                stroke="none"
              />
            ))}
            <XAxis
              dataKey="label"
              ticks={['00:00', '06:00', '12:00', '18:00', '23:00']}
              tickFormatter={(label: string) => label.slice(0, 2)}
              {...frameAxis}
            />
            <YAxis hide domain={[0, 100]} />
            {frameTooltip({ dateKey: 'label' })}
            <Bar
              dataKey="value"
              name="Stress"
              isAnimationActive={!reduced}
              shape={(props: BarShapeProps) => {
                const entry = props.payload as { slot: number; value: number | null } | undefined;
                if (!entry || entry.value === null || props.width <= 0 || props.height <= 0) return <g />;
                return (
                  <rect
                    x={props.x}
                    y={props.y}
                    width={props.width}
                    height={props.height}
                    rx={1}
                    fill={entry.slot === lastFilledSlot ? 'var(--ac)' : ZONE_FILL[stressZone(entry.value)]}
                  />
                );
              }}
            />
          </BarChart>
        </ChartFrame>

        <Card className="gap-2.5 px-4 py-3.5">
          <SectionHead
            right={
              <button
                type="button"
                onClick={() => push('trends', { metric: 'stress', day })}
                className="text-caption font-bold text-acx outline-none focus-visible:ring-2 focus-visible:ring-ac"
              >
                See trends ›
              </button>
            }
          >
            <span className="flex items-center gap-1.5">
              <Caption>During sleep</Caption>
              <Moon aria-hidden className="size-3.5 text-acx" />
            </span>
          </SectionHead>
          <EmptyBox className="min-h-[34px] py-1.5">
            <p className="text-caption text-dim">No sleep readings</p>
          </EmptyBox>
        </Card>

        <Card className="gap-2.5 px-4 py-3.5">
          <SectionHead
            right={
              <span className="flex items-baseline gap-0.5 text-h3 font-bold tracking-num text-ink">
                <PhoneNumber value={counted.digits} fontSize={22} label={`Whole day ${counted.digits}${counted.suffix}`} className="text-h3 font-bold" />
                <span>{counted.suffix}</span>
              </span>
            }
          >
            <Caption>Whole day</Caption>
          </SectionHead>
          <span aria-hidden className="flex h-2.5 overflow-hidden rounded-pill">
            <span className="h-2.5 bg-dl" style={{ flexGrow: value.zones.low }} />
            <span className="h-2.5 bg-df" style={{ flexGrow: value.zones.medium }} />
            <span className="h-2.5 bg-ink" style={{ flexGrow: value.zones.high }} />
          </span>
          <div className="flex justify-between gap-2">
            {(['low', 'medium', 'high'] as const).map((key) => (
              <span key={key} className="flex items-center gap-1.5 text-caption text-mut">
                <span aria-hidden className={`size-2 rounded-pill ${ZONE_LEGEND[key]}`} />
                {ZONE_WORD[key]} <span className="font-bold text-ink">{formatDurationPadded(value.zones[key])}</span>
              </span>
            ))}
          </div>
          <p className="text-caption text-dim">Includes sleep and activities.</p>
        </Card>
      </DetailFrame>

      <ScaleSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}
