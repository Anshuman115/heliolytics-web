import type { ReactNode } from 'react';

export const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 };
export const GRID = { strokeDasharray: '3 3', stroke: '#ffffff12', vertical: false } as const;
export const TOOLTIP_STYLE = {
  background: '#141414',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 10,
};
export const BAR_CURSOR = { fill: '#ffffff08' };

export function ChartCard({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: string;
  children: ReactNode;
}) {
  return (
    <div className="card overflow-x-hidden p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-200">{title}</h3>
        {meta ? <span className="text-xs text-slate-500">{meta}</span> : null}
      </div>
      {children}
    </div>
  );
}

export function ChartEmpty({ label }: { label: string }) {
  return <div className="card p-8 text-center text-sm text-slate-500">{label}</div>;
}
