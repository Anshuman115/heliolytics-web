'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import { cn } from '@shared/lib/utils';
import { Dot, DOT_HALO, type DotKind } from '@shared/components/dots/dot';

export type ThirtyDotsDay = {
  /** Day key, `YYYY-MM-DD`. Passed back to `onSelect`. */
  date: string;
  kind: DotKind;
  /** Text alternative and tooltip, e.g. "20 Dec, readiness 72, good". */
  label: string;
  /** The displayed day. Give it kind `today` to draw it filled with the `ac` ring. */
  selected?: boolean;
  /** Not selectable, such as a day before the history starts. */
  disabled?: boolean;
};

export type ThirtyDotsProps = {
  /** Oldest first; the last entry is the displayed day. Ten dots per row. */
  days: readonly ThirtyDotsDay[];
  /** Accessible name of the whole grid. */
  label: string;
  onSelect?: (date: string) => void;
  /** Dot diameter in px; the cell is the dot plus its halo and gap. */
  dotSize?: number;
  legend?: boolean;
  className?: string;
};

const PER_ROW = 10;
const LEGEND: { kind: DotKind; word: string }[] = [
  { kind: 'good', word: 'Good' },
  { kind: 'fair', word: 'Fair' },
  { kind: 'low', word: 'Low' },
];

/** Index to move to from `from` in `step`, skipping disabled dots; stays put at an edge. */
function nextEnabled(days: readonly ThirtyDotsDay[], from: number, step: number): number {
  let index = from + step;
  while (index >= 0 && index < days.length && days[index]?.disabled) index += step;
  return index >= 0 && index < days.length ? index : from;
}

/**
 * The app's 30-dot day grid: ten per row, three rows, ending on the displayed
 * day. Each dot is a button with a text name and a tooltip. One dot is in the
 * tab order; arrow keys move between dots, Enter or Space selects.
 */
export function ThirtyDots({ days, label, onSelect, dotSize = 20, legend = true, className }: ThirtyDotsProps) {
  const [active, setActive] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const cell = dotSize + 2 * DOT_HALO;

  const selectedIndex = days.findIndex((day) => day.selected);
  const lastEnabled = days.findLastIndex((day) => !day.disabled);
  const tabbable = active !== null && !days[active]?.disabled ? active : selectedIndex >= 0 ? selectedIndex : lastEnabled;

  const focusDot = (index: number) => {
    setActive(index);
    buttons.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const moves: Record<string, () => number> = {
      ArrowLeft: () => nextEnabled(days, index, -1),
      ArrowRight: () => nextEnabled(days, index, 1),
      ArrowUp: () => nextEnabled(days, index, -PER_ROW),
      ArrowDown: () => nextEnabled(days, index, PER_ROW),
      Home: () => nextEnabled(days, -1, 1),
      End: () => nextEnabled(days, days.length, -1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    focusDot(move());
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div
        role="group"
        aria-label={label}
        className="grid w-fit max-w-full"
        style={{ gridTemplateColumns: `repeat(${PER_ROW}, ${cell}px)` }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
        }}
      >
        {days.map((day, index) => {
          const dot = <Dot kind={day.kind} size={dotSize} />;
          if (day.disabled) {
            return (
              <span
                key={day.date}
                role="img"
                aria-label={day.label}
                className="flex items-center justify-center opacity-40"
                style={{ width: cell, height: cell }}
              >
                {dot}
              </span>
            );
          }
          return (
            <Tooltip key={day.date}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  ref={(node) => {
                    buttons.current[index] = node;
                  }}
                  aria-label={day.label}
                  aria-current={day.selected ? 'date' : undefined}
                  tabIndex={index === tabbable ? 0 : -1}
                  onClick={() => onSelect?.(day.date)}
                  onFocus={() => setActive(index)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className="flex cursor-pointer items-center justify-center rounded-pill outline-none focus-visible:ring-2 focus-visible:ring-ac"
                  style={{ width: cell, height: cell }}
                >
                  {dot}
                </button>
              </TooltipTrigger>
              <TooltipContent className="font-mono">{day.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
      {legend && (
        <ul aria-label="Dot legend" className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-mut">
          {LEGEND.map(({ kind, word }) => (
            <li key={kind} className="flex items-center gap-[5px]">
              <Dot kind={kind} size={10} />
              {word}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
