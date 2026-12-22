import { Sparkles } from 'lucide-react';
import { IconTile } from '@shared/components/icons/icon-tile';
import { splitMinutes } from '@shared/lib/format';
import type { ContributorName, HealthDay } from '@shared/lib/health/types';
import { READINESS_STATUS } from './readiness-status';

/** `, 4 above your usual`, or nothing when there is no usual to compare with. */
function againstUsual(day: HealthDay, name: ContributorName): string {
  const delta = day.readiness.contributors.find((entry) => entry.name === name)?.delta ?? null;
  if (delta === null) return '';
  const difference = Math.round(delta);
  if (difference === 0) return ', same as your usual';
  return `, ${Math.abs(difference)} ${difference > 0 ? 'above' : 'below'} your usual`;
}

/** What a scored day measured, one sentence each; a missing measurement is left out. */
function facts(day: HealthDay): string {
  const sentences: string[] = [];
  if (day.hrv !== null) sentences.push(`HRV ${Math.round(day.hrv)} ms${againstUsual(day, 'hrv')}.`);
  if (day.restingHr !== null) {
    sentences.push(`Resting heart rate ${Math.round(day.restingHr)} bpm${againstUsual(day, 'sleeping_hr')}.`);
  }
  const asleep = day.sleep.main?.asleep ?? null;
  if (asleep !== null) {
    const { hours, minutes } = splitMinutes(Math.round(asleep));
    sentences.push(`${hours} h ${minutes} min asleep.`);
  }
  return sentences.join(' ');
}

/** The daily read card: a scored day's measurements, otherwise why there is no score. */
export function DailyRead({ day }: { day: HealthDay }) {
  const text = READINESS_STATUS[day.readiness.status];
  const copy = day.readiness.status === 'scored' ? facts(day) : text.copy(day.readiness);
  return (
    <section aria-label="Daily read" className="flex items-start gap-4 rounded-card bg-card p-5 md:p-6">
      <IconTile icon={Sparkles} />
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Daily read</h3>
        <p className="text-title font-bold text-ink">{text.title(day.readiness)}</p>
        {copy && <p className="text-body text-mut">{copy}</p>}
      </div>
    </section>
  );
}
