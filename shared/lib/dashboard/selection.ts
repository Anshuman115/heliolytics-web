/**
 * The dashboard's selection and the rules that move it. Every function is pure
 * and returns the same object when nothing changes. `first` and `latest` are
 * the first and last day keys of the data.
 */
import { addDays } from '../dates';

export type DashboardTab = 'overview' | 'sleep' | 'activity' | 'vitals';
export type DashboardRange = 7 | 30;

/** `windowEnd` is the last day of the visible window. */
export type DashboardSelection = {
  tab: DashboardTab;
  day: string;
  range: DashboardRange;
  windowEnd: string;
};

/** Days drawn by the 30-dot grid. */
export const DOT_COUNT = 30;

/** Clamp a day key into `[min, max]`; day keys compare as plain strings. */
export function clampDay(day: string, min: string, max: string): string {
  if (day < min) return min;
  if (day > max) return max;
  return day;
}

/** Lowest allowed window end for a range: the window starts on the first day, or ends on the latest when history is shorter. */
export function minWindowEnd(first: string, latest: string, range: DashboardRange): string {
  const end = addDays(first, range - 1);
  return end < latest ? end : latest;
}

function change(selection: DashboardSelection, next: Partial<DashboardSelection>): DashboardSelection {
  const merged = { ...selection, ...next };
  const unchanged = (Object.keys(merged) as (keyof DashboardSelection)[]).every((key) => merged[key] === selection[key]);
  return unchanged ? selection : merged;
}

export function selectTab(selection: DashboardSelection, tab: DashboardTab): DashboardSelection {
  return change(selection, { tab });
}

/**
 * Select a day. The 30-dot window follows so the selected dot stays visible:
 * a later day pulls the window end forward, an earlier one slides it back.
 */
export function selectDay(
  selection: DashboardSelection,
  day: string,
  first: string,
  latest: string,
): DashboardSelection {
  const next = clampDay(day, first, latest);
  const { windowEnd } = selection;
  if (next > windowEnd) return change(selection, { day: next, windowEnd: next });
  if (next < addDays(windowEnd, -(DOT_COUNT - 1))) {
    return change(selection, { day: next, windowEnd: clampDay(addDays(next, DOT_COUNT - 1), next, latest) });
  }
  return change(selection, { day: next });
}

/** Keeps the selection on days of the data: a full history loses its first day when a new one arrives. */
export function keepInside(selection: DashboardSelection, first: string, latest: string): DashboardSelection {
  return change(selection, {
    day: clampDay(selection.day, first, latest),
    windowEnd: clampDay(selection.windowEnd, minWindowEnd(first, latest, selection.range), latest),
  });
}

/** Change the range. The window end is kept, raised if the longer window would start before the first day. */
export function selectRange(
  selection: DashboardSelection,
  range: DashboardRange,
  first: string,
  latest: string,
): DashboardSelection {
  const { windowEnd, day } = selection;
  const nextEnd = clampDay(windowEnd, minWindowEnd(first, latest, range), latest);
  const windowStart = addDays(nextEnd, -(range - 1));
  return change(selection, {
    range,
    windowEnd: nextEnd,
    day: day >= windowStart && day <= nextEnd ? day : nextEnd,
  });
}

/** Move the window by one range length, never past the latest day or before the first. */
export function stepWindow(
  selection: DashboardSelection,
  direction: 'prev' | 'next',
  first: string,
  latest: string,
): DashboardSelection {
  const { windowEnd, range } = selection;
  const shifted = addDays(windowEnd, direction === 'next' ? range : -range);
  const nextEnd = clampDay(shifted, minWindowEnd(first, latest, range), latest);
  return change(selection, { windowEnd: nextEnd, day: nextEnd });
}
