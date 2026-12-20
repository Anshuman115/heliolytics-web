'use client';

import { useEffect, useRef, useState } from 'react';

type RegionBox = {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

export type PhoneHighlightProps = {
  /** Region ids the active description highlights, as the registry names them. */
  regions: readonly string[];
};

function sameBoxes(a: readonly RegionBox[], b: readonly RegionBox[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (box, index) =>
        box.id === b[index]?.id &&
        box.left === b[index]?.left &&
        box.top === b[index]?.top &&
        box.width === b[index]?.width &&
        box.height === b[index]?.height,
    )
  );
}

/**
 * The token ring over the regions the active description explains. It measures
 * the relative position in the phone screen (which is scaled to the frame), so
 * the highlight follows the layout at every width, through screen slides and
 * when the screen body scrolls.
 */
export function PhoneHighlight({ regions }: PhoneHighlightProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<RegionBox[]>([]);

  useEffect(() => {
    const root = rootRef.current;
    const scope = root?.parentElement;
    if (!root || !scope || regions.length === 0) {
      setBoxes([]);
      return;
    }

    let frame = 0;
    let stopped = false;

    const measure = () => {
      const base = root.getBoundingClientRect();
      const next: RegionBox[] = [];
      for (const id of regions) {
        const element = scope.querySelector<HTMLElement>(`[data-region="${id}"]`);
        if (!element) continue;
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        next.push({
          id,
          left: rect.left - base.left,
          top: rect.top - base.top,
          width: rect.width,
          height: rect.height,
        });
      }
      setBoxes((current) => (sameBoxes(current, next) ? current : next));
    };

    // The screen slides in for 220ms; follow the region while it settles.
    const settleUntil = performance.now() + 420;
    const tick = (now: number) => {
      measure();
      if (!stopped && now < settleUntil) frame = requestAnimationFrame(tick);
    };

    measure();
    frame = requestAnimationFrame(tick);

    const observer = new ResizeObserver(measure);
    observer.observe(scope);
    scope.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scope.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
    };
  }, [regions]);

  return (
    <div ref={rootRef} aria-hidden className="pointer-events-none absolute inset-0 z-30">
      {boxes.map((box) => (
        <span
          key={box.id}
          data-phone-highlight={box.id}
          className="absolute rounded-card border border-ac/40 bg-ac/5 ring-1 ring-ac/20 animate-in fade-in-0 duration-300 motion-reduce:animate-none"
          style={{
            left: box.left + 2,
            top: box.top + 2,
            width: Math.max(0, box.width - 4),
            height: Math.max(0, box.height - 4),
          }}
        />
      ))}
    </div>
  );
}
