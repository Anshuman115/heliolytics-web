import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';

/**
 * Wraps a control the demo cannot run so hovering or focusing it explains
 * why. Disabled controls do not fire pointer events, so the wrapper carries
 * the tooltip and stays keyboard reachable.
 */
export function DisabledReason({
  id,
  reason,
  children,
}: {
  /** Stable name for the control, so tests can reach its reason. */
  id: string;
  reason: string;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="group"
          aria-label={reason}
          tabIndex={0}
          data-disabled-reason={id}
          className="block rounded-toggle outline-none focus-visible:ring-2 focus-visible:ring-ac"
        >
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-56 text-balance bg-card text-ink">
        {reason}
      </TooltipContent>
    </Tooltip>
  );
}

/** The app's segmented track, shared by every disabled preference group. */
export const SEGMENT_TRACK = 'flex w-full gap-1 rounded-toggle bg-well p-1';

/** One segment of the app's segmented control. */
export const SEGMENT_ITEM =
  'h-9 min-w-0 flex-1 rounded-md bg-transparent px-0 text-label font-bold text-mut hover:bg-transparent hover:text-mut data-[state=on]:bg-ink data-[state=on]:text-bg disabled:cursor-not-allowed disabled:opacity-70 focus-visible:ring-2 focus-visible:ring-ac';
