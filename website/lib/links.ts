export const EXTERNAL = {
  backendSource: 'https://github.com/Anshuman115/heliolytics',
  appSource: 'https://github.com/Anshuman115/heliolytics-app',
  webSource: 'https://github.com/Anshuman115/heliolytics-web',
  setupScript: 'https://github.com/Anshuman115/heliolytics/releases/latest/download/setup.sh',
  appDownload: 'https://github.com/Anshuman115/heliolytics-app/releases/latest/download/heliolytics.apk',
  appReleases: 'https://github.com/Anshuman115/heliolytics-app/releases',
  siteOrigin: 'https://heliolytics.anshuman115.in',
  dashboard: 'https://dashboard-heliolytics.anshuman115.in',
  ownDashboardDoc: 'https://github.com/Anshuman115/heliolytics/blob/main/docs/features/self-hosting.md#your-own-dashboard',
} as const;

/** Homepage section ids, in page order. */
export const HOME_SECTIONS = ['top', 'product', 'app', 'features', 'architecture', 'self-hosting'] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number];

/** Self-hosting guide step anchors, in guide order. */
export const GUIDE_STEPS = [
  { id: 'before-you-start', title: 'Before you start' },
  { id: 'run-setup', title: 'Run setup' },
  { id: 'https-address', title: 'Choose the https address' },
  { id: 'android-app', title: 'Install the app' },
  { id: 'connect-the-app', title: 'Connect the app' },
  { id: 'first-sync', title: 'First sync' },
  { id: 'connect-the-dashboard', title: 'Connect the dashboard' },
] as const;
export type GuideStepId = (typeof GUIDE_STEPS)[number]['id'];

export const ROUTES = {
  home: '/',
  guide: '/self-hosting',
  product: '/#product',
  features: '/#features',
  androidStep: '/self-hosting#android-app',
} as const;

export interface NavLink {
  label: string;
  href: string;
  external: boolean;
}

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Product', href: ROUTES.product, external: false },
  { label: 'Features', href: ROUTES.features, external: false },
  { label: 'Self-hosting', href: ROUTES.guide, external: false },
  { label: 'GitHub', href: EXTERNAL.webSource, external: true },
];

export const NAV_CTA: NavLink = { label: 'Download app', href: ROUTES.androidStep, external: false };

export const NAV_DASHBOARD: NavLink = { label: 'Open dashboard', href: EXTERNAL.dashboard, external: true };

export const FOOTER_LINKS: readonly NavLink[] = [
  { label: 'Dashboard and website source', href: EXTERNAL.webSource, external: true },
  { label: 'Backend source', href: EXTERNAL.backendSource, external: true },
  { label: 'Android app source', href: EXTERNAL.appSource, external: true },
];

export const INDEPENDENCE_STATEMENT =
  'Heliolytics is an independent open-source project, not affiliated with or endorsed by Amazfit or Zepp; product names belong to their owners.';
