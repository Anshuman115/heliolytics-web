const TABS = ['Overview', 'Sleep', 'Activity', 'Vitals'];

/** Static dashboard frame shown while the interactive bundle loads, or if it fails to load. */
export function HeroDashboardFallback() {
  return (
    <div
      role="img"
      aria-label="Dashboard preview (sample data)"
      className="flex min-h-[520px] w-full flex-col gap-5 rounded-card border border-line bg-card p-6 md:h-[760px]"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-1" aria-hidden>
          {TABS.map((tab, i) => (
            <span key={tab} className={`rounded-pill px-4 py-2 text-body ${i === 0 ? 'bg-navon text-ink' : 'text-mut'}`}>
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
