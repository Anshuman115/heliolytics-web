import { LogOut, RefreshCw, Server } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Button } from '@shared/components/ui/button';
import { istStamp } from '@shared/lib/dates';
import { formatIst } from '@shared/lib/format';

export function AccountMenu({
  url,
  lastIngest,
  onRefresh,
  onSignOut,
}: {
  url: string;
  /** When the server last received data; the header of a narrow screen has no room for it. */
  lastIngest: number | null;
  onRefresh: () => void;
  onSignOut: () => void;
}) {
  const { host } = new URL(url);
  const item =
    'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-body outline-none select-none focus-visible:ring-2 focus-visible:ring-ring data-highlighted:bg-navon';

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button type="button" variant="outline" size="sm" aria-label={`Server ${host}`} className="border-dim">
          <Server aria-hidden />
          <span className="hidden max-w-56 truncate md:inline">{host}</span>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-40 w-64 rounded-xl border border-line bg-card p-1 text-ink"
        >
          <DropdownMenu.Label className="px-3 py-2 text-label wrap-anywhere text-mut">
            <span className="block">{url}</span>
            <span className="block">
              {lastIngest === null ? 'Last ingest unknown' : `Last ingest ${formatIst(istStamp(lastIngest))} IST`}
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item onSelect={onRefresh} className={item}>
            <RefreshCw aria-hidden className="size-4" />
            Refresh
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={onSignOut} className={item}>
            <LogOut aria-hidden className="size-4" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
