export function Chip({
  label,
  value,
  suffix = '',
  detail,
}: {
  label: string;
  value: string | null;
  suffix?: string;
  detail: string;
}) {
  return (
    <div className="rounded-lg border border-white/5 bg-elevated px-3 py-2">
      <p className="label">{label}</p>
      <p className="mt-0.5 font-semibold tabular-nums text-white">
        {value === null ? 'n/a' : `${value}${suffix}`}
      </p>
      <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{detail}</p>
    </div>
  );
}
