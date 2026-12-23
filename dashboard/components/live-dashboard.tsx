'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Loadable } from '@shared/components/dashboard/loadable';
import { SyncLine } from '@shared/components/dashboard/sync-status';
import { Button } from '@shared/components/ui/button';
import type { LoadState, SyncFacts } from '@shared/lib/dashboard/context';
import { anchorFromDate } from '@shared/lib/dates';
import { ServerError, signOut, type Coverage } from '@/lib/server/api';
import { latestDay } from '@/lib/server/health';
import { limitedText } from '@/lib/server/messages';
import { readOf } from '@/lib/server/reads';
import { forgetSession, reportRevokeNeeded, type Session } from '@/lib/server/session';
import { AccountMenu } from './account-menu';
import { DashboardHeader } from './dashboard-header';
import { FailureBanner } from './failure-banner';
import { LiveData } from './live-data';
import { LiveProvider, useRead } from './live-provider';
import { useRequiredSession } from './session-guard';

export function LiveDashboard() {
  const session = useRequiredSession();
  if (!session) return null;

  return (
    <LiveProvider key={session.token} session={session}>
      <ConnectedServer session={session} />
    </LiveProvider>
  );
}

/** Removed here first, so that a server that cannot be reached never keeps this browser signed in. */
function leave(session: Session) {
  forgetSession(session.token);
  signOut(session).catch(reportRevokeNeeded);
}

function ConnectedServer({ session }: { session: Session }) {
  const client = useQueryClient();
  const read = useRead();
  const coverage = useQuery({
    queryKey: ['coverage'],
    queryFn: ({ signal }) => read<Coverage>('/api/metrics/coverage', signal),
  });
  const { data, error, isFetching, refetch } = coverage;
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    await client.invalidateQueries();
    setRefreshing(false);
  }

  // A failure is explained by the page, and older facts stay; the header never repeats it.
  const load: LoadState = { status: data || error ? 'ready' : 'loading' };
  const facts: SyncFacts = {
    syncing: false,
    refreshing,
    lastIngest: data?.lastIngestAt ? Date.parse(data.lastIngestAt) : null,
    dataThrough: data?.dataThrough ? anchorFromDate(new Date(data.dataThrough)) : null,
    streams: data ? Object.values(data.types).filter((time) => time !== null).length : null,
  };
  const account = (
    <AccountMenu
      url={session.url}
      lastIngest={facts.lastIngest}
      onRefresh={() => void refresh()}
      onSignOut={() => leave(session)}
    />
  );

  if (data?.hasData) {
    const latest = latestDay(data.dataThrough);
    return <LiveData latest={latest} coverage={readOf(coverage)} facts={facts} account={account} />;
  }

  return (
    <div className="min-h-svh text-ink">
      <DashboardHeader status={(compact) => <SyncLine load={load} {...facts} compact={compact} />} account={account} />
      {data && <FailureBanner reads={[readOf(coverage)]} />}
      <main className="mx-auto flex w-full max-w-content flex-col items-center gap-4 px-3 py-16 text-center md:px-5">
        {error && !data ? (
          <>
            <h1 className="sr-only">Heliolytics dashboard</h1>
            <p role="alert" className="text-body-lg">
              {failureMessage(error)}
            </p>
            <Button type="button" variant="outline" className="border-dim" onClick={() => void refetch()}>
              Try again
            </Button>
          </>
        ) : !data ? (
          <>
            <h1 className="sr-only">Heliolytics dashboard</h1>
            <Loadable state={load} className="w-full max-w-md">
              {null}
            </Loadable>
          </>
        ) : (
          <>
            <Notice title="No data yet">Open the Heliolytics app and sync your strap. Your data then appears here.</Notice>
            <Button type="button" onClick={() => void refetch()}>
              {isFetching ? 'Checking…' : 'Check again'}
            </Button>
          </>
        )}
      </main>
    </div>
  );
}

/** For a page with nothing on it. */
function failureMessage(error: Error): string {
  if (error instanceof ServerError && error.kind === 'limited') return limitedText(error.retryAfter);
  return error instanceof ServerError && error.kind === 'unreachable'
    ? 'Your server cannot be reached. You are still signed in.'
    : 'Your server could not answer.';
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex max-w-md min-w-0 flex-col gap-2">
      <h1 className="text-h2 leading-tight font-bold wrap-anywhere">{title}</h1>
      <p className="text-body-lg text-mut">{children}</p>
    </div>
  );
}
