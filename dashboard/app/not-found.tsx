import Link from 'next/link';
import { Brand } from '@shared/components/brand';
import { Button } from '@shared/components/ui/button';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col items-start justify-center gap-5 p-5 text-ink">
      <Brand kind="symbol" height={40} decorative />
      <h1 className="text-h2 font-bold">Page not found</h1>
      <p className="text-body-lg text-mut">That address does not lead anywhere in the dashboard.</p>
      <Button asChild>
        <Link href="/" prefetch={false}>
          Back to the start
        </Link>
      </Button>
    </main>
  );
}
