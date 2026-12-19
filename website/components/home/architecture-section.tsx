import { Network } from 'lucide-react';
import { ArchitectureDiagram } from '@/components/architecture/architecture-diagram';
import {
  EGRESS_FACTS,
  EGRESS_STATEMENT,
  OWNERSHIP_BENEFITS,
  READINESS_STATEMENT,
} from '@/components/architecture/ownership';
import { IconTile } from '@/components/icons/icon-tile';

export function ArchitectureSection() {
  return (
    <section
      id="architecture"
      aria-labelledby="architecture-title"
      className="mx-auto flex max-w-content flex-col gap-4 px-5 py-section"
    >
      <IconTile icon={Network} />
      <p className="text-caption uppercase tracking-caps text-mut">Data ownership</p>
      <h2 id="architecture-title" className="max-w-3xl text-m-h2 font-bold">
        Your history, on a server you run
      </h2>
      <p className="max-w-prose text-m-lead text-mut">
        The app pulls the raw files from the strap once and uploads them; the API parses and stores them, and
        every client reads the same database. That is what a server adds over a phone-only history.
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {OWNERSHIP_BENEFITS.map((benefit) => (
          <li key={benefit.id} className="rounded-card border border-line bg-card p-5">
            <IconTile icon={benefit.icon} className="size-9" />
            <h3 className="mt-3 text-title font-semibold">{benefit.title}</h3>
            <p className="mt-1 text-body text-mut">{benefit.body}</p>
          </li>
        ))}
      </ul>

      <p className="mt-2 max-w-prose text-body text-mut">{READINESS_STATEMENT}</p>

      <div className="mt-12 flex flex-col gap-4">
        <p className="text-caption uppercase tracking-caps text-mut">Architecture</p>
        <h3 className="text-h3 font-semibold">How the pieces fit</h3>
        <p className="max-w-prose text-body text-mut">
          Arrows show where data goes. Hover over or focus a node to read its role; the keys and ports on each
          link are listed under the diagram.
        </p>
        <div className="mt-2">
          <ArchitectureDiagram />
        </div>
      </div>

      <div className="mt-10 rounded-card border border-line bg-card p-5 sm:p-6">
        <h3 className="text-title font-semibold">What can still leave the server</h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {EGRESS_FACTS.map((fact) => (
            <div key={fact.id} className="flex gap-3">
              <IconTile icon={fact.icon} className="size-9" />
              <div>
                <dt className="text-label font-medium text-ink">{fact.title}</dt>
                <dd className="mt-1 text-body text-mut">{fact.body}</dd>
              </div>
            </div>
          ))}
        </dl>
        <p className="mt-5 max-w-prose text-body text-mut">{EGRESS_STATEMENT}</p>
      </div>
    </section>
  );
}
