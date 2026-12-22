'use client';

import { useRef } from 'react';
import { TerminalFrame } from '@/components/docs/terminal-frame';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { useNearViewModule } from '@/lib/use-near-view';
import { TERMINAL_CLASS, TERMINAL_LINES } from './terminal-lines';

const loadTyped = () => import('./self-hosting-typed');

/**
 * The self-hosting summary terminal. Without scripts (and under reduced
 * motion) it is the full static printout; with scripts, the typed version
 * replaces it once the terminal is near the viewport, so the animation library
 * stays out of the first request.
 */
export function SelfHostingTerminal() {
  const reducedMotion = usePrefersReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const Typed = useNearViewModule(hostRef, loadTyped)?.default ?? null;

  return (
    <div ref={hostRef} role="group" aria-label="Self-hosting commands" className="min-w-0 lg:sticky lg:top-24">
      {Typed && !reducedMotion ? (
        <Typed />
      ) : (
        <TerminalFrame className={TERMINAL_CLASS}>
          {TERMINAL_LINES.map((line) => (
            <div key={line.text} className={`font-mono text-caption sm:text-sm ${line.className}`}>
              {line.text}
            </div>
          ))}
        </TerminalFrame>
      )}
    </div>
  );
}
