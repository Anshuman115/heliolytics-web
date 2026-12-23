'use client';

import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Backlight } from '@/components/effects/backlight';
import { BorderBeam } from '@/components/effects/border-beam';
import { ProgressiveBlur } from '@/components/effects/progressive-blur';
import { useMediaQuery, usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';

/** Distance from the viewport top, in px, at which the dashboard reaches its flat state (just under the nav). */
const FLAT_AT = 96;
/** Reveal progress at which the dashboard counts as revealed, and where it resets on the way back up. */
const REVEALED = 0.98;
const RESET = 0.55;
const BEAM_SECONDS = 2.2;
const BEAM_FADE = { opacity: [0, 1, 1, 0], times: [0, 0.06, 0.9, 1] };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Scroll-linked reveal: the dashboard starts slightly receded and lit, and settles flat as the page scrolls.
 * No pinning, no scroll hijack; below 768px and under reduced motion the CSS forces the final state.
 */
export function HeroReveal({ children }: { children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const wide = useMediaQuery('(min-width: 768px)');
  const animated = wide && !reduce;

  const { scrollY } = useScroll();
  const distance = useMotionValue(480);
  const progress = useTransform(() => clamp01(scrollY.get() / distance.get()));
  const rotateX = useTransform(progress, [0, 1], [18, 0]);
  const scale = useTransform(progress, [0, 1], [0.92, 1]);
  const y = useTransform(progress, [0, 1], [12, 0]);
  const frameLight = useTransform(progress, [0, 1], [1, 0]);

  const [revealed, setRevealed] = useState(false);
  useMotionValueEvent(progress, 'change', (v) => {
    setRevealed((was) => (v >= REVEALED ? true : v <= RESET ? false : was));
  });

  useEffect(() => {
    const measure = () => {
      const el = outerRef.current;
      if (!el) return;
      distance.set(Math.max(200, el.getBoundingClientRect().top + window.scrollY - FLAT_AT));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [distance]);

  return (
    <div ref={outerRef} className="relative mx-auto max-w-content">
      {animated && !revealed && (
        <motion.div
          aria-hidden
          style={{ opacity: frameLight }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-[14vh] bg-linear-to-t from-bg/80 to-transparent"
        >
          <ProgressiveBlur height="100%" />
        </motion.div>
      )}

      <div className="relative [perspective:1400px]">
        <motion.div
          style={{ rotateX, scale, y }}
          className="relative origin-center max-md:transform-none! motion-reduce:transform-none!"
        >
          <Backlight blur={44} className="pointer-events-none absolute inset-0 -z-10 opacity-70 max-md:opacity-30 [&>div]:h-full [&>svg]:absolute">
            <div className="h-full w-full rounded-card bg-ac/20" />
          </Backlight>
          {children}
          <motion.span
            aria-hidden
            style={{ opacity: frameLight }}
            className="pointer-events-none absolute inset-0 rounded-card bg-linear-to-b from-ink/[0.06] via-transparent to-transparent to-35% ring-1 ring-inset ring-ink/10"
          />
          {animated && revealed && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-clip rounded-card"
              initial={{ opacity: 0 }}
              animate={BEAM_FADE}
              transition={{ duration: BEAM_SECONDS, ease: 'linear' }}
            >
              <BorderBeam size={26} style={{ width: 160 }} transition={{ repeat: 0, duration: BEAM_SECONDS, ease: 'easeInOut' }} />
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
