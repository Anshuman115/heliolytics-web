/**
 * The demo's nights. A night's strength sets its vitals, the vitals set the
 * strap's four parts, and the parts set the score, so that every number of a
 * day tells the same story. The strap does not publish how it weighs its
 * parts; the shares here are the demo's own.
 */
import {
  CONTRIBUTOR_NAMES,
  STRAP_PARTS,
  type Contributor,
  type ContributorEffect,
  type ContributorName,
  type StrapPart,
  type StrapRead,
} from '../health/types';

/** How far one night usually strays from the usual value; HRV is compared as ln(ms). */
const SPREAD = { hrv: 0.16, sleeping_hr: 2, resp_rate: 0.6, skin_temp: 0.25 };

const PART_SHARE: Record<StrapPart, number> = { hrv: 0.4, skinTemp: 0.15, restingHr: 0.3, breathing: 0.15 };
/** The strap's parts below this hold the score back. */
const HOLDING_BACK_BELOW = 60;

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

/** How each vital compares with usual, in spreads; positive is better. */
function comparisons(vitals: Vitals, usual: Usual) {
  return {
    hrv: Math.log(vitals.hrv / usual.hrv) / SPREAD.hrv,
    restingHr: (usual.restingHr - vitals.restingHr) / SPREAD.sleeping_hr,
    breathing: (usual.respiration - vitals.respiration) / SPREAD.resp_rate,
    skinTemp: -Math.abs(vitals.deviation) / SPREAD.skin_temp,
  };
}

export type ScoredNight = { score: number; strap: StrapRead };

/** The strap's score of a night and the parts behind it. */
export function strapReadOf(vitals: Vitals, usual: Usual): ScoredNight {
  const against = comparisons(vitals, usual);
  const part = (value: number) => clamp(Math.round(value), 1, 100);
  const parts: Record<StrapPart, number> = {
    hrv: part(80 + 20 * against.hrv),
    skinTemp: part(100 - (30 * Math.max(0, vitals.deviation)) / SPREAD.skin_temp),
    restingHr: part(80 + 20 * against.restingHr),
    breathing: part(80 + 20 * against.breathing),
  };
  return {
    score: Math.round(STRAP_PARTS.reduce((sum, name) => sum + PART_SHARE[name] * parts[name], 0)),
    strap: {
      parts,
      holdingBack: STRAP_PARTS.filter((name) => parts[name] < HOLDING_BACK_BELOW),
      sleepHrv: vitals.hrv,
      sleepRhr: vitals.restingHr,
    },
  };
}

/** What the days before the target one contribute. */
export type History = {
  /** HRV of the recorded days in the balance window before the target day. */
  hrv: readonly number[];
  /** Training load of the day before; null where none was recorded. */
  trimp: number | null;
};

function effectFor(comparison: number): ContributorEffect {
  if (comparison >= 0.5) return 'helping';
  if (comparison > -0.5) return 'normal';
  if (comparison <= -1) return 'holdingBack';
  return 'holdingBackALittle';
}

/** The night's readings against the usual ones. */
export function contributorsOf(
  vitals: Vitals,
  usual: Usual,
  sleepScore: number | null,
  history: History,
): Contributor[] {
  const against = comparisons(vitals, usual);
  const usualLn = Math.log(usual.hrv);
  const balance = mean([...history.hrv, vitals.hrv].map(Math.log));
  const readings: Record<ContributorName, Omit<Contributor, 'name'>> = {
    hrv: { value: vitals.hrv, delta: vitals.hrv - usual.hrv, effect: effectFor(against.hrv) },
    hrv_balance: { value: balance, delta: balance - usualLn, effect: effectFor((balance - usualLn) / (0.5 * SPREAD.hrv)) },
    sleeping_hr: { value: vitals.restingHr, delta: vitals.restingHr - usual.restingHr, effect: effectFor(against.restingHr) },
    sleep: { value: sleepScore, delta: null, effect: null },
    skin_temp: { value: vitals.skinTemperature, delta: vitals.deviation, effect: effectFor(against.skinTemp) },
    resp_rate: { value: vitals.respiration, delta: round1(vitals.respiration - usual.respiration), effect: effectFor(against.breathing) },
    load: { value: history.trimp, delta: null, effect: null },
  };
  return CONTRIBUTOR_NAMES.map((name) => ({ name, ...readings[name] }));
}
