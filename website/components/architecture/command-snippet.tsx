'use client';

import { useRef, useState } from 'react';
import {
  Snippet,
  SnippetCopyButton,
  SnippetHeader,
  SnippetTabsContent,
} from '@/components/docs/snippet';

interface CommandSnippetProps {
  /** Mono label shown at the left of the header. */
  label: string;
  /** Exact text placed on the clipboard. */
  value: string;
}

export function CommandSnippet({ label, value }: CommandSnippetProps) {
  const [status, setStatus] = useState('');
  const contentRef = useRef<HTMLElement | null>(null);

  const selectCommand = () => {
    const node = contentRef.current;
    if (!node) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    if (!selection) return;
    selection.removeAllRanges();
    selection.addRange(range);
  };

  return (
    <div data-command={label} className="min-w-0">
      <Snippet
        defaultValue="command"
        className="border-line bg-card [&_pre]:whitespace-pre-wrap [&_pre]:break-words"
      >
        <SnippetHeader className="border-line bg-well/60 px-2">
          <span className="pl-1 font-mono text-caption uppercase tracking-caps text-mut">{label}</span>
          <SnippetCopyButton
            value={value}
            aria-label={`Copy command: ${label}`}
            className="size-8 text-mut opacity-100 hover:bg-navon hover:text-ink focus-visible:text-ink"
            onCopy={() => setStatus('Copied to the clipboard.')}
            onError={() => {
              setStatus('Copy was denied. The command is selected; press Ctrl+C or Cmd+C.');
              selectCommand();
            }}
          />
        </SnippetHeader>
        <SnippetTabsContent value="command" className="bg-transparent px-3 py-2.5">
          <code ref={contentRef} className="font-mono text-caption text-ink sm:text-sm">
            {value}
          </code>
        </SnippetTabsContent>
      </Snippet>
      <p role="status" aria-live="polite" className="mt-1 min-h-4 text-caption text-mut">
        {status}
      </p>
    </div>
  );
}
