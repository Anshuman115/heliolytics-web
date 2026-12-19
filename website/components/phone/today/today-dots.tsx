'use client';

import { useRef, type PointerEvent } from 'react';
import { ThirtyDots, type ThirtyDotsDay } from '@/components/dots/thirty-dots';
import type { DemoDataset } from '@/lib/demo';
import { addDays, diffDays } from '@/lib/demo';
import { dayAt } from '@/lib/store';
import { DOT_COUNT } from '@/lib/store';
import { dotLabel } from '../format';

const LONG_PRESS_MS = 450;

/** The band mapping of one day dot; the displayed day keeps the app's halo. */
function kindFor(dataset: DemoDataset, date: string, displayed: boolean): ThirtyDotsDay['kind'] {
  const day = dayAt(dataset, date);
  const last = dataset.days.length - 1;
  const isAnchor = diffDays(date, dataset.days[0]?.date ?? dataset.anchor) === last;
  if (displayed) {
    if (day?.readiness.status === 'pending' && isAnchor) return 'pending';
    return day?.readiness.band ?? 'empty';
  }
  if (!day) return 'empty';
  return day.readiness.band ?? 'empty';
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
    const existed = !!dayAt(dataset, date);
    return {
      date,
      kind: kindFor(dataset, date, displayed),
      label: dotLabel(dayAt(dataset, date), date),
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
