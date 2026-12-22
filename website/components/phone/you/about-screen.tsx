import { Check, ChevronRight, PackageOpen } from 'lucide-react';
import { Brand } from '@shared/components/brand';
import { Dot, type DotKind } from '@shared/components/dots/dot';
import { demoActions } from '@shared/lib/store';
import { ScreenBody, ScreenHeader, ScreenScroll } from '../chrome';

/** Version and build from the app's pubspec (`1.0.2+3`). */
const VERSION = '1.0.2';
const BUILD = '3';

/** The 30 brand dots the app draws above its wordmark. */
const BRAND_DOTS: readonly DotKind[] = [
  'good', 'good', 'good', 'fair', 'fair', 'good', 'good', 'good', 'fair', 'fair',
  'good', 'good', 'good', 'low', 'low', 'good', 'good', 'good', 'fair', 'fair',
  'good', 'good', 'good', 'fair', 'fair', 'good', 'good', 'good', 'today', 'good',
];

/** You & settings › About: the version, the platform, the strap and the credits. */
export function AboutScreen({ onBack }: { onBack: (() => void) | null }) {
  const push = (id: string) => demoActions.phonePush({ id });

  return (
    <ScreenBody>
      <ScreenHeader title="About" onBack={onBack} />
      <ScreenScroll>
        <div className="flex flex-col items-center gap-2 pt-1.5">
          <div aria-hidden className="flex flex-col gap-2">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex gap-2">
                {BRAND_DOTS.slice(row * 10, row * 10 + 10).map((kind, index) => (
                  <Dot key={index} kind={kind} />
                ))}
              </div>
            ))}
          </div>

          <Brand kind="wordmark" height={44} />

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-pill bg-ac px-2.5 py-[7px] text-caption leading-[14px] font-bold text-onac">
              <Check aria-hidden className="size-3" />
              v{VERSION}
            </span>
            <span className="text-caption leading-[14px] text-mut">Build {BUILD}</span>
          </div>

          <p className="text-center text-body-lg leading-[19px] text-mut">A quieter read on recovery.</p>
        </div>

        <div className="flex flex-col rounded-card bg-card px-4 py-1.5">
          <div className="flex h-[33px] items-center">
            <span className="text-sm leading-[15px] text-mut">Version</span>
            <span className="ml-auto text-sm leading-[15px] font-semibold text-ink">
              {VERSION} ({BUILD})
            </span>
          </div>
          <div className="flex h-[33px] items-center">
            <span className="text-sm leading-[15px] text-mut">Platform</span>
            <span className="ml-auto text-sm leading-[15px] font-semibold text-ink">Android</span>
          </div>
          <div className="flex h-[33px] items-center">
            <span className="text-sm leading-[15px] text-mut">Strap</span>
            <span className="ml-auto text-sm leading-[15px] font-semibold text-ink">Helio Strap</span>
          </div>
          <button
            type="button"
            onClick={() => push('updates')}
            className="mt-1 flex h-[34px] items-center gap-2 rounded-tile bg-card px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ac"
          >
            <PackageOpen aria-hidden className="size-4 text-acx" />
            <span className="text-body leading-[18px] font-bold text-ink">Updates</span>
            <ChevronRight aria-hidden className="ml-auto size-3.5 text-mut" />
          </button>
        </div>

        <section aria-label="Credits" className="flex flex-col gap-1.5 rounded-card bg-card p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-caption leading-[14px] font-medium text-mut">MADE WITH</span>
            <span className="text-caption leading-[13px] text-dim">2026</span>
          </div>
          <p className="truncate text-label leading-[17px] font-semibold text-ink">Thirty Dots concept.</p>
          <p className="truncate text-caption leading-[14px] text-mut">Flutter · Lucide · Space Grotesk</p>
        </section>

        <p className="px-1 font-hand text-body leading-[17px] text-mut">made for one strap</p>
      </ScreenScroll>
    </ScreenBody>
  );
}
