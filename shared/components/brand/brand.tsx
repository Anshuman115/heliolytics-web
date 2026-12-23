import Image, { type StaticImageData } from 'next/image';
import symbol from './logos/symbol.svg';
import symbolDark from './logos/symbol-dark.svg';
import symbolLight from './logos/symbol-light.svg';
import symbolWhite from './logos/symbol-white.svg';
import symbolBlack from './logos/symbol-black.svg';
import wordmark from './logos/wordmark.svg';
import wordmarkDark from './logos/wordmark-dark.svg';
import wordmarkLight from './logos/wordmark-light.svg';
import wordmarkWhite from './logos/wordmark-white.svg';
import wordmarkBlack from './logos/wordmark-black.svg';

export type BrandKind = 'symbol' | 'wordmark';
export type BrandVariant = 'color' | 'dark' | 'light' | 'white' | 'black';

/** Intrinsic width ÷ height of each supplied export. */
const ASPECT: Record<BrandKind, number> = { symbol: 512 / 512, wordmark: 1180.7 / 190 };

/**
 * Every logo file lives in `./logos`. This map is the only place that knows them:
 * `color` is the transparent colour mark for dark surfaces,
 * `dark` / `light` are the supplied on-background exports, `white` / `black` are mono.
 */
const FILES: Record<BrandVariant, Record<BrandKind, StaticImageData>> = {
  color: { symbol, wordmark },
  dark: { symbol: symbolDark, wordmark: wordmarkDark },
  light: { symbol: symbolLight, wordmark: wordmarkLight },
  white: { symbol: symbolWhite, wordmark: wordmarkWhite },
  black: { symbol: symbolBlack, wordmark: wordmarkBlack },
};

export interface BrandProps {
  kind?: BrandKind;
  variant?: BrandVariant;
  /** Rendered height in px; width follows the SVG aspect ratio. */
  height: number;
  className?: string;
  /** Accessible name. Defaults to "Heliolytics". */
  title?: string;
  /** Purely presentational: empty alt and hidden from assistive tech. */
  decorative?: boolean;
  /** Above the fold: load eagerly instead of lazily. */
  priority?: boolean;
}

export function Brand({ kind = 'symbol', variant = 'color', height, className, title = 'Heliolytics', decorative = false, priority = false }: BrandProps) {
  return (
    <Image
      src={FILES[variant][kind]}
      alt={decorative ? '' : title}
      aria-hidden={decorative || undefined}
      priority={priority}
      width={Math.round(height * ASPECT[kind] * 10) / 10}
      height={height}
      className={className}
    />
  );
}
