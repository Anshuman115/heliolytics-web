export type Address = { url: string } | { problem: string };

/** `URL.parse`, which older browsers lack. */
export function parseUrl(text: string): URL | null {
  try {
    return new URL(text);
  } catch {
    return null;
  }
}

/** The server's origin from what a person typed, or why it cannot be used. */
export function parseAddress(typed: string): Address {
  const text = typed.trim();
  if (!text) return { problem: 'Enter your server URL.' };
  if (!/^https:\/\//i.test(text)) return { problem: 'Use an address that starts with https://.' };
  const url = parseUrl(text);
  // Chrome escapes a space in a host name instead of refusing it.
  if (!url || url.hostname.includes('%')) return { problem: 'This address is not valid.' };
  return { url: url.origin };
}
