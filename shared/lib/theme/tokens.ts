/**
 * The single source of every Heliolytics theme value (dark appearance only).
 * CSS custom properties are generated from this object by `tokensToCss()`;
 * Tailwind utilities read those variables (see app/globals.css).
 * Day tone "on" is the default; "off" swaps the accent pair via `data-tone="off"`.
 */
export const tokens = {
  colors: {
    on: {
      ac: '#D3F168',
      acx: '#D3F168',
      bg: '#0F100E',
      card: '#1D1C19',
      ink: '#F1EBDF',
      mut: '#9B968B',
      dim: '#6E6A62',
      well: '#2A2825',
      dg: '#EFE6D6',
      df: '#8E887D',
      dl: '#3A3733',
      nav: '#6B675F',
      navon: '#2E2C28',
      line: '#2E2C28',
      onac: '#161513',
    },
    off: {
      ac: '#F4A259',
      acx: '#F4A259',
      bg: '#0F100E',
      card: '#1D1C19',
      ink: '#F1EBDF',
      mut: '#9B968B',
      dim: '#6E6A62',
      well: '#2A2825',
      dg: '#EFE6D6',
      df: '#8E887D',
      dl: '#3A3733',
      nav: '#6B675F',
      navon: '#2E2C28',
      line: '#2E2C28',
      onac: '#161513',
    },
  },
  /** shadcn variable → Heliolytics colour token. */
  shadcn: {
    background: 'bg',
    foreground: 'ink',
    card: 'card',
    'card-foreground': 'ink',
    popover: 'card',
    'popover-foreground': 'ink',
    primary: 'ac',
    'primary-foreground': 'onac',
    secondary: 'well',
    'secondary-foreground': 'ink',
    muted: 'well',
    'muted-foreground': 'mut',
    accent: 'navon',
    'accent-foreground': 'ink',
    destructive: 'ac',
    border: 'line',
    input: 'line',
    ring: 'ac',
    'chart-1': 'ac',
    'chart-2': 'ink',
    'chart-3': 'mut',
    'chart-4': 'df',
    'chart-5': 'dl',
    sidebar: 'card',
    'sidebar-foreground': 'ink',
    'sidebar-primary': 'ac',
    'sidebar-primary-foreground': 'onac',
    'sidebar-accent': 'navon',
    'sidebar-accent-foreground': 'ink',
    'sidebar-border': 'line',
    'sidebar-ring': 'ac',
  },
  fonts: {
    sans: 'Space Grotesk',
    mono: 'Space Mono',
    hand: 'Caveat',
  },
  weights: { light: 300, regular: 400, medium: 500, semibold: 600, bold: 700 },
  /** App type scale, px. */
  fs: {
    micro: 8,
    tiny: 9,
    xs: 10,
    caption: 11,
    sm: 12,
    label: 13,
    'label-plus': 13.5,
    body: 14,
    'body-lg': 15,
    'title-sm': 16,
    title: 17,
    value: 19,
    'value-lg': 21,
    h3: 22,
    hand: 24,
    h2: 26,
    'num-28': 28,
    'num-30': 30,
    h1: 32,
    'num-34': 34,
    'num-36': 36,
    'num-38': 38,
    'display-xs': 40,
    verdict: 42,
    'num-44': 44,
    'num-46': 46,
    'num-48': 48,
    'num-52': 52,
    'num-54': 54,
    'num-56': 56,
    'num-58': 58,
    'num-60': 60,
    'num-62': 62,
    'display-sm': 64,
    'num-68': 68,
    'num-72': 72,
    'num-76': 76,
    'num-80': 80,
    'num-84': 84,
    display: 86,
    'num-92': 92,
    hero: 96,
  },
  tracking: { caps: '1.5px', hero: '-0.04em', num: '-0.03em' },
  leading: { hero: 0.95, tight: 1.1 },
  /** Spacing scale, px. */
  sp: {
    1: 1,
    2: 2,
    3: 3,
    4: 4,
    5: 5,
    6: 6,
    7: 7,
    8: 8,
    9: 9,
    10: 10,
    11: 11,
    12: 12,
    13: 13,
    14: 14,
    15: 15,
    16: 16,
    18: 18,
    20: 20,
    22: 22,
    24: 24,
    26: 26,
    28: 28,
    32: 32,
    40: 40,
    64: 64,
  },
  /** Radii, px. */
  r: {
    hair: 1.5,
    bar: 2,
    'bar-lg': 3,
    xs: 4,
    5: 5,
    sm: 6,
    7: 7,
    8: 8,
    9: 9,
    md: 10,
    11: 11,
    lg: 12,
    toggle: 13,
    tile: 14,
    15: 15,
    xl: 16,
    17: 17,
    button: 18,
    chip: 20,
    22: 22,
    24: 24,
    card: 26,
    screen: 28,
    30: 30,
    pill: 999,
  },
  /** Website-only marketing sizes (CSS lengths) and layout. */
  marketing: {
    'fs-hero': 'clamp(2.25rem, 5.4vw, 4.25rem)',
    'fs-h2': 'clamp(1.875rem, 4vw, 3rem)',
    'fs-lead': 'clamp(1.0625rem, 1.6vw, 1.25rem)',
    'fs-eyebrow': '0.8125rem',
    'content-max': '1200px',
    'section-y': 'clamp(4rem, 10vw, 8rem)',
    'nav-h': '64px',
  },
} as const;

export type ColorToken = keyof typeof tokens.colors.on;
export type ToneName = keyof typeof tokens.colors;

const px = (n: number) => `${n}px`;

function declare(entries: Iterable<[string, string | number]>) {
  return [...entries].map(([name, value]) => `--${name}:${value};`).join('');
}

/** Every CSS custom property for the theme, as a stylesheet string. */
export function tokensToCss(): string {
  const scales = declare([
    ...Object.entries(tokens.fonts).map(([k, v]): [string, string] => [`font-name-${k}`, `"${v}"`]),
    ...Object.entries(tokens.weights).map(([k, v]): [string, number] => [`fw-${k}`, v]),
    ...Object.entries(tokens.fs).map(([k, v]): [string, string] => [`fs-${k}`, px(v)]),
    ...Object.entries(tokens.tracking).map(([k, v]): [string, string] => [`ls-${k}`, v]),
    ...Object.entries(tokens.leading).map(([k, v]): [string, number] => [`lh-${k}`, v]),
    ...Object.entries(tokens.sp).map(([k, v]): [string, string] => [`sp-${k}`, px(v)]),
    ...Object.entries(tokens.r).map(([k, v]): [string, string] => [`r-${k}`, px(v)]),
    ...Object.entries(tokens.marketing).map(([k, v]): [string, string] => [`m-${k}`, v]),
  ]);
  // `card` maps to the colour token of the same name; re-declaring it would be a self-reference.
  const shadcn = declare(
    Object.entries(tokens.shadcn)
      .filter(([k, v]) => k !== v)
      .map(([k, v]): [string, string] => [k, `var(--${v})`]),
  );
  const colors = (tone: ToneName) => declare(Object.entries(tokens.colors[tone]));
  // `:root` is the on tone; the named blocks let a subtree set either tone explicitly.
  return `:root{color-scheme:dark;${colors('on')}${scales}${shadcn}}[data-tone="on"]{${colors('on')}}[data-tone="off"]{${colors('off')}}`;
}
