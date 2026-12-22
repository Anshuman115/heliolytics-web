'use client';

import { useRef, type PointerEvent } from 'react';
import { ThirtyDots, type ThirtyDotsDay } from '@shared/components/dots/thirty-dots';
import type { DemoDataset } from '@shared/lib/demo';
import { addDays } from '@shared/lib/demo';
import { dayAt } from '@shared/lib/dashboard/days';
import { DOT_COUNT } from '@shared/lib/dashboard/selection';
import { dotLabel } from '../labels';

const LONG_PRESS_MS = 450;

/**
 * The band mapping of one day dot. The displayed day is the app's "today" dot
 * (filled `ac` inside a larger `ac` ring) whatever its band, so a day still
 * scoring reads as the day being looked at rather than as a band.
 */
function kindFor(dataset: DemoDataset, date: string, displayed: boolean): ThirtyDotsDay['kind'] {
  if (displayed) return 'today';
  return dayAt(dataset.days, date)?.readiness.band ?? 'empty';
}

export type TodayDotGridProps = {
  dataset: DemoDataset;
  day: string;
  onSelect: (date: string) => void;
  onLongPress: () => void;
};

/**
 * The app's 30-day grid on Today: tap opens the Day screen, a long press (or a
 * right click) opens the month calendar. Keyboard users reach the calendar
 * through the header's day button.
 */
export function TodayDotGrid({ dataset, day, onSelect, onLongPress }: TodayDotGridProps) {
  const held = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    clearTimeout(timer.current ?? undefined);
    timer.current = null;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    clear();
    held.current = false;
    timer.current = setTimeout(() => {
      held.current = true;
      onLongPress();
    }, LONG_PRESS_MS);
  };

  const days: ThirtyDotsDay[] = Array.from({ length: DOT_COUNT }, (_, offset) => {
    const date = addDays(day, offset - (DOT_COUNT - 1));
    const displayed = offset === DOT_COUNT - 1;
    const existed = !!dayAt(dataset.days, date);
    return {
      date,
      kind: kindFor(dataset, date, displayed),
      label: dotLabel(dayAt(dataset.days, date), date),
      selected: displayed,
      disabled: !existed,
    };
  });

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onClickCapture={(event) => {
        if (!held.current) return;
        held.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        onLongPress();
      }}
    >
      <ThirtyDots days={days} label="Readiness over the last 30 days" onSelect={onSelect} />
    </div>
  );
}
