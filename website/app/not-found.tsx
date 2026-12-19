import { Compass } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';
import { SiteFooter } from '@/components/site/site-footer';
import { SiteLink } from '@/components/site/site-link';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/links';

export default function NotFound() {
  return (
    <>
      <section className="mx-auto flex min-h-[60vh] max-w-content flex-col items-start justify-center gap-5 px-5 py-section">
        <IconTile icon={Compass} />
        <h1 className="text-m-h2 font-bold">Page not found</h1>
        <p className="text-m-lead text-mut">That address does not lead anywhere on this site.</p>
        <Button asChild>
          <SiteLink href={ROUTES.home}>Back to the homepage</SiteLink>
        </Button>
      </section>
      <SiteFooter />
    </>
  );
}
