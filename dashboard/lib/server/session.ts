/** The one thing this dashboard keeps in the browser: which server, and the sign-in to it. */
import { useSyncExternalStore } from 'react';
import { parseUrl } from './address';
import { STORAGE_KEY } from './entry-script';

export type Session = { url: string; serverId: string; token: string };
/** Why the form is showing. Held in memory only. */
export type Notice = 'ended' | 'signed-out' | 'revoke-needed';
export type SessionState = {
  /** Kept after signing out, to fill the form again. */
  url: string | null;
  session: Session | null;
  notice: Notice | null;
};

type Saved = Pick<SessionState, 'url' | 'session'>;

const NOTHING: Saved = { url: null, session: null };
const listeners = new Set<() => void>();
let state: SessionState | null = null;

function readSaved(): Saved {
  try {
    const { url, serverId, token } = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof url !== 'string' || !parseUrl(url)) return NOTHING;
    const signedIn = typeof serverId === 'string' && typeof token === 'string';
    return { url, session: signedIn ? { url, serverId, token } : null };
  } catch {
    return NOTHING;
  }
}

function write(value: Session | { url: string }) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage is full or blocked: the sign-in then lasts until the page is reloaded.
  }
}

export function getSession(): SessionState {
  state ??= { ...readSaved(), notice: null };
  return state;
}

function setState(next: SessionState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function saveSession(session: Session) {
  write(session);
  setState({ url: session.url, session, notice: null });
}

/** Removes the sign-in here, if `token` is still the current one. */
function forget(token: string, notice: Notice) {
  const { session } = getSession();
  if (session?.token !== token) return;
  write({ url: session.url });
  setState({ url: session.url, session: null, notice });
}

/** For a 401. A late one from an old sign-in does not end a new one. */
export const endSession = (token: string) => forget(token, 'ended');

export const forgetSession = (token: string) => forget(token, 'signed-out');

export function reportRevokeNeeded() {
  const current = getSession();
  if (!current.session) setState({ ...current, notice: 'revoke-needed' });
}

// Another tab signed in or out. Listened to from the start, so that the state is never stale.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', ({ key }) => {
    if (!state || (key !== STORAGE_KEY && key !== null)) return;
    const saved = readSaved();
    setState({ ...saved, notice: saved.session ? null : state.notice });
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** `null` until the page runs in the browser. */
export function useSession(): SessionState | null {
  return useSyncExternalStore(subscribe, getSession, () => null);
}
