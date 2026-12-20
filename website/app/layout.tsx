import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import './globals.css';
import { SiteNav } from '@/components/site/site-nav';
import { TooltipProvider } from '@/components/ui/tooltip';
import { EXTERNAL } from '@/lib/links';
import { tokensToCss } from '@/lib/theme/tokens';

// Latin subsets in WOFF2; the grotesk families carry the hero, so only they are preloaded.
const grotesk = localFont({
  variable: '--font-grotesk',
  display: 'swap',
  src: [
    { path: './fonts/SpaceGrotesk-Regular.woff2', weight: '400' },
    { path: './fonts/SpaceGrotesk-Medium.woff2', weight: '500' },
    { path: './fonts/SpaceGrotesk-SemiBold.woff2', weight: '600' },
    { path: './fonts/SpaceGrotesk-Bold.woff2', weight: '700' },
  ],
});

const spaceMono = localFont({
  variable: '--font-spacemono',
  display: 'swap',
  preload: false,
  src: [
    { path: './fonts/SpaceMono-Regular.woff2', weight: '400' },
    { path: './fonts/SpaceMono-Bold.woff2', weight: '700' },
  ],
});

const caveat = localFont({
  variable: '--font-caveat',
  display: 'swap',
  preload: false,
  src: [
    { path: './fonts/Caveat-Regular.woff2', weight: '400' },
    { path: './fonts/Caveat-Bold.woff2', weight: '700' },
  ],
});

const DESCRIPTION = 'Self-hosted health analytics for the Amazfit Helio Strap.';

export const metadata: Metadata = {
  metadataBase: new URL(EXTERNAL.siteOrigin),
  title: { default: 'Heliolytics', template: '%s · Heliolytics' },
  description: DESCRIPTION,
  applicationName: 'Heliolytics',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/branding/web/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/branding/web/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    siteName: 'Heliolytics',
    url: '/',
    title: 'Heliolytics',
    description: DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', title: 'Heliolytics', description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: '#121310', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-tone="on" className={`dark ${grotesk.variable} ${spaceMono.variable} ${caveat.variable}`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: tokensToCss() }} />
      </head>
      <body>
        <TooltipProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-button focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <SiteNav />
          <main id="main">{children}</main>
        </TooltipProvider>
      </body>
    </html>
  );
}
