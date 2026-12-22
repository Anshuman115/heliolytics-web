import { describe, expect, it } from 'vitest';
import { buildDemo, DEMO_SEED } from '@shared/lib/demo';
import { axisTicks, clockPoints, formatDeviation, rangeSeries, sampleWord, seriesSummary } from './vitals-data';

const { pre } = buildDemo({ seed: DEMO_SEED, anchor: '2026-12-20' });

describe('clock points', () => {
  it('keeps every sample of a compact series at its clock position', () => {
    const points = clockPoints({ start: '2026-12-20T22:00:00+05:30', offsets: [0, 5, 10], values: [33.5, 34, 33.8] });
    expect(points.map((point) => point.clock)).toEqual(['22:00', '22:05', '22:10']);
    expect(points.map((point) => point.minute)).toEqual([1320, 1325, 1330]);
  });
});

describe('range series', () => {
  it('keeps nulls as gaps and names them in the summary', () => {
    const days = pre.days.slice(316, 324);
    const points = rangeSeries(days, (day) => ({ value: day.hrv }));
    const gaps = points.filter((point) => point.value === null);
    expect(gaps.length).toBeGreaterThan(0);
    const summary = seriesSummary('HRV', 'ms', points, `${days.length} days`);
    for (const gap of gaps) expect(summary).toContain(gap.tick);
  });

  it('summarises the lowest and highest known value and the missing days', () => {
    const days = pre.days.slice(300, 310);
    const points = rangeSeries(days, (day) => ({ value: day.hrv }));
    const known = points.filter((point) => point.value !== null).map((point) => point.value as number);
    expect(known.length).toBeGreaterThan(0);
    const summary = seriesSummary('HRV', 'ms', points, '10 days');
    expect(summary).toContain(`from ${Math.min(...known)} to ${Math.max(...known)} ms`);
  });
});

describe('axis ticks', () => {
  it('rounds the domain out to even steps that contain every value', () => {
    expect(axisTicks([25, 61, 96, null], 20)).toEqual([20, 40, 60, 80, 100]);
    expect(axisTicks([12, 14.4, 17], 2)).toEqual([12, 14, 16, 18]);
    expect(axisTicks([33.6, 34.1], 0.5)).toEqual([33.5, 34, 34.5]);
  });

  it('gives a flat series two intervals and no series nothing', () => {
    expect(axisTicks([50, 50], 20)).toEqual([40, 60, 80]);
    expect(axisTicks([null, null], 10)).toBeNull();
  });
});

describe('formatting', () => {
  it('keeps the sign on a skin-temperature deviation', () => {
    expect(formatDeviation(0.3)).toBe('+0.3 °C from normal');
    expect(formatDeviation(-0.4)).toBe('-0.4 °C from normal');
    expect(formatDeviation(0)).toBe('+0.0 °C from normal');
  });

  it('pluralises sample counts', () => {
    expect(sampleWord(0)).toBe('0 samples');
    expect(sampleWord(1)).toBe('1 sample');
    expect(sampleWord(7)).toBe('7 samples');
  });
});
