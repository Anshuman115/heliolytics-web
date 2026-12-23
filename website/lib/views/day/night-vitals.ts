/**
 * Night vitals: resting heart rate, HRV, SDNN, breathing rate, SpO2 with its
 * sample count, and skin temperature with its deviation, straight from the
 * day's fields. A night the strap did not record has no vitals at all.
 */
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { dayAt, dayIndex, restingHeartRate, strapOff } from '@shared/lib/views/day/helpers';

export type NightVitals = {
  sleepStart: string | null;
  sleepEnd: string | null;
  restingHr: number | null;
  hrv: number | null;
  sdnn: number | null;
  respiration: number | null;
  spo2: { value: number | null; samples: number };
  skinTemperature: { value: number | null; deviation: number | null };
};

export function nightVitalsView(dataset: DemoDataset, day: string): ViewResult<NightVitals> {
  const record = dayAt(dataset, day);
  const index = dayIndex(dataset, day);
  const main = record?.sleep.main ?? null;
  if (!record || index < 0 || strapOff(record) || main === null) {
    return { status: 'no_data' };
  }

  return {
    status: 'ok',
    value: {
      sleepStart: main.start,
      sleepEnd: main.end,
      restingHr: restingHeartRate(record),
      hrv: record.hrv,
      sdnn: record.sdnn,
      respiration: record.respiration,
      spo2: { value: record.spo2.value, samples: record.spo2.samples },
      skinTemperature: {
        value: record.skinTemperature.value,
        deviation: record.skinTemperature.deviation,
      },
    },
  };
}
