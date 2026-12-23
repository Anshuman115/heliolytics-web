'use client';

import { Check, RefreshCw } from 'lucide-react';
import { TransitionPanel } from '@shared/components/motion/transition-panel';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { useDemoState } from '@/lib/store';

const variants = {
  enter: { opacity: 0, y: 8 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 },
};

/** The in-phone toast: `Upload complete`, or `Nothing new to sync` on a repeat run. */
export function SyncToast() {
  const phase = useDemoState((state) => state.sync.phase);
  const reduced = usePrefersReducedMotion();
  const label =
    phase === 'complete' ? 'Upload complete' : phase === 'nothingNew' ? 'Nothing new to sync' : null;
  const Icon = phase === 'nothingNew' ? RefreshCw : Check;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 bottom-[92px] z-20 flex justify-center"
    >
      <TransitionPanel
        activeIndex={label === null ? 0 : 1}
        variants={variants}
        transition={{ duration: reduced ? 0 : 0.2, ease: 'easeOut' }}
      >
        <span key="empty" />
        <span
          key="toast"
          role="status"
          className="inline-flex h-[35px] items-center gap-2 rounded-pill bg-ink px-3.5 text-sm font-bold text-bg"
        >
          {label !== null && <Icon aria-hidden className="size-[15px] text-ac" />}
          {label}
        </span>
      </TransitionPanel>
    </div>
  );
}
