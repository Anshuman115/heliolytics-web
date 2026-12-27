import { describe, expect, it } from 'vitest';
import {
  addDays,
  anchorFromDate,
  buildDemo,
  DEMO_SEED,
  readinessBandFor,
  verdictFor,
} from './index';
import type { DemoDataset, ReadinessBand, ReadinessVerdict } from './index';
import { CONTRIBUTOR_NAMES, STRAP_PARTS, type ContributorName } from '../health/types';
import { formatDurationPadded } from '../format';

const ANCHOR = '2026-12-20';
const { pre, post } = buildDemo({ seed: DEMO_SEED, anchor: ANCHOR });

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

function clockMinutes(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
}
const IST_STAMP = /^\d{4}-\d{2}-\d{2}(T.+)$/;

/** Keep clock times and values, replace calendar dates, for anchor-shift tests. */
function withoutDates(value: unknown): unknown {
  if (typeof value === 'string') {
    const stamp = IST_STAMP.exec(value);
    if (stamp) return `T${stamp[1]}`;
    if (DAY_KEY.test(value)) return '<day>';
    return value;
  }
  if (Array.isArray(value)) return value.map(withoutDates);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, withoutDates(entry)]),
    );
  }
  return value;
}

function bandsOf(dataset: DemoDataset): Set<ReadinessBand> {
  return new Set(
    dataset.days.flatMap((day) => (day.readiness.band ? [day.readiness.band] : [])),
  );
}

function verdictsOf(dataset: DemoDataset): Set<ReadinessVerdict> {
  return new Set(
    dataset.days.flatMap((day) => (day.readiness.verdict ? [day.readiness.verdict] : [])),
  );
}

describe('anchor date', () => {
  it('converts an instant to the IST calendar date', () => {
    expect(anchorFromDate(new Date('2026-12-19T18:29:00.000Z'))).toBe('2026-12-19');
    expect(anchorFromDate(new Date('2026-12-19T18:30:00.000Z'))).toBe('2026-12-20');
    expect(anchorFromDate(new Date('2026-12-19T20:00:00.000Z'))).toBe('2026-12-20');
  });
});

describe('determinism', () => {
  it('produces deep-equal datasets for the same seed and anchor', () => {
    expect(buildDemo({ seed: DEMO_SEED, anchor: ANCHOR })).toEqual({ pre, post });
  });

  it('shifts only dates when the anchor changes', () => {
    const shifted = buildDemo({ seed: DEMO_SEED, anchor: addDays(ANCHOR, 31) });

    expect(withoutDates(shifted.pre)).toEqual(withoutDates(pre));
    expect(withoutDates(shifted.post)).toEqual(withoutDates(post));
    for (let index = 0; index < post.days.length; index += 1) {
      expect(shifted.post.days[index]?.date).toBe(addDays(post.days[index]?.date ?? '', 31));
    }
    expect(shifted.post.days.at(-1)?.date).toBe(addDays(ANCHOR, 31));
    expect(shifted.pre.coverage.dataThrough).toBe(addDays(pre.coverage.dataThrough, 31));
    expect(shifted.post.coverage.dataThrough).toBe(addDays(post.coverage.dataThrough, 31));
  });
});

describe('dataset shape', () => {
  it('spans 365 consecutive days ending on the anchor', () => {
    expect(post.days).toHaveLength(365);
    expect(post.days[0]?.date).toBe(addDays(ANCHOR, -364));
    expect(post.days.at(-1)?.date).toBe(ANCHOR);
    expect(new Set(post.days.map((day) => day.date)).size).toBe(365);
    for (let index = 1; index < post.days.length; index += 1) {
      expect(post.days[index]?.date).toBe(addDays(post.days[index - 1]?.date ?? '', 1));
    }
  });

  it('scores the first night, and counts the scored ones of the 30 days before', () => {
    for (const dataset of [pre, post]) {
      expect(dataset.days[0]?.readiness).toMatchObject({ status: 'scored', nightsScored: 0 });
      expect(dataset.days[14]?.readiness.nightsScored).toBe(14);
      expect(Math.max(...dataset.days.map((day) => day.readiness.nightsScored))).toBe(30);
    }
  });

  it('has multi-day strap-off gaps', () => {
    const indexes = post.days.flatMap((day, index) =>
      day.readiness.status === 'no_data' ? [index] : [],
    );
    expect(indexes.length).toBeGreaterThanOrEqual(6);

    const runs: number[][] = [];
    for (const index of indexes) {
      const run = runs.at(-1);
      if (run && run.at(-1) === index - 1) run.push(index);
      else runs.push([index]);
    }
    expect(runs.length).toBeGreaterThanOrEqual(3);
    for (const run of runs) expect(run.length).toBeGreaterThanOrEqual(2);
  });

  it('contains naps, exactly one truncated night, several sports and both movement kinds', () => {
    expect(post.days.some((day) => day.sleep.naps.length > 0)).toBe(true);
    expect(post.days.reduce((sum, day) => sum + day.sleep.naps.length, 0)).toBeGreaterThan(0);

    const truncated = post.days.filter((day) => day.sleep.main?.truncated === true);
    expect(truncated).toHaveLength(1);

    const sports = new Set(post.days.flatMap((day) => day.workouts.map((workout) => workout.sport)));
    expect(sports.size).toBeGreaterThanOrEqual(5);

    const movement = new Set(post.days.flatMap((day) => day.movement.map((item) => item.kind)));
    expect(movement).toEqual(new Set(['Walk', 'Run']));
  });

  it('covers every band and verdict in both states', () => {
    expect(bandsOf(pre)).toEqual(new Set(['good', 'fair', 'low']));
    expect(bandsOf(post)).toEqual(new Set(['good', 'fair', 'low']));
    expect(verdictsOf(pre)).toEqual(new Set(['Push', 'Train', 'Easy', 'Rest']));
    expect(verdictsOf(post)).toEqual(new Set(['Push', 'Train', 'Easy', 'Rest']));
  });
});

describe('per-day invariants', () => {
  it('reports only time asleep in the recovery note, excluding awake minutes', () => {
    const day = post.days.find((entry) => entry.readiness.status === 'scored' && entry.sleep.main?.stages.wake)!;
    const { deep, light, rem } = day.sleep.main!.stages;
    expect(day.readiness.dailyRead).toContain(`${formatDurationPadded(deep + light + rem)} asleep`);
  });

  it('holds for every day in both states', () => {
    for (const dataset of [pre, post]) {
      for (const day of dataset.days) {
        const readiness = day.readiness;
        expect(readiness.dailyRead.length).toBeGreaterThan(0);
        if (readiness.status === 'scored') {
          const score = readiness.score;
          expect(score).not.toBeNull();
          if (score === null) continue;
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).toBeLessThanOrEqual(100);
          expect(readiness.band).toBe(readinessBandFor(score));
          expect(readiness.verdict).toBe(verdictFor(score));
          expect(readiness.contributors.map((entry) => entry.name)).toEqual(CONTRIBUTOR_NAMES);
          for (const contributor of readiness.contributors) expect(contributor.value).not.toBeNaN();

          const strap = readiness.strap!;
          const parts = STRAP_PARTS.map((part) => strap.parts[part]!);
          for (const part of parts) expect(Number.isInteger(part) && part >= 1 && part <= 100).toBe(true);
          expect(score).toBeGreaterThanOrEqual(Math.min(...parts));
          expect(score).toBeLessThanOrEqual(Math.max(...parts));
          expect(strap.holdingBack).toEqual(STRAP_PARTS.filter((part) => strap.parts[part]! < 60));
          expect(strap.sleepHrv).toBe(day.hrv);
        } else {
          expect(readiness.strap).toBeNull();
          expect(readiness.score).toBeNull();
          expect(readiness.band).toBeNull();
          expect(readiness.verdict).toBeNull();
          expect(readiness.contributors).toEqual([]);
        }

        for (const session of [day.sleep.main, ...day.sleep.naps]) {
          if (!session) continue;
          const { deep, light, rem, wake } = session.stages;
          expect(deep).toBeGreaterThanOrEqual(0);
          expect(light).toBeGreaterThan(0);
          expect(rem).toBeGreaterThanOrEqual(0);
          expect(wake).toBeGreaterThanOrEqual(0);
          expect(deep + light + rem + wake).toBe(session.timeInBed);
          expect(session.efficiency).toBe(
            Math.round((100 * (deep + light + rem)) / (deep + light + rem + wake)),
          );
          expect((Date.parse(session.end) - Date.parse(session.start)) / 60_000).toBe(
            session.timeInBed,
          );
        }

        if (day.steps === null) {
          expect(readiness.status).toBe('no_data');
          expect(day.stress).toBeNull();
          expect(day.pai).toBeNull();
          expect(day.trimp).toBeNull();
          expect(day.workoutCalories).toBeNull();
          expect(day.sleep.main).toBeNull();
          expect(day.heartRate).toBeNull();
          expect(day.hrv).toBeNull();
          expect(day.sdnn).toBeNull();
          expect(day.skinTemperatureSeries).toBeNull();
          expect(day.respiration).toBeNull();
          expect(day.spo2).toEqual({ value: null, samples: 0 });
          expect(day.skinTemperature).toEqual({ value: null, deviation: null });
          expect(day.workouts).toEqual([]);
          expect(day.movement).toEqual([]);
        } else {
          expect(day.workoutCalories).toBe(
            day.workouts.reduce((sum, workout) => sum + workout.calories, 0),
          );
          expect(day.pai).not.toBeNull();
          expect(day.trimp).not.toBeNull();
          for (const workout of day.workouts) {
            expect(workout.durationMin).toBeGreaterThan(0);
            expect(workout.calories).toBeGreaterThan(0);
            expect(workout.steps).toBeGreaterThanOrEqual(0);
            expect(workout.hr.min).toBeLessThan(workout.hr.avg);
            expect(workout.hr.avg).toBeLessThan(workout.hr.max);

            // The day's line carries the workout, so the zone split agrees with its stats.
            if (day.heartRate === null) continue;
            const heartRate = day.heartRate;
            const start = clockMinutes(workout.start);
            const inside = heartRate.offsets.flatMap((offset, index) => {
              const value = heartRate.values[index];
              return value === undefined || offset < start || offset >= start + workout.durationMin ? [] : [value];
            });
            expect(inside.length).toBeGreaterThan(0);
            for (const value of inside) {
              expect(value).toBeGreaterThanOrEqual(workout.hr.min);
              expect(value).toBeLessThanOrEqual(workout.hr.max);
            }
            expect(Math.max(...inside)).toBeGreaterThanOrEqual(workout.hr.avg);
          }
          for (const item of day.movement) {
            expect(item.durationMin).toBeGreaterThan(0);
            expect(item.steps).toBeGreaterThan(0);
            expect(item.calories).toBeGreaterThan(0);
            expect(item.hr.min).toBeLessThan(item.hr.avg);
            expect(item.hr.avg).toBeLessThan(item.hr.max);
          }
        }

        if (day.spo2.samples < 3) {
          expect(day.spo2.value).toBeNull();
        } else {
          expect(day.spo2.value).not.toBeNull();
          expect(day.spo2.value ?? 0).toBeGreaterThanOrEqual(94);
          expect(day.spo2.value ?? 0).toBeLessThanOrEqual(99);
        }

        if (day.stress) {
          const zones = day.stress.zones;
          expect(zones.low + zones.medium + zones.high).toBe(960);
          expect(zones.low).toBeGreaterThanOrEqual(0);
          expect(zones.medium).toBeGreaterThanOrEqual(0);
          expect(zones.high).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('keeps known zeros as zero and missing readings as null', () => {
    expect(post.days.some((day) => day.workouts.length === 0 && day.workoutCalories === 0)).toBe(
      true,
    );
    expect(post.days.some((day) => day.pai === 0)).toBe(true);
    expect(post.days.some((day) => day.workouts.some((workout) => workout.steps === 0))).toBe(
      true,
    );
    expect(
      post.days.some(
        (day) => day.spo2.samples > 0 && day.spo2.samples < 3 && day.spo2.value === null,
      ),
    ).toBe(true);
    expect(post.days.some((day) => day.steps === null)).toBe(true);
  });

  it('keeps TRIMP, PAI and workout calories separate', () => {
    const active = post.days.filter((day) => day.workouts.length > 0);
    expect(active.length).toBeGreaterThan(0);
    for (const day of active) {
      expect(day.workoutCalories).toBe(
        day.workouts.reduce((sum, workout) => sum + workout.calories, 0),
      );
    }
    expect(post.days.some((day) => day.trimp !== day.workoutCalories)).toBe(true);
    expect(post.days.some((day) => day.pai !== day.trimp)).toBe(true);
  });
});

describe('contributors', () => {
  const scored = post.days.filter((day) => day.readiness.status === 'scored');
  const of = (day: (typeof post.days)[number], name: ContributorName) =>
    day.readiness.contributors.find((entry) => entry.name === name)!;

  it('judge each difference from usual by the backend thresholds', () => {
    for (const day of scored) {
      for (const entry of day.readiness.contributors) {
        if (entry.name === 'sleep' || entry.name === 'load') expect(entry.effect).toBeNull();
        else if (entry.effect === 'helping') {
          const better = entry.name === 'sleeping_hr' || entry.name === 'resp_rate' ? -entry.delta! : entry.delta!;
          expect(better).toBeGreaterThan(0);
          expect(entry.name).not.toBe('skin_temp');
        }
      }
    }
  });

  it('show the same numbers as the rest of the day', () => {
    for (const day of scored.slice(1)) {
      expect(of(day, 'hrv').value).toBe(day.hrv);
      expect(of(day, 'resp_rate').value).toBe(day.respiration);
      expect(of(day, 'skin_temp').value).toBe(day.skinTemperature.value);
      expect(of(day, 'skin_temp').delta).toBe(day.skinTemperature.deviation);
      const before = post.days[post.days.indexOf(day) - 1]!;
      expect(of(day, 'load').value).toBe(before.trimp);
    }
  });

  it('move the usual value slowly from day to day', () => {
    for (const name of ['hrv', 'sleeping_hr', 'resp_rate', 'skin_temp'] as const) {
      const usual = scored.map((day) => of(day, name).value! - of(day, name).delta!);
      for (let index = 1; index < usual.length; index += 1) {
        expect(Math.abs(usual[index]! - usual[index - 1]!)).toBeLessThanOrEqual(1.5);
      }
    }
  });
});

describe('pre-sync and post-sync states', () => {
  it('pre-sync waits for the anchor night and reports an earlier ingest', () => {
    const anchor = pre.days.at(-1);
    expect(anchor?.date).toBe(ANCHOR);
    expect(anchor?.readiness.status).toBe('pending');
    expect(anchor?.readiness.score).toBeNull();
    expect(anchor?.readiness.contributors).toEqual([]);
    expect(anchor?.sleep.main).toBeNull();
    expect(anchor?.heartRate).toBeNull();
    expect(anchor?.hrv).toBeNull();
    expect(anchor?.sdnn).toBeNull();
    expect(anchor?.skinTemperatureSeries).toBeNull();
    expect(anchor?.respiration).toBeNull();
    expect(anchor?.spo2).toEqual({ value: null, samples: 0 });
    expect(anchor?.skinTemperature).toEqual({ value: null, deviation: null });

    expect(pre.coverage.lastIngest).toBe(`${addDays(ANCHOR, -1)}T22:30:00+05:30`);
    expect(pre.coverage.dataThrough).toBe(addDays(ANCHOR, -1));
    expect(pre.coverage.lastIngest.endsWith('+05:30')).toBe(true);
  });

  it('post-sync adds the anchor records and updates coverage', () => {
    const anchor = post.days.at(-1);
    expect(anchor?.readiness.status).toBe('scored');
    expect(anchor?.readiness.score).not.toBeNull();
    expect(anchor?.sleep.main).not.toBeNull();
    expect(anchor?.heartRate).not.toBeNull();
    expect(anchor?.hrv).not.toBeNull();
    expect(anchor?.sdnn).not.toBeNull();
    expect(anchor?.skinTemperatureSeries).not.toBeNull();
    expect(anchor?.respiration).not.toBeNull();
    expect(anchor?.spo2.value).not.toBeNull();
    expect(anchor?.skinTemperature.value).not.toBeNull();

    expect(post.coverage.lastIngest).toBe(`${ANCHOR}T07:30:00+05:30`);
    expect(post.coverage.dataThrough).toBe(ANCHOR);
    expect(Date.parse(post.coverage.lastIngest) - Date.parse(pre.coverage.lastIngest)).toBe(
      9 * 60 * 60 * 1000,
    );
  });

  it('differs only in the anchor records and coverage', () => {
    expect(pre.anchor).toBe(post.anchor);
    expect(pre.days.slice(0, -1)).toEqual(post.days.slice(0, -1));

    const preAnchor = pre.days.at(-1);
    const postAnchor = post.days.at(-1);
    expect(preAnchor).toBeDefined();
    expect(postAnchor).toBeDefined();
    if (!preAnchor || !postAnchor) return;

    expect(preAnchor.steps).toBe(postAnchor.steps);
    expect(preAnchor.stress).toEqual(postAnchor.stress);
    expect(preAnchor.pai).toBe(postAnchor.pai);
    expect(preAnchor.trimp).toBe(postAnchor.trimp);
    expect(preAnchor.workoutCalories).toBe(postAnchor.workoutCalories);
    expect(preAnchor.workouts).toEqual(postAnchor.workouts);
    expect(preAnchor.movement).toEqual(postAnchor.movement);
    expect(preAnchor.readiness).not.toEqual(postAnchor.readiness);
    expect(preAnchor.sleep).not.toEqual(postAnchor.sleep);
    expect(preAnchor.heartRate).toBeNull();
    expect(postAnchor.heartRate).not.toBeNull();
    expect(preAnchor.hrv).toBeNull();
    expect(postAnchor.hrv).not.toBeNull();
    expect(preAnchor.sdnn).toBeNull();
    expect(postAnchor.sdnn).not.toBeNull();
    expect(preAnchor.skinTemperatureSeries).toBeNull();
    expect(postAnchor.skinTemperatureSeries).not.toBeNull();
    expect(pre.coverage).not.toEqual(post.coverage);
  });
});
