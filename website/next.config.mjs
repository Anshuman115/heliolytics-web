import { join } from 'node:path';
import { demoAnchor } from '../shared/lib/demo-anchor.mjs';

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
