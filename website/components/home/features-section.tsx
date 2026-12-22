import { Sparkles } from 'lucide-react';
import { IconTile } from '@shared/components/icons/icon-tile';
import { ActivitySection } from '@/components/features/activity-section';
import { HeartSection } from '@/components/features/heart-section';
import { HistorySection } from '@/components/features/history-section';
import { ReadinessSection } from '@/components/features/readiness-section';
import { SleepSection } from '@/components/features/sleep-section';
import { StressSection } from '@/components/features/stress-section';
import { SyncSection } from '@/components/features/sync-section';

/** Without scripts the scroll entrances never run, so keep every section readable. */
const NO_SCRIPT_CSS =
  '.feature-reveal,.feature-reveal *{opacity:1!important;filter:none!important;transform:none!important}';

export function FeaturesSection() {
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto max-w-content px-5 py-section">
      <noscript>
        <style>{NO_SCRIPT_CSS}</style>
      </noscript>

      <div className="flex flex-col gap-3">
        <IconTile icon={Sparkles} />
        <h2 id="features-title" className="text-m-h2 font-bold tracking-num text-ink">
          What it tracks
        </h2>
        <p className="max-w-prose text-m-lead text-mut">
          Recovery and readiness, sleep, heart rate and HRV, body signals, activity, a year of history and one sync
          path.
        </p>
      </div>

      <div className="mt-12 flex flex-col gap-16 md:mt-16 md:gap-24">
        <ReadinessSection />
        <SleepSection />
        <HeartSection />
        <StressSection />
        <ActivitySection />
        <HistorySection />
        <SyncSection />
      </div>
    </section>
  );
}
