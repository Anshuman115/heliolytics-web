import { Smartphone } from 'lucide-react';
import { Iphone } from '@/components/device/iphone';
import { PhoneShell } from '@/components/phone/phone-shell';
import { SyncBeam } from '@/components/phone/strap/sync-beam';
import { IconTile } from '@/components/icons/icon-tile';

export function AppSection() {
  return (
    <section
      id="app"
      aria-labelledby="app-title"
      className="mx-auto flex min-h-[60vh] max-w-content flex-col items-center gap-4 px-5 py-section"
    >
      <IconTile icon={Smartphone} />
      <h2 id="app-title" className="text-m-h2 font-bold">
        Android app
      </h2>
      <p className="max-w-prose text-center text-m-lead text-mut">
        The app runs on Android. Tap through the replica below with sample data; the real app talks to your own server.
      </p>
      <div className="relative w-full max-w-[420px]">
        <Iphone
          role="region"
          aria-label="Interactive demo of the Heliolytics Android app (sample data)"
          screen={<PhoneShell />}
        />
        <SyncBeam />
      </div>
    </section>
  );
}
