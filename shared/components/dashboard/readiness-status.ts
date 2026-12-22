import { MIN_BASELINE_NIGHTS, type Readiness, type ReadinessBand, type ReadinessStatus } from '@shared/lib/demo';

/** The band word the hero and the day names write. */
export const BAND_LABEL: Record<ReadinessBand, string> = { good: 'Good', fair: 'Fair', low: 'Low' };

type StatusText = {
  /** Short word for a chip. */
  word: string;
  /** Title of the daily read card. */
  title: (readiness: Readiness) => string;
  /** Body of the daily read card. */
  copy: (readiness: Readiness) => string;
  /** Line under the readiness hero. */
  note: (readiness: Readiness) => string;
  /** Phrase in a day's accessible name, after the date. */
  spoken: (readiness: Readiness) => string;
};

/** Every readiness status in words, in one place. */
export const READINESS_STATUS: Record<ReadinessStatus, StatusText> = {
  scored: {
    word: 'Scored',
    title: ({ score }) => `Readiness ${score ?? ''} of 100`.replace('  ', ' '),
    copy: ({ dailyRead }) => dailyRead,
    note: ({ baselineNights }) => `${baselineNights} baseline nights`,
    spoken: ({ score, band }) => `readiness ${score}, ${band ? BAND_LABEL[band].toLowerCase() : 'scored'}`,
  },
  calibrating: {
    word: 'Learning',
    title: () => 'Readiness is calibrating',
    copy: ({ baselineNights }) =>
      `${baselineNights} baseline nights recorded. A score appears once ${MIN_BASELINE_NIGHTS} nights of valid data exist.`,
    note: ({ baselineNights }) => `Calibrating · ${baselineNights} of ${MIN_BASELINE_NIGHTS} nights.`,
    spoken: () => 'readiness calibrating',
  },
  no_baseline: {
    word: 'No baseline',
    title: () => 'Not enough recent baseline nights',
    copy: ({ baselineNights }) =>
      `The stored baseline cannot be used for this date (${baselineNights} baseline nights recorded).`,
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
    copy: ({ dailyRead }) => dailyRead,
    note: ({ dailyRead }) => dailyRead,
    spoken: () => 'readiness scoring soon',
  },
};
