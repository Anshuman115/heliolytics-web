import type { Readiness, ReadinessBand, ReadinessStatus } from '@shared/lib/health/types';
import { MIN_BASELINE_NIGHTS } from '@shared/lib/health/rules';

/** The band word the hero and the day names write. */
export const BAND_LABEL: Record<ReadinessBand, string> = { good: 'Good', fair: 'Fair', low: 'Low' };

type Facts = Pick<Readiness, 'score' | 'band' | 'baselineNights'>;

type StatusText = {
  /** Short word for a chip. */
  word: string;
  /** Title of the daily read card. */
  title: (readiness: Facts) => string;
  /** Body of the daily read card; a scored day's body is its own measurements. */
  copy: (readiness: Facts) => string;
  /** Line under the readiness hero. */
  note: (readiness: Facts) => string;
  /** Phrase in a day's accessible name, after the date. */
  spoken: (readiness: Facts) => string;
};

const SYNCING = 'Your night is still syncing.';

/** `12 baseline nights`, or nothing when the count is missing. */
function nights(count: number | null): string {
  return count === null ? '' : `${count} baseline nights`;
}

/** Every readiness status in words, in one place. */
export const READINESS_STATUS: Record<ReadinessStatus, StatusText> = {
  scored: {
    word: 'Scored',
    title: ({ score }) => (score === null ? 'Readiness' : `Readiness ${score} of 100`),
    copy: () => '',
    note: ({ baselineNights }) => nights(baselineNights),
    spoken: ({ score, band }) => `readiness ${score}, ${band ? BAND_LABEL[band].toLowerCase() : 'scored'}`,
  },
  calibrating: {
    word: 'Learning',
    title: () => 'Readiness is calibrating',
    copy: ({ baselineNights }) =>
      `${baselineNights === null ? '' : `${nights(baselineNights)} recorded. `}A score appears once ${MIN_BASELINE_NIGHTS} nights of valid data exist.`,
    note: ({ baselineNights }) =>
      baselineNights === null ? 'Calibrating.' : `Calibrating · ${baselineNights} of ${MIN_BASELINE_NIGHTS} nights.`,
    spoken: () => 'readiness calibrating',
  },
  no_baseline: {
    word: 'No baseline',
    title: () => 'Not enough recent baseline nights',
    copy: ({ baselineNights }) =>
      `The stored baseline cannot be used for this date${baselineNights === null ? '' : ` (${nights(baselineNights)} recorded)`}.`,
    note: () => 'No usable HRV baseline yet.',
    spoken: () => 'no baseline',
  },
  no_data: {
    word: 'No data',
    title: () => 'Insufficient nightly HRV',
    copy: () => 'Readiness needs nightly HRV from the main sleep window, and this date has too little.',
    note: () => 'No overnight HRV this night.',
    spoken: () => 'no data',
  },
  pending: {
    word: 'Scoring soon',
    title: () => 'Scoring soon',
    copy: () => SYNCING,
    note: () => SYNCING,
    spoken: () => 'readiness scoring soon',
  },
};
