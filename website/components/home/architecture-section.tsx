import { Network } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';

export function ArchitectureSection() {
  return (
    <section id="architecture" aria-labelledby="architecture-title" className="mx-auto flex min-h-[60vh] max-w-content flex-col gap-4 px-5 py-section">
      <IconTile icon={Network} />
      <h2 id="architecture-title" className="text-m-h2 font-bold">Architecture and ownership</h2>
    </section>
  );
}
