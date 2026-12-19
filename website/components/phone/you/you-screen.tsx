import { BatteryMedium, Bell, Info, KeyRound, Plus, ScrollText, Settings, Stethoscope, Watch } from 'lucide-react';
import { batteryView } from '@/lib/views';
import { demoActions, useDemoDataset, useDemoState } from '@/lib/store';
import { formatDayShort, formatDurationPadded } from '@/lib/format';
import { Caption } from '../today/today-card';
import { ScreenBody, ScreenHeader, ScreenScroll } from './chrome';
import { SettingsRow } from './settings-row';
import { RECORD_MIN_DAYS, youBaselines, youRecords } from './you-data';

function stepsWord(total: number): string {
  return total < 1000 ? `Steps ${total}` : `Steps ${Math.round(total / 1000)}k`;
}

type MenuRow = { id: string; label: string; value?: string; icon: typeof Bell };

/** The You menu: the rows that leave the You tab for their own screens. */
const MENU: readonly MenuRow[] = [
  { id: 'band-alerts', label: 'Band alerts', value: 'Off', icon: Bell },
  { id: 'auth-key', label: 'Auth key', value: 'Saved', icon: KeyRound },
  { id: 'diagnostics', label: 'Diagnostics', icon: Stethoscope },
  { id: 'logs', label: 'Logs', icon: ScrollText },
  { id: 'about', label: 'About', icon: Info },
];

/** The You tab: the profile, the usual bands, the records, the strap and the settings menu. */
export function YouScreen({ onBack }: { onBack: (() => void) | null }) {
  const dataset = useDemoDataset();
  const synced = useDemoState((state) => state.sync.dataset === 'post');
  const baselines = youBaselines(dataset);
  const records = youRecords(dataset);
  const battery = batteryView(dataset, dataset.anchor);
  const level = battery.status === 'ok' ? battery.value.level : null;
  const push = (id: string) => demoActions.phonePush({ id });

  return (
    <ScreenBody>
      <ScreenHeader
        title="You"
        onBack={onBack}
        action={
          <>
            <span className="flex h-7 items-center gap-1 rounded-pill bg-well px-2 text-caption font-bold text-ink">
              <BatteryMedium aria-hidden className="size-3.5 text-acx" />
              {level === null ? '—' : `${level}%`}
            </span>
            <button
              type="button"
              aria-label="Settings"
              onClick={() => push('settings')}
              className="flex size-7 items-center justify-center rounded-pill text-mut outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
            >
              <Settings aria-hidden className="size-4" />
            </button>
          </>
        }
      />

      <ScreenScroll>
        <section aria-label="Profile" className="flex items-center gap-3 rounded-card bg-ink px-4 py-3">
          <span
            aria-hidden
            className="flex size-11 shrink-0 items-center justify-center rounded-pill bg-well text-title font-bold text-mut"
          >
            ?
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="truncate text-value leading-6 font-bold text-bg">Your profile</p>
            <p className="truncate text-caption leading-[14px] text-mut">Add details to start</p>
          </div>
          <button
            type="button"
            onClick={() => push('profile-edit')}
            className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-ac px-2.5 py-2 text-sm font-bold text-onac outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <Plus aria-hidden className="size-3.5" />
            Add
          </button>
        </section>

        <section aria-label="Baselines" className="flex flex-col gap-2.5 rounded-card bg-card px-4 py-3.5">
          <div className="flex items-center justify-between">
            <Caption>Baselines</Caption>
            <span className="text-caption leading-[13px] text-mut">30-day</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {baselines.map((baseline) => (
              <div key={baseline.id} className="flex min-w-0 flex-col">
                <span className="text-caption leading-[13px] text-mut">{baseline.label}</span>
                <span className="truncate text-label leading-[17px] font-bold text-ink">{baseline.band}</span>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Records" className="flex flex-col gap-3 rounded-card bg-card px-4 py-3.5">
          <div className="flex items-center justify-between">
            <Caption>Records</Caption>
            <span className="text-caption leading-[13px] text-mut">30 days</span>
          </div>
          {records.daysWithValues < RECORD_MIN_DAYS ? (
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex gap-1">
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} className="size-2.5 rounded-pill border border-dl" />
                ))}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="text-label font-bold text-ink">No records yet</span>
                <span className="text-caption text-mut">Keep wearing the strap</span>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-well px-2.5 py-3">
                  <span className="truncate text-caption leading-none font-bold tracking-caps text-mut">BEST SLEEP</span>
                  <span className="truncate text-title leading-[19px] font-bold text-ink">
                    {records.bestSleep ? formatDurationPadded(records.bestSleep.minutes) : '—'}
                  </span>
                  <span className="truncate text-caption leading-[11px] text-mut">
                    {records.bestSleep?.score == null ? '—' : `${records.bestSleep.score}%`}
                  </span>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-well px-2.5 py-3">
                  <span className="truncate text-caption leading-none font-bold tracking-caps text-mut">RECOVERY</span>
                  <span className="truncate text-title leading-[19px] font-bold text-ink">
                    {records.peak?.score ?? '—'}
                  </span>
                  <span className="truncate text-caption leading-[11px] text-mut">
                    {records.peak ? `Peak · ${formatDayShort(records.peak.date)}` : '—'}
                  </span>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-well px-2.5 py-3">
                  <span className="truncate text-caption leading-none font-bold tracking-caps text-mut">MAX LOAD</span>
                  <span className="truncate text-title leading-[19px] font-bold text-ink">
                    {records.maxLoad ? records.maxLoad.value.toFixed(1) : '—'}
                  </span>
                  <span className="truncate text-caption leading-[11px] text-mut">
                    {records.maxLoad ? formatDayShort(records.maxLoad.date) : '—'}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-caption leading-[14px] text-mut">
                <span>
                  Active {records.activeDays}/{records.window}
                </span>
                <span>{stepsWord(records.totalSteps)}</span>
              </div>
            </>
          )}
        </section>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => push('goals')}
            className="rounded-pill bg-well px-3 py-1.5 text-sm font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            Goals
          </button>
          <button
            type="button"
            onClick={() => push('health-habit-age')}
            className="rounded-pill bg-well px-3 py-1.5 text-sm font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            Habit Age
          </button>
        </div>

        <button
          type="button"
          onClick={() => push('strap')}
          aria-label={`Strap: ${level === null ? 'battery unavailable' : `${level}% battery`}`}
          className="flex items-center gap-2.5 rounded-card bg-card px-3.5 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-tile bg-well">
            <Watch aria-hidden className="size-4 text-ink" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-label leading-[17px] font-bold text-ink">Helio Strap</span>
            <span className="truncate text-caption leading-[13px] text-mut">
              {synced ? 'Synced just now' : 'Synced 9h ago'}
            </span>
          </span>
          <span className="flex shrink-0 flex-col items-end">
            <span className="text-body leading-[18px] font-bold text-ink">{level === null ? '—' : `${level}%`}</span>
            <span className="text-caption leading-[11px] text-mut">battery</span>
          </span>
        </button>

        <div className="flex flex-col rounded-card bg-card px-4 py-0.5">
          {MENU.map((row, index) => (
            <SettingsRow
              key={row.id}
              icon={row.icon}
              label={row.label}
              value={row.value}
              first={index === 0}
              onPress={() => push(row.id)}
            />
          ))}
        </div>
      </ScreenScroll>
    </ScreenBody>
  );
}
