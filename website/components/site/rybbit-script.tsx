const siteId = process.env.NEXT_PUBLIC_RYBBIT_SITE_ID;

export function RybbitScript() {
  if (!siteId || process.env.NODE_ENV !== 'production') return null;
  // Rybbit finds its server from this URL, so the file name must stay script.js.
  return <script defer src={`https://heartbeat.anshuman115.in/beat/script.js?siteId=${siteId}`} />;
}
