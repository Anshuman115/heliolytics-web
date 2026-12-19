import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps } from 'react';

type SiteLinkProps = Omit<ComponentProps<'a'>, 'href'> & { href: string; external?: boolean };

export function SiteLink({ href, external = false, children, ...props }: SiteLinkProps) {
  if (!external) {
    return (
      // A static export: the pages are tiny and prefetching adds requests on every scroll for little gain.
      <Link href={href} prefetch={false} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
      <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">(opens in new tab)</span>
    </a>
  );
}
