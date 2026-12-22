'use client';

import { useEffect, useRef, useState } from 'react';
import { TransitionPanel } from '@shared/components/motion/transition-panel';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { demoActions, useDemoDataset, useDemoState, type PhoneDirection } from '@/lib/store';
import { dayAt } from '@shared/lib/dashboard/days';
import { PhoneNav } from './bottom-nav';
import { ScreenBody as ScreenChrome, ScreenHeader } from './chrome';
import { PhonePortalContext } from './phone-portal';
import { rootScreenFor, screenFor, type PhoneScreenDef } from './screen-registry';
import { SyncToast } from './strap/sync-toast';
import { toneForVerdict } from './labels';
import { TodayScreen } from './today/today-screen';
import { useScreenGroups, type ScreenGroups } from './use-screen-groups';

const variants = {
  enter: (direction: PhoneDirection) => ({
    x: direction === 'push' ? 28 : direction === 'pop' ? -28 : 0,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit: (direction: PhoneDirection) => ({
    x: direction === 'push' ? -28 : direction === 'pop' ? 28 : 0,
    opacity: 0,
  }),
};

/**
 * The current screen. Groups outside the Today tab arrive with their own chunk
 * once the phone is near the viewport; until then the panel keeps its size.
 */
function ScreenBody({
  screen,
  onBack,
  groups,
}: {
  screen: PhoneScreenDef;
  onBack: (() => void) | null;
  groups: ScreenGroups | null;
}) {
  if (screen.group === 'today') return <TodayScreen />;
  // A screen can open before its group's code has loaded; its header (with Back)
  // keeps the push transition whole, and the real screen takes over in the same slot.
  if (!groups) {
    return (
      <ScreenChrome>
        <ScreenHeader title={screen.title} onBack={onBack} />
      </ScreenChrome>
    );
  }

  switch (screen.group) {
    case 'detail':
      return <groups.DetailScreens screen={screen} onBack={onBack} />;
    case 'trends':
      return <groups.TrendsScreens screen={screen} onBack={onBack} />;
    case 'metrics':
      return <groups.MetricScreens screen={screen} onBack={onBack} />;
    case 'you-settings':
      return <groups.YouScreens screen={screen} onBack={onBack} />;
    case 'strap-sync':
      return <groups.StrapScreens screen={screen} onBack={onBack} />;
    default:
      return <groups.LayoutOnlyScreens screen={screen} onBack={onBack} />;
  }
}

/** The app's screen size, px; the canvas is scaled to the frame's width. */
const LOGICAL_WIDTH = 389.5;
const LOGICAL_HEIGHT = 843.5;

/**
 * The phone's screen: the day tone, the stack of screens with the app's push
 * and pop direction, the bottom nav at the root tabs, and the element sheets
 * mount into.
 */
export function PhoneShell() {
  const phone = useDemoState((state) => state.phone);
  const dataset = useDemoDataset();
  const reduced = usePrefersReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  const [scale, setScale] = useState(1);
  const linked = useRef(false);
  const groups = useScreenGroups(hostRef);

  useEffect(() => {
    setPortal(screenRef.current);
  }, []);

  // The screen keeps the app's logical size and scales with the frame, so the
  // 30-dot rows and card padding stay proportional at every width.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const update = () => setScale(host.clientWidth / LOGICAL_WIDTH);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  // `#phone=<id>` opens one screen, so a screen can be linked and every
  // registry id is reachable before its own package adds an entry.
  useEffect(() => {
    if (linked.current) return;
    linked.current = true;
    const match = /^#phone=(.+)$/.exec(window.location.hash);
    if (!match) return;
    const id = decodeURIComponent(match[1] ?? '');
    if (id === 'today' || id === 'trends' || id === 'you') demoActions.phoneSelectTab(id);
    else if (id) demoActions.phonePush({ id });
  }, []);

  const tone = toneForVerdict(dayAt(dataset.days, phone.day)?.readiness.verdict ?? null);
  const screens: PhoneScreenDef[] = [rootScreenFor(phone.tab), ...phone.stack.map((route) => screenFor(route.id))];
  const depth = screens.length - 1;

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden bg-bg">
      <div
        ref={screenRef}
        data-phone-screen=""
        data-tone={tone === 'off' ? 'off' : undefined}
        style={{ width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT, transform: `scale(${scale})` }}
        className="absolute top-0 left-0 flex flex-col overflow-hidden bg-bg [transform-origin:top_left]"
      >
        <PhonePortalContext.Provider value={portal}>
          <div className="min-h-0 flex-1">
            <TransitionPanel
              className="h-full"
              style={{ height: '100%' }}
              activeIndex={depth}
              custom={phone.direction}
              variants={variants}
              transition={{ duration: reduced ? 0 : 0.22, ease: 'easeOut' }}
            >
              {screens.map((screen, index) => (
                <ScreenBody
                  key={index}
                  screen={screen}
                  groups={groups}
                  onBack={index > 0 || phone.tab !== 'today' ? () => demoActions.phonePop() : null}
                />
              ))}
            </TransitionPanel>
          </div>
          <SyncToast />
          {depth === 0 && <PhoneNav />}
        </PhonePortalContext.Provider>
      </div>
    </div>
  );
}
