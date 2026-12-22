import { join } from 'node:path';

const IST_OFFSET_MS = 330 * 60 * 1000;

function demoAnchor() {
  const override = process.env.DEMO_ANCHOR;
  if (override) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(override)) {
      throw new Error(`DEMO_ANCHOR must be YYYY-MM-DD, got "${override}"`);
    }
    return override;
  }
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // The repository root, so that files in ../shared are compiled.
  turbopack: { root: join(import.meta.dirname, '..') },
  env: { NEXT_PUBLIC_DEMO_ANCHOR: demoAnchor() },
};

export default nextConfig;
