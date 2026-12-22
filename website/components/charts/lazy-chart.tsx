import { useRef, type ComponentType, type ReactNode } from 'react';
import { useNearViewModule } from '@/lib/use-near-view';

type ChartModule<P> = { default: ComponentType<P> };

/**
 * Mounts a chart module once its card comes near the viewport, so the chart
 * library stays out of the first request. The preview holds the card's height
 * and the chart's data until the module lands; if the module never loads, the
 * preview is what stays.
 */
export function LazyChart<P extends object>({
  load,
  props,
  preview,
}: {
  load: () => Promise<ChartModule<P>>;
  props: P;
  preview: ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const loaded = useNearViewModule(hostRef, load);
  const Chart = loaded?.default ?? null;

  return (
    <div ref={hostRef} className="relative h-full w-full">
      {Chart ? <Chart {...props} /> : preview}
    </div>
  );
}
