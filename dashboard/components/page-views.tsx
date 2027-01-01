'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const siteId = process.env.NEXT_PUBLIC_RYBBIT_SITE_ID;

/**
 * Counts page views in Rybbit. It does not load Rybbit's script: these pages hold the
 * sign-in and health data, and that script can record the screen, clicks and errors.
 */
export function PageViews() {
  const pathname = usePathname();
  useEffect(() => {
    // The head script hides a page that it is redirecting away from.
    if (!siteId || process.env.NODE_ENV !== 'production' || document.documentElement.hidden) return;
    fetch('https://heartbeat.anshuman115.in/beat/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'pageview',
        site_id: siteId,
        hostname: location.hostname,
        pathname,
        referrer: document.referrer,
        language: navigator.language,
        screenWidth: screen.width,
        screenHeight: screen.height,
      }),
      keepalive: true,
    }).catch(() => {}); // A blocked or failed count must not show up as an error.
  }, [pathname]);
  return null;
}
