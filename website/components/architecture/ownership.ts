import {
  BellRing,
  Cloud,
  Database,
  HardDriveDownload,
  LayoutDashboard,
  LayoutList,
  MonitorSmartphone,
  type LucideIcon,
} from 'lucide-react';

export interface OwnershipBenefit {
  id: string;
  title: string;
  body: string;
  icon: LucideIcon;
}

/** Story 46: why a server beats a phone-only history. */
export const OWNERSHIP_BENEFITS: readonly OwnershipBenefit[] = [
  {
    id: 'devices',
    title: 'Every device reads the same history',
    body: 'Phone, laptop and tablet ask the same API, so no record is trapped in one install.',
    icon: MonitorSmartphone,
  },
  {
    id: 'dashboard',
    title: 'A web dashboard as well as the app',
    body: 'The Next.js dashboard reads with the web key on the server; the key never reaches the browser.',
    icon: LayoutDashboard,
  },
  {
    id: 'history',
    title: 'One central history',
    body: 'Every read, sleep session and workout lands in one database instead of being re-derived on the phone.',
    icon: LayoutList,
  },
  {
    id: 'series',
    title: 'Storage built for time series',
    body: 'PostgreSQL 16 with TimescaleDB keeps raw uploads, hypertables of samples and daily rollups.',
    icon: Database,
  },
  {
    id: 'backups',
    title: 'Your own backups',
    body: 'A daily pg_dump copies the database to a second host you control and checks the checksum.',
    icon: HardDriveDownload,
  },
];

export interface EgressFact {
  id: string;
  title: string;
  body: string;
  icon: LucideIcon;
}

/** Story 47: what can still leave the server. */
export const EGRESS_FACTS: readonly EgressFact[] = [
  {
    id: 'tunnel',
    title: 'Traffic through a Cloudflare Tunnel',
    body: 'If you publish the API and dashboard with the tunnel, Cloudflare sees the traffic that passes through it.',
    icon: Cloud,
  },
  {
    id: 'band-alerts',
    title: 'Notification text sent to the strap',
    body: 'With band alerts on, the app forwards the notification text you allow to the strap over Bluetooth.',
    icon: BellRing,
  },
];

export const EGRESS_STATEMENT =
  'Self-hosting moves those decisions to you. It does not guarantee security, privacy or anonymity.';

export const READINESS_STATEMENT =
  'Readiness is a research-informed product score, not a medical measure or an equivalent of a vendor score.';
