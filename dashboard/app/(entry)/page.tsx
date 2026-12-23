import Link from 'next/link';
import { Button } from '@shared/components/ui/button';

export default function Page() {
  return (
    <>
      <h1 className="text-h2 leading-tight font-bold">Health analytics for your Amazfit Helio Strap, on a server you run.</h1>
      <div className="flex flex-col gap-3">
        <Button asChild size="lg" className="w-full">
          <Link href="/connect/" prefetch={false}>
            Connect your server
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="w-full border-dim">
          <Link href="/demo/" prefetch={false}>
            Explore the demo
          </Link>
        </Button>
      </div>
    </>
  );
}
