import { describe, expect, it } from 'vitest';
import {
  bandFor,
  MIN_SPO2_SAMPLES,
  sleepEfficiency,
  stressZone,
  verdictFor,
} from './index';

describe('readiness rules', () => {
  it('maps scores to bands at the spec thresholds', () => {
    expect(bandFor(100)).toBe('good');
    expect(bandFor(67)).toBe('good');
    expect(bandFor(66)).toBe('fair');
    expect(bandFor(34)).toBe('fair');
    expect(bandFor(33)).toBe('low');
    expect(bandFor(0)).toBe('low');
  });

  it('maps scores to verdicts at the spec thresholds', () => {
    expect(verdictFor(100)).toBe('Push');
    expect(verdictFor(80)).toBe('Push');
    expect(verdictFor(79)).toBe('Train');
    expect(verdictFor(67)).toBe('Train');
    expect(verdictFor(66)).toBe('Easy');
    expect(verdictFor(34)).toBe('Easy');
    expect(verdictFor(33)).toBe('Rest');
    expect(verdictFor(0)).toBe('Rest');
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
