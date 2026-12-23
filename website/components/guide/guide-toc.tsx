'use client';

import { List } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { TableOfContents, type TocItem } from '@/components/docs/toc';
import { Button } from '@shared/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

export function GuideToc({ items }: { items: TocItem[] }) {
  const [open, setOpen] = useState(false);
  const pending = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onSheetLink = (event: MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest('a');
    const hash = anchor?.getAttribute('href');
    if (!hash?.startsWith('#')) return;
    pending.current = hash;
    setOpen(false);
  };

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next || !pending.current) return;
    const hash = pending.current;
    pending.current = null;
    // The sheet closes before the page can scroll; repeat the jump once the
    // dialog has released its scroll lock.
    timer.current = window.setTimeout(() => {
      document
        .getElementById(hash.replace(/^#/, ''))
        ?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }, 350);
  };

  return (
    <>
      <div className="lg:hidden">
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              <List className="size-4" />
              Contents
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-72 bg-card"
            onCloseAutoFocus={(event) => event.preventDefault()}
          >
            <SheetHeader>
              <SheetTitle>On this page</SheetTitle>
              <SheetDescription className="sr-only">Self-hosting guide contents</SheetDescription>
            </SheetHeader>
            <div onClick={onSheetLink} className="overflow-y-auto px-4 pb-6">
              <TableOfContents items={items} label={null} />
            </div>
          </SheetContent>
        </Sheet>
      </div>
      <TableOfContents
        items={items}
        className="hidden max-h-[calc(100dvh-8rem)] overflow-y-auto pr-2 lg:flex"
      />
    </>
  );
}
