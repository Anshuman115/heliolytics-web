import { anchorFromDate, istStamp } from '@shared/lib/dates';
import { clockTime, formatIst } from '@shared/lib/format';
import { ServerError, type ServerErrorKind } from './api';
import type { Read } from './reads';
import type { Notice } from './session';

export const NOTICES: Record<Notice, string> = {
  ended: 'Your server ended this sign-in. It was revoked, or the password changed. Sign in again.',
  'signed-out': 'Signed out.',
  'revoke-needed':
    'Signed out here, but your server could not be reached. To cancel this sign-in there too, run ./heliolytics devices, then ./heliolytics revoke ID.',
};

const MESSAGES: Record<Exclude<ServerErrorKind, 'limited'>, string> = {
  unreachable:
    'No server answers at this address. Check it, and that your server is running. If your browser asks for permission to reach your local network, allow it.',
  blocked: 'This server answers, but does not accept the dashboard. Update it with ./heliolytics update, or check the address.',
  'not-heliolytics': 'This is not a Heliolytics server. Check the address.',
  'unknown-version': 'This server uses a version this dashboard does not know. Reload this page and try again.',
  'wrong-password': 'Wrong password.',
  'not-set-up': 'This server has no password yet. Set one with ./heliolytics password, then try again.',
  busy: 'The server is busy. Try again in a moment.',
  ended: NOTICES.ended,
  failed: 'The server could not sign you in. Try again.',
};

export function waitText(seconds: number | null): string {
  if (seconds === null) return 'Try again later.';
  const [amount, unit] = seconds < 60 ? [seconds, 'second'] : [Math.ceil(seconds / 60), 'minute'];
  return `Try again in ${amount} ${unit}${amount === 1 ? '' : 's'}.`;
}

export function errorMessage({ kind, retryAfter }: ServerError): string {
  return kind === 'limited' ? `Too many tries. ${waitText(retryAfter)}` : MESSAGES[kind];
}

export function limitedText(seconds: number | null): string {
  return `Your server asks to wait. ${waitText(seconds)}`;
}

/** `09:12` for a time of today, `22 Dec, 09:12` for one of another day; both IST. */
export function loadedText(time: number, now = new Date()): string {
  const stamp = istStamp(time);
  return anchorFromDate(new Date(time)) === anchorFromDate(now) ? clockTime(stamp) : formatIst(stamp);
}

/**
 * What the page says about the reads on screen, or null when their cards can speak for
 * themselves: nothing shown is old, and the server is neither away nor asking to wait.
 */
export function failureText(reads: readonly Read[]): string | null {
  const failed = reads.filter((read) => read.error);
  const errors = failed.flatMap((read) => (read.error instanceof ServerError ? [read.error] : []));
  const waits = errors.flatMap((error) => (error.kind === 'limited' ? [error.retryAfter!] : []));
  if (waits.length > 0) return limitedText(Math.max(...waits));

  const unreachable = errors.some((error) => error.kind === 'unreachable');
  const old = failed.some((read) => read.loadedAt);
  if (!old) return unreachable ? 'Your server cannot be reached. You are still signed in.' : null;

  const from = loadedText(Math.min(...reads.flatMap((read) => read.loadedAt || [])));
  return unreachable
    ? `Your server cannot be reached. You are still signed in, and this data is from ${from}.`
    : `Some data could not be refreshed. This data is from ${from}.`;
}
