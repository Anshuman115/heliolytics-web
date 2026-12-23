import localFont from 'next/font/local';

// Latin subsets in WOFF2; the grotesk families carry the hero, so only they are preloaded.
const grotesk = localFont({
  variable: '--font-grotesk',
  display: 'swap',
  src: [
    { path: './SpaceGrotesk-Regular.woff2', weight: '400' },
    { path: './SpaceGrotesk-Medium.woff2', weight: '500' },
    { path: './SpaceGrotesk-SemiBold.woff2', weight: '600' },
    { path: './SpaceGrotesk-Bold.woff2', weight: '700' },
  ],
});

const spaceMono = localFont({
  variable: '--font-spacemono',
  display: 'swap',
  preload: false,
  src: [
    { path: './SpaceMono-Regular.woff2', weight: '400' },
    { path: './SpaceMono-Bold.woff2', weight: '700' },
  ],
});

const caveat = localFont({
  variable: '--font-caveat',
  display: 'swap',
  preload: false,
  src: [
    { path: './Caveat-Regular.woff2', weight: '400' },
    { path: './Caveat-Bold.woff2', weight: '700' },
  ],
});

/** Class names that define the three font variables; put them on `<html>`. */
export const fontVariables = `${grotesk.variable} ${spaceMono.variable} ${caveat.variable}`;
