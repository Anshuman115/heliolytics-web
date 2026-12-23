import type { ReactNode } from 'react';
import { Brand } from '@shared/components/brand';
import { DashboardTabBar, RangeSwitch } from '@shared/components/dashboard/dashboard-tabs';
import { cn } from '@shared/lib/utils';

/**
 * The header that stays in view. `account` is what sits at its end; `sample`
 * marks the data as not the reader's own; `views` adds the tabs and the range,
 * which need `DashboardTabs` around the header.
 */
export function DashboardHeader({
  status,
  account,
  sample = false,
  views = false,
}: {
  /** The sync line, long where there is room and compact otherwise. */
  status: (compact: boolean) => ReactNode;
  account: ReactNode;
  sample?: boolean;
  views?: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg">
      <div
        className={cn(
          'mx-auto grid max-w-content grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-2 px-3 py-2 md:gap-x-6 md:gap-y-3 md:px-5 md:py-3',
          views
            ? "[grid-template-areas:'brand_range_account'_'tabs_tabs_tabs'_'status_status_status'] md:[grid-template-areas:'brand_status_account'_'tabs_tabs_range']"
            : "[grid-template-areas:'brand_._account'_'status_status_status'] md:[grid-template-areas:'brand_status_account']",
        )}
      >
        <Brand kind="wordmark" height={16} priority className="[grid-area:brand] md:h-5 md:w-auto" />
        <div role="status" className="min-w-0 [grid-area:status]">
          <div className="hidden lg:block">{status(false)}</div>
          <div className="lg:hidden">{status(true)}</div>
        </div>
        <div className="flex items-center justify-end gap-3 [grid-area:account]">
          {sample && (
            <span className="hidden rounded-pill border border-line px-2.5 py-1 text-caption font-medium text-mut md:inline">
              Sample data
            </span>
          )}
          {account}
        </div>
        {views && (
          <>
            <DashboardTabBar className="[grid-area:tabs] group-data-[orientation=horizontal]/tabs:h-11 md:w-fit" />
            <RangeSwitch className="justify-self-end [grid-area:range]" />
          </>
        )}
      </div>
    </header>
  );
}
