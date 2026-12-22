'use client';

import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { useSyncExternalStore } from 'react';
import { SlidingNumber } from '@shared/components/motion/sliding-number';
import { cn } from '@shared/lib/utils';

const noSubscription = () => () => {};

/**
 * A number that changes with the selection. The first render (server and
 * hydration) is plain text so the static frame shows real values; after
 * hydration it slides between values. A null reads "n/a"; a zero stays 0.
 */
export function Value({ value, className }: { value: number | null; className?: string }) {
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const reduced = usePrefersReducedMotion();

  if (value === null) return <span className={className}>n/a</span>;
  if (!hydrated || reduced) return <span className={cn('tabular-nums', className)}>{value}</span>;
  return (
    <span className={cn('inline-flex tabular-nums', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex">
        <SlidingNumber value={value} />
      </span>
    </span>
  );
}
