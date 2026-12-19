import { cn } from '@/lib/utils';

/** The six states of the app's day dot. `today` is the selected, still-counting day. */
export type DotKind = 'good' | 'fair' | 'low' | 'empty' | 'pending' | 'today';

type Paint = { fill: string; stroke: string; strokeWidth: number };

const PAINT: Record<DotKind, Paint> = {
  good: { fill: 'fill-dg', stroke: 'stroke-transparent', strokeWidth: 0 },
  fair: { fill: 'fill-transparent', stroke: 'stroke-df', strokeWidth: 2 },
  low: { fill: 'fill-dl', stroke: 'stroke-transparent', strokeWidth: 0 },
  empty: { fill: 'fill-transparent', stroke: 'stroke-dl', strokeWidth: 1.5 },
  pending: { fill: 'fill-transparent', stroke: 'stroke-acx', strokeWidth: 2 },
  today: { fill: 'fill-ac', stroke: 'stroke-transparent', strokeWidth: 0 },
};

/** Width of the halo ring around a dot, and the space it takes outside the dot. */
const HALO_STROKE = 2;
const HALO_GAP = 2;
export const DOT_HALO = HALO_STROKE + HALO_GAP;

export type DotProps = {
  kind: DotKind;
  /** Diameter in px. The app draws 20 px day dots and 10 px legend keys. */
  size?: number;
  /** Draw the `ac` ring of the today dot around any kind (used for a selected pending day). */
  halo?: boolean;
  className?: string;
};

/**
 * One day dot as SVG. The halo is drawn outside the `size` box, so the box
 * stays on the grid. Colours animate between kinds; reduced motion removes that.
 */
export function Dot({ kind, size = 20, halo = kind === 'today', className }: DotProps) {
  const paint = PAINT[kind];
  const center = size / 2;
  return (
    <svg
      aria-hidden
      focusable="false"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn('shrink-0 overflow-visible', className)}
    >
      <circle
        cx={center}
        cy={center}
        r={center - paint.strokeWidth / 2}
        strokeWidth={paint.strokeWidth}
        className={cn(paint.fill, paint.stroke, 'transition-[fill,stroke] duration-300 motion-reduce:transition-none')}
      />
      <circle
        cx={center}
        cy={center}
        r={center + DOT_HALO - HALO_STROKE / 2}
        fill="none"
        strokeWidth={HALO_STROKE}
        className={cn('transition-[stroke] duration-300 motion-reduce:transition-none', halo ? 'stroke-ac' : 'stroke-transparent')}
      />
    </svg>
  );
}
