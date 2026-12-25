import { Dot, type DotKind } from '@shared/components/dots/dot';
import {
  CONTRIBUTOR_NAMES,
  type Contributor,
  type ContributorEffect,
  type ContributorName,
  type HealthDay,
} from '@shared/lib/health/types';
import { cn } from '@shared/lib/utils';

const ROWS: Record<ContributorName, { label: string; format: (value: number) => string }> = {
  hrv: { label: 'HRV', format: (value) => `${Math.round(value)} ms` },
  // The backend's value is a mean of ln(ms).
  hrv_balance: { label: 'HRV balance', format: (value) => `${Math.round(Math.exp(value))} ms` },
  sleeping_hr: { label: 'Resting HR', format: (value) => `${Math.round(value)} bpm` },
  sleep: { label: "Last night's sleep", format: (value) => `${Math.round(value)} of 100` },
  skin_temp: { label: 'Skin temperature', format: (value) => `${value.toFixed(1)} °C` },
  resp_rate: { label: 'Breathing rate', format: (value) => `${value.toFixed(1)} br/min` },
  load: { label: "Yesterday's training load", format: (value) => `${Math.round(value)} TRIMP` },
};

/** Where a reading sits against the owner's normal. */
export const EFFECT_WORD: Record<ContributorEffect, string> = {
  helping: 'Better than usual',
  normal: 'Your normal',
  holdingBackALittle: 'A little off',
  holdingBack: 'Off your normal',
};

const EFFECT_DOT: Record<ContributorEffect, DotKind> = {
  helping: 'good',
  normal: 'fair',
  holdingBackALittle: 'low',
  holdingBack: 'low',
};

function ReadingRow({ name, reading }: { name: ContributorName; reading: Contributor | undefined }) {
  const { label, format } = ROWS[name];
  const value = reading?.value ?? null;
  const effect = reading?.effect;
  return (
    <li className="flex items-center gap-3 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0">
      {effect ? <Dot kind={EFFECT_DOT[effect]} size={12} /> : <span aria-hidden className="size-3 shrink-0" />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body text-mut">{label}</span>
        {effect && (
          <span className={cn('text-caption font-bold', effect === 'helping' ? 'text-acx' : 'text-mut')}>
            {EFFECT_WORD[effect]}
          </span>
        )}
      </span>
      <span className="text-title font-bold whitespace-nowrap tabular-nums text-ink">
        {value === null ? 'n/a' : format(value)}
      </span>
    </li>
  );
}

/** Last night's readings against the owner's normal; they do not make up the score. */
export function NightReadingsCard({ day }: { day: HealthDay }) {
  const { contributors } = day.readiness;
  if (contributors.every(({ value }) => value === null)) return null;
  return (
    <section aria-label="Against your normal" className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
      <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Against your normal</h3>
      <ul className="flex flex-col">
        {CONTRIBUTOR_NAMES.map((name) => (
          <ReadingRow key={name} name={name} reading={contributors.find((entry) => entry.name === name)} />
        ))}
      </ul>
    </section>
  );
}
