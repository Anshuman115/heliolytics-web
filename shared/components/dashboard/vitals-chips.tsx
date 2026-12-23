'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import { MIN_SPO2_SAMPLES } from '@shared/lib/health/rules';
import type { HealthDay } from '@shared/lib/health/types';
import { Value } from './value';
import { formatDeviation, rounded, sampleWord } from './vitals-data';

type Chip = {
  label: string;
  /** The accessible name: label, value and unit, so the chip reads on its own. */
  spoken: string;
  hint: string;
  value: number | null;
  unit?: string;
  note: string;
};

const HINTS = {
  restingHr: 'The lowest five-minute average heart rate while you slept, from the night before this day.',
  hrv: 'How much the time between heartbeats varies overnight. Higher usually means more recovery.',
  respiration: 'Breathing rate while you slept, breaths per minute.',
  spo2: 'Oxygen saturation from the strap, averaged over the samples it took.',
  stress: 'Average of the stress readings on this day, out of 100.',
  skinTemperature: 'Skin temperature while you slept, with how far it sits from your usual nightly reading.',
} as const;

function chipsFor(day: HealthDay): Chip[] {
  const resting = rounded(day.restingHr);
  const hrv = rounded(day.hrv);
  const respiration = rounded(day.respiration, 1);
  const stress = rounded(day.stress);
  const spo2 = rounded(day.spo2.value);
  const { samples } = day.spo2;
  const temperature = rounded(day.skinTemperature.value, 1);
  const { deviation } = day.skinTemperature;
  const skin =
    temperature === null ? 'No strap data' : deviation === null ? 'No normal recorded' : formatDeviation(deviation);
  const counted = samples === null ? null : sampleWord(samples);

  return [
    {
      label: 'Resting HR',
      spoken: resting === null ? 'Resting heart rate: n/a' : `Resting heart rate: ${resting} bpm`,
      hint: HINTS.restingHr,
      value: resting,
      unit: 'bpm',
      note: resting === null ? 'No strap data' : 'Lowest while asleep',
    },
    {
      label: 'HRV',
      spoken: hrv === null ? 'HRV: n/a' : `HRV: ${hrv} ms`,
      hint: HINTS.hrv,
      value: hrv,
      unit: 'ms',
      note: hrv === null ? 'No strap data' : 'Overnight',
    },
    {
      label: 'Respiration',
      spoken: respiration === null ? 'Respiration: n/a' : `Respiration: ${respiration} br/min`,
      hint: HINTS.respiration,
      value: respiration,
      unit: 'br/min',
      note: respiration === null ? 'No strap data' : 'While asleep',
    },
    {
      label: 'SpO2',
      spoken: `SpO2: ${spo2 === null ? 'n/a' : `${spo2} %`}${counted === null ? '' : `, ${counted}`}`,
      hint: HINTS.spo2,
      value: spo2,
      unit: '%',
      note:
        counted === null
          ? spo2 === null
            ? 'No strap data'
            : 'Average'
          : spo2 === null && samples! < MIN_SPO2_SAMPLES
            ? `${counted}, too few to score`
            : counted,
    },
    {
      label: 'Stress',
      spoken: stress === null ? 'Stress: n/a' : `Stress: ${stress} of 100`,
      hint: HINTS.stress,
      value: stress,
      unit: 'of 100',
      note: stress === null ? 'No strap data' : 'Average for the day',
    },
    {
      label: 'Skin temperature',
      spoken: temperature === null ? 'Skin temperature: n/a' : `Skin temperature: ${temperature} °C, ${skin}`,
      hint: HINTS.skinTemperature,
      value: temperature,
      unit: '°C',
      note: skin,
    },
  ];
}

function ChipCard({ chip }: { chip: Chip }) {
  return (
    <div role="group" aria-label={chip.spoken} className="min-w-0 rounded-card bg-card p-4">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="flex w-full min-w-0 flex-col items-start gap-1.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <span className="text-caption font-medium tracking-caps text-mut uppercase">{chip.label}</span>
            <span className="flex min-w-0 items-baseline gap-1.5 text-num-28 font-bold leading-none tracking-num text-ink">
              <Value value={chip.value} />
              {chip.value !== null && chip.unit && (
                <span className="whitespace-nowrap text-sm font-medium tracking-normal text-mut">{chip.unit}</span>
              )}
            </span>
            <span className="text-sm text-mut">{chip.note}</span>
          </button>
        </TooltipTrigger>
        <TooltipContent>{chip.hint}</TooltipContent>
      </Tooltip>
    </div>
  );
}

/** The selected day's vitals one chip per metric. */
export function VitalsChips({ day }: { day: HealthDay }) {
  const chips = chipsFor(day);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {chips.map((chip) => (
        <ChipCard key={chip.label} chip={chip} />
      ))}
    </div>
  );
}
