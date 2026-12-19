'use client';

import { useReducedMotion } from 'motion/react';
import { BlurFade } from '@/components/motion/blur-fade';
import { TextEffect } from '@/components/motion/text-effect';
import { SiteLink } from '@/components/site/site-link';
import { Button } from '@/components/ui/button';
import { EXTERNAL, ROUTES } from '@/lib/links';

const HEADLINE = 'Self-hosted health analytics for the Amazfit Helio Strap';
const SUPPORT = 'Recovery, sleep and activity from your own strap data, on a server you control. Open source.';

/** Without scripts the entrance animations never run, so keep the copy readable. */
const NO_SCRIPT_CSS = '.hero-reveal,.hero-reveal *{opacity:1!important;filter:none!important;transform:none!important}';

export function HeroCopy() {
  const reduce = useReducedMotion() ?? false;
  const fade = reduce ? { blur: '0px', offset: 0 } : {};

  return (
    <div className="mx-auto flex max-w-content flex-col items-center text-center">
      <noscript>
        <style>{NO_SCRIPT_CSS}</style>
      </noscript>

      <BlurFade direction="up" className="hero-reveal" {...fade}>
        <span className="inline-flex items-center gap-2 rounded-pill border border-line bg-card px-3.5 py-1.5 text-caption font-medium uppercase tracking-caps text-mut">
          <span aria-hidden className="size-1.5 rounded-pill bg-ac" />
          Open source · Self-hosted
        </span>
      </BlurFade>

      <h1
        id="top-title"
        className="mt-6 max-w-5xl text-balance text-[length:clamp(2.25rem,5.4vw,4.25rem)] font-bold leading-tight tracking-hero text-ink"
      >
        <TextEffect as="span" per="word" preset={reduce ? 'fade' : 'fade-in-blur'} delay={0.1} className="hero-reveal block">
          {HEADLINE}
        </TextEffect>
      </h1>

      <BlurFade direction="up" delay={0.35} className="hero-reveal" {...fade}>
        <p className="mt-5 max-w-xl text-pretty text-m-lead text-mut">{SUPPORT}</p>
      </BlurFade>

      <BlurFade direction="up" delay={0.5} className="hero-reveal w-full sm:w-auto" {...fade}>
        <div className="mt-7 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row">
          <Button asChild size="lg">
            <SiteLink href={ROUTES.guide}>Self-host it</SiteLink>
          </Button>
          <Button asChild size="lg" variant="outline">
            <SiteLink href={EXTERNAL.webSource} external>
              View on GitHub
            </SiteLink>
          </Button>
        </div>
      </BlurFade>
    </div>
  );
}
