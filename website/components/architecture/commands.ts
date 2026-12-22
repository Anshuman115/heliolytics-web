import { COMMANDS } from '@/lib/guide/content';
import type { GuideStepId } from '@/lib/links';

/** What the homepage terminal prints: the command, then what setup says. */
export const TERMINAL_SCRIPT: readonly { text: string; kind: 'command' | 'output' | 'good' }[] = [
  { text: COMMANDS.setup.code, kind: 'command' },
  { text: 'Setup asks four things: a password, how your phone reaches this server, how long to keep backups, and a last yes.', kind: 'output' },
  { text: '✓ The server is running', kind: 'good' },
  { text: '✓ https://health.example.com works', kind: 'good' },
  { text: 'Next: connect the app', kind: 'output' },
  { text: 'Server URL   https://health.example.com', kind: 'output' },
  { text: 'Password     the one you just chose', kind: 'output' },
];

export interface SelfHostingStep {
  id: string;
  title: string;
  command?: string;
  note: string;
  /** Existing anchor on /self-hosting. */
  anchor: GuideStepId;
}

export const SELF_HOSTING_STEPS: readonly SelfHostingStep[] = [
  {
    id: 'server',
    title: 'Start the server',
    command: COMMANDS.setup.code,
    note: 'Setup asks for a password and an https address, then starts everything. It needs only Docker.',
    anchor: 'run-setup',
  },
  {
    id: 'app',
    title: 'Install the app',
    note: 'Download it on your Android phone and open the file.',
    anchor: 'android-app',
  },
  {
    id: 'connect',
    title: 'Connect and sync',
    note: 'Type your server URL and password, pair the strap, and the first sync starts.',
    anchor: 'connect-the-app',
  },
];
