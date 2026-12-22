import type { ReactNode, Ref } from 'react';
import { cn } from '@shared/lib/utils';

/** The terminal's window chrome and body, without the typing library. */
export function TerminalFrame({
  children,
  className,
  frameRef,
}: {
  children: ReactNode;
  className?: string;
  frameRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={frameRef}
      className={cn(
        'border-border bg-background z-0 h-full max-h-100 w-full max-w-lg rounded-xl border',
        className,
      )}
    >
      <div className="border-border flex flex-col gap-y-2 border-b p-4">
        <div className="flex flex-row gap-x-2">
          <div className="h-2 w-2 rounded-full bg-dl"></div>
          <div className="h-2 w-2 rounded-full bg-df"></div>
          <div className="h-2 w-2 rounded-full bg-dg"></div>
        </div>
      </div>
      <pre className="p-4">
        <code className="grid gap-y-1 overflow-auto">{children}</code>
      </pre>
    </div>
  );
}
