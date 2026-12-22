import { describe, expect, it } from 'vitest';
import type { HealthDay } from '@shared/lib/health/types';
import { axisTicks, clockPoints, formatDeviation, rangeSeries, sampleWord, seriesSummary } from './vitals-data';

describe('clock points', () => {
  const at = (clock: string) => Date.parse(`2026-12-20T${clock}:00+05:30`);

  it('places samples at their clock time and counts an evening before the day below zero', () => {
    const points = clockPoints('2026-12-20', [
      { time: Date.parse('2026-12-19T22:00:00+05:30'), value: 33.5 },
      { time: Date.parse('2026-12-19T22:05:00+05:30'), value: 34 },
    ]);
    expect(points.map((point) => [point.minute, point.clock])).toEqual([[-120, '22:00'], [-115, '22:05']]);
  });

  it('breaks the line only across more than 30 minutes', () => {
    const points = clockPoints('2026-12-20', [
      { time: at('01:00'), value: 50 },
      { time: at('01:30'), value: 51 },
      { time: at('02:01'), value: 52 },
    ]);
    expect(points.map((point) => point.value)).toEqual([50, 51, null, 52]);
  });
});

describe('range series', () => {
  const days = [48, null, 61].map((hrv, index) => ({ date: `2026-12-0${index + 1}`, hrv }) as HealthDay);
  const points = rangeSeries(days, (day) => ({ value: day.hrv }));
  const summary = seriesSummary('HRV', 'ms', points, '3 days');

  it('keeps nulls as gaps and names them in the summary', () => {
    expect(points.map((point) => point.value)).toEqual([48, null, 61]);
    expect(summary).toContain(points[1]!.tick);
  });

  it('summarises the lowest and highest known value', () => {
    expect(summary).toContain('from 48 to 61 ms');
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
