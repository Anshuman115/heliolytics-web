import { LayoutDashboard } from 'lucide-react';
import { IconTile } from '@/components/icons/icon-tile';

export function ProductDashboardSection() {
  return (
    <section id="product" aria-labelledby="product-title" className="mx-auto flex min-h-[60vh] max-w-content flex-col gap-4 px-5 py-section">
      <IconTile icon={LayoutDashboard} />
      <h2 id="product-title" className="text-m-h2 font-bold">Dashboard</h2>
    </section>
  );
}
