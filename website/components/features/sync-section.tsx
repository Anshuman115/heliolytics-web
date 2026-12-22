'use client';

import { useEffect, useState } from 'react';
import { Bluetooth, RefreshCw } from 'lucide-react';
import { NoiseTexture } from '@/components/effects/noise-texture';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { AnimatedListItem } from '@/components/motion/animated-list';
import { SYNC_KINDS } from '@shared/lib/demo';
import { CapabilityHeading } from './capability-heading';
import { FeatureReveal } from './feature-reveal';

const STEP_MS = 160;

/** BLE sync: the sixteen data kinds arriving in order. */
export function SyncSection() {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(1);
  const visible = reduced ? SYNC_KINDS.length : shown;

  useEffect(() => {
    if (reduced || shown >= SYNC_KINDS.length) return;
    const timer = setTimeout(() => setShown((count) => count + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [reduced, shown]);

  return (
    <FeatureReveal delay={0.05}>
      <section aria-labelledby="capability-sync-title" className="mx-auto flex max-w-2xl flex-col items-center">
        <CapabilityHeading id="capability-sync-title" icon={Bluetooth} title="BLE sync" align="center">
          Sixteen data kinds over Bluetooth, uploaded raw, and parsed on your server.
        </CapabilityHeading>

        <div className="relative mt-6 w-full overflow-hidden rounded-card border border-line bg-card p-4 md:p-5">
          <NoiseTexture className="opacity-20" noiseOpacity={0.4} />
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-caption font-medium tracking-caps text-mut uppercase">Sync details</span>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm tabular-nums text-mut">
                  {visible} of {SYNC_KINDS.length}
                </span>
                {!reduced && (
                  <button
                    type="button"
                    onClick={() => setShown(1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-chip border border-line px-2.5 py-1 text-sm text-mut outline-none hover:border-mut hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
                  >
                    <RefreshCw aria-hidden className="size-3.5" />
                    Replay sync
                  </button>
                )}
              </div>
            </div>

            <ol aria-label="Sixteen sync kinds" className="flex flex-col gap-1.5 text-left">
              {SYNC_KINDS.slice(0, visible).map((kind, index) => {
                const row = (
                  <div className="flex items-center gap-3 rounded-md bg-well/50 px-3 py-2">
                    <span aria-hidden className="w-5 shrink-0 font-mono text-caption tabular-nums text-mut">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1 text-body text-ink">{kind.label}</span>
                    <span className="shrink-0 font-mono text-caption tabular-nums text-mut">
                      {kind.rows} {kind.rows === 1 ? 'row' : 'rows'}
                    </span>
                  </div>
                );
                return (
                  <li key={kind.id}>
                    {reduced ? row : <AnimatedListItem>{row}</AnimatedListItem>}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>
    </FeatureReveal>
  );
}
