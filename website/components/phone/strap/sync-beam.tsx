'use client';

import { BorderBeam } from '@/components/effects/border-beam';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { useDemoState } from '@shared/lib/store';
import { isSyncRunningPhase } from '@shared/lib/store/sync-driver';

/**
 * The one Border Beam that marks a running sync on the phone frame. It is
 * mounted over the screen rect and removed at completion and under reduced
 * motion.
 */
export function SyncBeam() {
  const phase = useDemoState((state) => state.sync.phase);
  const reduced = usePrefersReducedMotion();
  if (reduced || !isSyncRunningPhase(phase)) return null;

  return (
    <div
      data-sync-beam=""
      aria-hidden
      className="pointer-events-none absolute z-10"
      style={{
        left: '4.907%',
        top: '2.183%',
        width: '89.95%',
        height: '95.63%',
        borderRadius: '14.3% / 6.6%',
      }}
    >
      <BorderBeam size={160} duration={5} colorFrom="var(--ac)" colorTo="var(--ink)" />
    </div>
  );
}
