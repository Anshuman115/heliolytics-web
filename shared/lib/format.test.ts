import { describe, expect, it } from 'vitest';
import {
  clockAt,
  clockTime,
  compactDuration,
  count,
  decimal,
  decimalTrimmed,
  formatDayLong,
  formatDayRange,
  formatDayShort,
  formatDuration,
  formatDurationClock,
  formatDurationPadded,
  formatIst,
  signed,
  weekdayLong,
} from './format';

describe('day and clock labels', () => {
  it('writes the short and long day from the key, without a time zone', () => {
    expect(formatDayShort('2026-12-20')).toBe('20 Dec');
    expect(formatDayLong('2026-12-20')).toBe('Sun 20 Dec');
    expect(formatIst('2026-12-20T07:30:00+05:30')).toBe('20 Dec, 07:30');
    expect(clockTime('2026-12-20T07:30:00+05:30')).toBe('07:30');
  });

  it('wraps minutes past midnight in both directions', () => {
    expect(clockAt(0)).toBe('00:00');
    expect(clockAt(450)).toBe('07:30');
    expect(clockAt(1435)).toBe('23:55');
    expect(clockAt(-120)).toBe('22:00');
    expect(clockAt(1500)).toBe('01:00');
  });

  it('writes a week range and a weekday name', () => {
    expect(weekdayLong('2026-12-20')).toBe('Sunday');
    expect(formatDayRange('2026-12-20', '2026-12-26')).toBe('20–26 Dec');
    expect(formatDayRange('2026-11-28', '2026-12-04')).toBe('28 Nov–4 Dec');
  });
});

describe('durations', () => {
  it('writes the dashboard form unpadded and the phone form padded', () => {
    expect(formatDuration(444)).toBe('7h 24m');
    expect(formatDuration(24)).toBe('24m');
    expect(formatDurationPadded(444)).toBe('7h 24m');
    expect(formatDurationPadded(424)).toBe('7h 04m');
    expect(formatDurationPadded(null)).toBe('—');
  });

  it('drops the hours of a compact duration under an hour', () => {
    expect(compactDuration(25)).toBe('25m');
    expect(compactDuration(466)).toBe('7h 46m');
  });

  it('writes the workout duration clock', () => {
    expect(formatDurationClock(45)).toBe('45:00');
    expect(formatDurationClock(65)).toBe('1:05:00');
  });
});

describe('numbers', () => {
  it('groups, rounds and marks a missing value', () => {
    expect(count(1204)).toBe('1,204');
    expect(count(1204.4)).toBe('1,204');
    expect(count(84.25, 1)).toBe('84.3');
    expect(count(1204.4, 1)).toBe('1,204.4');
    expect(decimal(84.25, 1)).toBe('84.3');
    expect(decimal(null)).toBe('—');
    expect(signed(2)).toBe('+2');
    expect(signed(-3)).toBe('−3');
    expect(signed(0, 1)).toBe('+0.0');
    expect(signed(-1.24, 1)).toBe('−1.2');
    expect(decimalTrimmed(0.3)).toBe('0.3');
  });
});
