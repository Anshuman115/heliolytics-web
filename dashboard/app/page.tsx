import { Brand } from '@shared/components/brand';
import { ReadinessHero } from '@shared/components/dashboard/readiness-hero';
import { buildDemo, DEMO_SEED, healthDay } from '@shared/lib/demo';

export default function Page() {
  const { pre } = buildDemo({ seed: DEMO_SEED, anchor: process.env.NEXT_PUBLIC_DEMO_ANCHOR! });
  // The day before the latest one, which is still waiting for its score.
  const day = healthDay(pre.days.at(-2)!);

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-6 p-6">
      <Brand kind="wordmark" height={32} priority />
      <h1 className="text-h2 font-bold">Heliolytics dashboard</h1>
      <ReadinessHero day={day} numberStyle="plain" />
    </main>
  );
}
