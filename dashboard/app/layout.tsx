import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { fontVariables } from '@shared/fonts';
import { tokensToCss } from '@shared/lib/theme/tokens';

export const metadata: Metadata = {
  title: 'Heliolytics dashboard',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-tone="on" className={`dark ${fontVariables}`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: tokensToCss() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
