'use client';

import { AnimatedBackground } from '@shared/components/motion/animated-background';
import { MagicCard } from '@/components/effects/magic-card';
import { IconTile } from '@shared/components/icons/icon-tile';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { cn } from '@shared/lib/utils';
import { FEATURE_DESCRIPTIONS, type FeatureDescription } from './descriptions';
import type { FeatureActivation } from './use-phone-feature-sync';

export type FeatureListProps = {
  activeId: string | null;
  onActivate: (feature: FeatureDescription, mode: FeatureActivation) => void;
  onLeave: () => void;
};

/**
 * The adapted Features With Panel list: the same numbered, sticky-panel layout,
 * with Magic Cards as items, the active marker as an Animated Background, and a
 * horizontal selector above the phone on small screens.
 */
export function FeatureList({ activeId, onActivate, onLeave }: FeatureListProps) {
  const reduced = usePrefersReducedMotion();

  return (
    <div
      role="list"
      aria-label="What the app does"
      className="-mx-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:snap-none lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
    >
      <AnimatedBackground
        className="rounded-card bg-ac/10"
        defaultValue={activeId ?? ''}
        transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
      >
        {FEATURE_DESCRIPTIONS.map((feature) => {
          const active = activeId === feature.id;
          return (
            <MagicCard
              key={feature.id}
              data-id={feature.id}
              data-active={active ? 'true' : undefined}
              role="listitem"
              gradientColor="var(--ac)"
              gradientOpacity={0.12}
              gradientSize={220}
              className={cn(
                'w-60 shrink-0 snap-start rounded-card [--background:var(--card)] lg:w-full',
                active ? 'border-ac/40' : undefined,
              )}
            >
              <button
                type="button"
                aria-label={feature.title}
                aria-current={active ? 'true' : undefined}
                data-feature-id={feature.id}
                onClick={() => onActivate(feature, 'now')}
                onFocus={() => onActivate(feature, 'now')}
                onBlur={onLeave}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') onActivate(feature, 'hover');
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType !== 'mouse') return;
                  // A hovered item can shift under a still pointer while the
                  // phone navigates; leaving only counts once it is outside.
                  const rect = event.currentTarget.getBoundingClientRect();
                  const inside =
                    event.clientX >= rect.left &&
                    event.clientX <= rect.right &&
                    event.clientY >= rect.top &&
                    event.clientY <= rect.bottom;
                  if (!inside) onLeave();
                }}
                className="flex w-full items-start gap-3 rounded-card px-3.5 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac focus-visible:ring-inset"
              >
                <IconTile icon={feature.icon} className={active ? 'bg-ac text-onac' : undefined} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-title font-semibold text-ink">{feature.title}</span>
                  <span className="hidden text-body leading-snug text-mut lg:block">{feature.copy}</span>
                </span>
              </button>
            </MagicCard>
          );
        })}
      </AnimatedBackground>
    </div>
  );
}
