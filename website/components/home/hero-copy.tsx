import type { CSSProperties } from 'react';
import { SiteLink } from '@/components/site/site-link';
import { Button } from '@shared/components/ui/button';
import { EXTERNAL, ROUTES } from '@/lib/links';

const HEADLINE = 'Self-hosted health analytics for the Amazfit Helio Strap';
const SUPPORT = 'Recovery, sleep and activity from your own strap data, on a server you control. Open source.';

/** Without scripts the entrance animations never run, so keep the copy readable. */
const NO_SCRIPT_CSS = '.hero-reveal,.hero-reveal *{opacity:1!important;filter:none!important;transform:none!important}';

/**
 * The entrance is CSS-only (`.hero-rise`, `.hero-slide`, `.hero-word` in globals.css): the exported HTML
 * paints the copy immediately, the animation starts before hydration, and reduced motion stills it.
 * The headline and lead slide without fading so Chrome keeps them as LCP candidates.
 */
const RISE = 'hero-reveal hero-rise';
const SLIDE = 'hero-reveal hero-slide';
const delay = (seconds: number) => ({ '--hero-delay': `${seconds.toFixed(2)}s` }) as CSSProperties;
const WORDS = HEADLINE.split(' ');
/** Same stagger as the word effect this replaced: 0.1s lead-in, 0.05s per word. */
const WORD_STYLES = WORDS.map((_, i) => delay(0.1 + i * 0.05));

export function HeroCopy() {
  return (
    <div className="mx-auto flex max-w-content flex-col items-center text-center">
      <noscript>
        <style>{NO_SCRIPT_CSS}</style>
      </noscript>

      <div className={RISE}>
        <span className="inline-flex items-center gap-2 rounded-pill border border-line bg-card px-3.5 py-1.5 text-caption font-medium uppercase tracking-caps text-mut">
          <span aria-hidden className="size-1.5 rounded-pill bg-ac" />
          Open source · Self-hosted
        </span>
      </div>

      <h1
        id="top-title"
        className="mt-6 max-w-5xl text-balance text-m-hero font-bold leading-tight tracking-hero text-ink"
      >
        <span className={`${SLIDE} block`}>
          <span className="sr-only">{HEADLINE}</span>
          <span aria-hidden>
            {WORDS.map((word, i) => (
              <span key={`${word}-${i}`}>
                <span className="hero-word" style={WORD_STYLES[i]}>
                  {word}
                </span>
                {i < WORDS.length - 1 ? ' ' : null}
              </span>
            ))}
          </span>
        </span>
      </h1>

      <div className={SLIDE} style={delay(0.39)}>
        <p className="mt-5 max-w-xl text-pretty text-m-lead text-mut">{SUPPORT}</p>
      </div>

      <div className={`${RISE} w-full sm:w-auto`} style={delay(0.54)}>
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
      </div>
    </div>
  );
}
