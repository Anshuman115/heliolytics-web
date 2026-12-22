export function safeRedirectPath(from: string | null): string {
  if (!from || !from.startsWith('/')) return '/';
  try {
    const parsed = new URL(from, 'http://localhost');
    const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    // Dot segments can collapse `/.//host` into `//host`, which a browser reads as another origin.
    return path.startsWith('//') ? '/' : path;
  } catch {
    return '/';
  }
}
