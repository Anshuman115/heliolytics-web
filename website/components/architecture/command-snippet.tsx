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
  const codeId = `command-${label}`;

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
            targetId={codeId}
            aria-label={`Copy command: ${label}`}
            className="size-8 text-mut opacity-100 hover:bg-navon hover:text-ink focus-visible:text-ink"
          />
        </SnippetHeader>
        <SnippetTabsContent value="command" className="bg-transparent px-3 py-2.5">
          <code id={codeId} className="font-mono text-caption text-ink sm:text-sm">
            {value}
          </code>
        </SnippetTabsContent>
      </Snippet>
    </div>
  );
}
