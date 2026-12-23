import type { ReactNode } from 'react';
import { Brand } from '@shared/components/brand';
import { Preview } from '@/components/preview';
import { SignedOutOnly } from '@/components/session-guard';

/** One layout for both entry routes, so the preview stays mounted between them. */
export default function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <SignedOutOnly>
      <div className="grid min-h-svh text-ink lg:grid-cols-2">
        <main className="flex flex-col px-5 py-8 sm:px-10 lg:pb-20">
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8">
            <Brand kind="wordmark" height={28} priority className="self-start" />
            {children}
          </div>
        </main>
        <Preview />
      </div>
    </SignedOutOnly>
  );
}
