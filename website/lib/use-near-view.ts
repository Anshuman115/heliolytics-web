'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Loads a module once the host element comes within `margin` px of the viewport,
 * and returns it. The chunk stays out of the first request until then; a load
 * that never arrives (or fails) leaves the caller on its static rendering.
 * `load` must be stable — define it at module scope, not inline. Set `immediate`
 * for a deep link that already asks for the content (a `#phone=` screen, say),
 * so the first paint of that section is complete.
 */
export function useNearViewModule<M>(
  hostRef: RefObject<HTMLElement | null>,
  load: () => Promise<M>,
  { margin = 600, immediate = false }: { margin?: number; immediate?: boolean } = {},
): M | null {
  const [loadedModule, setModule] = useState<M | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const start = () => {
      load()
        .then((loaded) => {
          if (!cancelled) setModule(loaded);
        })
        .catch(() => {
          // The static rendering is the fallback; retrying on scroll would only delay it.
        });
    };

    if (immediate || typeof IntersectionObserver === 'undefined') {
      start();
      return () => {
        cancelled = true;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: `${margin}px 0px` },
    );
    observer.observe(host);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [hostRef, load, margin, immediate]);

  return loadedModule;
}
