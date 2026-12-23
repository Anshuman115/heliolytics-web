import type { Metadata } from 'next';
import { LiveDashboard } from '@/components/live-dashboard';

export const metadata: Metadata = { title: 'Your data' };

export default function Page() {
  return <LiveDashboard />;
}
