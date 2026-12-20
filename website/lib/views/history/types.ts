/**
 * Band shared by the history views whose values the app draws as one of three
 * dots. The thresholds live with each view, because the app gives every metric
 * its own cut-offs.
 */
export type MetricBand = 'good' | 'fair' | 'low';
