import { TERMINAL_COMMANDS } from './commands';

/**
 * The terminal's lines, shared by the static rendering and the typed one: a
 * comment keeps its own text, a command is prefixed with the prompt.
 */
export const TERMINAL_LINES = TERMINAL_COMMANDS.map((command) => ({
  text: command.startsWith('#') ? command : `$ ${command}`,
  className: command.startsWith('#') ? 'text-dim' : 'text-ink',
}));

/** The terminal card's classes, shared by both renderings. */
export const TERMINAL_CLASS =
  'max-w-none overflow-hidden rounded-card border-line bg-card [&_code]:whitespace-pre-wrap [&_code]:break-words';
