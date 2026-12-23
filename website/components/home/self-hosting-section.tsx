import { Server } from 'lucide-react';
import { CommandSnippet } from '@/components/architecture/command-snippet';
import { SELF_HOSTING_STEPS } from '@/components/architecture/commands';
import { SelfHostingTerminal } from '@/components/architecture/self-hosting-terminal';
import { IconTile } from '@shared/components/icons/icon-tile';
import { SiteLink } from '@/components/site/site-link';
import { Button } from '@shared/components/ui/button';
import { ROUTES } from '@/lib/links';

export function SelfHostingSection() {
  return (
    <section
      id="self-hosting"
      aria-labelledby="self-hosting-title"
      className="mx-auto flex max-w-content flex-col gap-4 px-5 py-section"
    >
      <IconTile icon={Server} />
      <p className="text-caption uppercase tracking-caps text-mut">Self-hosting</p>
      <h2 id="self-hosting-title" className="max-w-3xl text-m-h2 font-bold">
        One command to your own server
      </h2>
      <p className="max-w-prose text-m-lead text-mut">
        You need a Linux machine with Docker, an Android phone and the strap. No code to download, nothing to
        build and no config files to edit.
      </p>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <SelfHostingTerminal />

        <ol className="flex min-w-0 flex-col gap-5">
          {SELF_HOSTING_STEPS.map((step, index) => (
            <li key={step.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="text-title font-semibold">
                  <span className="mr-2 font-mono text-caption text-mut">{index + 1}</span>
                  {step.title}
                </h3>
                <SiteLink
                  href={`${ROUTES.guide}#${step.anchor}`}
                  className="rounded-sm text-caption text-mut underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac"
                >
                  Open this step
                </SiteLink>
              </div>
              {step.command ? (
                <div className="mt-2">
                  <CommandSnippet label={step.id} value={step.command} />
                </div>
              ) : null}
              <p className="text-body text-mut">{step.note}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Button asChild size="lg">
          <SiteLink href={ROUTES.guide}>Read the full guide</SiteLink>
        </Button>
        <p className="text-caption text-mut">
          It also covers updates, backups, moving to another machine and the current limitations.
        </p>
      </div>
    </section>
  );
}
