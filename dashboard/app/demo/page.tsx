import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@shared/components/ui/button';
import { DashboardView } from '@/components/dashboard-view';
import { DemoProvider } from '@/components/demo-provider';

export const metadata: Metadata = { title: 'Demo' };

export default function Page() {
  return (
    <>
      {/* Keeps a focused control clear of the sticky header. */}
      <style>{'html{scroll-padding-top:152px;scroll-padding-bottom:24px}@media (min-width:768px){html{scroll-padding-top:128px}}'}</style>
      <DemoProvider>
        <DashboardView
          sample
          account={
            <Button asChild size="sm">
              <Link href="/connect/" prefetch={false}>
                <span className="sm:hidden">Connect</span>
                <span className="hidden sm:inline">Connect your server</span>
              </Link>
            </Button>
          }
        />
      </DemoProvider>
    </>
  );
}
