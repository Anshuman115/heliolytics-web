import { Info } from 'lucide-react';
import {
  COMMANDS,
  CONFIGS,
  type StepBlock,
} from '@/lib/guide/content';
import { GuideCommand } from './guide-command';
import { GuideConfig } from './guide-config';
import { CheckoutTree } from './checkout-tree';
import { EnvTable } from './env-table';
import { Troubleshooting } from './troubleshooting';

export function SectionBlocks({
  blocks,
  sectionId,
}: {
  blocks: readonly StepBlock[];
  sectionId: string;
}) {
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case 'text':
            return (
              <p key={index} className="text-body-lg leading-relaxed text-mut">
                {block.text}
              </p>
            );
          case 'list':
            return (
              <ul key={index} className="flex flex-col gap-2 text-body-lg text-mut">
                {block.items.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-pill bg-ac" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            );
          case 'note':
            return (
              <div
                key={index}
                className="flex gap-3 rounded-card border border-line bg-card px-4 py-3 text-body text-mut"
              >
                <Info className="mt-0.5 size-4 shrink-0 text-ac" />
                <p>{block.text}</p>
              </div>
            );
          case 'command':
            return (
              <GuideCommand
                key={COMMANDS[block.command].id}
                block={COMMANDS[block.command]}
                instance={sectionId}
              />
            );
          case 'config':
            return (
              <GuideConfig
                key={CONFIGS[block.config].id}
                block={CONFIGS[block.config]}
                instance={sectionId}
              />
            );
          case 'tree':
            return <CheckoutTree key={index} />;
          case 'env-table':
            return <EnvTable key={index} />;
          case 'troubleshooting':
            return <Troubleshooting key={index} />;
        }
      })}
    </>
  );
}
