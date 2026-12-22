import { Brand } from '@shared/components/brand';
import { ReadinessHero } from '@shared/components/dashboard/readiness-hero';
import { getDemo } from '@shared/lib/store/demo-data';

export default function Page() {
  // The day before the latest one, which is still waiting for its score.
  const day = getDemo().pre.days.at(-2)!;

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-6 p-6">
      <Brand kind="wordmark" height={32} priority />
      <h1 className="text-h2 font-bold">Heliolytics dashboard</h1>
      <ReadinessHero day={day} />
    </main>
  );
}
