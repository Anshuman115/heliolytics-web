/**
 * Self-hosting guide content.
 *
 * Every command line and config line below is quoted from the repository
 * source at the commit in `SOURCE_COMMITS`; `lib/guide/content.test.ts`
 * checks the quote against `git show`. Nothing here is invented.
 */

export const SOURCE_COMMITS = {
  website: 'c087f43ffd2ead912e3048a433a7587cf3399781',
  backend: '5a00ca0927141a70ff4490cfc986e0b03bc939d1',
  app: '22c1bd19022cdbe44b43ac824af0d1ae41aabd10',
} as const;

export type GuideRepo = 'heliolytics' | 'heliolytics-app' | 'heliolytics-web';

export interface SourceRef {
  repo: GuideRepo;
  path: string;
  sha: string;
}

const backend = (path: string): SourceRef => ({ repo: 'heliolytics', path, sha: SOURCE_COMMITS.backend });
const app = (path: string): SourceRef => ({ repo: 'heliolytics-app', path, sha: SOURCE_COMMITS.app });
const website = (path: string): SourceRef => ({ repo: 'heliolytics-web', path, sha: SOURCE_COMMITS.website });

export interface CommandBlock {
  id: string;
  label: string;
  code: string;
  source: SourceRef;
}

export interface ConfigBlock {
  id: string;
  filename: string;
  language: 'dotenv' | 'json';
  code: string;
  source: SourceRef;
}

export const COMMANDS = {
  cloneBackend: {
    id: 'clone-backend',
    label: 'Terminal',
    code: 'git clone https://github.com/Anshuman115/heliolytics',
    source: website('website/lib/links.ts'),
  },
  cloneWeb: {
    id: 'clone-web',
    label: 'Terminal',
    code: 'git clone https://github.com/Anshuman115/heliolytics-web',
    source: website('website/lib/links.ts'),
  },
  install: {
    id: 'install',
    label: 'Terminal',
    code: 'cd projects/heliolytics\ndeploy/install.sh',
    source: backend('docs/features/deploy.md'),
  },
  generateSecret: {
    id: 'generate-secret',
    label: 'Terminal',
    code: 'openssl rand -hex 32',
    source: backend('deploy/.env.example'),
  },
  generateWebKey: {
    id: 'generate-web-key',
    label: 'Terminal',
    code: String.raw`printf 'web.%s\n' "$(openssl rand -hex 32)"`,
    source: backend('deploy/.env.example'),
  },
  generatePhoneKey: {
    id: 'generate-phone-key',
    label: 'Terminal',
    code: String.raw`printf 'phone.%s\n' "$(openssl rand -hex 32)"`,
    source: backend('deploy/.env.example'),
  },
  hashPassword: {
    id: 'hash-password',
    label: 'Terminal',
    code: 'cd ../heliolytics-web && npm run auth:hash-password',
    source: backend('deploy/.env.example'),
  },
  verifyDatabase: {
    id: 'verify-database',
    label: 'Terminal',
    code: String.raw`docker exec heliolytics-db sh -c \
  'PGPASSWORD="$POSTGRES_PASSWORD" psql -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc \
  "SELECT relname, n_live_tup FROM pg_stat_user_tables ORDER BY relname"'`,
    source: backend('docs/features/deploy.md'),
  },
  deployAll: {
    id: 'deploy-all',
    label: 'Terminal',
    code: 'cd projects/heliolytics\ndeploy/deploy-all.sh',
    source: backend('docs/features/deploy.md'),
  },
  deployApi: {
    id: 'deploy-api',
    label: 'Terminal',
    code: 'deploy/deploy.sh',
    source: backend('docs/features/deploy.md'),
  },
  deployTunnel: {
    id: 'deploy-tunnel',
    label: 'Terminal',
    code: 'deploy/deploy-cloudflare.sh',
    source: backend('docs/features/deploy.md'),
  },
  websiteInstall: {
    id: 'website-install',
    label: 'Terminal',
    code: 'npm ci',
    source: website('website/README.md'),
  },
  websiteBuild: {
    id: 'website-build',
    label: 'Terminal',
    code: 'npm run build',
    source: website('website/README.md'),
  },
  websiteServe: {
    id: 'website-serve',
    label: 'Terminal',
    code: 'npx serve out',
    source: website('website/README.md'),
  },
  buildApk: {
    id: 'build-apk',
    label: 'Terminal',
    code: 'fvm flutter build apk --profile --dart-define-from-file=config.json',
    source: app('tool/build_apk.sh'),
  },
  backupInstall: {
    id: 'backup-install',
    label: 'Terminal',
    code: [
      'sudo install -Dm700 deploy/backup-db.sh /usr/local/libexec/heliolytics-backup',
      'sudo install -Dm600 deploy/backup.env.example /etc/heliolytics/backup.env',
      'sudo install -m644 deploy/systemd/heliolytics-backup.service deploy/systemd/heliolytics-backup.timer /etc/systemd/system/',
      'sudo systemctl daemon-reload',
      'sudo systemctl enable --now heliolytics-backup.timer',
    ].join('\n'),
    source: backend('docs/features/deploy.md'),
  },
  resetDatabase: {
    id: 'reset-database',
    label: 'Terminal',
    code: 'deploy/reset-db.sh',
    source: backend('docs/features/deploy.md'),
  },
} as const satisfies Record<string, CommandBlock>;

export const CONFIGS = {
  envPasswordHash: {
    id: 'env-password-hash',
    filename: 'deploy/.env',
    language: 'dotenv',
    code: [
      '# Web login password hash, on one line in single quotes.',
      '# cd ../heliolytics-web && npm run auth:hash-password',
      "# HELIOLYTICS_WEB_PASSWORD_HASH='scrypt$N=32768$r=8$p=3$<salt>$<hash>'",
      'HELIOLYTICS_WEB_PASSWORD_HASH=',
    ].join('\n'),
    source: backend('deploy/.env.example'),
  },
  appConfig: {
    id: 'app-config',
    filename: 'config.json',
    language: 'json',
    code: ['{', '  "API_URL": "https://your-api.example",', '  "API_KEY": "kid.secret"', '}'].join('\n'),
    source: app('config.example.json'),
  },
} as const satisfies Record<string, ConfigBlock>;

export interface EnvVar {
  name: string;
  purpose: string;
  format: string;
}

export const ENV_VARS: readonly EnvVar[] = [
  {
    name: 'COMPOSE_PROJECT_NAME',
    purpose: 'Compose project for the database, API, dashboard and Adminer. The database volume is <project>_pgdata.',
    format: 'Name, for example heliolytics',
  },
  {
    name: 'HELIOLYTICS_COMMIT',
    purpose: 'Backend commit recorded by the deploy scripts.',
    format: 'Full lowercase 40-character SHA',
  },
  {
    name: 'HELIOLYTICS_WEB_COMMIT',
    purpose: 'Dashboard commit recorded by the deploy scripts.',
    format: 'Full lowercase 40-character SHA',
  },
  {
    name: 'HELIOLYTICS_BUILT_AT',
    purpose: 'Build time recorded by the deploy scripts.',
    format: 'RFC3339 UTC',
  },
  {
    name: 'POSTGRES_PASSWORD',
    purpose: 'Owner role password for the database.',
    format: '64 lowercase hex, distinct from APP_DB_PASSWORD',
  },
  {
    name: 'APP_DB_PASSWORD',
    purpose: 'Password for the restricted heliolytics_app role.',
    format: '64 lowercase hex, distinct from POSTGRES_PASSWORD',
  },
  {
    name: 'HELIOLYTICS_WEB_API_KEY',
    purpose: 'Dashboard signing key; read-only on the API.',
    format: 'web. + 64 lowercase hex',
  },
  {
    name: 'HELIOLYTICS_PHONE_API_KEY',
    purpose: 'Phone signing key; read and write, and compiled into the APK.',
    format: 'phone. + 64 lowercase hex, secret different from the web key',
  },
  {
    name: 'HELIOLYTICS_SESSION_SECRET',
    purpose: 'Dashboard session signing secret.',
    format: '64 lowercase hex, different from both API secrets',
  },
  {
    name: 'HELIOLYTICS_WEB_PASSWORD_HASH',
    purpose: 'Dashboard login password hash.',
    format: "One single-quoted scrypt$N=32768$r=8$p=3$<salt>$<hash> line",
  },
  {
    name: 'CLOUDFLARE_TUNNEL_TOKEN',
    purpose: 'Cloudflare Zero Trust tunnel token for the connector.',
    format: 'Token from Cloudflare; empty when no tunnel is used',
  },
  {
    name: 'API_PORT',
    purpose: 'Loopback port published for the API.',
    format: 'Port number, default 8080',
  },
  {
    name: 'WEB_PORT',
    purpose: 'Loopback port published for the dashboard.',
    format: 'Port number, default 3000',
  },
  {
    name: 'ADMINER_PORT',
    purpose: 'Loopback port published for the optional Adminer tool.',
    format: 'Port number, default 8081',
  },
  {
    name: 'TRUST_PROXY',
    purpose: 'Reads forwarded client addresses from the trusted proxy.',
    format: 'true; deploy/validate-env.mjs requires it',
  },
  {
    name: 'TRUSTED_PROXY_CIDRS',
    purpose: 'Socket peers allowed to forward a client address.',
    format: 'Single-address /32 or /128 CIDRs; must include CLOUDFLARED_IP/32',
  },
  {
    name: 'COOKIE_SECURE',
    purpose: 'Marks dashboard cookies secure.',
    format: 'true; deploy/validate-env.mjs requires it',
  },
  {
    name: 'DATA_SUBNET',
    purpose: 'Internal database network; must match deploy/pg_hba.conf.',
    format: 'IPv4 CIDR, default 172.30.0.0/24',
  },
  {
    name: 'INGRESS_SUBNET',
    purpose: 'Ingress network shared with the tunnel connector.',
    format: 'IPv4 CIDR, default 172.28.0.0/24',
  },
  {
    name: 'CLOUDFLARED_IP',
    purpose: 'Connector address inside the ingress network.',
    format: 'IPv4 address inside INGRESS_SUBNET, default 172.28.0.10',
  },
  {
    name: 'RATE_LIMIT_PER_MIN',
    purpose: 'Request limit for each client address.',
    format: 'Positive integer, default 120',
  },
  {
    name: 'RATE_LIMIT_PER_KEY_PER_MIN',
    purpose: 'Request limit for each API key.',
    format: 'Positive integer, default 600',
  },
  {
    name: 'REQUEST_TIMEOUT_SECONDS',
    purpose: 'API request timeout.',
    format: 'Integer from 1 to 90, default 90',
  },
  {
    name: 'MAX_CONCURRENT_BODY_READS',
    purpose: 'Concurrent ingest body reads.',
    format: 'Positive integer, default 2',
  },
  {
    name: 'API_IMAGE',
    purpose: 'Compose image tag for the locally built API.',
    format: 'Image tag, default heliolytics-api:deploy',
  },
  {
    name: 'WEB_IMAGE',
    purpose: 'Compose image tag for the locally built dashboard.',
    format: 'Image tag, default heliolytics-web:deploy',
  },
];

export type StepBlock =
  | { kind: 'text'; text: string }
  | { kind: 'list'; items: readonly string[] }
  | { kind: 'note'; text: string }
  | { kind: 'command'; command: keyof typeof COMMANDS }
  | { kind: 'config'; config: keyof typeof CONFIGS }
  | { kind: 'tree' }
  | { kind: 'env-table' }
  | { kind: 'troubleshooting' };

export interface GuideSection {
  id: string;
  title: string;
  blocks: readonly StepBlock[];
}

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: 'prerequisites',
    title: 'Prerequisites',
    blocks: [
      {
        kind: 'text',
        text: 'One Linux host runs the database, API and dashboard. Before you start, you need:',
      },
      {
        kind: 'list',
        items: [
          'A Linux host with Docker Engine and the Compose plugin.',
          'openssl and Git on that host.',
          'An Android phone and the Amazfit Helio Strap.',
          "The strap's 32-character key from the Zepp app.",
          'A Flutter toolchain with FVM to build the APK.',
          'Optional: a Cloudflare account for public HTTPS.',
        ],
      },
      {
        kind: 'note',
        text: 'The database has no host port. The API and the dashboard bind to loopback only.',
      },
    ],
  },
  {
    id: 'get-the-source',
    title: 'Get the source',
    blocks: [
      {
        kind: 'text',
        text: 'Clone the backend and the dashboard side by side in one parent directory. The deploy scripts build the dashboard from the sibling checkout, so the directory names matter.',
      },
      {
        kind: 'text',
        text: 'Create a parent folder named projects and run both clones inside it.',
      },
      { kind: 'command', command: 'cloneBackend' },
      { kind: 'command', command: 'cloneWeb' },
      { kind: 'tree' },
      {
        kind: 'text',
        text: 'Both checkouts must be clean and on main. The deploy scripts refuse any other state.',
      },
    ],
  },
  {
    id: 'configure',
    title: 'Configure',
    blocks: [
      {
        kind: 'text',
        text: 'Run the install script from the backend checkout. It creates deploy/.env with mode 0600, fills every empty secret with a random value, and asks for the dashboard password and the optional tunnel token.',
      },
      { kind: 'command', command: 'install' },
      {
        kind: 'text',
        text: 'On a host without an interactive terminal, generate each value by hand and paste it into deploy/.env:',
      },
      { kind: 'command', command: 'generateSecret' },
      { kind: 'command', command: 'generateWebKey' },
      { kind: 'command', command: 'generatePhoneKey' },
      {
        kind: 'text',
        text: 'The dashboard password hash is not one of them: scripts/hash-password.mjs reads the password from the terminal and fails without a TTY. Run it in an interactive terminal in the backend checkout, which steps into the dashboard checkout:',
      },
      { kind: 'command', command: 'hashPassword' },
      {
        kind: 'text',
        text: 'The password hash must stay on one line in single quotes, exactly as generated:',
      },
      { kind: 'config', config: 'envPasswordHash' },
      {
        kind: 'text',
        text: 'Every variable in the file:',
      },
      { kind: 'env-table' },
    ],
  },
  {
    id: 'database',
    title: 'Database',
    blocks: [
      {
        kind: 'text',
        text: 'Compose creates PostgreSQL 16 with TimescaleDB 2.30 from the pinned image. On an empty volume it runs deploy/initdb/00_roles.sh, then schema.sql, which creates the extensions, tables, indexes, constraints, view, function and grants.',
      },
      {
        kind: 'text',
        text: 'After the first deploy, confirm that the application tables exist:',
      },
      { kind: 'command', command: 'verifyDatabase' },
      {
        kind: 'note',
        text: 'The database publishes no host port. Only containers on the internal data network can reach it.',
      },
    ],
  },
  {
    id: 'deploy-backend',
    title: 'Deploy the backend',
    blocks: [
      {
        kind: 'text',
        text: 'The deploy script checks both checkouts, records their commits and build time, validates the env file, then builds and starts the database, API and dashboard.',
      },
      { kind: 'command', command: 'deployAll' },
      {
        kind: 'list',
        items: [
          'API: 127.0.0.1:8080',
          'Dashboard: 127.0.0.1:3000',
          'Adminer, optional: 127.0.0.1:8081',
        ],
      },
      {
        kind: 'note',
        text: 'The health checks prove that each container answers. They do not prove that the schema, the grants or ingest work.',
      },
    ],
  },
  {
    id: 'deploy-dashboard',
    title: 'Deploy the dashboard',
    blocks: [
      {
        kind: 'text',
        text: 'The same script builds and starts the dashboard from ../heliolytics-web. The dashboard reads the API over the internal application network at http://api:8080 and publishes 127.0.0.1:3000.',
      },
      {
        kind: 'text',
        text: 'For later backend-only changes, rebuild just the API and leave the dashboard alone:',
      },
      { kind: 'command', command: 'deployApi' },
    ],
  },
  {
    id: 'public-https',
    title: 'Public HTTPS',
    blocks: [
      {
        kind: 'text',
        text: 'Cloudflare Tunnel is the only documented HTTPS path. In Cloudflare Zero Trust, create a tunnel and copy its token into CLOUDFLARE_TUNNEL_TOKEN.',
      },
      {
        kind: 'list',
        items: ['API public hostname origin: http://api:8080', 'Dashboard public hostname origin: http://web:3000'],
      },
      {
        kind: 'text',
        text: 'Run the connector script after deploy-all.sh has created the ingress network:',
      },
      { kind: 'command', command: 'deployTunnel' },
      {
        kind: 'note',
        text: 'The connector runs as its own Compose project, so no Heliolytics script stops or recreates it. When the tunnel is in use, traffic passes through Cloudflare.',
      },
    ],
  },
  {
    id: 'product-website',
    title: 'Product website',
    blocks: [
      {
        kind: 'text',
        text: 'The product website is this Next.js site. From website/ in the dashboard checkout, build the static export and serve out/ with any static host:',
      },
      { kind: 'command', command: 'websiteInstall' },
      { kind: 'command', command: 'websiteBuild' },
      { kind: 'command', command: 'websiteServe' },
      {
        kind: 'note',
        text: 'out/ holds index.html, self-hosting/index.html and 404.html. A static host must serve 404.html for unknown paths.',
      },
    ],
  },
  {
    id: 'android-app',
    title: 'Android app',
    blocks: [
      {
        kind: 'text',
        text: 'The app is Android only: the repository ships an android/ platform project and no iOS project. There is no prebuilt APK because the API origin and the phone key are compiled into the binary from config.json; an APK built for another server cannot work.',
      },
      {
        kind: 'text',
        text: 'Copy config.example.json to config.json in the app checkout and set both values:',
      },
      { kind: 'config', config: 'appConfig' },
      {
        kind: 'list',
        items: [
          'API_URL is the bare HTTPS origin, with no path, query or fragment. It is usually the API public hostname.',
          'API_KEY is the phone key from HELIOLYTICS_PHONE_API_KEY in deploy/.env. The value starts with phone.',
        ],
      },
      {
        kind: 'text',
        text: 'Build the profile APK with the repository command:',
      },
      { kind: 'command', command: 'buildApk' },
      {
        kind: 'text',
        text: 'The build prints the APK path and its adb install line. Install the APK on the phone with adb.',
      },
    ],
  },
  {
    id: 'pair-the-strap',
    title: 'Pair the strap',
    blocks: [
      { kind: 'text', text: 'Open the app and finish the setup steps:' },
      {
        kind: 'list',
        items: [
          'About you: name, birth date, height, weight and sex. This step is optional and can be skipped.',
          'Strap key: paste the 32-character key. The app says it is found in the Zepp app.',
          'Bluetooth: turn the radio on. The app says sync needs a live radio.',
          'Nearby devices: allow the scan permission Android asks for. Without it, the scan stays blocked.',
          'Scan: pick the strap. If none appear, the app says to bring it closer and rescan.',
          "Connect: the app checks the key and reports You're connected.",
        ],
      },
    ],
  },
  {
    id: 'first-sync',
    title: 'First sync',
    blocks: [
      {
        kind: 'text',
        text: 'The first sync copies everything the strap holds and can take up to 30 minutes. Keep the strap close and the app open.',
      },
      {
        kind: 'list',
        items: [
          'Activity minutes, workout summaries and workout details.',
          'PAI, stress, spot SpO2 and sleep SpO2.',
          'Skin temperature, respiration and continuous heart rate.',
          'Main sleep with naps, and HRV.',
        ],
      },
      { kind: 'text', text: 'Later syncs fetch only new data.' },
    ],
  },
  {
    id: 'open-dashboard',
    title: 'Open the dashboard',
    blocks: [
      {
        kind: 'text',
        text: 'Open the dashboard at the address you exposed. Without a tunnel, open http://127.0.0.1:3000 on the host. Sign in with the password you chose for HELIOLYTICS_WEB_PASSWORD_HASH.',
      },
      {
        kind: 'note',
        text: 'Self-hosting is not a guarantee of security, privacy or anonymity. Your host, your tunnel and the phone still need their own care.',
      },
    ],
  },
  {
    id: 'backups',
    title: 'Backups',
    blocks: [
      {
        kind: 'text',
        text: 'deploy/backup-db.sh dumps the database of the project that COMPOSE_PROJECT_NAME names. It copies the dump over SSH, compares the SHA-256 of the remote copy, and prunes local and remote dumps older than BACKUP_KEEP_DAYS (default 30).',
      },
      {
        kind: 'text',
        text: 'Set User, Group and WorkingDirectory in deploy/systemd/heliolytics-backup.service to your deploy account, then install the script, env file and units:',
      },
      { kind: 'command', command: 'backupInstall' },
      {
        kind: 'text',
        text: 'In /etc/heliolytics/backup.env, set HELIOLYTICS_DEPLOY_DIR, BACKUP_DIR and BACKUP_DESTINATION. The destination is an SSH alias and an absolute directory, alias:/absolute/directory. The timer runs each day at 03:00 UTC with up to 15 minutes of random delay.',
      },
    ],
  },
  {
    id: 'updating',
    title: 'Updating',
    blocks: [
      {
        kind: 'text',
        text: 'Pull both checkouts, keep them clean and on main, then rebuild and start the stack:',
      },
      { kind: 'command', command: 'deployAll' },
      {
        kind: 'text',
        text: 'For backend-only changes, run deploy/deploy.sh. To change the dashboard password, empty HELIOLYTICS_WEB_PASSWORD_HASH in deploy/.env, run deploy/install.sh, then deploy/deploy-all.sh.',
      },
      {
        kind: 'text',
        text: 'To update an image, pick an exact published tag, then get the digest of the multi-arch index with docker buildx imagetools inspect <image>:<tag>. Confirm that the index has a linux/arm64 child, update the Compose file or Dockerfile, and rebuild.',
      },
      {
        kind: 'text',
        text: 'There are no schema migrations. A schema change needs a destructive reset:',
      },
      { kind: 'command', command: 'resetDatabase' },
      { kind: 'note', text: 'The reset asks you to type DELETE and removes all Heliolytics data.' },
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
          'Cloudflare Tunnel is the only documented HTTPS path.',
          'No images are published; Compose builds everything on your host.',
          'There are no schema migrations, so a schema change needs a destructive reset.',
          'There is no documented restore or key rotation.',
          'npm run auth:hash-password needs an interactive terminal, so a host without a TTY cannot generate the password hash.',
          'Calendar days are fixed to IST.',
          'The app is Android only.',
          'The backend image label says MIT while the repositories are Apache 2.0.',
        ],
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
    id: 'checkout-refused',
    title: 'The deploy script refuses the checkout',
    messages: [
      'backend checkout is not on main',
      'backend checkout has uncommitted changes',
      'web checkout is not on main',
      'web checkout has uncommitted changes',
      'backend checkout not found at <path>',
    ],
    fix: 'Switch both checkouts to main and commit or discard local changes. deploy-all.sh checks both; deploy.sh checks the backend only.',
  },
  {
    id: 'env-invalid',
    title: 'The env file is missing or invalid',
    messages: [
      'missing <path>/deploy/.env; run deploy/install.sh first',
      'FAIL HELIOLYTICS_WEB_PASSWORD_HASH: must be the full scrypt$N=32768$r=8$p=3$<salt>$<hash> line',
      'FAIL APP_DB_PASSWORD: owner and app database passwords must differ',
    ],
    fix: 'Run deploy/install.sh, then keep the hash on one single-quoted line. The validator also requires mode 0600 and ownership by the running user.',
  },
  {
    id: 'tunnel-refused',
    title: 'The tunnel will not start',
    messages: [
      'CLOUDFLARE_TUNNEL_TOKEN is empty in <path>',
      'network heliolytics_ingress does not exist; run deploy/deploy-all.sh first',
    ],
    fix: 'Put the token from Cloudflare Zero Trust into CLOUDFLARE_TUNNEL_TOKEN, run deploy-all.sh to create the ingress network, then run deploy-cloudflare.sh again.',
  },
  {
    id: 'api-unreachable',
    title: 'The app cannot reach the API',
    messages: [
      "Can't resolve API host. Check API_URL in config.json.",
      "Can't reach the server. Check your internet connection and API_URL in config.json.",
      'SSL certificate error. Use https:// with a valid cert.',
    ],
    fix: 'API_URL must be the bare HTTPS origin of the API public hostname. Check that the hostname routes to http://api:8080 and that the connector is running.',
  },
  {
    id: 'unauthorized',
    title: 'The app reports Unauthorized',
    messages: [
      'Unauthorized. The phone API key in this build was refused. Check the API_KEY in config.json and that this phone\'s clock is correct.',
      'This key cannot write data. Use your phone API key in config.json.',
    ],
    fix: 'Use the value of HELIOLYTICS_PHONE_API_KEY, which starts with phone, and check the phone clock. A web key can only read.',
  },
  {
    id: 'sync-stops',
    title: 'The sync stops or sends nothing',
    messages: [
      'Strap disconnected during sync. Reconnect and retry.',
      'No data could be read from the strap. Try again.',
      'The server rejected the upload and stored none of it. Sync again.',
    ],
    fix: 'Keep the strap close and the app open. Check the phone connection and the API. An upload saved on the phone can be retried.',
  },
  {
    id: 'strap-setup',
    title: 'Strap setup fails',
    messages: ['Strap setup failed — close Zepp if open, then retry'],
    fix: 'Close the Zepp app, keep the strap near the phone, then run the setup again.',
  },
];

