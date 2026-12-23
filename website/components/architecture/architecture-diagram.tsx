'use client';

import { createRef, useMemo, useRef, useState, type RefObject } from 'react';
import { Brand } from '@shared/components/brand';
import { useMediaQuery } from '@shared/lib/use-prefers-reduced-motion';
import { IconTile } from '@shared/components/icons/icon-tile';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';
import { useNearViewModule } from '@/lib/use-near-view';
import {
  buildDiagram,
  DIAGRAM_EDGES,
  DIAGRAM_LAYOUTS,
  DIAGRAM_NODES,
  type DiagramNode,
} from './diagram-data';

const loadBeams = () => import('./diagram-beams');

/** The node's icon tile; the beams anchor here, not on the tile's text. */
function NodeGlyph({ node, tileRef }: { node: DiagramNode; tileRef: RefObject<HTMLSpanElement | null> }) {
  return (
    <span ref={tileRef} className="inline-flex shrink-0 items-center justify-center">
      {node.glyph.kind === 'brand' ? (
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-toggle bg-well">
          <Brand kind="symbol" height={22} decorative />
        </span>
      ) : (
        <IconTile icon={node.glyph.icon} />
      )}
    </span>
  );
}

interface NodeTileProps {
  node: DiagramNode;
  tileRef: RefObject<HTMLSpanElement | null>;
  active: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
}

function NodeTile({ node, tileRef, active, onActivate, onDeactivate }: NodeTileProps) {
  const titleId = `diagram-node-${node.id}`;
  const [focused, setFocused] = useState(false);

  return (
    <div role="listitem">
      {/* Controlled: Radix also closes on scroll, which would hide the role just
          as a keyboard user tabs a node into view. Leave, blur or another node
          closing it is enough. */}
      <Tooltip open={active}>
        <TooltipTrigger asChild>
          <div
            data-node={node.id}
            tabIndex={0}
            aria-labelledby={titleId}
            onFocus={() => {
              setFocused(true);
              onActivate();
            }}
            onBlur={() => {
              setFocused(false);
              onDeactivate();
            }}
            onPointerEnter={onActivate}
            onPointerLeave={() => {
              if (!focused) onDeactivate();
            }}
            className="flex w-28 cursor-default flex-col items-center gap-2 rounded-card border border-transparent px-2 py-2 text-center outline-none transition-colors hover:border-line hover:bg-card focus-visible:border-ac focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ac/40 sm:w-32"
          >
            <NodeGlyph node={node} tileRef={tileRef} />
            <span id={titleId} className="text-label font-medium leading-tight text-ink">
              {node.title}
            </span>
            <span className="font-mono text-caption uppercase tracking-caps text-mut">{node.detail}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-72 border border-line bg-card text-body text-ink">
          {node.role}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

export function ArchitectureDiagram() {
  const wide = useMediaQuery('(min-width: 1024px)');
  const model = buildDiagram(DIAGRAM_NODES, DIAGRAM_EDGES, wide ? DIAGRAM_LAYOUTS.wide : DIAGRAM_LAYOUTS.narrow);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  // One stable ref per data node, so the beams can measure the icon tile they anchor to.
  const tileRefs = useMemo(
    () => Object.fromEntries(DIAGRAM_NODES.map((node) => [node.id, createRef<HTMLSpanElement>()])),
    [],
  );
  // One viewport of slack: the diagram reaches its card before it becomes visible, so the
  // beams are drawn before anyone scrolls to them. A visit that starts here loads them at once.
  const Beams = useNearViewModule(containerRef, loadBeams, { margin: 1200 })?.default ?? null;

  return (
    <div data-architecture-diagram className="rounded-card border border-line bg-card/50 p-4 sm:p-8">
      <div ref={containerRef} className="relative">
        {Beams && (
          <Beams model={model} containerRef={containerRef} tileRefs={tileRefs} wide={wide} />
        )}

        <div
          role="list"
          aria-label="Architecture nodes"
          className="relative z-10 flex flex-col items-center gap-y-8 sm:gap-y-12 lg:gap-y-16"
        >
          {model.rows.map((row, index) => (
            <div
              key={index}
              role="presentation"
              className="flex flex-wrap items-start justify-center gap-x-6 gap-y-8 sm:gap-x-12 lg:gap-x-16"
            >
              {row.map((node) => (
                <NodeTile
                  key={node.id}
                  node={node}
                  tileRef={tileRefs[node.id]}
                  active={activeId === node.id}
                  onActivate={() => setActiveId(node.id)}
                  onDeactivate={() => setActiveId((current) => (current === node.id ? null : current))}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <ul aria-label="Data flow" className="mt-8 grid gap-x-6 gap-y-2 border-t border-line pt-5 sm:grid-cols-2">
        {model.edges.map((edge) => (
          <li key={edge.id} data-edge-label={edge.id} className="flex flex-wrap items-baseline gap-x-2 text-caption">
            <span className="font-mono text-ink">
              {edge.fromNode.title} → {edge.toNode.title}
            </span>
            <span className="text-mut">{edge.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
