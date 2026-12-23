'use client';

import type { ReactNode } from 'react';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { BlurFade } from '@/components/motion/blur-fade';
import { cn } from '@shared/lib/utils';

/**
 * The one entrance primitive for the capability sections: Blur Fade on scroll.
 * Reduced motion renders the final state at once (no blur, offset or duration).
 */
export function FeatureReveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const motion = reduced
    ? { blur: '0px', offset: 0, duration: 0, delay: 0 }
    : { blur: '8px', offset: 10, duration: 0.45, delay };

  return (
    <BlurFade direction="up" className={cn('feature-reveal', className)} {...motion}>
      {children}
    </BlurFade>
  );
}
