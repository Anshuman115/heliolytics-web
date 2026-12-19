import { ChevronLeft, Hammer } from 'lucide-react';
import type { PhoneScreenDef } from './screen-registry';

export type InProgressScreenProps = {
  screen: PhoneScreenDef;
  /** Null on a root tab, where there is nothing beneath to go back to. */
  onBack?: (() => void) | null;
};

/** The neutral frame a screen shows until the package that fills it lands. */
export function InProgressScreen({ screen, onBack }: InProgressScreenProps) {
  return (
    <div className="flex h-full flex-col gap-2.5 bg-bg px-4 pt-13 pb-3">
      <header className="flex h-7 items-center">
        {onBack ? (
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="-ml-1 flex size-7 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        ) : null}
        <p className="truncate text-title font-bold text-ink">{screen.title}</p>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-card bg-card p-6 text-center">
        <span className="flex size-11 items-center justify-center rounded-tile bg-well">
          <Hammer aria-hidden className="size-5 text-acx" />
        </span>
        <p className="text-title font-bold text-ink">Screen in progress</p>
        <p className="text-body text-mut">
          The {screen.title} screen arrives with its own package.
          {screen.tier === 2 ? ' Its actions work in the installed app.' : ''}
        </p>
      </div>
    </div>
  );
}
