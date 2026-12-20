import Image from 'next/image';

export type BrandKind = 'symbol' | 'wordmark';
export type BrandVariant = 'color' | 'dark' | 'light' | 'white' | 'black';

/** Intrinsic width ÷ height of each supplied export. */
const ASPECT: Record<BrandKind, number> = { symbol: 512 / 512, wordmark: 1180.7 / 190 };

/**
 * Every logo file lives under `public/branding/logos`. This map is the only place
 * that knows the paths: `color` is the transparent colour mark for dark surfaces,
 * `dark` / `light` are the supplied on-background exports, `white` / `black` are mono.
 */
const FILES: Record<BrandVariant, (kind: BrandKind) => string> = {
  color: (kind) => `/branding/logos/${kind}.svg`,
  dark: (kind) => `/branding/logos/${kind}-dark.svg`,
  light: (kind) => `/branding/logos/${kind}-light.svg`,
  white: (kind) => `/branding/logos/${kind}-white.svg`,
  black: (kind) => `/branding/logos/${kind}-black.svg`,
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
      src={FILES[variant](kind)}
      alt={decorative ? '' : title}
      aria-hidden={decorative || undefined}
      priority={priority}
      width={Math.round(height * ASPECT[kind] * 10) / 10}
      height={height}
      className={className}
    />
  );
}
