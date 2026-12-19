import { Sun } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';

export function HeroSection() {
  return (
    <section id="top" aria-labelledby="top-title" className="mx-auto flex min-h-[60vh] max-w-content flex-col gap-4 px-5 py-section">
      <IconTile icon={Sun} />
      <h1 id="top-title" className="text-m-hero font-bold leading-hero tracking-hero">Heliolytics</h1>
    </section>
  );
}
