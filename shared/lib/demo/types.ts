/**
 * Demo dataset shapes. They follow the backend wire contract (`lib/api/types.ts`
 * in the dashboard) in naming and nullability: every measurement is a number or
 * null, and a known zero is 0, never null.
 *
 * Times are ISO strings in IST (UTC+05:30); day keys are `YYYY-MM-DD`.
 */

export type ReadinessStatus =
  | 'scored'
  | 'calibrating'
  | 'no_baseline'
  | 'no_data'
  /**
   * Website-only status. The anchor day is the demo morning: its readiness has
   * not arrived until the first simulated sync completes, so pre-sync reports
   * `pending` rather than inventing a score.
   */
  | 'pending';

export type ReadinessBand = 'good' | 'fair' | 'low';

export type ReadinessVerdict = 'Push' | 'Train' | 'Easy' | 'Rest';

export type ReadinessContributorEffect = 'positive' | 'neutral' | 'negative';

export type ReadinessContributor = {
  name: string;
  value: number;
  /** Share of the score this contributor may move; weights sum to 1. */
  weight: number;
  /** Points contributed to the score; the points sum to `score`. */
  points: number;
  effect: ReadinessContributorEffect;
};

export type Readiness = {
  status: ReadinessStatus;
  score: number | null;
  band: ReadinessBand | null;
  verdict: ReadinessVerdict | null;
  /** Nights recorded before this day; a score needs at least 14. */
  baselineNights: number;
  contributors: ReadinessContributor[];
  dailyRead: string;
};

/** Sleep-stage minutes. `deep + light + rem + wake` always equals `timeInBed`. */
export type SleepStages = {
  deep: number;
  light: number;
  rem: number;
  wake: number;
};

export type SleepSession = {
  start: string;
  end: string;
  stages: SleepStages;
  timeInBed: number;
  /** round(100 x asleep / timeInBed), per the spec formula. */
  efficiency: number;
  /** True when the strap recorded only part of the stage timeline. */
  truncated: boolean;
};

export type SleepDay = {
  date: string;
  main: SleepSession | null;
  naps: SleepSession[];
};

export type Workout = {
  id: string;
  sport: string;
  start: string;
  durationMin: number;
  calories: number;
  /** 0 for sports that do not count steps (ride, swim, strength, yoga). */
  steps: number;
  hr: { min: number; avg: number; max: number };
};

/** Automatic Walk/Run detection, separate from recorded workouts. */
export type Movement = {
  id: string;
  kind: 'Walk' | 'Run';
  start: string;
  durationMin: number;
  steps: number;
  calories: number;
  /** Min, average and peak heart rate over the session. */
  hr: { min: number; avg: number; max: number };
};

export type StressZones = {
  low: number;
  medium: number;
  high: number;
};

export type Stress = {
  average: number;
  /** Minutes across the waking window; the three zones sum to 960. */
  zones: StressZones;
};

/** Compact 5-minute series: `start + offsets[i]` minutes, paired with values. */
export type CompactSeries = {
  start: string;
  offsets: number[];
  values: number[];
};

export type Spo2 = {
  /** Null below three valid samples. */
  value: number | null;
  samples: number;
};

export type SkinTemperature = {
  value: number | null;
  deviation: number | null;
};

export type DemoDay = {
  date: string;
  readiness: Readiness;
  steps: number | null;
  stress: Stress | null;
  pai: number | null;
  trimp: number | null;
  workoutCalories: number | null;
  sleep: SleepDay;
  workouts: Workout[];
  movement: Movement[];
  heartRate: CompactSeries | null;
  hrv: number | null;
  /** Overnight SDNN, ms. */
  sdnn: number | null;
  respiration: number | null;
  spo2: Spo2;
  skinTemperature: SkinTemperature;
  /** Nightly skin temperature, 5-minute points across the main sleep window, °C. */
  skinTemperatureSeries: CompactSeries | null;
};

export type DemoCoverage = {
  /** ISO timestamp in IST, e.g. `2026-12-20T07:30:00+05:30`. */
  lastIngest: string;
  dataThrough: string;
  /** Number of sync streams with data. */
  streams: number;
};

export type DemoDataset = {
  anchor: string;
  days: DemoDay[];
  coverage: DemoCoverage;
};
