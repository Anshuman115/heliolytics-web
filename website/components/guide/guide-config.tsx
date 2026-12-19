import { FileCode2 } from 'lucide-react';
import type { ConfigBlock } from '@/lib/guide/content';
import {
  CodeBlock,
  CodeBlockHeader,
  CodeBlockItem,
} from '@/components/docs/code-block';
import { CodeBlockContent } from '@/components/docs/code-block-server';
import { SnippetCopyButton } from '@/components/docs/snippet';

export function GuideConfig({ block, instance }: { block: ConfigBlock; instance: string }) {
  const codeId = `code-${block.id}-${instance}`;

  return (
    <div>
      <CodeBlock
        defaultValue={block.language}
        data={[{ language: block.language, filename: block.filename, code: block.code }]}
      >
        <CodeBlockHeader className="flex-wrap justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 px-2 text-caption text-mut">
            <FileCode2 className="size-4 shrink-0" />
            <span className="truncate font-mono">{block.filename}</span>
          </div>
          <SnippetCopyButton
            value={block.code}
            targetId={codeId}
            data-guide-copy={`${block.id}:${instance}`}
            aria-label="Copy"
            size="icon-sm"
            className="text-mut opacity-100 hover:text-ink"
          />
        </CodeBlockHeader>
        <CodeBlockItem value={block.language} lineNumbers={false}>
          <div id={codeId}>
            <CodeBlockContent language={block.language}>{block.code}</CodeBlockContent>
          </div>
        </CodeBlockItem>
      </CodeBlock>
      <p className="mt-1 font-mono text-caption text-dim">
        {block.source.repo}/{block.source.path} · {block.source.sha.slice(0, 8)}
      </p>
    </div>
  );
}
