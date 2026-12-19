import { HeroDashboard } from '@/components/home/hero-dashboard';
import { HeroReveal } from '@/components/home/hero-reveal';

export function ProductDashboardSection() {
  return (
    <section id="product" aria-labelledby="product-title" className="relative px-5 pb-section">
      <h2 id="product-title" className="sr-only">
        The Heliolytics dashboard
      </h2>
      <HeroReveal>
        <HeroDashboard />
      </HeroReveal>
    </section>
  );
}
