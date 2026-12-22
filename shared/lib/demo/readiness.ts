/**
 * The demo's readiness contributors. Each day's score is fixed first; the
 * overnight vitals are then chosen around a slowly moving usual value so that
 * each value, its difference from usual, its effect and its points tell the
 * same story, with the backend's weights, sub-scores and effect thresholds.
 */
import { CONTRIBUTOR_NAMES, type Contributor, type ContributorEffect, type ContributorName } from '../health/types';

const WEIGHTS: Record<ContributorName, number> = {
  hrv: 0.3,
  hrv_balance: 0.15,
  sleeping_hr: 0.2,
  sleep: 0.15,
  skin_temp: 0.1,
  resp_rate: 0.05,
  load: 0.05,
};

/** How far one night usually strays from the usual value; HRV is compared as ln(ms). */
const SPREAD = { hrv: 0.16, sleeping_hr: 2, resp_rate: 0.6, skin_temp: 0.25 };

/** The backend's smallest load average that a day is compared against. */
const LOAD_FLOOR = 10;
const CHRONIC_DAYS = 28;
/** Days before the target one that join it in the HRV balance. */
export const BALANCE_DAYS = 6;

export type Usual = { hrv: number; restingHr: number; respiration: number; skinTemperature: number };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function usualFor(index: number): Usual {
  return {
    hrv: Math.round(55 + 7 * Math.sin(index / 40)),
    restingHr: Math.round(54 + 2 * Math.sin(index / 55 + 2)),
    respiration: round1(14.6 + 0.8 * Math.sin(index / 70 + 1)),
    skinTemperature: round1(34.4 + 0.25 * Math.sin(index / 60)),
  };
}

/** Uniform draws in [0, 1), one per vital. */
export type Noise = { hrv: number; restingHr: number; respiration: number; skinSide: number; skin: number };

export type Vitals = { hrv: number; restingHr: number; respiration: number; skinTemperature: number; deviation: number };

/** One night's vitals; `strength` is how good the night was, 0 being usual. */
export function vitalsFor(usual: Usual, noise: Noise, strength: number): Vitals {
  const z = (draw: number) => strength + (draw - 0.5) * 0.8;
  const off = (Math.max(0, -strength) * 0.7 + noise.skin * 0.8) * SPREAD.skin_temp;
  const deviation = round1(clamp(noise.skinSide < 0.5 ? -off : off, -0.5, 0.5));
  return {
    hrv: clamp(Math.round(usual.hrv * Math.exp(z(noise.hrv) * SPREAD.hrv)), 28, 93),
    restingHr: clamp(Math.round(usual.restingHr - z(noise.restingHr) * SPREAD.sleeping_hr), 48, 60),
    respiration: clamp(round1(usual.respiration - z(noise.respiration) * SPREAD.resp_rate), 12, 17.5),
    skinTemperature: round1(usual.skinTemperature + deviation),
    deviation,
  };
}

/** What the days before the target one contribute. */
export type History = {
  /** HRV of the recorded days in the balance window before the target day. */
  hrv: readonly number[];
  /** Training load of each earlier day, oldest first; null where none was recorded. */
  trimp: readonly (number | null)[];
};

type Part = { name: ContributorName; value: number; delta: number | null; sub: number; effect: ContributorEffect | null };

function effectFor(oriented: number): ContributorEffect {
  if (oriented >= 0.5) return 'helping';
  if (oriented > -0.5) return 'normal';
  if (oriented <= -1) return 'holdingBack';
  return 'holdingBackALittle';
}

/** A vital judged against usual: `direction` is -1 where a higher value is worse. */
function vitalPart(name: 'sleeping_hr' | 'resp_rate', value: number, usual: number, direction: 1 | -1): Part {
  const z = (direction * (value - usual)) / SPREAD[name];
  return { name, value, delta: round1(value - usual), sub: clamp(50 + 25 * z, 0, 100), effect: effectFor(z) };
}

function loadPart(trimp: History['trimp']): Part | null {
  const value = trimp.at(-1);
  if (value === null || value === undefined) return null;
  const chronic = trimp.slice(-CHRONIC_DAYS).filter((load): load is number => load !== null);
  const ratio = value / Math.max(mean(chronic), LOAD_FLOOR);
  return { name: 'load', value, delta: null, sub: clamp(50 - 25 * (ratio - 1), 0, 75), effect: null };
}

function partsFor(vitals: Vitals, usual: Usual, sleepScore: number | null, history: History): Part[] {
  const usualLn = Math.log(usual.hrv);
  const hrvZ = (Math.log(vitals.hrv) - usualLn) / SPREAD.hrv;
  const balance = mean([...history.hrv, vitals.hrv].map(Math.log));
  const balanceZ = (balance - usualLn) / (0.5 * SPREAD.hrv);
  const skinZ = Math.abs(vitals.deviation) / SPREAD.skin_temp;
  const load = loadPart(history.trimp);

  const parts: Part[] = [
    { name: 'hrv', value: vitals.hrv, delta: vitals.hrv - usual.hrv, sub: clamp(50 + 25 * hrvZ, 0, 100), effect: effectFor(hrvZ) },
    { name: 'hrv_balance', value: balance, delta: balance - usualLn, sub: clamp(50 + 25 * balanceZ, 0, 100), effect: effectFor(balanceZ) },
    vitalPart('sleeping_hr', vitals.restingHr, usual.restingHr, -1),
    {
      name: 'skin_temp',
      value: vitals.skinTemperature,
      delta: vitals.deviation,
      sub: clamp(50 - 25 * Math.max(0, skinZ - 1), 0, 50),
      effect: effectFor(-skinZ),
    },
    vitalPart('resp_rate', vitals.respiration, usual.respiration, -1),
  ];
  if (sleepScore !== null) parts.push({ name: 'sleep', value: sleepScore, delta: null, sub: sleepScore, effect: null });
  if (load) parts.push(load);
  return parts;
}

/** Weighted sum of the sub-scores, the weights shared among the parts that have a value. */
function total(parts: readonly Part[]): number {
  const covered = parts.reduce((sum, part) => sum + WEIGHTS[part.name], 0);
  return parts.reduce((sum, part) => sum + WEIGHTS[part.name] * part.sub, 0) / covered;
}

/**
 * Whole points that sum to the score. Each part starts from weight times
 * sub-score; what the sub-scores cannot reach is shared by the room each has.
 */
function pointsFor(score: number, parts: readonly Part[], weights: readonly number[]): number[] {
  const raw = parts.map((part, index) => weights[index]! * part.sub);
  const rest = score - raw.reduce((sum, value) => sum + value, 0);
  const room = raw.map((value, index) => (rest > 0 ? weights[index]! * 100 - value : value));
  const all = room.reduce((sum, value) => sum + value, 0);
  const exact = raw.map((value, index) => value + (all > 0 ? (rest * room[index]!) / all : 0));
  const points = exact.map(Math.floor);
  const byRemainder = exact.map((value, index) => ({ index, rest: value - points[index]! })).sort((a, b) => b.rest - a.rest);
  let short = score - points.reduce((sum, value) => sum + value, 0);
  for (const { index } of byRemainder) {
    if (short <= 0) break;
    points[index]! += 1;
    short -= 1;
  }
  return points;
}

/**
 * A scored day's vitals and contributors: the night is made as strong as the
 * score needs, by bisection, since a stronger night never scores lower.
 */
export function scoredNight(
  score: number,
  usual: Usual,
  noise: Noise,
  sleepScore: number | null,
  history: History,
): { vitals: Vitals; contributors: Contributor[] } {
  // Solved without HRV noise: HRV carries most of the weight, so the search would cancel the noise out.
  const steady = { ...noise, hrv: 0.5 };
  let low = -3;
  let high = 3;
  for (let step = 0; step < 12; step += 1) {
    const middle = (low + high) / 2;
    if (total(partsFor(vitalsFor(usual, steady, middle), usual, sleepScore, history)) < score) low = middle;
    else high = middle;
  }
  const vitals = vitalsFor(usual, noise, high);
  const parts = partsFor(vitals, usual, sleepScore, history);
  const covered = parts.reduce((sum, part) => sum + WEIGHTS[part.name], 0);
  const weights = parts.map((part) => WEIGHTS[part.name] / covered);
  const points = pointsFor(score, parts, weights);

  const contributors = CONTRIBUTOR_NAMES.map((name): Contributor => {
    const index = parts.findIndex((part) => part.name === name);
    const part = parts[index];
    if (!part) return { name, value: null, delta: null, weight: null, points: null, effect: null };
    return { name, value: part.value, delta: part.delta, weight: weights[index]!, points: points[index]!, effect: part.effect };
  });
  return { vitals, contributors };
}
