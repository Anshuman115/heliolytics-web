import { describe, expect, it } from 'vitest';
import { activity, component, day, night, scoring, session, strapRead } from '@/e2e/fake-data';
import { historyBlocks } from './blocks';
import { duringSleep, healthDay, healthDays, latestDay, samplesOf, type DailyRow, type Night, type ServerActivity } from './health';

// The builders write the server's JSON; this is the step from it to the typed rows, as parsing does.
const row = (...args: Parameters<typeof day>) => day(...args) as unknown as DailyRow;
const slept = (...args: Parameters<typeof night>) => night(...args) as unknown as Night;
const did = (...args: Parameters<typeof activity>) => activity(...args) as unknown as ServerActivity;

const nap = session('2026-12-22T07:30:00Z', '2026-12-22T08:10:00Z', { total: 35, deep: 0, rem: 0, light: 35, wake: 5 });
const main = session('2026-12-21T17:30:00Z', '2026-12-22T01:00:00Z', { total: 432, deep: 90, rem: 102, light: 240, wake: 18 }, [
  ['2026-12-21T17:30:00Z', '2026-12-21T18:00:00Z', 4],
  ['2026-12-21T18:00:00Z', '2026-12-21T18:30:00Z', 5],
  ['2026-12-21T18:30:00Z', '2026-12-21T19:00:00Z', 7],
  ['2026-12-21T19:00:00Z', '2026-12-21T19:30:00Z', 8],
]);

describe('healthDay', () => {
  it('keeps zeros as zeros and nulls as missing', () => {
    const converted = healthDay('2026-12-21', row('2026-12-21', { steps: 0, trainingLoad: 0 }), undefined, []);
    expect(converted).toMatchObject({
      recorded: true,
      steps: 0,
      trainingLoad: 0,
      stress: null,
      pai: null,
      spo2: { value: null, samples: 0 },
      readiness: { status: 'no_data', score: null, nightsScored: 0, strap: null, contributors: [] },
    });
  });

  it('has nothing for a day without a row', () => {
    expect(healthDay('2026-12-20', undefined, undefined, [])).toMatchObject({
      recorded: false,
      steps: null,
      spo2: { value: null, samples: null },
      sleep: { main: null, naps: [] },
      heartRate: null,
      skinTemperatureSamples: null,
    });
  });

  it('passes effects on and drops a component the cards do not know', () => {
    const components = [
      component('hrv', { value: 52, delta: -3, effect: 'holdingBack' }),
      component('something_new', { value: 1 }),
      component('load'),
    ];
    const sent = row('2026-12-22', { readinessStatus: 'scored', readinessComponents: scoring('scored', 41, components) });
    const { readiness } = healthDay('2026-12-22', sent, undefined, []);
    expect(readiness.contributors).toEqual([
      { name: 'hrv', value: 52, delta: -3, effect: 'holdingBack' },
      { name: 'load', value: null, delta: null, effect: null },
    ]);
  });

  it("reads the strap's own parts and what holds the day back", () => {
    const strapReadiness = strapRead({ hrv: 62, skinTemp: 9, restingHr: 44, breathing: null }, ['skinTemp', 'restingHr', 'something_new']);
    const sent = row('2026-12-08', { readinessStatus: 'scored', readiness: 31, strapReadiness, recoveryBaseline: { average: 78, nightsScored: 28 } });
    expect(healthDay('2026-12-08', sent, undefined, []).readiness).toMatchObject({
      status: 'scored',
      score: 31,
      nightsScored: 28,
      strap: {
        parts: { hrv: 62, skinTemp: 9, restingHr: 44, breathing: null },
        holdingBack: ['skinTemp', 'restingHr'],
        sleepHrv: 54,
        sleepRhr: 65,
      },
    });
  });

  it('works with an older server: no strap parts, and its other states are no score', () => {
    const older = strapRead({ hrv: 80, skinTemp: 80, restingHr: 80, breathing: 80 });
    delete older.holdingBack;
    expect(healthDay('2026-12-22', row('2026-12-22', { strapReadiness: older }), undefined, []).readiness.strap?.holdingBack).toEqual([]);
    for (const readinessStatus of ['scored', 'calibrating', 'no_baseline', null]) {
      const sent = row('2026-12-22', { readinessStatus, readiness: 70 });
      delete (sent as Partial<DailyRow>).strapReadiness;
      expect(healthDay('2026-12-22', sent, undefined, []).readiness).toMatchObject({ status: 'no_data', score: null, band: null, verdict: null, strap: null });
    }
  });

  it('shows a measured contributor as the same whole number as the day', () => {
    const parts = [component('hrv', { value: 39.48 }), component('hrv_balance', { value: 3.8024 })];
    const sent = row('2026-12-22', { hrvRmssd: 39.5, readinessComponents: scoring('scored', 41, parts) });
    const { hrv, readiness } = healthDay('2026-12-22', sent, undefined, []);
    expect(readiness.contributors.map(({ value }) => value)).toEqual([hrv, 3.8024]);
  });

  it('takes time in bed and efficiency from the row for the night, and counts a nap itself', () => {
    const sent = row('2026-12-22', { timeInBedMins: 455, sleepEfficiencyPct: 95 });
    const { sleep } = healthDay('2026-12-22', sent, slept('2026-12-22', main, [nap]), []);
    expect(sleep.main).toMatchObject({
      start: Date.UTC(2026, 11, 21, 17, 30),
      end: Date.UTC(2026, 11, 22, 1),
      asleep: 432,
      timeInBed: 455,
      efficiency: 95,
    });
    expect(sleep.main!.stages.map((span) => span.stage)).toEqual(['light', 'deep', 'awake', 'rem']);
    expect(sleep.naps[0]).toMatchObject({ asleep: 35, timeInBed: 40, efficiency: null });
  });

  it('leaves time in bed and efficiency missing without a row', () => {
    const { sleep } = healthDay('2026-12-22', undefined, slept('2026-12-22', main), []);
    expect(sleep.main).toMatchObject({ timeInBed: null, efficiency: null });
  });

  it('splits workouts from movement, keeps a manual one empty and names it', () => {
    const converted = healthDay('2026-12-22', undefined, undefined, [
      did('2026-12-22', '2026-12-22T02:00:00Z', 1800, ''),
      did('2026-12-22', '2026-12-22T05:00:00Z', 600, 'walk', { kind: 'auto', steps: 0 }),
    ]);
    expect(converted.workouts).toEqual([
      {
        id: 'workout-2026-12-22T02:00:00Z',
        title: 'Workout',
        start: Date.UTC(2026, 11, 22, 2),
        end: Date.UTC(2026, 11, 22, 2, 30),
        minutes: 30,
        calories: null,
        steps: null,
        heartRate: { min: null, average: null, max: null },
      },
    ]);
    expect(converted.movement).toMatchObject([{ title: 'Walk', minutes: 10, steps: 0 }]);
  });
});

describe('latestDay', () => {
  it('is the IST day the data reaches, also just after midnight', () => {
    expect(latestDay('2026-12-21T19:00:00Z', new Date('2026-12-23T06:00:00Z'))).toBe('2026-12-22');
  });

  it('is never after today in IST', () => {
    expect(latestDay('2027-01-05T10:00:00Z', new Date('2026-12-22T19:00:00Z'))).toBe('2026-12-23');
  });
});

describe('historyBlocks', () => {
  it('cuts 365 days into blocks of 30, newest first, the last one short', () => {
    const blocks = historyBlocks('2026-12-22', '2026-12-22');
    expect(blocks).toHaveLength(13);
    expect(blocks.slice(0, 2)).toEqual([
      { from: '2026-11-23', to: '2026-12-22' },
      { from: '2026-10-24', to: '2026-11-22' },
    ]);
    expect(blocks.at(-1)).toEqual({ from: '2025-12-23', to: '2025-12-27' });
  });

  it('keeps the blocks when the data moves on a day, and reads the newest one further', () => {
    const [newest, ...older] = historyBlocks('2026-12-22', '2026-12-22');
    expect(historyBlocks('2026-12-22', '2026-12-23')).toEqual([{ from: newest!.from, to: '2026-12-23' }, ...older]);
  });
});

describe('healthDays', () => {
  it('holds the whole year and marks the days no block has answered for', () => {
    const days = healthDays('2026-12-22', [{ from: '2026-11-23', to: '2026-12-22', days: [] }, undefined], [], []);
    expect(days).toHaveLength(365);
    expect(days[0]).toMatchObject({ date: '2025-12-23', unloaded: true });
    expect(days.find((entry) => entry.date === '2026-11-22')!.unloaded).toBe(true);
    expect(days.at(-1)).toMatchObject({ date: '2026-12-22', recorded: false });
    expect(days.at(-1)!.unloaded).toBeUndefined();
  });
});

describe('samplesOf', () => {
  it('places each value its offset after the start of its day', () => {
    const days = [
      { startTime: '2026-12-21T23:50:00+05:30', offsets: [0, 300], values: [33.5, 33.6] },
      { startTime: '2026-12-22T00:05:00+05:30', offsets: [0], values: [0] },
    ];
    expect(samplesOf(days)).toEqual([
      { time: Date.parse('2026-12-21T18:20:00Z'), value: 33.5 },
      { time: Date.parse('2026-12-21T18:25:00Z'), value: 33.6 },
      { time: Date.parse('2026-12-21T18:35:00Z'), value: 0 },
    ]);
    expect(samplesOf([])).toEqual([]);
  });
});

describe('duringSleep', () => {
  it('keeps the samples from the start of the sleep up to, not at, its end', () => {
    const samples = [99, 100, 150, 199, 200].map((time) => ({ time, value: time }));
    expect(duringSleep(samples, { start: 100, end: 200 }).map((sample) => sample.time)).toEqual([100, 150, 199]);
  });
});
