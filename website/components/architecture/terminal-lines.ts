import { TERMINAL_SCRIPT } from './commands';

const TONE = { command: 'text-ink', output: 'text-mut', good: 'text-ac' } as const;

/** The terminal's lines, shared by the static rendering and the typed one. */
export const TERMINAL_LINES = TERMINAL_SCRIPT.map(({ text, kind }) => ({
  text: kind === 'command' ? `$ ${text}` : text,
  className: TONE[kind],
}));

/** The terminal card's classes, shared by both renderings. */
export const TERMINAL_CLASS =
  'max-w-none overflow-hidden rounded-card border-line bg-card [&_code]:whitespace-pre-wrap [&_code]:wrap-anywhere';
