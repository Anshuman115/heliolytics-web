import type { CommandBlock } from '@/lib/guide/content';
import {
  Snippet,
  SnippetCopyButton,
  SnippetHeader,
  SnippetTabsList,
  SnippetTabsTrigger,
} from '@/components/docs/snippet';
import { TabsContent } from '@/components/ui/tabs';

export function GuideCommand({ block, instance }: { block: CommandBlock; instance: string }) {
  const codeId = `code-${block.id}-${instance}`;

  return (
    <div>
      <Snippet defaultValue="command">
        <SnippetHeader className="flex-wrap gap-2">
          <SnippetTabsList className="bg-transparent p-0">
            <SnippetTabsTrigger
              value="command"
              className="text-caption tracking-caps text-mut uppercase data-[state=active]:bg-transparent data-[state=active]:text-ink"
            >
              {block.label}
            </SnippetTabsTrigger>
          </SnippetTabsList>
          <SnippetCopyButton
            value={block.code}
            targetId={codeId}
            data-guide-copy={`${block.id}:${instance}`}
            aria-label="Copy"
            size="icon-sm"
            className="text-mut opacity-100 hover:text-ink"
          />
        </SnippetHeader>
        <TabsContent value="command" className="mt-0 bg-card">
          <pre
            id={codeId}
            tabIndex={0}
            aria-label={`${block.label} command`}
            className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-ink"
          >
            <code>{block.code}</code>
          </pre>
        </TabsContent>
      </Snippet>
      <SourceLine block={block} />
    </div>
  );
}

function SourceLine({ block }: { block: CommandBlock }) {
  return (
    <p className="mt-1 font-mono text-caption text-mut">
      {block.source.repo}/{block.source.path} · {block.source.sha.slice(0, 8)}
    </p>
  );
}
