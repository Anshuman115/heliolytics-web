import { AppSection } from '@/components/home/app-section';
import { ArchitectureSection } from '@/components/home/architecture-section';
import { FeaturesSection } from '@/components/home/features-section';
import { HeroSection } from '@/components/home/hero-section';
import { ProductDashboardSection } from '@/components/home/product-dashboard-section';
import { SelfHostingSection } from '@/components/home/self-hosting-section';
import { SiteFooter } from '@/components/site/site-footer';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <ProductDashboardSection />
      <AppSection />
      <FeaturesSection />
      <ArchitectureSection />
      <SelfHostingSection />
      <SiteFooter />
    </>
  );
}
