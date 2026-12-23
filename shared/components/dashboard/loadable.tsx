import type { ReactNode } from 'react';
import { Button } from '@shared/components/ui/button';
import type { LoadState } from '@shared/lib/dashboard/context';
import { cn } from '@shared/lib/utils';

/** A card or chart group once its data is in; until then a calm placeholder or a failed state. */
export function Loadable({
  state,
  className,
  children,
}: {
  state: LoadState;
  /** The placeholder's size, about that of the content it stands for. */
  className?: string;
  children: ReactNode;
}) {
  if (state.status === 'ready') return children;
  if (state.status === 'loading') {
    return (
      <div aria-busy="true" className={cn('min-h-40 rounded-card bg-card motion-safe:animate-pulse', className)}>
        <span className="sr-only">Loading</span>
      </div>
    );
  }
  return (
    <div className={cn('flex min-h-40 flex-col items-center justify-center gap-3 rounded-card bg-card p-4 text-center', className)}>
      <p className="text-body text-mut">This part could not be loaded.</p>
      <Button type="button" variant="outline" size="sm" onClick={state.retry}>
        Try again
      </Button>
    </div>
  );
}
