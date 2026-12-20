'use client';

import { Terminal, TypingAnimation } from '@/components/docs/terminal';
import { TERMINAL_CLASS, TERMINAL_LINES } from './terminal-lines';

/**
 * The typed self-hosting terminal. It carries the animation library, so the
 * section loads it only when the terminal comes near the viewport; until then
 * the static command lines stand in.
 */
export default function SelfHostingTyped() {
  return (
    <Terminal sequence startOnView className={TERMINAL_CLASS}>
      {TERMINAL_LINES.map((line) => (
        <TypingAnimation key={line.text} duration={14} className={`font-mono text-caption sm:text-sm ${line.className}`}>
          {line.text}
        </TypingAnimation>
      ))}
    </Terminal>
  );
}
