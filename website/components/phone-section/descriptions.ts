import {
  Dumbbell,
  Gauge,
  HeartPulse,
  Moon,
  RefreshCw,
  Thermometer,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

/** One feature description beside the phone, and the screen and regions it explains. */
export type FeatureDescription = {
  id: string;
  title: string;
  copy: string;
  /** Screen id from `components/phone/screen-registry`. */
  screen: string;
  /** Region ids the phone exposes with `data-region`. */
  regions: readonly string[];
  icon: LucideIcon;
};

export const FEATURE_DESCRIPTIONS: readonly FeatureDescription[] = [
  {
    id: 'recovery',
    title: 'Readiness',
    copy: "Your strap's daily score, with the HRV, skin temperature, resting heart rate and breathing behind it.",
    screen: 'recovery',
    regions: ['score', 'contributors', 'baseline'],
    icon: Gauge,
  },
  {
    id: 'sleep',
    title: 'Sleep',
    copy: "Stages, naps and the factors behind the night's score.",
    screen: 'night',
    regions: ['stage-timeline', 'naps', 'sleep-times'],
    icon: Moon,
  },
  {
    id: 'heart',
    title: 'Heart and HRV',
    copy: 'Continuous heart rate and HRV against your own normal.',
    screen: 'hrv',
    regions: ['key-stats', 'hrv-chart'],
    icon: HeartPulse,
  },
  {
    id: 'body',
    title: 'Body signals',
    copy: 'SpO2, skin temperature, breathing and stress zones.',
    screen: 'body',
    regions: ['vitals', 'hr-chart'],
    icon: Thermometer,
  },
  {
    id: 'activity',
    title: 'Activity',
    copy: 'Workouts, automatic movement and training load.',
    screen: 'day',
    regions: ['day-summary', 'strain'],
    icon: Dumbbell,
  },
  {
    id: 'history',
    title: 'History',
    copy: 'See 15 daily measurements. Five also have a year of trends. Compare two measurements over the same period.',
    screen: 'trends',
    regions: ['metric', 'period', 'chart'],
    icon: TrendingUp,
  },
  {
    id: 'sync',
    title: 'Strap sync',
    copy: 'Sixteen data kinds pulled over BLE, then uploaded.',
    screen: 'strap',
    regions: ['battery', 'link', 'sync'],
    icon: RefreshCw,
  },
];

/** The description a phone screen belongs to, or null when the screen has none. */
export function featureForScreen(screen: string): FeatureDescription | null {
  return FEATURE_DESCRIPTIONS.find((feature) => feature.screen === screen) ?? null;
}
