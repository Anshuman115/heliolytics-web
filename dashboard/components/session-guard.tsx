'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useSession, type Session } from '@/lib/server/session';

/** The head script covers page loads; these cover client navigation and a sign-in that changes under the page. */
function useRedirect(to: string | null) {
  const router = useRouter();
  useEffect(() => {
    if (to) router.replace(to);
  }, [to, router]);
}

/** For the first screen and the form: a signed-in browser goes to its data. */
export function SignedOutOnly({ children }: { children: ReactNode }) {
  const signedIn = Boolean(useSession()?.session);
  useRedirect(signedIn ? '/dashboard/' : null);
  return signedIn ? null : children;
}

/** The sign-in, for a page that needs one. Without one it leaves: to the form if a server is remembered. */
export function useRequiredSession(): Session | null {
  const state = useSession();
  useRedirect(state && !state.session ? (state.url ? '/connect/' : '/') : null);
  return state?.session ?? null;
}
