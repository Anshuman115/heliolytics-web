/**
 * One IST calendar day as the dashboard cards read it. Every measurement is a
 * number or null: null means missing, 0 is a real zero. Times are epoch
 * milliseconds.
 */

export type ReadinessStatus =
  | 'scored'
  | 'no_data'
  /**
   * Website demo only. The anchor day is the demo morning: its readiness has
   * not arrived until the first simulated sync completes.
   */
  | 'pending';

export type ReadinessBand = 'good' | 'fair' | 'low';

export type ReadinessVerdict = 'Push' | 'Train' | 'Easy' | 'Rest';

/** The four parts of the strap's score, in the order the cards list them. */
export const STRAP_PARTS = ['hrv', 'skinTemp', 'restingHr', 'breathing'] as const;

export type StrapPart = (typeof STRAP_PARTS)[number];

export type StrapRead = {
  /** Each out of 100. */
  parts: Record<StrapPart, number | null>;
  /** The parts that hold the day back. */
  holdingBack: readonly StrapPart[];
  sleepHrv: number | null;
  sleepRhr: number | null;
};

/** Every reading compared with the owner's normal, in the order the cards list them. */
export const CONTRIBUTOR_NAMES = [
  'hrv',
  'hrv_balance',
  'sleeping_hr',
  'sleep',
  'skin_temp',
  'resp_rate',
  'load',
] as const;

export type ContributorName = (typeof CONTRIBUTOR_NAMES)[number];

export type ContributorEffect = 'helping' | 'normal' | 'holdingBackALittle' | 'holdingBack';

export type Contributor = {
  name: ContributorName;
  /** In the backend's units: `hrv_balance` is the mean of ln(HRV in ms), `sleep` is the sleep score. */
  value: number | null;
  /** Value less the usual value, in the same units as `value`. */
  delta: number | null;
  effect: ContributorEffect | null;
};

/** The strap's own score of the night. */
export type Readiness = {
  status: ReadinessStatus;
  score: number | null;
  band: ReadinessBand | null;
  verdict: ReadinessVerdict | null;
  /** Nights with a score in the 30 days before this one. */
  nightsScored: number | null;
  strap: StrapRead | null;
  contributors: readonly Contributor[];
};

export type SleepStage = 'awake' | 'rem' | 'light' | 'deep';

export type StageSpan = { stage: SleepStage; start: number; end: number };

export type SleepSession = {
  start: number;
  end: number;
  asleep: number | null;
  deep: number | null;
  light: number | null;
  rem: number | null;
  wake: number | null;
  timeInBed: number | null;
  efficiency: number | null;
  /** True when the strap recorded only part of the stage timeline. */
  truncated: boolean;
  stages: readonly StageSpan[];
};

/** A recorded workout, or a span of automatic movement. */
export type ActivitySession = {
  id: string;
  title: string;
  start: number;
  end: number;
  minutes: number | null;
  calories: number | null;
  steps: number | null;
  heartRate: { min: number | null; average: number | null; max: number | null };
};

export type Sample = { time: number; value: number };

export type HealthDay = {
  date: string;
  /** The source has a record for this day. */
  recorded: boolean;
  /** The source has not delivered this day: it is still loading, or could not be loaded. */
  unloaded?: boolean;
  readiness: Readiness;
  steps: number | null;
  stress: number | null;
  pai: number | null;
  trainingLoad: number | null;
  workoutCalories: number | null;
  hrv: number | null;
  restingHr: number | null;
  respiration: number | null;
  spo2: { value: number | null; samples: number | null };
  skinTemperature: { value: number | null; deviation: number | null };
  sleep: { main: SleepSession | null; naps: readonly SleepSession[] };
  workouts: readonly ActivitySession[];
  movement: readonly ActivitySession[];
  heartRate: readonly Sample[] | null;
  skinTemperatureSamples: readonly Sample[] | null;
};
