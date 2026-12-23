'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Brand } from '@shared/components/brand';
import { usePrefersReducedMotion } from '@shared/lib/use-prefers-reduced-motion';
import { SiteLink } from '@/components/site/site-link';
import { AnimatedBackground } from '@shared/components/motion/animated-background';
import { Button } from '@shared/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { NAV_CTA, NAV_DASHBOARD, NAV_LINKS, ROUTES } from '@/lib/links';

const linkClass = 'rounded-pill px-4 py-2 text-body whitespace-nowrap text-mut transition-colors hover:text-ink focus-visible:text-ink';

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const reduced = usePrefersReducedMotion();

  return (
    <header className="sticky top-0 z-50 h-nav border-b border-line bg-bg">
      <div className="mx-auto flex h-full max-w-content items-center justify-between gap-4 px-5">
        <Link href={ROUTES.home} prefetch={false} className="flex shrink-0 items-center">
          <Brand kind="wordmark" height={22} priority />
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <div className="flex items-center">
            <AnimatedBackground
              enableHover
              className="rounded-pill bg-navon"
              transition={reduced ? { duration: 0 } : { type: 'spring', bounce: 0, duration: 0.3 }}
            >
              {NAV_LINKS.map((link) => (
                <SiteLink key={link.href} data-id={link.label} href={link.href} external={link.external} className={linkClass}>
                  {link.label}
                </SiteLink>
              ))}
            </AnimatedBackground>
          </div>
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="hidden md:inline-flex">
            <SiteLink href={NAV_DASHBOARD.href} external={NAV_DASHBOARD.external}>
              {NAV_DASHBOARD.label}
            </SiteLink>
          </Button>
          <Button asChild className="hidden md:inline-flex">
            <SiteLink href={NAV_CTA.href} external={NAV_CTA.external}>
              {NAV_CTA.label}
            </SiteLink>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-card">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <Brand kind="symbol" height={22} decorative />
                  Menu
                </SheetTitle>
                <SheetDescription className="sr-only">Site navigation</SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
                {NAV_LINKS.map((link) => (
                  <SiteLink
                    key={link.href}
                    href={link.href}
                    external={link.external}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-1 rounded-button px-3 py-3 text-body-lg text-ink hover:bg-navon"
                  >
                    {link.label}
                  </SiteLink>
                ))}
              </nav>
              <div className="mt-2 flex flex-col gap-2 border-t border-line px-4 pt-4">
                <Button asChild className="w-full">
                  <SiteLink href={NAV_CTA.href} external={NAV_CTA.external} onClick={() => setOpen(false)}>
                    {NAV_CTA.label}
                  </SiteLink>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <SiteLink href={NAV_DASHBOARD.href} external={NAV_DASHBOARD.external} onClick={() => setOpen(false)}>
                    {NAV_DASHBOARD.label}
                  </SiteLink>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
