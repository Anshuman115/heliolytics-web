import { Brand } from '@shared/components/brand';
import { FRAME_HEIGHT } from '@/components/dashboard/frame-height';

const TABS = ['Overview', 'Sleep', 'Activity', 'Vitals'];
const DOTS = Array.from({ length: 30 }, (_, index) => index);

/**
 * Static dashboard frame: the exported HTML, and what stays if the replica's chunk never loads.
 * It mirrors the replica's shell (same outer frame, tabs, status row and first two cards) so the
 * swap is invisible apart from the values, and it holds the frame height so nothing shifts.
 */
export function HeroDashboardFallback() {
  return (
    <section
      role="img"
      aria-label="Dashboard preview (sample data)"
      className={`flex w-full min-w-0 flex-col gap-4 rounded-screen border border-line bg-bg p-3 text-ink md:p-5 ${FRAME_HEIGHT}`}
    >
      <div className="flex shrink-0 flex-col gap-3">
        <Brand kind="wordmark" height={17} decorative />
        <div aria-hidden className="flex h-11 w-full items-center gap-1 rounded-pill bg-well p-1 sm:w-fit">
          {TABS.map((tab, index) => (
            <span
              key={tab}
              className={`flex h-9 flex-1 items-center justify-center rounded-pill px-3 text-label sm:flex-none sm:px-5 sm:text-body ${
                index === 0 ? 'bg-navon text-ink' : 'text-mut'
              }`}
            >
              {tab}
            </span>
          ))}
        </div>
        <div aria-hidden className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="text-caption text-mut">Sample data</span>
          <span className="rounded-pill bg-well px-3.5 py-1.5 text-label text-mut">30d</span>
        </div>
      </div>

      <div aria-hidden className="grid min-h-0 flex-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
          <span className="text-caption font-medium tracking-caps text-mut uppercase">Recovery</span>
          <span className="flex flex-col gap-2">
            <span className="h-4 w-[60px] rounded-xs bg-dl" />
            <span className="h-4 w-[60px] rounded-xs bg-dl" />
          </span>
        </div>
        <div className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
          <span className="text-caption font-medium tracking-caps text-mut uppercase">Last 30 days</span>
          <span className="grid grid-cols-10 gap-1.5">
            {DOTS.map((dot) => (
              <span key={dot} className="aspect-square rounded-pill bg-dl" />
            ))}
          </span>
        </div>
      </div>
    </section>
  );
}
