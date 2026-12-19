import type { MetadataRoute } from 'next';

// A static export has no server: emit /manifest.webmanifest at build time.
export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Heliolytics',
    short_name: 'Heliolytics',
    start_url: '/',
    display: 'browser',
    background_color: '#121310',
    theme_color: '#121310',
    icons: [
      { src: '/branding/web/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/branding/web/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: '/branding/web/maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
