'use client';

import { useReducedMotion } from 'motion/react';
import DotGrid from '@/components/effects/dot-grid';
import { LightRays } from '@/components/effects/light-rays';
import { NoiseTexture } from '@/components/effects/noise-texture';
import { useMediaQuery } from '@/components/home/hero-media';

const fadeDown = 'linear-gradient(to bottom, var(--ink) 55%, transparent)';
const dotMask = 'radial-gradient(ellipse 80% 75% at 50% 28%, var(--ink), transparent)';

/** Hero atmosphere: dot field under faint noise, with a few warm rays falling toward the dashboard. */
export function HeroBackdrop() {
  const reduce = useReducedMotion() ?? false;
  const touch = useMediaQuery('(hover: none)');

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[880px]"
      style={{ maskImage: fadeDown, WebkitMaskImage: fadeDown }}
    >
      <div className="absolute inset-0" style={{ maskImage: dotMask, WebkitMaskImage: dotMask }}>
        <DotGrid
          dotSize={3}
          gap={21}
          opacity={0.9}
          proximity={130}
          strength={0.6}
          swell={0.6}
          stretch={0.2}
          glow={0.2}
          intro={!reduce}
          clickShock={false}
          mouseInteraction={!touch && !reduce}
          paused={reduce}
        />
      </div>
      <LightRays
        count={5}
        speed={20}
        blur={30}
        length="640px"
        color="color-mix(in srgb, var(--ink) 18%, transparent)"
      />
      <NoiseTexture frequency={0.9} octaves={3} className="opacity-[0.05] dark:opacity-[0.05]" />
    </div>
  );
}
