import type { ServerError, ServerErrorKind } from './api';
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
