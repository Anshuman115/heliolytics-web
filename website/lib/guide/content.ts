/**
 * Self-hosting guide content. The backend's docs/features/self-hosting.md is the longer reference.
 * The dashboard messages in troubleshooting are copied from dashboard/lib/server/messages.ts.
 */

import { EXTERNAL } from '../links';

export interface CommandBlock {
  id: string;
  code: string;
}

export const COMMANDS = {
  setup: { id: 'setup', code: `curl -fsSL ${EXTERNAL.setupScript} | bash` },
  setupAgain: { id: 'setup-again', code: './heliolytics setup' },
  update: { id: 'update', code: './heliolytics update' },
  restore: { id: 'restore', code: './heliolytics restore backups/FILE.dump' },
  logs: { id: 'logs', code: './heliolytics logs' },
} as const satisfies Record<string, CommandBlock>;

export interface TableRow {
  name: string;
  text: string;
}

const REACH_CHOICES: readonly TableRow[] = [
  {
    name: 'Cloudflare Tunnel',
    text: 'You have a domain on Cloudflare. No open ports. Setup tells you what to create there and asks for the tunnel token.',
  },
  {
    name: 'Your own domain',
    text: 'The domain points to this machine and ports 80 and 443 are open. Setup gets and renews the certificate.',
  },
  {
    name: 'Tailscale',
    text: 'You have no domain, or want no public address. Tailscale must already run on this machine and on your phone.',
  },
  {
    name: 'My own proxy',
    text: 'You already run a tunnel or a reverse proxy. Setup prints the address to point it at.',
  },
];

const SERVER_COMMANDS: readonly TableRow[] = [
  { name: './heliolytics status', text: 'Shows the address, the version, the last backup, and whether the server answers.' },
  { name: './heliolytics password', text: 'Sets a new password and signs out every device.' },
  { name: './heliolytics devices', text: 'Lists the signed-in phones and browsers.' },
  { name: './heliolytics revoke ID', text: 'Signs one phone or browser out, for example a lost phone.' },
  { name: './heliolytics backup', text: 'Saves a backup now.' },
  { name: './heliolytics stop, start', text: 'Stops or starts the server.' },
  { name: './heliolytics uninstall', text: 'Removes the server. It erases the data only when you type delete.' },
];

export type StepBlock =
  | { kind: 'text'; text: string; link?: { label: string; href: string } }
  | { kind: 'list'; items: readonly string[] }
  | { kind: 'note'; text: string }
  | { kind: 'command'; command: keyof typeof COMMANDS }
  | { kind: 'table'; caption: string; head: readonly [string, string]; rows: readonly TableRow[]; mono?: boolean }
  | { kind: 'download' }
  | { kind: 'dashboard' }
  | { kind: 'troubleshooting' };

export interface GuideSection {
  id: string;
  title: string;
  blocks: readonly StepBlock[];
}

/** The numbered steps come first, in the order of GUIDE_STEPS. */
export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: 'before-you-start',
    title: 'Before you start',
    blocks: [
      {
        kind: 'list',
        items: [
          'A Linux machine that stays on: a home server or a VPS, amd64 or arm64, with 2 GB of memory.',
          'Docker with the Compose plugin on that machine.',
          'An Android phone and the Amazfit Helio Strap, already paired once with the Zepp app.',
          'One way for the phone to reach the machine over https. Step 3 lists the four choices.',
        ],
      },
    ],
  },
  {
    id: 'run-setup',
    title: 'Run setup',
    blocks: [
      { kind: 'text', text: 'On the machine, in the folder where you keep your servers, run:' },
      { kind: 'command', command: 'setup' },
      {
        kind: 'text',
        text: 'Setup makes a heliolytics folder and asks four things: a password, how your phone reaches the server, how long to keep backups, and a last yes. It then downloads and starts the server. It generates every other secret itself.',
      },
      {
        kind: 'note',
        text: 'You type the password in the app, so choose one you can type on a phone. It needs at least 12 characters.',
      },
    ],
  },
  {
    id: 'https-address',
    title: 'Choose the https address',
    blocks: [
      { kind: 'text', text: 'The app only talks to https addresses. Setup offers four ways to get one:' },
      { kind: 'table', caption: 'Ways to reach the server', head: ['Choice', 'Use it when'], rows: REACH_CHOICES },
      {
        kind: 'text',
        text: 'At the end, setup tests the address and prints the Server URL. To choose another way later, run setup again. It keeps your data and password.',
      },
      { kind: 'command', command: 'setupAgain' },
    ],
  },
  {
    id: 'android-app',
    title: 'Install the app',
    blocks: [
      { kind: 'text', text: 'Open this page on your Android phone, download the app and open the file.' },
      { kind: 'download' },
      {
        kind: 'text',
        text: 'Android asks you to allow installs from your browser the first time. The app is not in the Play Store, so Play Protect may also ask you to confirm.',
      },
    ],
  },
  {
    id: 'connect-the-app',
    title: 'Connect the app',
    blocks: [
      { kind: 'text', text: 'Open the app and follow its setup:' },
      {
        kind: 'list',
        items: [
          'Server URL: the address that setup printed.',
          'Password: the one you chose on the server.',
          'About you: optional. It makes training load more accurate.',
          'Strap key: paste the 32-character key, or sign in with your Zepp account if your server offers it.',
          'Bluetooth and nearby devices: allow both, then pick your strap.',
        ],
      },
      { kind: 'note', text: 'Close the Zepp app first. The strap talks to one app at a time.' },
    ],
  },
  {
    id: 'first-sync',
    title: 'First sync',
    blocks: [
      {
        kind: 'text',
        text: 'The first sync copies everything the strap holds and can take up to 30 minutes. Keep the strap close and the app open. Later syncs fetch only new data.',
      },
    ],
  },
  {
    id: 'connect-the-dashboard',
    title: 'Connect the dashboard',
    blocks: [
      {
        kind: 'text',
        text: 'The dashboard shows the same data in a browser, on a computer or a phone. There is nothing to install.',
      },
      { kind: 'text', text: 'Your server must be up to date first. In the heliolytics folder, run:' },
      { kind: 'command', command: 'update' },
      { kind: 'dashboard' },
      { kind: 'text', text: 'Choose Connect your server and enter:' },
      {
        kind: 'list',
        items: ['Server URL: the same address as in the app.', 'Password: the same password as in the app.'],
      },
      {
        kind: 'text',
        text: 'The browser talks straight to your server. It keeps the address and a read-only sign-in, never your password or your health data.',
      },
      {
        kind: 'text',
        text: 'To sign a browser out from the server, run ./heliolytics devices and then ./heliolytics revoke ID.',
      },
      {
        kind: 'note',
        text: 'With Tailscale, the computer or phone with the browser must be in your Tailscale network too.',
      },
      {
        kind: 'text',
        text: 'If you host your own copy of the dashboard, add its address to DASHBOARD_ORIGINS on the server.',
        link: { label: 'How to set it', href: EXTERNAL.ownDashboardDoc },
      },
    ],
  },
  {
    id: 'manage',
    title: 'Manage the server',
    blocks: [
      { kind: 'text', text: 'Run these in the heliolytics folder:' },
      { kind: 'table', caption: 'Server commands', head: ['Command', 'Does'], rows: SERVER_COMMANDS, mono: true },
    ],
  },
  {
    id: 'updating',
    title: 'Update',
    blocks: [
      { kind: 'command', command: 'update' },
      {
        kind: 'text',
        text: 'It saves a backup first, then moves to the latest version. If the new version does not start, it goes back to the old version and your data by itself. For the app, download the new file and open it over the old one.',
      },
    ],
  },
  {
    id: 'backups',
    title: 'Backups and moving',
    blocks: [
      {
        kind: 'text',
        text: 'The server saves a backup every day in the backups folder. Copy that folder to another machine now and then: a backup on a broken disk helps nobody.',
      },
      {
        kind: 'text',
        text: 'To move to another machine, run setup there, copy a backup over and restore it. If the address changes, type the new one in the app under You, Server.',
      },
      { kind: 'command', command: 'restore' },
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting',
    blocks: [{ kind: 'troubleshooting' }],
  },
  {
    id: 'limitations',
    title: 'Limitations',
    blocks: [
      {
        kind: 'list',
        items: [
          'The app is Android only.',
          'The dashboard only reads. Changes are made in the app.',
          'Calendar days follow Indian time (IST), wherever you live.',
          'One server is for one person.',
        ],
      },
      {
        kind: 'note',
        text: 'Self-hosting is not a guarantee of security, privacy or anonymity. Your server, your address and your phone still need their own care.',
      },
    ],
  },
];

export interface TroubleItem {
  id: string;
  title: string;
  messages: readonly string[];
  fix: string;
}

export const TROUBLESHOOTING: readonly TroubleItem[] = [
  {
    id: 'address-silent',
    title: 'The public address does not answer',
    messages: ['The public address does not answer from here', 'No answer from this address. Check it and your connection.'],
    fix: 'With Cloudflare, the public hostname must use type HTTP and URL api:8080. With your own domain, check that the name points to this machine and that ports 80 and 443 are open in every firewall. Some home routers cannot reach their own public address, so also try from the phone on mobile data.',
  },
  {
    id: 'not-heliolytics',
    title: 'The app finds something else at the address',
    messages: ['No Heliolytics server answers at this address.'],
    fix: 'Another service or a login page answers there. Point the address at the Heliolytics server, and turn off any extra login such as Cloudflare Access for it.',
  },
  {
    id: 'signed-out',
    title: 'The app says you are signed out',
    messages: ['Signed out. Sign in to your server in You › Server.'],
    fix: 'The password was changed or the phone was signed out on the server. Sign in again. Data that was not sent yet stays on the phone and goes up after you sign in.',
  },
  {
    id: 'forgot-password',
    title: 'You forgot the password',
    messages: ['Wrong password.'],
    fix: 'Run ./heliolytics password on the server and choose a new one. No data is lost.',
  },
  {
    id: 'too-many-tries',
    title: 'Too many password tries',
    messages: ['Too many tries. Wait a few minutes and try again.'],
    fix: 'The server slows down password guessing. Wait 15 minutes, then try again.',
  },
  {
    id: 'version-mismatch',
    title: 'The app and the server do not match',
    messages: ['This server is too old for the app. Update your server.', 'This server is newer than the app. Update the app.'],
    fix: 'Run ./heliolytics update on the server, or install the latest app from this page.',
  },
  {
    id: 'dashboard-connect',
    title: 'The dashboard does not connect',
    messages: [
      'No server answers at this address. Check it, and that your server is running. If your browser asks for permission to reach your local network, allow it.',
      'This server answers, but does not accept the dashboard. Update it with ./heliolytics update, or check the address.',
    ],
    fix: 'Run ./heliolytics update on the server, then check that the address opens from this device. If the browser asks to reach your local network, allow it.',
  },
  {
    id: 'strap-setup',
    title: 'The strap does not connect',
    messages: ['Strap setup failed — close Zepp if open, then retry'],
    fix: 'Close the Zepp app, keep the strap near the phone, then try again.',
  },
];
