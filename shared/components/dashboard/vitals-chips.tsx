'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import { MIN_SPO2_SAMPLES, type DemoDay } from '@shared/lib/demo';
import type { NightVitals } from '@shared/lib/views/day/night-vitals';
import { Value } from './value';
import { formatDeviation, sampleWord } from './vitals-data';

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
  restingHr: 'The lowest heart rate recorded while you slept, five-minute samples from the night before this day.',
  hrv: 'How much the time between heartbeats varies overnight. Higher usually means more recovery.',
  respiration: 'Breathing rate while you slept, breaths per minute.',
  spo2: 'Oxygen saturation from the strap. Below three samples the overnight value stays unscored.',
  stress: 'Average stress across the waking day, out of 100.',
  skinTemperature: 'Skin temperature while you slept, with how far it sits from your usual nightly reading.',
} as const;

function chipsFor(day: DemoDay, vitals: NightVitals | null): Chip[] {
  const resting = vitals?.restingHr ?? null;
  const hrv = vitals?.hrv ?? null;
  const respiration = vitals?.respiration ?? null;
  const spo2 = vitals?.spo2 ?? { value: null, samples: 0 };
  const skinTemperature = vitals?.skinTemperature ?? { value: null, deviation: null };
  const skin =
    skinTemperature.value === null
      ? 'No strap data'
      : skinTemperature.deviation === null
        ? 'No normal recorded'
        : formatDeviation(skinTemperature.deviation);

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
      spoken: `SpO2: ${spo2.value === null ? 'n/a' : `${spo2.value} %`}, ${sampleWord(spo2.samples)}`,
      hint: HINTS.spo2,
      value: spo2.value,
      unit: '%',
      note:
        spo2.value === null && spo2.samples < MIN_SPO2_SAMPLES
          ? `${sampleWord(spo2.samples)}, too few to score`
          : sampleWord(spo2.samples),
    },
    {
      label: 'Stress',
      spoken: day.stress === null ? 'Stress: n/a' : `Stress: ${day.stress.average} of 100`,
      hint: HINTS.stress,
      value: day.stress?.average ?? null,
      unit: 'of 100',
      note: day.stress === null ? 'No strap data' : 'Across the waking day',
    },
    {
      label: 'Skin temperature',
      spoken:
        skinTemperature.value === null
          ? 'Skin temperature: n/a'
          : `Skin temperature: ${skinTemperature.value} °C, ${skin}`,
      hint: HINTS.skinTemperature,
      value: skinTemperature.value,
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

/** The selected day's vitals from the shared night-vitals view, one chip per metric. */
export function VitalsChips({ day, vitals }: { day: DemoDay; vitals: NightVitals | null }) {
  const chips = chipsFor(day, vitals);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {chips.map((chip) => (
        <ChipCard key={chip.label} chip={chip} />
      ))}
    </div>
  );
}
