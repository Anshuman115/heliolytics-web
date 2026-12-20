import { Brand } from '@/components/brand';
import { FRAME_HEIGHT } from '@/components/dashboard/frame-height';

const TABS = ['Overview', 'Sleep', 'Activity', 'Vitals'];

/** Static dashboard frame shown while the interactive bundle loads, or if it fails to load. */
export function HeroDashboardFallback() {
  return (
    <div
      role="img"
      aria-label="Dashboard preview (sample data)"
      className={`flex min-h-[520px] w-full flex-col gap-5 rounded-card border border-line bg-card p-4 sm:p-6 ${FRAME_HEIGHT}`}
    >
      <Brand kind="wordmark" height={17} decorative />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex gap-1" aria-hidden>
          {TABS.map((tab, i) => (
            <span key={tab} className={`rounded-pill px-3 py-2 text-body sm:px-4 ${i === 0 ? 'bg-navon text-ink' : 'text-mut'}`}>
              {tab}
            </span>
          ))}
        </div>
        <span className="text-caption text-mut">Sample data</span>
      </div>
      <div aria-hidden className="grid flex-1 grid-cols-3 gap-4">
        <div className="col-span-3 rounded-tile bg-well md:col-span-2" />
        <div className="hidden rounded-tile bg-well md:block" />
      </div>
    </div>
  );
}
