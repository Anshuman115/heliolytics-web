import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import symbol from '@shared/components/brand/logos/symbol.svg';
import { TooltipProvider } from '@shared/components/ui/tooltip';
import { fontVariables } from '@shared/fonts';
import { tokensToCss } from '@shared/lib/theme/tokens';
import { PageViews } from '@/components/page-views';
import { ENTRY_SCRIPT } from '@/lib/server/entry-script';

export const metadata: Metadata = {
  title: { default: 'Heliolytics dashboard', template: '%s · Heliolytics dashboard' },
  description: 'Health analytics for your Amazfit Helio Strap, on a server you run.',
  icons: { icon: { url: symbol.src, type: 'image/svg+xml' } },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#121310', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-tone="on" data-scroll-behavior="smooth" className={`dark ${fontVariables}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ENTRY_SCRIPT }} />
        <style dangerouslySetInnerHTML={{ __html: tokensToCss() }} />
      </head>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
        <PageViews />
      </body>
    </html>
  );
}
