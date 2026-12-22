import { cn } from '@shared/lib/utils';

/** Dot spacing as ratios of the dot size, as in the app: gap inside a digit and gap between digits. */
export const DOT_SPACING = {
  display: { gap: 0.5, digitGap: 13 / 9 },
  preview: { gap: 4 / 9, digitGap: 10 / 9 },
} as const;

export type DotSpacing = keyof typeof DOT_SPACING;

/** Dot diameter as a share of the font size the digits stand in for (the app's 0.1043). */
export const DOT_TO_FONT = 0.1043;

/** 3 × 5 glyph rows per digit; bit 2 is the left dot, bit 0 the right dot. */
const GLYPHS: readonly (readonly number[])[] = [
  [0x7, 0x5, 0x5, 0x5, 0x7],
  [0x2, 0x6, 0x2, 0x2, 0x7],
  [0x7, 0x1, 0x7, 0x4, 0x7],
  [0x7, 0x1, 0x7, 0x1, 0x7],
  [0x5, 0x5, 0x7, 0x1, 0x1],
  [0x7, 0x4, 0x7, 0x1, 0x7],
  [0x7, 0x4, 0x7, 0x5, 0x7],
  [0x7, 0x1, 0x2, 0x2, 0x2],
  [0x7, 0x5, 0x7, 0x5, 0x7],
  [0x7, 0x5, 0x7, 0x1, 0x7],
];

type Cell = { kind: 'digit'; digit: number } | { kind: 'point' } | { kind: 'colon' } | { kind: 'grouping' };

function tokenize(value: string): Cell[] {
  const cells: Cell[] = [];
  for (const char of value) {
    if (char >= '0' && char <= '9') cells.push({ kind: 'digit', digit: Number(char) });
    else if (char === '.') cells.push({ kind: 'point' });
    else if (char === ':') cells.push({ kind: 'colon' });
    else if (char === ',') cells.push({ kind: 'grouping' });
  }
  return cells;
}

type Placed = { x: number; y: number; lit: boolean };

/** Dot positions (circle centres, in px) and the drawn size for a digit string at a dot size. */
export function layoutDotDigits(value: string, dotSize: number, spacing: DotSpacing = 'display') {
  const gap = dotSize * DOT_SPACING[spacing].gap;
  const digitGap = dotSize * DOT_SPACING[spacing].digitGap;
  const cellWidth = 3 * dotSize + 2 * gap;
  const pitch = dotSize + gap;
  const radius = dotSize / 2;
  const middle = pitch + radius;
  const attaches = (cell: Cell) => cell.kind === 'point' || cell.kind === 'colon';

  const dots: Placed[] = [];
  let x = 0;
  let placed = 0;
  let previous: Cell | undefined;
  for (const cell of tokenize(value)) {
    if (cell.kind === 'grouping') {
      if (placed > 0) x += digitGap;
      continue;
    }
    if (previous && !attaches(cell) && !attaches(previous)) x += digitGap;
    if (cell.kind === 'digit') {
      GLYPHS[cell.digit]?.forEach((mask, row) => {
        for (let column = 0; column < 3; column += 1) {
          dots.push({ x: x + column * pitch + radius, y: row * pitch + radius, lit: (mask & (1 << (2 - column))) !== 0 });
        }
      });
    } else if (cell.kind === 'point') {
      dots.push({ x: x + middle, y: 4 * pitch + radius, lit: true });
    } else {
      for (const row of [1, 3]) dots.push({ x: x + middle, y: row * pitch + radius, lit: true });
    }
    x += cellWidth;
    placed += 1;
    previous = cell;
  }
  const height = 5 * dotSize + 4 * gap;
  return { dots, width: placed === 0 ? 0 : x, height, radius };
}

export type DotDigitsProps = {
  /** Digits plus `.`, `:` and `,`; anything else is skipped. */
  value: string;
  /** Dot diameter in px. Use `dotSizeForFont(fontSize)` to stand in for a numeral. */
  dotSize: number;
  spacing?: DotSpacing;
  /** Text alternative; defaults to the value. */
  label?: string;
  /** Lit dots use the current text colour; unlit dots are `line`. */
  className?: string;
};

export function dotSizeForFont(fontSize: number): number {
  return fontSize * DOT_TO_FONT;
}

/** A numeral drawn as a 3 × 5 dot grid per digit, unlit dots in `line`. */
export function DotDigits({ value, dotSize, spacing = 'display', label, className }: DotDigitsProps) {
  const { dots, width, height, radius } = layoutDotDigits(value, dotSize, spacing);
  return (
    <svg
      role="img"
      aria-label={label ?? value}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('inline-block shrink-0 align-middle', className)}
    >
      {dots.map((dot, index) => (
        <circle key={index} cx={dot.x} cy={dot.y} r={radius} className={dot.lit ? 'fill-current' : 'fill-line'} />
      ))}
    </svg>
  );
}
