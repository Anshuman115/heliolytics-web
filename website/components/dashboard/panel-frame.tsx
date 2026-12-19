import type { ReactNode } from 'react';

/** An empty framed view: the title only, until the view's own content lands. */
export function EmptyPanel({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section aria-label={title} className="flex min-h-[320px] flex-col gap-4 rounded-card bg-card p-5 md:p-6">
      <h3 className="text-caption font-medium tracking-caps text-mut uppercase">{title}</h3>
      {children}
    </section>
  );
}
