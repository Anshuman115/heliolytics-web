// Adds a content security policy to every built page. A meta tag and not a header, because
// Cloudflare limits a header line to 2,000 characters and the script hashes differ per page.
import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '../out');
const CHARSET = /<meta charset="utf-8"\s*\/?>/i;
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;

function policy(html) {
  const hashes = new Set(
    [...html.matchAll(INLINE_SCRIPT)].map(([, script]) => `'sha256-${createHash('sha256').update(script).digest('base64')}'`),
  );
  return [
    "default-src 'none'",
    `script-src 'self' ${[...hashes].join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self' https:",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

for (const name of globSync('**/*.html', { cwd: OUT })) {
  const file = join(OUT, name);
  const html = readFileSync(file, 'utf8');
  if (!CHARSET.test(html)) throw new Error(`${name} has no charset meta, so it cannot get a content security policy`);
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy(html)}">`;
  writeFileSync(file, html.replace(CHARSET, (charset) => charset + meta));
}
