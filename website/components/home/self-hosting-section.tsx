import { Server } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';

export function SelfHostingSection() {
  return (
    <section id="self-hosting" aria-labelledby="self-hosting-title" className="mx-auto flex min-h-[60vh] max-w-content flex-col gap-4 px-5 py-section">
      <IconTile icon={Server} />
      <h2 id="self-hosting-title" className="text-m-h2 font-bold">Self-hosting</h2>
    </section>
  );
}
