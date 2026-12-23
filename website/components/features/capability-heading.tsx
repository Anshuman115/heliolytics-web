import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { IconTile } from '@shared/components/icons/icon-tile';
import { cn } from '@shared/lib/utils';

/** The one heading and one short line that introduce a capability section. */
export function CapabilityHeading({
  id,
  icon,
  title,
  children,
  align = 'left',
  className,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3',
        align === 'center' && 'items-center text-center',
        className,
      )}
    >
      <IconTile icon={icon} />
      <h3 id={id} className="text-h3 font-bold tracking-num text-ink md:text-num-28">
        {title}
      </h3>
      <p className={cn('max-w-prose text-body text-mut', align === 'center' && 'mx-auto')}>{children}</p>
    </div>
  );
}
