import { join } from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // The repository root, so that files in ../shared are compiled.
  turbopack: { root: join(import.meta.dirname, '..') },
};

export default nextConfig;
