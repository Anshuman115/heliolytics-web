'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@shared/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import { cn } from '@shared/lib/utils';

import { Caption, INSTALLED_NOTE, InstalledNote, Pill, Row, ScreenBody, ScreenHeader } from '../chrome';
import { PhoneNumber } from '../phone-number';

export { Caption, Card, InstalledNote, INSTALLED_NOTE, Pill, Row, SectionHead } from '../chrome';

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
    <ScreenBody>
      <ScreenHeader title={title} onBack={onBack} action={action} />

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto">{children}</div>

      {footer ? <div className="flex shrink-0 flex-col gap-2">{footer}</div> : null}
      <InstalledNote />
    </ScreenBody>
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

/** A rounded icon tile. */
export function Tile({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-tile bg-well">
      <Icon aria-hidden className="size-4 text-acx" />
    </span>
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

/** The screen's main action: a shadcn button that is disabled with its reason, or opens the next screen. */
export function ScreenButton({
  label,
  icon: Icon,
  kind = 'primary',
  className,
  onPress,
}: {
  label: string;
  icon?: LucideIcon;
  kind?: 'primary' | 'secondary';
  className?: string;
  /** The next screen in the app's flow; without it the action stays disabled. */
  onPress?: () => void;
}) {
  const classes = cn(
    'h-10 w-full shrink rounded-button text-body-lg font-bold',
    kind === 'primary' ? 'bg-ink text-bg' : 'bg-well text-ink',
  );
  if (onPress) {
    return (
      <Button data-phone-entry="" onClick={onPress} className={cn(classes, className)}>
        {Icon ? <Icon aria-hidden className="size-4" /> : null}
        {label}
      </Button>
    );
  }
  return (
    <Hint className={cn('w-full', className)}>
      <Button disabled className={classes}>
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
