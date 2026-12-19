import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site/site-footer';
import { GUIDE_STEPS } from '@/lib/links';

export const metadata: Metadata = { title: 'Self-hosting' };

export default function SelfHostingPage() {
  return (
    <>
      <article className="mx-auto flex max-w-content flex-col gap-10 px-5 py-section">
        <h1 className="text-m-h2 font-bold">Self-hosting</h1>
        {GUIDE_STEPS.map((step) => (
          <section key={step.id} id={step.id} aria-labelledby={`${step.id}-title`}>
            <h2 id={`${step.id}-title`} className="text-h2 font-semibold">
              {step.title}
            </h2>
          </section>
        ))}
      </article>
      <SiteFooter />
    </>
  );
}
