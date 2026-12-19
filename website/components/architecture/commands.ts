import type { GuideStepId } from '@/lib/links';

/**
 * Homepage self-hosting summary. Every string is the same string the full guide
 * renders (WP-18 coordinate), quoted from the app and backend sources or a plain
 * `git clone` of a verified repository URL.
 *
 * Sources read at backend 5a00ca0927141a70ff4490cfc986e0b03bc939d1
 * (`git -C heliolytics show upgrades-v4:<path>`) and app
 * 22c1bd19022cdbe44b43ac824af0d1ae41aabd10 (`git -C heliolytics-app show upgrades-v4:<path>`):
 *
 * - `git clone https://github.com/Anshuman115/heliolytics`
 *   `git clone https://github.com/Anshuman115/heliolytics-web`
 *   Plain clone of the verified source URLs (website `lib/links.ts:2-4`; spec
 *   "Verified external links"). No repository file contains a clone command.
 * - `cd projects/heliolytics` + `deploy/install.sh`
 *   heliolytics `docs/features/deploy.md:16-17`.
 * - `cd projects/heliolytics` + `deploy/deploy-all.sh`
 *   heliolytics `docs/features/deploy.md:18`.
 * - `fvm flutter build apk --profile --dart-define-from-file=config.json`
 *   heliolytics-app `tool/build_apk.sh:10`.
 */

/** The terminal types these in order; the snippets below carry the same strings. */
export const TERMINAL_COMMANDS: readonly string[] = [
  'git clone https://github.com/Anshuman115/heliolytics',
  'git clone https://github.com/Anshuman115/heliolytics-web',
  'cd projects/heliolytics',
  'deploy/install.sh',
  'deploy/deploy-all.sh',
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
    command: 'git clone https://github.com/Anshuman115/heliolytics\ngit clone https://github.com/Anshuman115/heliolytics-web',
    note: 'Both checkouts sit side by side; the deploy scripts build the dashboard from the sibling checkout.',
    anchor: 'get-the-source',
  },
  {
    id: 'configure',
    title: 'Configure',
    label: 'install',
    command: 'cd projects/heliolytics\ndeploy/install.sh',
    note: 'Writes deploy/.env with mode 0600 and fills every empty secret with openssl.',
    anchor: 'configure',
  },
  {
    id: 'deploy',
    title: 'Deploy',
    label: 'deploy',
    command: 'cd projects/heliolytics\ndeploy/deploy-all.sh',
    note: 'Builds and starts the database, the API and the dashboard on loopback ports.',
    anchor: 'deploy-backend',
  },
  {
    id: 'app',
    title: 'Build the app',
    label: 'apk',
    command: 'fvm flutter build apk --profile --dart-define-from-file=config.json',
    note: 'Put your API URL and phone key in config.json first. There is no prebuilt APK.',
    anchor: 'android-app',
  },
];
