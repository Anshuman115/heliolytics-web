import { Sparkles } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';

export function FeaturesSection() {
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto flex min-h-[60vh] max-w-content flex-col gap-4 px-5 py-section">
      <IconTile icon={Sparkles} />
      <h2 id="features-title" className="text-m-h2 font-bold">Features</h2>
    </section>
  );
}
