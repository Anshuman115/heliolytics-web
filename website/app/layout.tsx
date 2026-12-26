import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { RybbitScript } from '@/components/site/rybbit-script';
import { SiteNav } from '@/components/site/site-nav';
import { TooltipProvider } from '@shared/components/ui/tooltip';
import { EXTERNAL } from '@/lib/links';
import { fontVariables } from '@shared/fonts';
import { tokensToCss } from '@shared/lib/theme/tokens';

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
    <html lang="en" data-tone="on" className={`dark ${fontVariables}`}>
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
        <RybbitScript />
      </body>
    </html>
  );
}
