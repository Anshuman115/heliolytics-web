import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

export type ScreenHeaderProps = {
  title: string;
  /** Null on a root tab, where there is nothing beneath to go back to. */
  onBack: (() => void) | null;
  /** The screen's right-hand entries. */
  action?: ReactNode;
};

/** The app's back bar: the back chevron, the title and the screen's entries. */
export function ScreenHeader({ title, onBack, action }: ScreenHeaderProps) {
  return (
    <header className="flex min-h-7 items-center gap-1">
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
      <p className="truncate text-title font-bold text-ink">{title}</p>
      {action ? <div className="ml-auto flex shrink-0 items-center gap-1">{action}</div> : null}
    </header>
  );
}

/** The phone screen's own padding, matching Today's. */
export function ScreenBody({ children }: { children: ReactNode }) {
  return <div className="flex h-full flex-col gap-2.5 bg-bg px-4 pt-13 pb-3">{children}</div>;
}

/** The scrolling part of a tall screen, with the screen's own side padding. */
export function ScreenScroll({ children }: { children: ReactNode }) {
  return (
    <ScrollArea className="-mx-4 min-h-0 flex-1">
      <div className="flex flex-col gap-2.5 px-4 pb-1">{children}</div>
    </ScrollArea>
  );
}
