'use client';

import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Smartphone } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

import { PhoneNumber } from '../phone-number';

/** The one line every tier 2 screen carries: the action runs in the app, not here. */
export const INSTALLED_NOTE = 'Actions work in the installed app.';

/** A screen of the layout-only group: a header, a scrolling body and the note. */
export function LayoutScreen({
  title,
  onBack,
  action,
  children,
  footer,
}: {
  title: string;
  onBack: (() => void) | null;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col bg-bg px-4 pt-13 pb-3">
      <header className="flex h-7 shrink-0 items-center gap-1">
        {onBack ? (
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="-ml-1 flex size-7 shrink-0 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        ) : null}
        <p data-phone-title className="min-w-0 flex-1 truncate text-title font-bold text-ink">
          {title}
        </p>
        {action}
      </header>

      <div className="mt-2.5 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto">
        {children}
      </div>

      {footer ? <div className="mt-2.5 flex shrink-0 flex-col gap-2">{footer}</div> : null}
      <InstalledNote />
    </div>
  );
}

/** One layout-only screen: the registry id and the component that draws it. */
export type LayoutScreenDef = {
  id: string;
  component: (props: { onBack: (() => void) | null }) => ReactNode;
};

/** A header action that is kept for the app: a disabled icon button with its reason. */
export function IconAction({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <Hint className="mr-1 shrink-0">
      <Button disabled variant="ghost" size="icon-sm" aria-label={label} className="text-mut">
        <Icon aria-hidden className="size-4" />
      </Button>
    </Hint>
  );
}

/** The shared installed-app note, pinned under the screen's content. */
export function InstalledNote() {
  return (
    <p
      data-installed-note
      className="mt-2 flex shrink-0 items-center justify-center gap-1.5 rounded-pill bg-well px-2 py-1 text-caption text-mut"
    >
      <Smartphone aria-hidden className="size-3 text-acx" />
      {INSTALLED_NOTE}
    </p>
  );
}

/** A tooltip on a control that cannot run here; the span keeps disabled controls hoverable. */
export function Hint({
  children,
  className,
  reason = INSTALLED_NOTE,
}: {
  children: ReactNode;
  className?: string;
  reason?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          tabIndex={0}
          className={cn('inline-flex rounded-pill outline-none focus-visible:ring-2 focus-visible:ring-ac', className)}
        >
          {children}
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-56 bg-ink text-bg">
        {reason}
      </TooltipContent>
    </Tooltip>
  );
}

/** The app's card surface, at the app's radius and padding. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2.5 rounded-card bg-card px-3.5 py-3', className)}>
      {children}
    </div>
  );
}

/** The small tracked caption the app puts above a card. */
export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn('text-caption font-medium tracking-caps text-mut uppercase', className)}
    >
      {children}
    </span>
  );
}

/** A section caption over its card. */
export function SectionHead({
  children,
  trailing,
}: {
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-1">
      <Caption>{children}</Caption>
      {trailing ? <span className="text-caption text-mut">{trailing}</span> : null}
    </div>
  );
}

/** The big word of a screen: a motif number or a state word, with its chip and line. */
export function Hero({
  word,
  chip,
  sub,
  numeric = false,
  fontSize = 62,
  chipTone = 'well',
}: {
  word: string;
  chip?: string;
  sub?: string;
  numeric?: boolean;
  fontSize?: 54 | 62 | 72 | 84 | 96;
  chipTone?: 'well' | 'accent';
}) {
  return (
    <div className="flex flex-col gap-1.5 px-1 pt-1.5">
      <div className="flex items-end gap-2.5">
        <span
          style={{ fontSize }}
          className="flex min-w-0 items-center truncate font-bold leading-none tracking-num text-ink"
        >
          {numeric ? (
            <PhoneNumber value={word} fontSize={fontSize} label={word} />
          ) : (
            word
          )}
        </span>
        {chip ? (
          <Pill tone={chipTone} className="mb-2">
            {chip}
          </Pill>
        ) : null}
      </div>
      {sub ? <p className="truncate text-label text-mut">{sub}</p> : null}
    </div>
  );
}

/** The app's pill: a small word or value in the well or the accent colour. */
export function Pill({
  children,
  tone = 'well',
  className,
}: {
  children: ReactNode;
  tone?: 'well' | 'accent';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-pill px-2 py-0.5 text-caption font-bold',
        tone === 'accent' ? 'bg-ac text-onac' : 'bg-well text-ink',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A rounded icon tile. */
export function Tile({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-well">
      <Icon aria-hidden className="size-4 text-acx" />
    </span>
  );
}

/** One row of a card: an optional icon, a label, an optional line and a value or control. */
export function Row({
  icon: Icon,
  label,
  sub,
  value,
  trailing,
  divider = false,
  muted = false,
  chevron = false,
}: {
  icon?: LucideIcon;
  label: string;
  sub?: string;
  value?: string;
  trailing?: ReactNode;
  divider?: boolean;
  muted?: boolean;
  chevron?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-h-11 items-center gap-3 py-2',
        divider && 'border-t border-line',
        muted && 'opacity-55',
      )}
    >
      {Icon ? <Icon aria-hidden className="size-4 shrink-0 text-acx" /> : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-lg font-medium text-ink">{label}</p>
        {sub ? <p className="truncate text-caption text-mut">{sub}</p> : null}
      </div>
      {value ? <span className="shrink-0 text-label font-bold text-ink">{value}</span> : null}
      {trailing}
      {chevron ? <ChevronRight aria-hidden className="size-3.5 shrink-0 text-dim" /> : null}
    </div>
  );
}

/** A small two-line stat in a grid. */
export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-tile bg-well px-2.5 py-2">
      <span className="truncate text-value font-bold text-ink">{value}</span>
      <span className="truncate text-caption text-mut">{label}</span>
    </div>
  );
}

/** A disabled shadcn switch with the reason on its tooltip. */
export function QuietSwitch({
  checked,
  label,
}: {
  checked: boolean;
  label: string;
}) {
  return (
    <Hint className="shrink-0">
      <Switch checked={checked} disabled aria-label={label} />
    </Hint>
  );
}

/** A switch row: title, line and a disabled switch. */
export function SwitchRow({
  icon,
  label,
  sub,
  checked,
  divider = false,
}: {
  icon?: LucideIcon;
  label: string;
  sub?: string;
  checked: boolean;
  divider?: boolean;
}) {
  return (
    <Row
      icon={icon}
      label={label}
      sub={sub}
      divider={divider}
      trailing={<QuietSwitch checked={checked} label={label} />}
    />
  );
}

/** A row of equal segments that stands in for the app's tab or range control. */
export function Segments({
  items,
  value,
  label,
}: {
  items: readonly string[];
  value: string;
  label: string;
}) {
  return (
    <Hint className="w-full" reason={`${label}: ${INSTALLED_NOTE}`}>
      <ToggleGroup
        type="single"
        value={value}
        disabled
        aria-label={label}
        className="h-10 w-full gap-1 rounded-tile bg-card p-1"
      >
        {items.map((item) => (
          <ToggleGroupItem
            key={item}
            value={item}
            className="h-8 flex-1 rounded-md px-1 text-sm font-bold text-mut data-[state=on]:bg-ink data-[state=on]:text-bg"
          >
            {item}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Hint>
  );
}

/** The screen's main action: a shadcn button that is disabled with its reason. */
export function ScreenButton({
  label,
  icon: Icon,
  kind = 'primary',
  className,
}: {
  label: string;
  icon?: LucideIcon;
  kind?: 'primary' | 'secondary';
  className?: string;
}) {
  return (
    <Hint className={cn('w-full', className)}>
      <Button
        disabled
        className={cn(
          'h-10 w-full rounded-button text-body-lg font-bold',
          kind === 'primary' ? 'bg-ink text-bg' : 'bg-well text-ink',
        )}
      >
        {Icon ? <Icon aria-hidden className="size-4" /> : null}
        {label}
      </Button>
    </Hint>
  );
}

/** A labelled, disabled shadcn input. */
export function Field({
  label,
  value,
  unit,
  hint,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between px-1">
        <Caption>{label}</Caption>
        {unit ? <span className="text-caption text-mut">{unit}</span> : null}
      </div>
      <Hint className="w-full">
        <Input disabled aria-label={label} placeholder={hint} value={value} />
      </Hint>
    </div>
  );
}

/** A quiet progress or level bar, drawn with the app's colours. */
export function Meter({
  value,
  tone = 'ac',
  className,
}: {
  value: number;
  tone?: 'ac' | 'dg' | 'dim';
  className?: string;
}) {
  const fill = { ac: 'bg-ac', dg: 'bg-dg', dim: 'bg-dim' }[tone];
  return (
    <div className={cn('h-2 overflow-hidden rounded-pill bg-well', className)}>
      <div className={cn('h-full rounded-pill', fill)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** One small dot of a dot row. */
export function Dot({ filled = true, ring = false }: { filled?: boolean; ring?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'size-2.5 shrink-0 rounded-full',
        ring ? 'border-2 border-ac' : filled ? 'bg-ac' : 'bg-well',
      )}
    />
  );
}

/** A row of small dots, as the app draws a history or badge run. */
export function Dots({ filled, total = 14, ring }: { filled: number; total?: number; ring?: number }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {Array.from({ length: total }, (_, index) => (
        <Dot key={index} filled={index < filled} ring={index === ring} />
      ))}
    </div>
  );
}
