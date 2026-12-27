import type { Readiness, ReadinessBand, ReadinessStatus, StrapPart } from '@shared/lib/health/types';

/** The band word the hero and the day names write. */
export const BAND_LABEL: Record<ReadinessBand, string> = { good: 'Good', fair: 'Fair', low: 'Low' };

/** What a part of the strap's score says when it holds the day back. */
export const LOW_PART_LABEL: Record<StrapPart, string> = {
  hrv: 'Low HRV score',
  skinTemp: 'Low skin temperature score',
  restingHr: 'Low resting HR score',
  breathing: 'Low breathing score',
};

type Facts = Pick<Readiness, 'score' | 'band' | 'nightsScored'>;

type StatusText = {
  /** Short word for a chip. */
  word: string;
  /** Title of the daily read card. */
  title: (readiness: Facts) => string;
  /** Body of the daily read card; a scored day's body is its own measurements. */
  copy: string;
  /** Line under the readiness hero. */
  note: (readiness: Facts) => string;
  /** Phrase in a day's accessible name, after the date. */
  spoken: (readiness: Facts) => string;
};

const WAITING = 'Sync your strap to check for new readings.';
const NO_SCORE = 'No strap score is available for this night.';

/** Every readiness status in words, in one place. */
export const READINESS_STATUS: Record<ReadinessStatus, StatusText> = {
  scored: {
    word: 'Scored',
    title: ({ score }) => (score === null ? 'Readiness' : `Readiness ${score} of 100`),
    copy: '',
    note: ({ nightsScored }) => (nightsScored === null ? '' : `${nightsScored} nights scored`),
    spoken: ({ score, band }) => `readiness ${score}, ${band ? BAND_LABEL[band].toLowerCase() : 'scored'}`,
  },
  no_data: {
    word: 'No score',
    title: () => 'No score this night',
    copy: NO_SCORE,
    note: () => NO_SCORE,
    spoken: () => 'no score',
  },
  pending: {
    word: 'Awaiting sync',
    title: () => 'Awaiting sync',
    copy: WAITING,
    note: () => WAITING,
    spoken: () => 'awaiting sync',
  },
};
