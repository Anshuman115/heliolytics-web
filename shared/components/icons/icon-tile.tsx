import type { LucideIcon } from 'lucide-react';
import { cn } from '@shared/lib/utils';

export function IconTile({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span
      data-slot="icon-tile"
      className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-toggle bg-well text-acx', className)}
    >
      <Icon aria-hidden className="size-5" />
    </span>
  );
}
