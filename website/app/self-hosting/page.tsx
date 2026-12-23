import type { Metadata } from 'next';
import { Brand } from '@shared/components/brand';
import { GuideToc } from '@/components/guide/guide-toc';
import { SectionBlocks } from '@/components/guide/section-blocks';
import { ScrollProgress } from '@/components/motion/scroll-progress';
import { SiteFooter } from '@/components/site/site-footer';
import type { TocItem } from '@/components/docs/toc';
import { GUIDE_SECTIONS } from '@/lib/guide/content';
import { GUIDE_STEPS } from '@/lib/links';

export const metadata: Metadata = {
  title: 'Self-hosting',
  description:
    'Run your own Heliolytics server with one command, then connect the Android app and the web dashboard.',
};

const TOC_ITEMS: TocItem[] = GUIDE_SECTIONS.map((section) => ({
  id: section.id,
  text: section.title,
  level: 2,
}));

export default function SelfHostingPage() {
  return (
    <>
      <ScrollProgress />
      <article className="mx-auto max-w-content px-5 py-section">
        <header className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Brand kind="symbol" height={36} decorative />
            <h1 className="text-m-h2 font-bold">Self-hosting</h1>
          </div>
          <p className="max-w-2xl text-m-lead text-mut">
            One command starts your server. Then install the app, type your address and password, and
            sync the strap. The web dashboard shows the same data in a browser.
          </p>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <GuideToc items={TOC_ITEMS} />
          </aside>

          <div className="flex min-w-0 flex-col gap-16">
            {GUIDE_SECTIONS.map((section) => {
              const step = GUIDE_STEPS.findIndex((entry) => entry.id === section.id);
              return (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-title`}
                  className="scroll-mt-24"
                >
                  <div className="flex items-center gap-3 border-t border-line pt-4">
                    <span className="font-mono text-caption tracking-caps text-mut">
                      {step >= 0 ? String(step + 1).padStart(2, '0') : 'Reference'}
                    </span>
                  </div>
                  <h2 id={`${section.id}-title`} className="mt-3 text-h2 font-semibold">
                    {section.title}
                  </h2>
                  <div className="mt-5 flex flex-col gap-5">
                    <SectionBlocks blocks={section.blocks} sectionId={section.id} />
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </article>
      <SiteFooter />
    </>
  );
}
