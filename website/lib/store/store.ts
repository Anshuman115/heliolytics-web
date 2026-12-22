import { useSyncExternalStore } from 'react';
import { addDays, initialSyncState, syncReducer, type DemoDataset, type SyncEvent, type SyncState } from '../demo';
import { clampDay, firstDay } from './days';
import { demoAnchor, getDemo } from './demo-data';

export type DashboardTab = 'overview' | 'sleep' | 'activity' | 'vitals';
export type DashboardRange = 7 | 30;

/** The dashboard replica's selection. `windowEnd` is the last day of the visible window. */
export type DashboardSelection = {
  tab: DashboardTab;
  day: string;
  range: DashboardRange;
  windowEnd: string;
};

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

export type NumberStyle = 'plain' | 'dots';

export type DemoState = {
  /** Which dataset is shown follows `sync.dataset`: use `useDemoDataset`. */
  sync: SyncState;
  phone: PhoneNav;
  dashboard: DashboardSelection;
  numberStyle: NumberStyle;
  /** Id of the feature description the phone and the list agree on. */
  activeFeature: string | null;
};

/** Days drawn by the 30-dot grid. */
export const DOT_COUNT = 30;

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

/** Lowest allowed window end for a range: the window must start on the first day. */
export function minWindowEnd(dataset: DemoDataset, range: DashboardRange): string {
  return addDays(firstDay(dataset), range - 1);
}

function currentDataset(): DemoDataset {
  return datasetFor(getState().sync);
}

function updateDashboard(change: Partial<DashboardSelection>): void {
  const current = getState();
  const dashboard = { ...current.dashboard, ...change };
  const unchanged = (Object.keys(dashboard) as (keyof DashboardSelection)[]).every(
    (key) => dashboard[key] === current.dashboard[key],
  );
  if (unchanged) return;
  setState({ ...current, dashboard });
}

function dayWindowStart(windowEnd: string): string {
  return addDays(windowEnd, -(DOT_COUNT - 1));
}

export const demoActions = {
  dispatchSync(event: SyncEvent): void {
    const current = getState();
    const sync = syncReducer(current.sync, event);
    if (sync === current.sync) return;
    setState({ ...current, sync });
  },

  setTab(tab: DashboardTab): void {
    updateDashboard({ tab });
  },

  /**
   * Select a day. The 30-dot window follows so the selected dot stays visible:
   * a later day pulls the window end forward, an earlier one slides it back.
   */
  setDay(day: string): void {
    const dataset = currentDataset();
    const next = clampDay(day, firstDay(dataset), dataset.anchor);
    const { windowEnd } = getState().dashboard;
    if (next > windowEnd) return updateDashboard({ day: next, windowEnd: next });
    if (next < dayWindowStart(windowEnd)) {
      return updateDashboard({ day: next, windowEnd: clampDay(addDays(next, DOT_COUNT - 1), next, dataset.anchor) });
    }
    updateDashboard({ day: next });
  },

  /** Change the range. The window end is kept, raised if the longer window would start before the first day. */
  setRange(range: DashboardRange): void {
    const dataset = currentDataset();
    const { windowEnd, day } = getState().dashboard;
    const nextEnd = clampDay(windowEnd, minWindowEnd(dataset, range), dataset.anchor);
    const windowStart = addDays(nextEnd, -(range - 1));
    updateDashboard({
      range,
      windowEnd: nextEnd,
      day: day >= windowStart && day <= nextEnd ? day : nextEnd,
    });
  },

  /** Move the window by one range length, never past the latest day or before the first. */
  stepWindow(direction: 'prev' | 'next'): void {
    const dataset = currentDataset();
    const { windowEnd, range } = getState().dashboard;
    const shifted = addDays(windowEnd, direction === 'next' ? range : -range);
    const nextEnd = clampDay(shifted, minWindowEnd(dataset, range), dataset.anchor);
    updateDashboard({ windowEnd: nextEnd, day: nextEnd });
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
    const dataset = currentDataset();
    const next = clampDay(day, firstDay(dataset), dataset.anchor);
    const current = getState();
    if (current.phone.day === next) return;
    setState({ ...current, phone: { ...current.phone, day: next } });
  },

  /**
   * Move the phone's day by whole days from the day it shows now. The step
   * reads the store, so fast clicks never land twice on the same neighbour.
   */
  stepPhoneDay(direction: -1 | 1): void {
    const dataset = currentDataset();
    const current = getState();
    const next = clampDay(addDays(current.phone.day, direction), firstDay(dataset), dataset.anchor);
    if (next === current.phone.day) return;
    setState({ ...current, phone: { ...current.phone, day: next } });
  },
};

/** Back to the page-load state: Overview, latest day, 30 days, pre-sync, plain numerals. */
export function resetDemoStore(): void {
  setState(getInitialState());
}
