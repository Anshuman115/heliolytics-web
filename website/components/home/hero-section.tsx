import { HeroBackdrop } from '@/components/home/hero-backdrop';
import { HeroCopy } from '@/components/home/hero-copy';

export function HeroSection() {
  return (
    <section id="top" aria-labelledby="top-title" className="relative isolate overflow-x-clip px-5 pt-12 pb-10 md:pt-14 md:pb-10">
      <HeroBackdrop />
      <HeroCopy />
    </section>
  );
}
