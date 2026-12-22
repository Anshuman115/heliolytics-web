import type { RefObject } from 'react';
import type * as ScreenGroupsModule from './screen-groups';
import { useNearViewModule } from '@/lib/use-near-view';

/** The exported screens of the groups module; a type-only import, so nothing loads early. */
export type ScreenGroups = typeof ScreenGroupsModule;

const loadGroups = () => import('./screen-groups');

/**
 * The screens outside the Today tab, loaded once the phone comes near the
 * viewport. They carry the app's charts, so they stay out of the first request;
 * the margin is small enough that the phone section below the fold does not
 * start it at load, and the phone is never tappable before it is in view.
 */
export function useScreenGroups(hostRef: RefObject<HTMLElement | null>): ScreenGroups | null {
  // A #phone= link names a screen other than Today, so that screen has to be there on arrival.
  const deepLinked = typeof window !== 'undefined' && window.location.hash.startsWith('#phone=');
  return useNearViewModule(hostRef, loadGroups, { margin: 250, immediate: deepLinked });
}
