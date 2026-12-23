import { Brand } from '@shared/components/brand';
import { SiteLink } from '@/components/site/site-link';
import { FOOTER_LINKS, INDEPENDENCE_STATEMENT, ROUTES } from '@/lib/links';

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-content flex-col gap-6 px-5 py-12">
        <SiteLink href={ROUTES.home} className="inline-flex w-fit items-center opacity-80 transition-opacity hover:opacity-100">
          <Brand kind="wordmark" height={18} />
        </SiteLink>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-body text-mut">
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <SiteLink href={link.href} external={link.external} className="inline-flex items-center gap-1 hover:text-ink">
                {link.label}
              </SiteLink>
            </li>
          ))}
        </ul>
        <p className="max-w-2xl text-sm text-mut">{INDEPENDENCE_STATEMENT}</p>
      </div>
    </footer>
  );
}
