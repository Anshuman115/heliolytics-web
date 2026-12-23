import { useSyncExternalStore } from 'react';
import type { NumberStyle } from '@shared/lib/dashboard/context';
import {
  clampDay,
  selectDay,
  selectRange,
  selectTab,
  stepWindow,
  type DashboardRange,
  type DashboardSelection,
  type DashboardTab,
} from '@shared/lib/dashboard/selection';
import { addDays, type DemoDataset } from '@shared/lib/demo';
import { initialSyncState, syncReducer, type SyncEvent, type SyncState } from '../demo/sync';
import { demoAnchor, getDemo } from './demo-data';

export type PhoneTab = 'today' | 'trends' | 'you';

/** A screen pushed above the root tab: a registry id and its route-like params. */
export type PhoneRoute = {
  id: string;
  params?: Readonly<Record<string, string>>;
};

/** What the last phone navigation did, so screens slide the way the app does. */
export type PhoneDirection = 'push' | 'pop' | 'tab';

export type PhoneNav = {
  tab: PhoneTab;
  /** Screens above the tab root, oldest first. Empty at the root. */
  stack: readonly PhoneRoute[];
  /** The day the phone's Today root shows. */
  day: string;
  /** Direction of the last navigation; a screen that has not moved keeps the last one. */
  direction: PhoneDirection;
};

export type DemoState = {
  /** Which dataset is shown follows `sync.dataset`: use `useDemoDataset`. */
  sync: SyncState;
  phone: PhoneNav;
  dashboard: DashboardSelection;
  numberStyle: NumberStyle;
  /** Id of the feature description the phone and the list agree on. */
  activeFeature: string | null;
};

function createInitialState(): DemoState {
  const anchor = demoAnchor();
  return {
    sync: initialSyncState,
    phone: { tab: 'today', stack: [], day: anchor, direction: 'tab' },
    dashboard: { tab: 'overview', day: anchor, range: 30, windowEnd: anchor },
    numberStyle: 'plain',
    activeFeature: null,
  };
}

let initialState: DemoState | undefined;
let state: DemoState | undefined;
const listeners = new Set<() => void>();

function getInitialState(): DemoState {
  initialState ??= createInitialState();
  return initialState;
}

function getState(): DemoState {
  state ??= getInitialState();
  return state;
}

function setState(next: DemoState): void {
  if (next === getState()) return;
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Read one slice of the shared demo state. The selector must return a stable
 * reference (a field of the state), never a freshly built object. Server and
 * first client render both read the initial state, so static markup matches.
 */
export function useDemoState<T>(selector: (state: DemoState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(getState()),
    () => selector(getInitialState()),
  );
}

/** The dataset the current sync state selects: pre-sync until a sync completes. */
export function useDemoDataset(): DemoDataset {
  const which = useDemoState((current) => current.sync.dataset);
  return getDemo()[which];
}

/** The dataset for a sync state, outside React. */
export function datasetFor(sync: SyncState): DemoDataset {
  return getDemo()[sync.dataset];
}

function currentDataset(): DemoDataset {
  return datasetFor(getState().sync);
}

/** The first and latest day keys of the dataset on screen. */
function dayBounds(): [first: string, latest: string] {
  const { days, anchor } = currentDataset();
  return [days[0]?.date ?? anchor, anchor];
}

function updateDashboard(dashboard: DashboardSelection): void {
  const current = getState();
  if (dashboard === current.dashboard) return;
  setState({ ...current, dashboard });
}

export const demoActions = {
  dispatchSync(event: SyncEvent): void {
    const current = getState();
    const sync = syncReducer(current.sync, event);
    if (sync === current.sync) return;
    setState({ ...current, sync });
  },

  setTab(tab: DashboardTab): void {
    updateDashboard(selectTab(getState().dashboard, tab));
  },

  setDay(day: string): void {
    updateDashboard(selectDay(getState().dashboard, day, ...dayBounds()));
  },

  setRange(range: DashboardRange): void {
    updateDashboard(selectRange(getState().dashboard, range, ...dayBounds()));
  },

  stepWindow(direction: 'prev' | 'next'): void {
    updateDashboard(stepWindow(getState().dashboard, direction, ...dayBounds()));
  },

  setNumberStyle(numberStyle: NumberStyle): void {
    const current = getState();
    if (current.numberStyle === numberStyle) return;
    setState({ ...current, numberStyle });
  },

  setActiveFeature(activeFeature: string | null): void {
    const current = getState();
    if (current.activeFeature === activeFeature) return;
    setState({ ...current, activeFeature });
  },

  /** Show a screen above the current one. */
  phonePush(route: PhoneRoute): void {
    const current = getState();
    setState({
      ...current,
      phone: { ...current.phone, stack: [...current.phone.stack, route], direction: 'push' },
    });
  },

  /** Back: drop the top screen; at a root, Trends and You return to Today, as in the app. */
  phonePop(): void {
    const { phone } = getState();
    if (phone.stack.length > 0) {
      return setState({
        ...getState(),
        phone: { ...phone, stack: phone.stack.slice(0, -1), direction: 'pop' },
      });
    }
    if (phone.tab !== 'today') {
      setState({ ...getState(), phone: { ...phone, tab: 'today', direction: 'tab' } });
    }
  },

  /** Switch root tab. Choosing the current tab returns to its root. */
  phoneSelectTab(tab: PhoneTab): void {
    const current = getState();
    if (current.phone.tab === tab && current.phone.stack.length === 0) return;
    setState({ ...current, phone: { ...current.phone, tab, stack: [], direction: 'tab' } });
  },

  setPhoneDay(day: string): void {
    const next = clampDay(day, ...dayBounds());
    const current = getState();
    if (current.phone.day === next) return;
    setState({ ...current, phone: { ...current.phone, day: next } });
  },

  /**
   * Move the phone's day by whole days from the day it shows now. The step
   * reads the store, so fast clicks never land twice on the same neighbour.
   */
  stepPhoneDay(direction: -1 | 1): void {
    const current = getState();
    const next = clampDay(addDays(current.phone.day, direction), ...dayBounds());
    if (next === current.phone.day) return;
    setState({ ...current, phone: { ...current.phone, day: next } });
  },
};

/** Back to the page-load state: Overview, latest day, 30 days, pre-sync, plain numerals. */
export function resetDemoStore(): void {
  setState(getInitialState());
}
