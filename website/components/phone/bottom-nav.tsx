'use client';

import { Grip, House, User } from 'lucide-react';
import { AnimatedBackground } from '@/components/motion/animated-background';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { demoActions, useDemoState, type PhoneTab } from '@shared/lib/store';

const TABS = [
  { id: 'today', label: 'Today', Icon: House },
  { id: 'trends', label: 'Trends', Icon: Grip },
  { id: 'you', label: 'You', Icon: User },
] as const;

/** The app's bottom nav: three 52 x 40 tabs on a 54 high bar, the active one a navon chip. */
export function PhoneNav() {
  const tab = useDemoState((state) => state.phone.tab);
  const reduced = usePrefersReducedMotion();

  return (
    <nav aria-label="Phone tabs" className="flex h-[54px] shrink-0 items-center justify-around">
      <AnimatedBackground
        className="rounded-chip bg-navon"
        defaultValue={tab}
        transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
        onValueChange={(id) => {
          if (id) demoActions.phoneSelectTab(id as PhoneTab);
        }}
      >
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            data-id={id}
            aria-label={label}
            aria-current={tab === id ? 'page' : undefined}
            className="h-10 w-13 items-center justify-center rounded-chip text-nav outline-none data-[checked=true]:text-ac focus-visible:ring-2 focus-visible:ring-ac"
          >
            <Icon aria-hidden className="size-[22px]" strokeWidth={1.8} />
          </button>
        ))}
      </AnimatedBackground>
    </nav>
  );
}
