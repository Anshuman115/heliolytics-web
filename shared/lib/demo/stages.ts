/**
 * The demo's stage timeline, made from a session's stage minutes: cycle length,
 * deep early and REM late, wake bouts at the cycle edges.
 */
import type { SleepStage, StageSpan } from '../health/types';
import { hashSeed, mulberry32 } from './rng';
import type { SleepSession, SleepStages } from './types';

/** A sleep cycle; deep sits early in it, REM late. */
const CYCLE_MIN = 90;

/** Share of a truncated night the recorded stages are drawn over. */
const TRUNCATED_SPAN = 0.7;

const MINUTE_MS = 60_000;

function seedOf(session: SleepSession): number {
  const parts = [session.timeInBed, session.stages.deep, session.stages.light, session.stages.rem, session.stages.wake];
  for (const char of session.start) parts.push(char.charCodeAt(0));
  return hashSeed(...parts);
}

/** Timeline minutes per stage: the dataset's stage totals, scaled onto the strip. */
function timelineTargets(stages: SleepStages, span: number): Record<SleepStage, number> {
  const total = stages.deep + stages.light + stages.rem + stages.wake;
  const scale = total > 0 ? span / total : 0;
  let deep = Math.round(stages.deep * scale);
  const rem = Math.round(stages.rem * scale);
  const awake = Math.min(span, Math.round(stages.wake * scale));
  const spare = span - deep - rem - awake;
  if (spare < 0) deep = Math.max(0, deep + spare);
  const light = Math.max(0, span - deep - rem - awake);
  return { deep, rem, light, awake };
}

/**
 * A first pass over the night: cycles of about ninety minutes, each opening with
 * a short wake bout, deep early in the cycle, REM late, light in between.
 */
function stagePattern(length: number, cycles: number, rng: () => number): SleepStage[] {
  const jitter = Array.from({ length: cycles }, () => rng() - 0.5);
  const cycleLength = length / cycles;
  const minutes: SleepStage[] = [];
  for (let minute = 0; minute < length; minute += 1) {
    const cycle = Math.min(cycles - 1, Math.floor(minute / cycleLength));
    const at = (minute - cycle * cycleLength) / cycleLength;
    const late = cycles === 1 ? 0.4 : cycle / (cycles - 1);
    const deep = Math.min(0.4, Math.max(0.06, 0.34 * (1 - 0.7 * late) + (jitter[cycle] ?? 0) * 0.08));
    const rem = 0.1 + 0.25 * late;
    const head = cycle === 0 ? 0.03 : 0.05;
    const deepEnd = Math.min(head + deep, 0.62);
    const remStart = Math.min(deepEnd + 0.1, 0.7);
    const remEnd = Math.min(remStart + rem, 0.94);
    minutes.push(
      at < head ? 'awake' : at < deepEnd ? 'deep' : at < remStart ? 'light' : at < remEnd ? 'rem' : at < 0.97 ? 'light' : 'awake',
    );
  }
  return minutes;
}

function indexesOf(minutes: readonly SleepStage[], stage: SleepStage): number[] {
  const indexes: number[] = [];
  minutes.forEach((value, index) => {
    if (value === stage) indexes.push(index);
  });
  return indexes;
}

/**
 * Move minutes between stages until the counts are the dataset's: extra deep is
 * taken from the end of the night, extra REM from the start, extra light given to
 * deep early and to REM late, so the cycles keep their shape.
 */
function repair(minutes: SleepStage[], targets: Record<SleepStage, number>): void {
  for (const stage of ['deep', 'rem', 'awake'] as const) {
    const indexes = indexesOf(minutes, stage);
    let excess = indexes.length - targets[stage];
    if (excess > 0) {
      const order = stage === 'deep' ? indexes.reverse() : indexes;
      for (const index of order) {
        if (excess === 0) break;
        minutes[index] = 'light';
        excess -= 1;
      }
      continue;
    }
    if (excess === 0) continue;
    let needed = -excess;
    const light = indexesOf(minutes, 'light');
    const order = stage === 'deep' ? light : light.reverse();
    for (const index of order) {
      if (needed === 0) break;
      minutes[index] = stage;
      needed -= 1;
    }
  }
}

/** The session's stage spans; a truncated night's spans stop before the session ends. */
export function demoStages(session: SleepSession): StageSpan[] {
  const total = session.timeInBed;
  const length = Math.max(1, Math.round(total * (session.truncated ? TRUNCATED_SPAN : 1)));
  const cycles = Math.max(1, Math.min(6, Math.round(length / CYCLE_MIN)));
  const minutes = stagePattern(length, cycles, mulberry32(seedOf(session)));
  repair(minutes, timelineTargets(session.stages, length));

  const start = Date.parse(session.start);
  const spans: StageSpan[] = [];
  let from = 0;
  for (let minute = 1; minute <= minutes.length; minute += 1) {
    if (minute < minutes.length && minutes[minute] === minutes[from]) continue;
    spans.push({ stage: minutes[from]!, start: start + from * MINUTE_MS, end: start + minute * MINUTE_MS });
    from = minute;
  }
  return spans;
}
