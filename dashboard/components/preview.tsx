'use client';

import dynamic from 'next/dynamic';

// Loaded after the page is interactive, so the chart code never delays the choices.
const PreviewCards = dynamic(() => import('./preview-cards').then((module) => module.PreviewCards), { ssr: false });

/** Real demo cards, oversized on purpose so the window edge crops them. */
export function Preview() {
  return (
    <div aria-hidden inert className="relative h-80 overflow-hidden border-t border-line lg:h-auto lg:border-t-0 lg:border-l">
      <PreviewCards />
    </div>
  );
}
