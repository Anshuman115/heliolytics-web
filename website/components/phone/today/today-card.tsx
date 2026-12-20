import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** The small tracked caption above a Today card's value. */
export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('text-caption font-medium tracking-caps text-mut uppercase', className)}>{children}</span>
  );
}

/** A Today card surface: the card fill, the card radius and the app's padding. */
export function TodayCard({
  children,
  className,
  ...props
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-col gap-2.5 rounded-card bg-card px-3.5 py-3', className)} {...props}>
      {children}
    </div>
  );
}

/** The `well` pill the app puts beside a value, e.g. the sleep score or a state word. */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-pill bg-well px-2 py-0.5 text-caption font-bold text-ink', className)}>
      {children}
    </span>
  );
}
