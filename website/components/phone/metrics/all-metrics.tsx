'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { Dot } from '@shared/components/dots/dot';
import { Input } from '@/components/ui/input';
import type { DemoDataset } from '@shared/lib/demo';
import { demoActions } from '@shared/lib/store';
import { allMetricsView, type AllMetricId, type AllMetricRow, type TrendMetricId } from '@/lib/views';
import { formatDayLong } from '@shared/lib/format';
import type { PhoneScreenDef } from '../screen-registry';
import { Card } from '../chrome';

const HEADER_BUTTON =
  'flex size-7 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac';

/** The metric page a row opens; a row without one opens the Trends tab, as in the app. */
const SCREEN_FOR: Partial<Record<AllMetricId, string>> = {
  recovery: 'recovery',
  energy: 'health-energy',
  recoveryTime: 'health-time-to-recover',
  vo2Max: 'health-vo2-max',
  sleep: 'sleep-score',
  regularity: 'health-regularity',
  disturbances: 'health-breathing',
  steps: 'health-steps',
  heartPoints: 'health-heart-points',
  activeMinutes: 'health-active-minutes',
  distance: 'health-distance',
  floors: 'health-floors',
  onYourFeet: 'health-on-your-feet',
  hrv: 'hrv',
  stress: 'stress',
};

/** The Trends metric a row without its own page opens. */
const TREND_FOR: Partial<Record<AllMetricId, TrendMetricId>> = {
  calories: 'calories',
  load: 'load',
  heartRate: 'heartRate',
  restingHr: 'rhr',
  spo2: 'spo2',
  skinTemp: 'temp',
  breath: 'breath',
};

/** The search text survives opening a metric and coming back; a reload clears it. */
let savedQuery = '';

/** Six 20 × 6 dashes, the app's stand-in for a value it does not have. */
function DashedValue() {
  return (
    <span aria-hidden className="flex items-center gap-1">
      {Array.from({ length: 4 }, (_, index) => (
        <span key={index} className="h-1.5 w-3 rounded-pill bg-dl" />
      ))}
    </span>
  );
}

function MetricRow({
  row,
  day,
  bold,
}: {
  row: AllMetricRow;
  day: string;
  bold: boolean;
}) {
  const screen = SCREEN_FOR[row.id];
  const trend = TREND_FOR[row.id];
  const open = () => {
    if (screen) demoActions.phonePush({ id: screen, params: { day } });
    else if (trend) demoActions.phonePush({ id: 'trends', params: { metric: trend, day } });
    else demoActions.phoneSelectTab('trends');
  };
  return (
    <button
      type="button"
      onClick={open}
      className="flex h-10 w-full items-center gap-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
    >
      <span className="flex size-2.5 shrink-0 items-center justify-center">
        <Dot kind={row.band ?? 'empty'} size={10} />
      </span>
      <span className={`min-w-0 flex-1 truncate text-sm text-ink ${bold ? 'font-bold' : 'font-medium'}`}>
        {row.label}
      </span>
      {row.display !== null && row.value !== null ? (
        <span className="flex shrink-0 items-baseline gap-1">
          <span className="text-title font-bold text-ink">{row.display}</span>
          {row.unit && <span className="text-caption text-mut">{row.unit}</span>}
        </span>
      ) : (
        <DashedValue />
      )}
      <ChevronRight aria-hidden className="size-3.5 shrink-0 text-dim" />
    </button>
  );
}

/** The app's empty search result: a grid of hollow dots, the query and a clear action. */
function NoResults({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-dl px-5 py-6 text-center">
      <div aria-hidden className="flex flex-col gap-1.5">
        {Array.from({ length: 3 }, (_, row) => (
          <div key={row} className="flex gap-1.5">
            {Array.from({ length: 9 }, (_, column) => (
              <Dot key={column} kind="empty" size={18} />
            ))}
          </div>
        ))}
      </div>
      <p className="text-title font-bold text-ink">No metric called “{query}”</p>
      <p className="text-sm text-mut">Try another word.</p>
      <button
        type="button"
        onClick={onClear}
        className="flex items-center gap-1 rounded-pill bg-well px-3 py-1.5 text-sm font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
      >
        <X aria-hidden className="size-3.5" />
        Clear search
      </button>
    </div>
  );
}

export type AllMetricsScreenProps = {
  screen: PhoneScreenDef;
  onBack: (() => void) | null;
  dataset: DemoDataset;
  day: string;
};

/** All metrics: the app's five groups, search, and the Compare and Your normal entries. */
export function AllMetricsScreen({ screen, onBack, dataset, day }: AllMetricsScreenProps) {
  const [query, setQuery] = useState(savedQuery);
  const changeQuery = (next: string) => {
    savedQuery = next;
    setQuery(next);
  };
  const view = allMetricsView(dataset, day);
  const needle = query.trim().toLowerCase();

  return (
    <div className="flex h-full flex-col gap-2.5 bg-bg px-4 pt-13 pb-3">
      <header className="flex h-7 items-center gap-1">
        {onBack ? (
          <button type="button" aria-label="Back" onClick={onBack} className={`-ml-1 ${HEADER_BUTTON}`}>
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        ) : null}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-title font-bold text-ink">{screen.title}</span>
          <span className="truncate text-caption text-mut">{formatDayLong(day)}</span>
        </span>
      </header>

      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mut" />
        <Input
          aria-label="Search metrics"
          placeholder="Search metrics"
          value={query}
          onChange={(event) => changeQuery(event.target.value)}
          className="h-10 rounded-pill border-0 bg-card pr-9 pl-8 text-body text-ink placeholder:text-dim focus-visible:ring-2 focus-visible:ring-ac"
        />
        {query.length > 0 && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => changeQuery('')}
            className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-pill bg-well text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
          >
            <X aria-hidden className="size-3" />
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => demoActions.phonePush({ id: 'health-compare', params: { day } })}
          className="rounded-pill bg-well px-2.5 py-1 text-sm font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
        >
          Compare
        </button>
        <button
          type="button"
          onClick={() => demoActions.phonePush({ id: 'health-your-normal', params: { day } })}
          className="rounded-pill bg-well px-2.5 py-1 text-sm font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
        >
          Your normal
        </button>
      </div>

      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4">
        {view.status !== 'ok' ? (
          <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-card border border-dashed border-dl px-6 text-center">
            <p className="text-body font-bold text-ink">Nothing to show</p>
            <p className="text-sm text-mut">Try again in a moment.</p>
          </div>
        ) : (
          (() => {
            const groups = view.value.groups
              .map((group) => {
                const groupMatch = needle.length > 0 && group.label.toLowerCase().includes(needle);
                const rows =
                  needle.length === 0 || groupMatch
                    ? group.rows
                    : group.rows.filter((row) => row.label.toLowerCase().includes(needle));
                return { group, groupMatch, rows };
              })
              .filter((entry) => entry.rows.length > 0);
            const matches = groups.reduce((sum, entry) => sum + entry.rows.length, 0);
            if (needle.length > 0 && matches === 0) {
              return <NoResults query={query.trim()} onClear={() => changeQuery('')} />;
            }
            return (
              <div className="flex flex-col gap-2.5 pb-1">
                {groups.map(({ group, groupMatch, rows }) => (
                  <Card key={group.id} className="gap-1 px-4 py-2.5">
                    <div className="flex h-6 items-center justify-between gap-2">
                      <span className="text-caption font-medium tracking-caps text-mut">{group.caption}</span>
                      {groupMatch && (
                        <span className="rounded-pill bg-ac px-2 py-0.5 text-caption font-bold text-onac">
                          Group match
                        </span>
                      )}
                    </div>
                    {rows.map((row) => (
                      <MetricRow
                        key={row.id}
                        row={row}
                        day={day}
                        bold={needle.length > 0 && matches === 1}
                      />
                    ))}
                  </Card>
                ))}
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
