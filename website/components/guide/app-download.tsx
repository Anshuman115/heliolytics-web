import { SiteLink } from '@/components/site/site-link';
import { Button } from '@shared/components/ui/button';
import { EXTERNAL } from '@/lib/links';

export function AppDownload() {
  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
      <Button asChild size="lg">
        <SiteLink href={EXTERNAL.appDownload} external>
          Download for Android
        </SiteLink>
      </Button>
      <SiteLink
        href={EXTERNAL.appReleases}
        external
        className="inline-flex items-center gap-1 text-body text-mut underline-offset-4 hover:text-ink hover:underline"
      >
        All versions
      </SiteLink>
    </div>
  );
}
