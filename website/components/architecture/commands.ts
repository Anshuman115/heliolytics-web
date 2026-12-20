import { COMMANDS } from '@/lib/guide/content';
import type { GuideStepId } from '@/lib/links';

/**
 * Homepage self-hosting summary. Every command string is read from `COMMANDS`
 * in `lib/guide/content.ts`, where it is quoted from the backend and app
 * sources and checked by `lib/guide/content.test.ts`. Only the titles, labels,
 * notes and anchors live here.
 */

/** No repository source creates the parent folder, so the guide says it in prose. */
const CLONE_DIRECTIVE = '# create a parent folder named projects and clone both repositories into it';

/** One line per typed line; a line repeated back to back is typed once. */
function commandLines(...codes: readonly string[]): string[] {
  const lines: string[] = [];
  for (const code of codes) {
    for (const line of code.split('\n')) {
      if (line.length > 0 && line !== lines.at(-1)) lines.push(line);
    }
  }
  return lines;
}

/** The terminal types these in order; the snippets below carry the same strings. */
export const TERMINAL_COMMANDS: readonly string[] = [
  CLONE_DIRECTIVE,
  ...commandLines(
    COMMANDS.cloneBackend.code,
    COMMANDS.cloneWeb.code,
    COMMANDS.install.code,
    COMMANDS.deployAll.code,
  ),
];

export interface SelfHostingStep {
  id: string;
  title: string;
  /** Small mono label above the snippet. */
  label: string;
  command: string;
  note: string;
  /** Existing anchor on /self-hosting. */
  anchor: GuideStepId;
}

export const SELF_HOSTING_STEPS: readonly SelfHostingStep[] = [
  {
    id: 'source',
    title: 'Get the source',
    label: 'clone',
    command: `${COMMANDS.cloneBackend.code}\n${COMMANDS.cloneWeb.code}`,
    note: 'Create a parent folder named projects and run both clones inside it. The deploy scripts build the dashboard from the sibling checkout.',
    anchor: 'get-the-source',
  },
  {
    id: 'configure',
    title: 'Configure',
    label: 'install',
    command: COMMANDS.install.code,
    note: 'Writes deploy/.env with mode 0600 and fills every empty secret with openssl.',
    anchor: 'configure',
  },
  {
    id: 'deploy',
    title: 'Deploy',
    label: 'deploy',
    command: COMMANDS.deployAll.code,
    note: 'Builds and starts the database, the API and the dashboard on loopback ports.',
    anchor: 'deploy-backend',
  },
  {
    id: 'app',
    title: 'Build the app',
    label: 'apk',
    command: COMMANDS.buildApk.code,
    note: 'Put your API URL and phone key in config.json first. There is no prebuilt APK.',
    anchor: 'android-app',
  },
];
