/** Answers as the real server writes them (`internal/api/metrics_{days,sleep,activities}.go`): every field, null when unknown. */

export type Fields = Record<string, unknown>;
export type DayJson = Fields & { dayKey: string };
export type NightJson = Fields & { dayKey: string };
export type ActivityJson = Fields & { dayKey: string };

export function day(dayKey: string, fields: Fields = {}) {
  return {
    dayKey,
    steps: null,
    avgHr: null,
    restingHr: null,
    hrvRmssd: null,
    respRate: null,
    spo2Avg: null,
    spo2Min: null,
    spo2SleepAvg: null,
    spo2SleepMin: null,
    spo2Samples: 0,
    stressAvg: null,
    skinTempNightC: null,
    skinTempDeviationC: null,
    sleepScore: null,
    sleepMins: null,
    sleepDeepMins: null,
    sleepRemMins: null,
    sleepLightMins: null,
    sleepWakeMins: null,
    timeInBedMins: null,
    sleepEfficiencyPct: null,
    napCount: 0,
    workoutCount: 0,
    autoActivityCount: 0,
    workoutCalories: null,
    dayCaloriesKcal: null,
    trainingLoad: null,
    paiScore: null,
    readiness: null,
    readinessStatus: null,
    readinessBand: null,
    readinessComponents: null,
    verdict: null,
    recoveryBaseline: { average: null, nightsScored: 0 },
    strapReadiness: null,
    sleepDebtMin: null,
    hrvSdnn: null,
    updatedAt: `${dayKey}T12:00:00Z`,
    ...fields,
  };
}

/** The strap's own record of a night. */
export function strapRead(components: Fields, holdingBack: string[] = []): Fields {
  return { sleepHrvMs: 54, sleepRhrBpm: 65, components, holdingBack };
}

/** One reading against its normal. */
export function component(name: string, fields: Fields = {}): Fields {
  return {
    name,
    value: null,
    x: null,
    center: null,
    sd: null,
    n: null,
    nights: null,
    z: null,
    delta: null,
    effect: null,
    series7: [null, null, null, null, null, null, null],
    ...fields,
  };
}

export function scoring(status: string, baselineNights: number, components: Fields[] = []) {
  return { status, baselineNights, components, flags: [] };
}

type Span = [start: string, end: string, type: number];

export function session(
  startedAt: string,
  endedAt: string,
  minutes: { total: number; deep: number; rem: number; light: number; wake: number },
  stages: Span[] = [],
): Fields {
  return {
    id: `sleep-${startedAt}`,
    startedAt,
    endedAt,
    score: null,
    totalMins: minutes.total,
    deepMins: minutes.deep,
    remMins: minutes.rem,
    lightMins: minutes.light,
    wakeMins: minutes.wake,
    stagesTruncated: false,
    stages: stages.map(([start, end, type]) => ({ start, end, type })),
  };
}

export function night(dayKey: string, main: Fields | null, naps: Fields[] = []) {
  return { dayKey, main, naps };
}

/** A recorded workout; `kind: 'auto'` for the strap's own detection. */
export function activity(
  dayKey: string,
  startedAt: string,
  durationSec: number,
  sportName: string,
  fields: Fields = {},
) {
  const kind = fields.kind === 'auto' ? 'auto' : 'workout';
  return {
    id: `${kind}-${startedAt}`,
    kind,
    dayKey,
    startedAt,
    endedAt: new Date(Date.parse(startedAt) + durationSec * 1000).toISOString().replace('.000Z', 'Z'),
    durationSec,
    sportType: 0,
    sportName,
    calories: null,
    avgHr: null,
    maxHr: null,
    minHr: null,
    steps: null,
    hasDetail: false,
    auto: kind === 'auto',
    trainingLoad: null,
    loadVsUsual: null,
    ...fields,
  };
}

/** One day of samples in the compact shape: the first sample's time, then seconds after it. */
export function series(dayKey: string, samples: [time: string, value: number][]) {
  const start = Date.parse(samples[0]![0]);
  return {
    dayKey,
    startTime: samples[0]![0],
    offsets: samples.map(([time]) => (Date.parse(time) - start) / 1000),
    values: samples.map(([, value]) => value),
  };
}
