import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Smartphone, type LucideIcon } from 'lucide-react';
import { ScrollArea } from '@shared/components/ui/scroll-area';
import { cn } from '@shared/lib/utils';

/** The one line every tier 2 screen carries: the action runs in the app, not here. */
export const INSTALLED_NOTE = 'Actions work in the installed app.';

/** The phone screen's own padding, matching Today's. */
export function ScreenBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex h-full flex-col gap-2.5 bg-bg px-4 pt-13 pb-3', className)}>{children}</div>;
}

/** The scrolling part of a tall screen, with the screen's own side padding. */
export function ScreenScroll({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ScrollArea className="-mx-4 min-h-0 flex-1">
      <div className={cn('flex flex-col gap-2.5 px-4 pb-1', className)}>{children}</div>
    </ScrollArea>
  );
}

export type ScreenHeaderProps = {
  title: string;
  /** The quiet line under the title, as Body and Stress carry the day and energy. */
  subtitle?: ReactNode;
  /** Null on a root tab, where there is nothing beneath to go back to. */
  onBack: (() => void) | null;
  /** The screen's right-hand entries. */
  action?: ReactNode;
};

/**
 * The app's TdBackBar: a 42 px bar with the raised 36 px back button, the
 * title and the page's own entries. Every screen shares it so back sits in the
 * same place and the gutter matches the app's 16 px screen inset.
 */
export function ScreenHeader({ title, subtitle, onBack, action }: ScreenHeaderProps) {
  return (
    <header className="flex h-[42px] shrink-0 items-center gap-2.5">
      {onBack ? (
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="flex size-9 shrink-0 items-center justify-center rounded-button bg-card text-ink outline-none transition-colors hover:text-acx focus-visible:ring-2 focus-visible:ring-ac"
        >
          <ChevronLeft aria-hidden className="size-[18px]" />
        </button>
      ) : (
        <span className="size-9 shrink-0" />
      )}
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <h1 data-phone-title className="truncate text-title leading-tight font-bold text-ink">
          {title}
        </h1>
        {subtitle ? <span className="truncate text-caption text-mut">{subtitle}</span> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-1">{action}</div> : null}
    </header>
  );
}

/** The small tracked caption the app puts above a card's value. */
export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('text-caption font-medium tracking-caps text-mut uppercase', className)}>{children}</span>
  );
}

export type CardProps = {
  children: ReactNode;
  /** The app's inner padding: the usual card, or the roomier detail-page card. */
  pad?: 'card' | 'roomy';
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>;

/** The app's card surface, at the app's radius and one of its two paddings. */
export function Card({ children, pad = 'card', className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-card bg-card',
        pad === 'card' ? 'px-3.5 py-3' : 'p-4',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** A caption on the left of a card head and an optional value or action on the right. */
export function SectionHead({
  children,
  right,
  className,
}: {
  children: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-h-[15px] items-center justify-between gap-2 px-1', className)}>
      {children}
      {right}
    </div>
  );
}

export type RowProps = {
  icon?: LucideIcon;
  label: string;
  sub?: string;
  value?: string;
  trailing?: ReactNode;
  divider?: boolean;
  muted?: boolean;
  /** A row that opens a screen: pressable, with the app's chevron and hover. */
  onPress?: () => void;
  chevron?: boolean;
};

/** One row of a settings card: an icon, a label, an optional line and a value or control. */
export function Row({
  icon: Icon,
  label,
  sub,
  value,
  trailing,
  divider = false,
  muted = false,
  onPress,
  chevron = false,
}: RowProps) {
  const content = (
    <>
      {Icon ? <Icon aria-hidden className="size-4 shrink-0 text-acx" /> : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-lg font-medium text-ink">{label}</p>
        {sub ? <p className="truncate text-caption text-mut">{sub}</p> : null}
      </div>
      {value ? <span className="shrink-0 text-label font-bold text-ink">{value}</span> : null}
      {trailing}
      {onPress || chevron ? <ChevronRight aria-hidden className="size-3.5 shrink-0 text-dim" /> : null}
    </>
  );

  if (!onPress) {
    return (
      <div
        className={cn(
          'flex min-h-11 items-center gap-3 py-2',
          divider && 'border-t border-line',
          muted && 'opacity-55',
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-phone-entry=""
      onClick={onPress}
      className={cn(
        'flex min-h-11 w-full items-center gap-3 rounded-tile py-2 text-left outline-none transition-colors hover:text-acx focus-visible:ring-2 focus-visible:ring-ac',
        divider && 'border-t border-line',
        muted && 'opacity-55',
      )}
    >
      {content}
    </button>
  );
}

/** One labelled row of a compact detail card. */
export function DetailRow({
  label,
  value,
  first,
}: {
  label: ReactNode;
  value: ReactNode;
  first?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-h-7 items-center justify-between gap-2 py-1 text-sm',
        !first && 'border-t border-line',
      )}
    >
      <span className="truncate text-mut">{label}</span>
      <span className="shrink-0 font-semibold text-ink">{value}</span>
    </div>
  );
}

/** The app's `well` pill: a state word or a quiet action. */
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

/**
 * The installed-app note, pinned under a screen's content. A screen passes the
 * sentence it needs when the default line would be about a different action.
 */
export function InstalledNote({ sentence = INSTALLED_NOTE }: { sentence?: string }) {
  return (
    <p
      data-installed-note
      className="mt-2 flex shrink-0 items-center justify-center gap-1.5 rounded-pill bg-well px-2 py-1 text-caption text-mut"
    >
      <Smartphone aria-hidden className="size-3 text-acx" />
      {sentence}
    </p>
  );
}
