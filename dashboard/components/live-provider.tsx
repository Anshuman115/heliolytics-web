'use client';

import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { ServerError } from '@/lib/server/api';
import { endSession } from '@/lib/server/session';

function createClient(token: string) {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (error instanceof ServerError && error.kind === 'ended') endSession(token);
      },
    }),
    // `always`: the server may be on a local network while the browser reports being offline.
    defaultOptions: { queries: { retry: false, networkMode: 'always', staleTime: 5 * 60_000 } },
  });
}

/** The data cache of one sign-in: in memory only, and emptied with it. Key it by the token. */
export function LiveProvider({ token, children }: { token: string; children: ReactNode }) {
  const [client] = useState(() => createClient(token));
  useEffect(() => () => client.clear(), [client]);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
