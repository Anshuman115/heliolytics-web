import { Info } from 'lucide-react';
import { SiteLink } from '@/components/site/site-link';
import { Button } from '@shared/components/ui/button';
import { COMMANDS, type StepBlock } from '@/lib/guide/content';
import { NAV_DASHBOARD } from '@/lib/links';
import { AppDownload } from './app-download';
import { GuideCommand } from './guide-command';
import { GuideTable } from './guide-table';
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
                {block.link && (
                  <>
                    {' '}
                    <SiteLink
                      href={block.link.href}
                      external
                      className="inline-flex items-center gap-1 text-ink underline underline-offset-4"
                    >
                      {block.link.label}
                    </SiteLink>
                  </>
                )}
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
          case 'table':
            return <GuideTable key={index} {...block} />;
          case 'download':
            return <AppDownload key={index} />;
          case 'dashboard':
            return (
              <Button key={index} asChild size="lg" className="self-start">
                <SiteLink href={NAV_DASHBOARD.href} external={NAV_DASHBOARD.external}>
                  {NAV_DASHBOARD.label}
                </SiteLink>
              </Button>
            );
          case 'troubleshooting':
            return <Troubleshooting key={index} />;
        }
      })}
    </>
  );
}
