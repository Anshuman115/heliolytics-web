import { Smartphone } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';

export function AppSection() {
  return (
    <section id="app" aria-labelledby="app-title" className="mx-auto flex min-h-[60vh] max-w-content flex-col gap-4 px-5 py-section">
      <IconTile icon={Smartphone} />
      <h2 id="app-title" className="text-m-h2 font-bold">Android app</h2>
    </section>
  );
}
