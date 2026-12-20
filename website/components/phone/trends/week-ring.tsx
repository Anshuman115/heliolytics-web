/** One day's ring: the accent ring at goal, an ink arc for the share reached, a dotted track without a reading. */
export function WeekRing({
  size = 26,
  steps,
  goal,
  goalMet,
}: {
  size?: number;
  steps: number | null;
  goal: number;
  goalMet: boolean;
}) {
  const stroke = 3;
  const radius = (size - stroke) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  if (steps === null) {
    const segment = circumference / 12;
    return (
      <svg aria-hidden focusable="false" width={size} height={size} className="shrink-0">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeDasharray={`${segment / 2} ${segment / 2}`}
          className="stroke-df"
        />
      </svg>
    );
  }

  const fraction = goalMet ? 1 : Math.max(0, Math.min(1, steps / goal));
  return (
    <svg aria-hidden focusable="false" width={size} height={size} className="shrink-0">
      <circle cx={center} cy={center} r={radius} fill="none" strokeWidth={stroke} className="stroke-well" />
      {fraction > 0 && (
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${fraction * circumference} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
          className={goalMet ? 'stroke-ac' : 'stroke-ink'}
        />
      )}
    </svg>
  );
}
