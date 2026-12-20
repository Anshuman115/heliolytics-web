'use client';

import { Terminal, TypingAnimation } from '@/components/docs/terminal';
import { usePrefersReducedMotion } from '@/components/home/hero-media';
import { TERMINAL_COMMANDS } from './commands';

export function SelfHostingTerminal() {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div role="group" aria-label="Self-hosting commands" className="min-w-0 lg:sticky lg:top-24">
      <Terminal
        sequence={!reducedMotion}
        startOnView={!reducedMotion}
        className="max-w-none overflow-hidden rounded-card border-line bg-card [&_code]:whitespace-pre-wrap [&_code]:break-words"
      >
        {TERMINAL_COMMANDS.map((command) => {
          const line = command.startsWith('#') ? command : `$ ${command}`;
          const tone = command.startsWith('#') ? 'text-dim' : 'text-ink';
          return reducedMotion ? (
            <div key={command} className={`font-mono text-caption sm:text-sm ${tone}`}>
              {line}
            </div>
          ) : (
            <TypingAnimation key={command} duration={14} className={`font-mono text-caption sm:text-sm ${tone}`}>
              {line}
            </TypingAnimation>
          );
        })}
      </Terminal>
    </div>
  );
}
