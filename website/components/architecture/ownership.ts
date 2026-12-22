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
    title: 'A new phone keeps your history',
    body: 'Sign in on the next phone and every night and workout is there. No record is trapped in one install.',
    icon: MonitorSmartphone,
  },
  {
    id: 'dashboard',
    title: 'A web dashboard, coming next',
    body: 'The dashboard on this page reads the same history in a browser. It joins the install in a later version.',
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
    body: 'The server saves a backup every day and before every update. One command restores it.',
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
    body: 'If you reach your server through the tunnel, Cloudflare can see the traffic that passes through it.',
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
