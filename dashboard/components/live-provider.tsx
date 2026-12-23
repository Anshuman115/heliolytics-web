'use client';

import { QueryCache, QueryClient, QueryClientProvider, type Query } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { readServer, ServerError } from '@/lib/server/api';
import { gated, type Reader } from '@/lib/server/gate';
import { endSession, type Session } from '@/lib/server/session';

export const FRESH_MS = 5 * 60_000;

/** On return to the page, a read that last answered or failed five minutes ago is made again. */
function refetchWhenOld({ state }: Query) {
  return Date.now() - Math.max(state.dataUpdatedAt, state.errorUpdatedAt) >= FRESH_MS ? 'always' : false;
}

function createClient(token: string) {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (error instanceof ServerError && error.kind === 'ended') endSession(token);
      },
    }),
    defaultOptions: {
      queries: {
        retry: false,
        // The server may be on a local network while the browser reports being offline.
        networkMode: 'always',
        // Past days rarely change: they are asked for again on return or on request, not for being shown again.
        staleTime: Infinity,
        gcTime: Infinity,
        refetchOnWindowFocus: refetchWhenOld,
      },
    },
  });
}

const ReaderContext = createContext<Reader | null>(null);

/** Reads from the signed-in server, behind the gate that holds them back when it asks to wait. */
export function useRead(): Reader {
  return useContext(ReaderContext)!;
}

/** The data cache and the reader of one sign-in: in memory only, and emptied with it. Key it by the token. */
export function LiveProvider({ session, children }: { session: Session; children: ReactNode }) {
  const [client] = useState(() => createClient(session.token));
  const [read] = useState(() => gated(<T,>(path: string, signal: AbortSignal) => readServer<T>(session, path, signal)));
  useEffect(() => () => client.clear(), [client]);

  return (
    <QueryClientProvider client={client}>
      <ReaderContext value={read}>{children}</ReaderContext>
    </QueryClientProvider>
  );
}
