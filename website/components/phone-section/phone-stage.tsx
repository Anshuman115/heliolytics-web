'use client';

import { Iphone } from '@/components/device/iphone';
import { Backlight } from '@/components/effects/backlight';
import { PhoneShell } from '@/components/phone/phone-shell';
import { SyncBeam } from '@/components/phone/strap/sync-beam';
import { PhoneHighlight } from './phone-highlight';

export type PhoneStageProps = {
  regions: readonly string[];
  /** A visitor's own pointer or keyboard work in the phone cancels a pending hover. */
  onInteract: () => void;
};

/** The frame, its one Backlight glow, the live replica and the highlight layer. */
export function PhoneStage({ regions, onInteract }: PhoneStageProps) {
  return (
    <div
      className="relative isolate mx-auto w-full max-w-[420px]"
      onPointerDown={onInteract}
      onFocusCapture={onInteract}
    >
      <Backlight
        blur={44}
        className="pointer-events-none absolute inset-0 -z-10 opacity-70 max-md:opacity-40 [&>div]:h-full [&>svg]:absolute"
      >
        <div className="h-full w-full rounded-screen bg-ac/20" />
      </Backlight>
      <Iphone
        className="relative z-10"
        role="region"
        aria-label="Interactive demo of the Heliolytics Android app (sample data)"
        screen={
          <div className="relative h-full w-full">
            <PhoneShell />
            <PhoneHighlight regions={regions} />
          </div>
        }
      />
      <SyncBeam />
    </div>
  );
}
