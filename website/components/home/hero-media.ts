'use client';

import { useSyncExternalStore } from 'react';

/** Live `matchMedia` result; false on the server so the static HTML never depends on the viewport. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True under `prefers-reduced-motion: reduce`; false on the server and during hydration so both renders match. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
