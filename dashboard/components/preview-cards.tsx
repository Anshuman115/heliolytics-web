import { ContributorsCard } from '@shared/components/dashboard/contributors-card';
import { OverviewCharts } from '@shared/components/dashboard/overview-charts';
import { ReadinessHero } from '@shared/components/dashboard/readiness-hero';
import { dayAt, rangeDays } from '@shared/lib/dashboard/days';
import { DAYS, LATEST_SCORED_DAY } from '@/lib/demo';

export function PreviewCards() {
  const day = dayAt(DAYS, LATEST_SCORED_DAY)!;

  return (
    <div className="absolute top-5 left-5 flex w-[max(calc(100%+6rem),42rem)] flex-col gap-3 lg:top-16 lg:left-16">
      <ReadinessHero day={day} numberStyle="plain" />
      <OverviewCharts days={rangeDays(DAYS, LATEST_SCORED_DAY, 30)} windowEnd={LATEST_SCORED_DAY} />
      <ContributorsCard day={day} />
    </div>
  );
}
