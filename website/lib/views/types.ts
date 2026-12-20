/**
 * Shared result shape for the app-only views derived from the demo dataset.
 * Every view is a pure function `(dataset: DemoDataset, day: string, ...) => ViewResult<T>`.
 * Missing data is explicit: a view never returns zero or a neighbour's value in place of a gap.
 */
export type ViewResult<T> =
  | { status: 'ok'; value: T }
  /** The strap recorded nothing the view needs on this day. */
  | { status: 'no_data' }
  /** Not enough history yet (for example regularity before 7 nights). */
  | { status: 'insufficient'; needed: number; have: number };

/** One point of a chart series; `value` is null for a gap that must stay visible. */
export type SeriesPoint = { date: string; value: number | null };
