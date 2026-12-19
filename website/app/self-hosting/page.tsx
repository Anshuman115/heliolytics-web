import type { Metadata } from 'next';
import { Brand } from '@/components/brand';
import { GuideToc } from '@/components/guide/guide-toc';
import { SectionBlocks } from '@/components/guide/section-blocks';
import { ScrollProgress } from '@/components/motion/scroll-progress';
import { SiteFooter } from '@/components/site/site-footer';
import type { TocItem } from '@/components/docs/toc';
import { GUIDE_SECTIONS, SOURCE_COMMITS } from '@/lib/guide/content';
import { GUIDE_STEPS } from '@/lib/links';

export const metadata: Metadata = {
  title: 'Self-hosting',
  description:
    'Run the Heliolytics database, API, dashboard, website and Android app on your own host.',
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
            Twelve steps take one Linux host from prerequisites to your own dashboard. Every
            command below is quoted from the project repositories.
          </p>
          <p className="font-mono text-caption text-dim">
            Backend {SOURCE_COMMITS.backend.slice(0, 8)} · App {SOURCE_COMMITS.app.slice(0, 8)} ·
            Website {SOURCE_COMMITS.website.slice(0, 8)}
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
                    <span className="font-mono text-caption tracking-caps text-dim">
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
