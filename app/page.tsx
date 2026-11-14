import { DashboardApp } from '@/components/dashboard/DashboardApp';
import { SNAPSHOT_DAYS } from '@/components/dashboard/model';
import { SyncStatusBar } from '@/components/dashboard/SyncStatusBar';
import { loadSnapshot } from '@/lib/api';
import { istRange } from '@/lib/dates';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { snapshot, failures } = await loadSnapshot(istRange(SNAPSHOT_DAYS));
  const coverageFailure = failures.find((failure) => failure.read === 'coverage');
  const dataFailures = failures.filter((failure) => failure.read !== 'coverage');

  return (
    <main className="page-shell">
      <SyncStatusBar coverage={snapshot.coverage} error={coverageFailure?.message} />

      {dataFailures.length > 0 ? (
        <div className="mb-6 space-y-2 rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4 text-amber-100">
          <p className="font-bold">Some signals are unavailable</p>
          {dataFailures.map((failure) => (
            <p key={failure.read} className="text-sm text-amber-200/90">
              {failure.label}: {failure.message}
            </p>
          ))}
        </div>
      ) : null}

      <DashboardApp snapshot={snapshot} />
    </main>
  );
}
