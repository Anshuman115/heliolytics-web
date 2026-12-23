import type { LucideIcon } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import { IconTile } from '@shared/components/icons/icon-tile';
import { cn } from '@shared/lib/utils';

export type SettingsRowProps = {
  icon: LucideIcon;
  label: string;
  /** The one-line summary under the label, in muted 12 px. */
  value?: string;
  onPress: () => void;
  /** The first row of a group draws no top divider. */
  first?: boolean;
};

/**
 * A settings row as the app draws it: the shared 40 x 40 icon tile, the label
 * over its summary and a chevron. The Settings hub and the You menu both use
 * this row, so adding an area is adding an entry.
 */
export function SettingsRow({ icon, label, value, onPress, first }: SettingsRowProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        'flex min-h-16 w-full items-center gap-3 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac',
        !first && 'border-t border-line',
      )}
    >
      <IconTile icon={icon} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-body-lg leading-5 font-bold text-ink">{label}</span>
        {value ? <span className="truncate text-sm leading-[15px] text-mut">{value}</span> : null}
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-dim" />
    </button>
  );
}

/** The page's 62 px word over its one-line sub, as the app's settings heroes draw it. */
export function HubHero({
  word,
  sub,
  chip,
}: {
  word: string;
  sub: string;
  chip?: { label: string; icon?: LucideIcon };
}) {
  const ChipIcon = chip?.icon;
  return (
    <div className="flex flex-col gap-1 pt-1.5">
      <div className="flex h-16 items-center gap-2.5">
        <p
          className="min-w-0 truncate font-bold text-ink"
          style={{ fontSize: 'var(--fs-num-62)', letterSpacing: '-1.5px', lineHeight: 1 }}
        >
          {word}
        </p>
        {chip ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-ac px-2.5 py-[7px] text-caption leading-[14px] font-bold text-onac">
            {ChipIcon ? <ChipIcon aria-hidden className="size-3" /> : null}
            {chip.label}
          </span>
        ) : null}
      </div>
      <p className="truncate text-label leading-[17px] font-normal text-mut">{sub}</p>
    </div>
  );
}
