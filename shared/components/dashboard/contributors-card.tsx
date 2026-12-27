import { Progress } from '@shared/components/ui/progress';
import { STRAP_PARTS, type HealthDay, type StrapPart } from '@shared/lib/health/types';

const LABEL: Record<StrapPart, string> = {
  hrv: 'HRV',
  skinTemp: 'Skin temperature',
  restingHr: 'Resting HR',
  breathing: 'Breathing',
};

/** The strap's own four parts of the day's score, each out of 100. */
export function ContributorsCard({ day }: { day: HealthDay }) {
  const { score, strap } = day.readiness;
  const night = [
    strap?.sleepHrv != null && `Sleep HRV ${strap.sleepHrv} ms`,
    strap?.sleepRhr != null && `RHR ${strap.sleepRhr} bpm`,
  ].filter(Boolean);
  return (
    <section aria-label="Contributors" className="flex flex-col gap-4 rounded-card bg-card p-5 md:p-6">
      <h3 className="text-caption font-medium tracking-caps text-mut uppercase">Contributors</h3>
      {strap ? (
        <>
          <ul className="flex flex-col gap-4">
            {STRAP_PARTS.map((part) => {
              const value = strap.parts[part];
              return (
                <li key={part} className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 text-body text-mut">{LABEL[part]}</span>
                    <span className="text-title font-bold tabular-nums text-ink">{value === null ? 'n/a' : `${value}/100`}</span>
                  </div>
                  {value !== null && (
                    <Progress value={value} aria-label={`${LABEL[part]}: ${value} of 100`} className="h-1.5 bg-well" />
                  )}
                </li>
              );
            })}
          </ul>
          {night.length > 0 && <p className="text-caption text-mut">Measured: {night.join(' · ')}</p>}
        </>
      ) : (
        <p className="text-body text-mut">
          {score === null ? 'No score for this day, so no contributors are shown.' : 'Your server sent no parts for this score.'}
        </p>
      )}
    </section>
  );
}
