import { describe, expect, it } from 'vitest';
import {
  MIN_SPO2_SAMPLES,
  readinessBandFor,
  sleepBandFor,
  sleepEfficiency,
  stressZone,
  verdictFor,
} from './rules';

describe('readiness rules', () => {
  it.each([
    [100, 'good', 'Push'],
    [88, 'good', 'Push'],
    [87, 'good', 'Train'],
    [75, 'good', 'Train'],
    [74, 'fair', 'Easy'],
    [60, 'fair', 'Easy'],
    [59, 'low', 'Rest'],
    [0, 'low', 'Rest'],
  ] as const)('reads %i as %s and %s', (score, band, verdict) => {
    expect(readinessBandFor(score)).toBe(band);
    expect(verdictFor(score)).toBe(verdict);
  });
});

describe('sleep score bands', () => {
  it('keeps its own thresholds', () => {
    expect([67, 66, 34, 33].map(sleepBandFor)).toEqual(['good', 'fair', 'fair', 'low']);
  });
});

describe('stress zones', () => {
  it('uses low < 40, medium 40-79, high >= 80', () => {
    expect(stressZone(0)).toBe('low');
    expect(stressZone(39)).toBe('low');
    expect(stressZone(40)).toBe('medium');
    expect(stressZone(79)).toBe('medium');
    expect(stressZone(80)).toBe('high');
    expect(stressZone(100)).toBe('high');
  });
});

describe('sleep efficiency', () => {
  it('rounds 100 x asleep / time in bed', () => {
    const stages = { deep: 90, light: 180, rem: 90, wake: 30 };
    const asleep = stages.deep + stages.light + stages.rem;
    expect(sleepEfficiency(stages)).toBe(Math.round((100 * asleep) / (asleep + stages.wake)));
    expect(sleepEfficiency(stages)).toBe(92);
  });

  it('does not divide by zero', () => {
    expect(sleepEfficiency({ deep: 0, light: 0, rem: 0, wake: 0 })).toBe(0);
  });

  it('requires three samples before reporting SpO2', () => {
    expect(MIN_SPO2_SAMPLES).toBe(3);
  });
});
