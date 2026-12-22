import type { PhoneTab } from '@shared/lib/store';

/** The package that fills a group of screens. */
export type PhoneScreenGroup =
  | 'today'
  | 'detail'
  | 'trends'
  | 'metrics'
  | 'you-settings'
  | 'layout-only'
  | 'strap-sync';

export type PhoneScreenDef = {
  /** Route-like id, the key the store's stack and the feature descriptions use. */
  id: string;
  title: string;
  /** Tier 1 is interactive with data; tier 2 is layout only with the installed-app note. */
  tier: 1 | 2;
  group: PhoneScreenGroup;
  /** Feature description the phone and the list agree on (WP-15 data list). */
  feature: string;
  /** Region ids a feature description highlights inside the phone. */
  regions: readonly string[];
  /** A root tab screen has no back bar. */
  root?: boolean;
};

const D = 'recovery';
const S = 'sleep';
const H = 'heart';
const B = 'body';
const A = 'activity';
const L = 'history';
const Y = 'sync';
const YOU = 'you';

/** Every Tier 1 and Tier 2 screen of the app, in the order the spec lists them. */
export const SCREENS: readonly PhoneScreenDef[] = [
  { id: 'today', title: 'Today', tier: 1, group: 'today', feature: D, root: true, regions: ['recovery-hero', 'dot-grid', 'sleep', 'load', 'body', 'stress', 'activities', 'strap'] },
  { id: 'trends', title: 'Trends', tier: 1, group: 'trends', feature: L, root: true, regions: ['metric', 'period', 'chart'] },
  { id: 'you', title: 'You', tier: 1, group: 'you-settings', feature: YOU, root: true, regions: ['profile', 'baselines', 'records', 'strap', 'settings'] },

  { id: 'day', title: 'Day', tier: 1, group: 'detail', feature: A, regions: ['day-summary', 'strain'] },
  { id: 'night', title: 'Night', tier: 1, group: 'detail', feature: S, regions: ['stage-timeline', 'naps', 'sleep-times'] },
  { id: 'sleep-score', title: 'Sleep score', tier: 1, group: 'detail', feature: S, regions: ['score', 'factors'] },
  { id: 'recovery', title: 'Recovery', tier: 1, group: 'detail', feature: D, regions: ['score', 'contributors', 'baseline'] },
  { id: 'body', title: 'Body', tier: 1, group: 'detail', feature: B, regions: ['vitals', 'hr-chart'] },
  { id: 'stress', title: 'Stress', tier: 1, group: 'detail', feature: B, regions: ['stress-chart', 'zones'] },
  { id: 'hrv', title: 'HRV', tier: 1, group: 'detail', feature: H, regions: ['hrv-chart', 'key-stats'] },
  { id: 'workout', title: 'Workout', tier: 1, group: 'detail', feature: A, regions: ['hr-chart', 'zones', 'stats'] },

  { id: 'all-metrics', title: 'All metrics', tier: 1, group: 'metrics', feature: L, regions: ['search', 'metric-groups'] },
  { id: 'health-energy', title: 'Energy', tier: 1, group: 'metrics', feature: A, regions: ['value', 'drain'] },
  { id: 'health-steps', title: 'Steps', tier: 1, group: 'metrics', feature: A, regions: ['value', 'usual-by-now'] },
  { id: 'health-heart-points', title: 'Heart points', tier: 1, group: 'metrics', feature: A, regions: ['value', 'week'] },
  { id: 'health-active-minutes', title: 'Active minutes', tier: 1, group: 'metrics', feature: A, regions: ['value', 'week'] },
  { id: 'health-floors', title: 'Floors', tier: 1, group: 'metrics', feature: A, regions: ['value', 'goal'] },
  { id: 'health-on-your-feet', title: 'On your feet', tier: 1, group: 'metrics', feature: A, regions: ['value', 'hours'] },
  { id: 'health-regularity', title: 'Regularity', tier: 1, group: 'metrics', feature: S, regions: ['value', 'bands'] },
  { id: 'health-vo2-max', title: 'VO2 max', tier: 1, group: 'metrics', feature: H, regions: ['value', 'trend'] },
  { id: 'health-distance', title: 'Distance', tier: 1, group: 'metrics', feature: A, regions: ['value', 'trend'] },
  { id: 'health-your-normal', title: 'Your normal', tier: 1, group: 'metrics', feature: B, regions: ['value', 'band'] },
  { id: 'health-compare', title: 'Compare', tier: 1, group: 'metrics', feature: L, regions: ['metric-a', 'metric-b'] },
  { id: 'health-time-to-recover', title: 'Time to recover', tier: 1, group: 'metrics', feature: D, regions: ['value', 'trend'] },
  { id: 'health-recovery-contributors', title: 'Recovery contributors', tier: 1, group: 'metrics', feature: D, regions: ['contributors'] },
  { id: 'health-night-vitals', title: 'Night vitals', tier: 1, group: 'metrics', feature: B, regions: ['vitals'] },
  { id: 'health-habit-age', title: 'Habit Age', tier: 1, group: 'metrics', feature: L, regions: ['value', 'trend'] },
  { id: 'health-breathing', title: 'Breathing', tier: 1, group: 'metrics', feature: B, regions: ['value', 'disturbances'] },

  { id: 'your-week', title: 'Your week', tier: 1, group: 'trends', feature: L, regions: ['ring', 'day-dots', 'story'] },
  { id: 'all-workouts', title: 'All workouts', tier: 1, group: 'trends', feature: A, regions: ['workouts'] },

  { id: 'settings', title: 'Settings', tier: 1, group: 'you-settings', feature: YOU, regions: ['settings-rows'] },
  { id: 'preferences', title: 'Preferences', tier: 1, group: 'you-settings', feature: YOU, regions: ['units', 'clock', 'week-start'] },
  { id: 'appearance', title: 'Appearance', tier: 1, group: 'you-settings', feature: YOU, regions: ['number-style', 'theme'] },
  { id: 'help', title: 'Help', tier: 1, group: 'you-settings', feature: YOU, regions: ['read-the-dots', 'faq'] },
  { id: 'about', title: 'About', tier: 1, group: 'you-settings', feature: YOU, regions: ['version', 'credits'] },

  { id: 'strap', title: 'Strap', tier: 1, group: 'strap-sync', feature: Y, regions: ['battery', 'link', 'sync'] },
  { id: 'sync-details', title: 'Sync details', tier: 1, group: 'strap-sync', feature: Y, regions: ['kinds', 'progress'] },

  { id: 'sleep-plan', title: 'Sleep plan', tier: 2, group: 'layout-only', feature: S, regions: ['plan'] },
  { id: 'sleep-wake-buzz', title: 'Wake buzz', tier: 2, group: 'layout-only', feature: S, regions: ['pattern'] },
  { id: 'sleep-goal', title: 'Sleep goal', tier: 2, group: 'layout-only', feature: S, regions: ['goal'] },
  { id: 'wind-down', title: 'Wind-down reminder', tier: 2, group: 'layout-only', feature: S, regions: ['lead-time', 'pattern'] },
  { id: 'sleep-morning', title: 'Morning summary', tier: 2, group: 'layout-only', feature: S, regions: ['summary'] },
  { id: 'sleep-adjust', title: 'Sleep times', tier: 2, group: 'layout-only', feature: S, regions: ['times'] },
  { id: 'sleep-delete', title: 'Delete sleep', tier: 2, group: 'layout-only', feature: S, regions: ['confirm'] },
  { id: 'sleep-deleted', title: 'Deleted sleep', tier: 2, group: 'layout-only', feature: S, regions: ['sessions'] },

  { id: 'workout-sport', title: 'Choose a sport', tier: 2, group: 'layout-only', feature: A, regions: ['sports'] },
  { id: 'workout-ready', title: 'Get ready', tier: 2, group: 'layout-only', feature: A, regions: ['ready'] },
  { id: 'workout-live', title: 'Live workout', tier: 2, group: 'layout-only', feature: A, regions: ['live'] },
  { id: 'workout-summary', title: 'Workout summary', tier: 2, group: 'layout-only', feature: A, regions: ['summary'] },
  { id: 'edit-workout', title: 'Edit workout', tier: 2, group: 'layout-only', feature: A, regions: ['edit'] },
  { id: 'hr-zones', title: 'Heart zones', tier: 2, group: 'layout-only', feature: H, regions: ['zones', 'max-hr'] },

  { id: 'goals', title: 'Goals', tier: 2, group: 'layout-only', feature: L, regions: ['goals'] },
  { id: 'goals-bests', title: 'Goals and bests', tier: 2, group: 'layout-only', feature: L, regions: ['bests'] },
  { id: 'goals-badges', title: 'Badges', tier: 2, group: 'layout-only', feature: L, regions: ['badges'] },

  { id: 'backup', title: 'Backup', tier: 2, group: 'layout-only', feature: YOU, regions: ['backup'] },
  { id: 'data-export', title: 'Data export', tier: 2, group: 'layout-only', feature: YOU, regions: ['export'] },
  { id: 'data-dump', title: 'Data dump', tier: 2, group: 'layout-only', feature: YOU, regions: ['dump'] },
  { id: 'auth-key', title: 'Auth key', tier: 2, group: 'layout-only', feature: YOU, regions: ['key'] },
  { id: 'updates', title: 'Updates', tier: 2, group: 'layout-only', feature: YOU, regions: ['version'] },
  { id: 'profile-edit', title: 'Profile edit', tier: 2, group: 'layout-only', feature: YOU, regions: ['profile'] },
  { id: 'profile-extras', title: 'Profile extras', tier: 2, group: 'layout-only', feature: YOU, regions: ['extras'] },

  { id: 'band-alerts', title: 'Band alerts', tier: 2, group: 'layout-only', feature: Y, regions: ['alerts'] },
  { id: 'band-alert-apps', title: 'Allowed apps', tier: 2, group: 'layout-only', feature: Y, regions: ['apps'] },
  { id: 'band-alert-app-pattern', title: 'App buzz pattern', tier: 2, group: 'layout-only', feature: Y, regions: ['pattern'] },
  { id: 'band-alert-call-pattern', title: 'Call pattern', tier: 2, group: 'layout-only', feature: Y, regions: ['pattern'] },
  { id: 'diagnostics', title: 'Diagnostics', tier: 2, group: 'layout-only', feature: Y, regions: ['checks'] },
  { id: 'logs', title: 'Logs', tier: 2, group: 'layout-only', feature: Y, regions: ['log'] },
  { id: 'strap-battery', title: 'Strap battery', tier: 2, group: 'layout-only', feature: Y, regions: ['battery'] },
  { id: 'strap-wear', title: 'Strap wear', tier: 2, group: 'layout-only', feature: Y, regions: ['wear'] },
  { id: 'upload-queue', title: 'Upload queue', tier: 2, group: 'layout-only', feature: Y, regions: ['queue'] },
  { id: 'manage-strap', title: 'Manage strap', tier: 2, group: 'layout-only', feature: Y, regions: ['manage'] },
  { id: 'strap-actions', title: 'Strap actions', tier: 2, group: 'layout-only', feature: Y, regions: ['actions'] },
];

const BY_ID = new Map(SCREENS.map((screen) => [screen.id, screen]));

/** The registry entry for an id; an unknown id reads as an in-progress screen of its own. */
export function screenFor(id: string): PhoneScreenDef {
  return (
    BY_ID.get(id) ?? {
      id,
      title: id,
      tier: 1,
      group: 'layout-only',
      feature: '',
      regions: [],
    }
  );
}

/** The screen a tab shows at its root. */
export function rootScreenFor(tab: PhoneTab): PhoneScreenDef {
  return screenFor(tab);
}
