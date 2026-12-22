import { Sparkles } from 'lucide-react';
import { IconTile } from '@shared/components/icons/icon-tile';
import type { DemoDay } from '@shared/lib/demo';
import { READINESS_STATUS } from './readiness-status';

/** The daily read card; unscored days say why there is no score. */
export function DailyRead({ day }: { day: DemoDay }) {
  const text = READINESS_STATUS[day.readiness.status];
  const title = text.title(day.readiness);
  const copy = text.copy(day.readiness);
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
