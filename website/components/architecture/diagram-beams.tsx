import type { RefObject } from 'react';
import { AnimatedBeam } from '@/components/effects/animated-beam';
import { DIAGRAM_ROUTES, type DiagramModel } from './diagram-data';

/**
 * The diagram's edges: one Animated Beam per data edge, anchored to the two
 * icon tiles. This module carries the animation library, so the diagram loads
 * it only when it comes near the viewport.
 */
export default function DiagramBeams({
  model,
  containerRef,
  tileRefs,
  wide,
}: {
  model: DiagramModel;
  containerRef: RefObject<HTMLDivElement | null>;
  tileRefs: Readonly<Record<string, RefObject<HTMLSpanElement | null>>>;
  wide: boolean;
}) {
  const routes = wide ? DIAGRAM_ROUTES.wide : DIAGRAM_ROUTES.narrow;

  return model.edges.map(({ id, fromNode, toNode }) => (
    <div
      key={`${wide ? 'wide' : 'narrow'}-${id}`}
      data-edge={id}
      data-from={fromNode.id}
      data-to={toNode.id}
      className="pointer-events-none absolute inset-0"
    >
      <AnimatedBeam
        containerRef={containerRef}
        fromRef={tileRefs[fromNode.id]}
        toRef={tileRefs[toNode.id]}
        {...routes[id]}
        pathColor="var(--dim)"
        pathOpacity={0.35}
        duration={5}
        delay={0.3}
      />
    </div>
  ));
}
