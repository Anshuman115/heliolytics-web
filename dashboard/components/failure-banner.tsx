'use client';

import { Button } from '@shared/components/ui/button';
import { failureText } from '@/lib/server/messages';
import type { Read } from '@/lib/server/reads';

/** Says what is wrong when the page shows old data or the server holds everything back. */
export function FailureBanner({ reads }: { reads: readonly Read[] }) {
  const text = failureText(reads);
  if (!text) return null;
  const retry = () => reads.forEach((read) => read.error && read.retry());

  return (
    <div className="mx-auto w-full max-w-content px-3 pt-3 md:px-5 md:pt-5">
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card border border-line bg-card px-4 py-3"
      >
        <p className="min-w-0 text-body">{text}</p>
        <Button type="button" variant="outline" size="sm" className="border-dim" onClick={retry}>
          Try again
        </Button>
      </div>
    </div>
  );
}
