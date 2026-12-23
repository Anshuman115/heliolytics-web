'use client';

import { Smartphone } from 'lucide-react';
import { BlurFade } from '@/components/motion/blur-fade';
import { IconTile } from '@shared/components/icons/icon-tile';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { FeatureList } from '@/components/phone-section/feature-list';
import { PhoneStage } from '@/components/phone-section/phone-stage';
import { usePhoneFeatureSync } from '@/components/phone-section/use-phone-feature-sync';
import FeaturesWithPanel from '@/components/sections/features-with-panel';

/** Without scripts the entrance never runs, so keep the descriptions readable. */
const NO_SCRIPT_CSS =
  '.app-reveal,.app-reveal *{opacity:1!important;filter:none!important;transform:none!important}';

/**
 * The homepage app section: the adapted Features With Panel, with descriptions
 * left and the live phone right; on small screens the descriptions become a
 * horizontal selector above the phone.
 */
export function AppSection() {
  const reduced = usePrefersReducedMotion();
  const { currentScreen, activeId, regions, activate, leave } = usePhoneFeatureSync();

  return (
    <FeaturesWithPanel
      id="app"
      labelledBy="app-title"
      screen={currentScreen}
      className="mx-auto max-w-content px-5 py-section"
      head={
        <>
          <noscript>
            <style>{NO_SCRIPT_CSS}</style>
          </noscript>
          <BlurFade
            inView
            direction="up"
            offset={reduced ? 0 : 14}
            duration={reduced ? 0 : 0.5}
            className="app-reveal"
          >
            <header className="flex flex-col items-center gap-4 text-center lg:items-start lg:text-left">
              <IconTile icon={Smartphone} />
              <h2 id="app-title" className="text-m-h2 font-bold">
                Android app
              </h2>
              <p className="max-w-prose text-m-lead text-mut">
                The app runs on Android. Tap through the replica with sample data; the real app talks to your own
                server.
              </p>
            </header>
          </BlurFade>
        </>
      }
      items={
        <BlurFade
          inView
          direction="up"
          offset={reduced ? 0 : 14}
          duration={reduced ? 0 : 0.5}
          className="app-reveal"
        >
          <div className="mt-8">
            <FeatureList activeId={activeId} onActivate={activate} onLeave={leave} />
          </div>
        </BlurFade>
      }
      panel={
        <>
          <PhoneStage regions={regions} onInteract={leave} />
          <p className="mx-auto mt-5 max-w-[420px] text-center text-caption text-mut">
            Sample data. The app is for Android; this frame is presentation only.
          </p>
        </>
      }
    />
  );
}
