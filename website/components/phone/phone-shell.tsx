'use client';

import { useEffect, useRef, useState } from 'react';
import { TransitionPanel } from '@/components/motion/transition-panel';
import { usePrefersReducedMotion } from '@/components/home/hero-media';
import { dayAt, demoActions, useDemoDataset, useDemoState, type PhoneDirection } from '@/lib/store';
import { PhoneNav } from './bottom-nav';
import { DetailScreens } from './groups/detail';
import { LayoutOnlyScreens } from './groups/layout-only';
import { MetricScreens } from './groups/metrics';
import { StrapScreens } from './groups/strap-sync';
import { TrendsScreens } from './groups/trends';
import { YouScreens } from './groups/you-settings';
import { PhonePortalContext } from './phone-portal';
import { rootScreenFor, screenFor, type PhoneScreenDef } from './screen-registry';
import { SyncToast } from './strap/sync-toast';
import { toneForVerdict } from './labels';
import { TodayScreen } from './today/today-screen';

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

function ScreenBody({ screen, onBack }: { screen: PhoneScreenDef; onBack: (() => void) | null }) {
  switch (screen.group) {
    case 'today':
      return <TodayScreen />;
    case 'detail':
      return <DetailScreens screen={screen} onBack={onBack} />;
    case 'trends':
      return <TrendsScreens screen={screen} onBack={onBack} />;
    case 'metrics':
      return <MetricScreens screen={screen} onBack={onBack} />;
    case 'you-settings':
      return <YouScreens screen={screen} onBack={onBack} />;
    case 'strap-sync':
      return <StrapScreens screen={screen} onBack={onBack} />;
    default:
      return <LayoutOnlyScreens screen={screen} onBack={onBack} />;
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

  const tone = toneForVerdict(dayAt(dataset, phone.day)?.readiness.verdict ?? null);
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
