'use client';

import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { DemoDataset } from '@/lib/demo';
import { dayAt, useDemoDataset } from '@/lib/store';
import { toneForVerdict } from '../format';
import { PhoneNumber } from '../phone-number';
import { Caption } from '../today/today-card';

export { Caption };

/** The app's `data-tone` attribute: off days swap the accent for amber on this screen. */
export function toneAttr(tone: 'on' | 'off'): { 'data-tone'?: 'off' } {
  return tone === 'off' ? { 'data-tone': 'off' } : {};
}

/** The day tone of a day, for a screen that sets its own. */
export function toneOf(dataset: DemoDataset, day: string): 'on' | 'off' {
  return toneForVerdict(dayAt(dataset, day)?.readiness.verdict ?? null);
}

export type DetailFrameProps = {
  /** The day the screen shows; it sets the screen's own tone. */
  day: string;
  /** A screen whose tone rule is not its day verdict, as Sleep score's band is. */
  tone?: 'on' | 'off';
  title: string;
  /** The quiet line under the title, as Body and Stress carry the day and energy. */
  subtitle?: ReactNode;
  onBack: (() => void) | null;
  /** Action tiles at the right of the back bar. */
  actions?: ReactNode;
  children: ReactNode;
};

/**
 * A detail screen's chrome: the back bar with its title, and the scrolling
 * body under it. Every screen in this group uses it, so back sits in the same
 * place and the gutter matches the app's 16 px screen inset.
 */
export function DetailFrame({ day, tone: toneProp, title, subtitle, onBack, actions, children }: DetailFrameProps) {
  const dataset = useDemoDataset();
  const tone = toneProp ?? toneOf(dataset, day);
  return (
    <div
      {...toneAttr(tone)}
      data-phone-detail={title.toLowerCase()}
      className="flex h-full flex-col bg-bg px-4 pt-13 pb-3"
    >
      <header className="flex min-h-[42px] shrink-0 items-center gap-2">
        {onBack ? (
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-card text-ink outline-none transition-colors hover:text-acx focus-visible:ring-2 focus-visible:ring-ac"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
        ) : (
          <span className="size-9 shrink-0" />
        )}
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <h1 className="truncate text-title leading-tight font-bold text-ink">{title}</h1>
          {subtitle ? <span className="truncate text-caption text-mut">{subtitle}</span> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
      </header>

      <ScrollArea className="-mx-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2.5 px-4 pb-2">{children}</div>
      </ScrollArea>
    </div>
  );
}

/** A card of the app: the card fill, the 26 px card radius and its inner padding. */
export function Card({
  children,
  className,
  ...props
}: { children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-col gap-2.5 rounded-card bg-card p-4', className)} {...props}>
      {children}
    </div>
  );
}

/** A caption on the left of a card head and an optional value or action on the right. */
export function SectionHead({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-[15px] items-center justify-between gap-2">
      {children}
      {right}
    </div>
  );
}

/** The app's `well` pill: a state word or a quiet action. */
export function WellPill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-pill bg-well px-2 py-0.5 text-caption font-bold text-ink', className)}>
      {children}
    </span>
  );
}

/** The app's accent pill, for a state that is lit. */
export function AccentPill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-pill bg-ac px-2 py-0.5 text-caption font-bold text-onac', className)}>
      {children}
    </span>
  );
}

/** The outlined block a screen shows in place of a card it cannot draw. */
export function EmptyBox({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cn(
        'flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border border-df px-3 py-3 text-center',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The handwritten note the app sets beside a value. */
export function HandNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('font-hand text-body leading-tight text-acx', className)}>{children}</p>;
}

/** A metric tile: a caption, a bold value and a quiet unit. */
export function StatTile({
  label,
  value,
  unit,
  tone = 'well',
  numeric = false,
  className,
}: {
  label: string;
  /** The formatted value; a duration or a word stays plain. */
  value: string;
  unit?: string;
  tone?: 'well' | 'accent' | 'missing';
  /** True when the value is a numeral, so the Number style setting reaches it. */
  numeric?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-1 rounded-tile px-2 py-2.5',
        tone === 'well' && 'bg-well',
        tone === 'accent' && 'bg-ac text-onac',
        tone === 'missing' && 'border border-df bg-transparent',
        className,
      )}
    >
      <span
        className={cn(
          'text-caption leading-tight font-medium',
          tone === 'accent' ? 'text-onac' : tone === 'missing' ? 'text-dim' : 'text-mut',
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'flex items-baseline gap-1 truncate text-body-lg leading-tight font-bold',
          tone === 'accent' ? 'text-onac' : tone === 'missing' ? 'text-dim' : 'text-ink',
        )}
      >
        {numeric && value !== '—' ? (
          <PhoneNumber
            value={value}
            fontSize={15}
            label={`${label} ${value}`}
            className="text-body-lg leading-tight font-bold"
          />
        ) : (
          value
        )}
        {unit ? (
          <span className={cn('text-caption font-medium', tone === 'accent' ? 'text-onac' : 'text-dim')}>{unit}</span>
        ) : null}
      </span>
    </div>
  );
}

/** A 10 px track with a filled share and an optional target tick. */
export function Meter({
  value,
  max,
  target,
  className,
}: {
  value: number;
  max: number;
  target?: number | null;
  className?: string;
}) {
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const tick = target !== null && target !== undefined && max > 0 ? Math.min(1, target / max) : null;
  return (
    <div className={cn('relative h-3 w-full rounded-pill bg-well', className)}>
      <div className="absolute inset-y-0 left-0 rounded-pill bg-ink" style={{ width: `${share * 100}%` }} />
      {tick !== null ? (
        <span
          className="absolute top-0 h-3 w-[3px] rounded-pill bg-ink"
          style={{ left: `calc(${tick * 100}% - 1.5px)` }}
        />
      ) : null}
    </div>
  );
}

/** The dashed track a missing meter draws, as the app does. */
export function DashedMeter({ className }: { className?: string }) {
  return <div className={cn('h-3 w-full rounded-pill border border-dashed border-df', className)} />;
}

/** Twelve short bars standing in for a withheld value. */
export function DashRow({ count = 12 }: { count?: number }) {
  return (
    <span aria-hidden className="flex items-center gap-1">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="h-1 w-4 rounded-pill bg-dl" />
      ))}
    </span>
  );
}
