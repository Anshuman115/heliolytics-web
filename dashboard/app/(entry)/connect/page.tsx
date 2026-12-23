import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@shared/components/ui/button';
import { ConnectForm } from '@/components/connect-form';

export const metadata: Metadata = { title: 'Connect' };

export default function Page() {
  return (
    <>
      <h1 className="text-h2 leading-tight font-bold">Connect your server</h1>
      <div className="flex flex-col items-start gap-4">
        <ConnectForm />
        <p className="text-label text-mut">
          Your password goes straight to your server. This page only keeps a read-only sign-in.{' '}
          <a
            href="https://heliolytics.anshuman115.in/self-hosting/"
            className="rounded-xs text-ink underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            No server yet? Set one up
          </a>
        </p>
        <Button asChild variant="ghost" size="sm" className="-ml-3 text-mut">
          <Link href="/" prefetch={false}>
            <ArrowLeft aria-hidden />
            Back
          </Link>
        </Button>
      </div>
    </>
  );
}
