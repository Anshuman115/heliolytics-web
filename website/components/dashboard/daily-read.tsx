import { Sparkles } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';
import { MIN_BASELINE_NIGHTS, type DemoDay } from '@/lib/demo';

/** Title and copy for the day's read; unscored days say why there is no score. */
function dailyRead(day: DemoDay): { title: string; copy: string } {
  const { readiness } = day;
  const nights = readiness.baselineNights;
  switch (readiness.status) {
    case 'scored':
      return { title: `Readiness ${readiness.score ?? ''} of 100`.replace('  ', ' '), copy: readiness.dailyRead };
    case 'calibrating':
      return {
        title: 'Readiness is calibrating',
        copy: `${nights} baseline nights recorded. A score appears once ${MIN_BASELINE_NIGHTS} nights of valid data exist.`,
      };
    case 'no_baseline':
      return {
        title: 'Not enough recent baseline nights',
        copy: `The stored baseline cannot be used for this date (${nights} baseline nights recorded).`,
      };
    case 'no_data':
      return {
        title: 'Insufficient nightly HRV',
        copy: 'Readiness needs nightly HRV from the main sleep window, and this date has too little.',
      };
    case 'pending':
      return { title: 'Scoring soon', copy: readiness.dailyRead };
  }
}

/** The daily read card. */
export function DailyRead({ day }: { day: DemoDay }) {
  const { title, copy } = dailyRead(day);
  return (
    <section aria-label="Daily read" className="flex items-start gap-4 rounded-card bg-card p-5 md:p-6">
      <IconTile icon={Sparkles} />
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Daily read</h3>
        <p className="text-title font-bold text-ink">{title}</p>
        <p className="text-body text-mut">{copy}</p>
      </div>
    </section>
  );
}
