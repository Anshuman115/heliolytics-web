export const EXTERNAL = {
  backendSource: 'https://github.com/Anshuman115/heliolytics',
  appSource: 'https://github.com/Anshuman115/heliolytics-app',
  webSource: 'https://github.com/Anshuman115/heliolytics-web',
  dashboardLogin: 'https://dashboard-heliolytics.anshuman115.in/login',
  siteOrigin: 'https://heliolytics.anshuman115.in',
} as const;

/** Homepage section ids, in page order. */
export const HOME_SECTIONS = ['top', 'product', 'app', 'features', 'architecture', 'self-hosting'] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number];

/** Self-hosting guide step anchors, in guide order. */
export const GUIDE_STEPS = [
  { id: 'prerequisites', title: 'Prerequisites' },
  { id: 'get-the-source', title: 'Get the source' },
  { id: 'configure', title: 'Configure' },
  { id: 'database', title: 'Database' },
  { id: 'deploy-backend', title: 'Deploy the backend' },
  { id: 'deploy-dashboard', title: 'Deploy the dashboard' },
  { id: 'public-https', title: 'Public HTTPS' },
  { id: 'product-website', title: 'Product website' },
  { id: 'android-app', title: 'Android app' },
  { id: 'pair-the-strap', title: 'Pair the strap' },
  { id: 'first-sync', title: 'First sync' },
  { id: 'open-dashboard', title: 'Open the dashboard' },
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
  { label: 'App', href: ROUTES.androidStep, external: false },
];

export const NAV_CTA: NavLink = { label: 'Open dashboard', href: EXTERNAL.dashboardLogin, external: true };

export const FOOTER_LINKS: readonly NavLink[] = [
  { label: 'Dashboard and website source', href: EXTERNAL.webSource, external: true },
  { label: 'Backend source', href: EXTERNAL.backendSource, external: true },
  { label: 'Android app source', href: EXTERNAL.appSource, external: true },
];

export const INDEPENDENCE_STATEMENT =
  'Heliolytics is an independent open-source project, not affiliated with or endorsed by Amazfit or Zepp; product names belong to their owners.';
