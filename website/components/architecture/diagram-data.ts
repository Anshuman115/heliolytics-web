import { Cloud, Database, Server, Watch, type LucideIcon } from 'lucide-react';

/**
 * The architecture diagram is data. To add AI agents or an MCP node, add entries
 * here and to `DIAGRAM_LAYOUTS`; the diagram component rebuilds itself.
 */

export type DiagramGlyph = { kind: 'brand' } | { kind: 'lucide'; icon: LucideIcon };

export interface DiagramNode {
  id: string;
  title: string;
  detail: string;
  /** One line, shown in the tooltip when the node is hovered or focused. */
  role: string;
  glyph: DiagramGlyph;
}

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  /** The transport and the key or port on the link. */
  label: string;
}

/** Node ids per row; positions come from the row, not from the component. */
export interface DiagramLayout {
  rows: readonly (readonly string[])[];
}

export interface ResolvedEdge extends DiagramEdge {
  fromNode: DiagramNode;
  toNode: DiagramNode;
}

export interface DiagramModel {
  rows: DiagramNode[][];
  edges: ResolvedEdge[];
}

export const DIAGRAM_NODES: readonly DiagramNode[] = [
  {
    id: 'strap',
    title: 'Amazfit Helio Strap',
    detail: 'wearable',
    role: 'Records sleep, heart rate, HRV, SpO2, temperature, stress and workouts, and keeps the raw bytes until the app pulls them.',
    glyph: { kind: 'lucide', icon: Watch },
  },
  {
    id: 'app',
    title: 'Android app',
    detail: 'Flutter',
    role: 'Pairs with your strap key, pulls every raw file, uploads it with the phone key and shows what the server parsed.',
    glyph: { kind: 'brand' },
  },
  {
    id: 'api',
    title: 'Go API',
    detail: 'signed HMAC',
    role: 'Checks each signed request, parses the raw uploads, writes the daily summaries and answers reads.',
    glyph: { kind: 'lucide', icon: Server },
  },
  {
    id: 'db',
    title: 'PostgreSQL 16',
    detail: 'TimescaleDB',
    role: 'Holds the raw blobs, hypertables of samples and daily rollups; your history lives here.',
    glyph: { kind: 'lucide', icon: Database },
  },
  {
    id: 'tunnel',
    title: 'Cloudflare Tunnel',
    detail: 'optional',
    role: 'Optional: publishes the API and the dashboard over HTTPS so the phone and browser can reach them from anywhere.',
    glyph: { kind: 'lucide', icon: Cloud },
  },
  {
    id: 'dashboard',
    title: 'Web dashboard',
    detail: 'Next.js',
    role: 'Reads the API on the server with the web key and keeps only a password session in the browser.',
    glyph: { kind: 'brand' },
  },
];

export const DIAGRAM_EDGES: readonly DiagramEdge[] = [
  { id: 'strap-app', from: 'strap', to: 'app', label: 'BLE · strap key' },
  { id: 'app-api', from: 'app', to: 'api', label: 'signed upload · phone key' },
  { id: 'app-tunnel', from: 'app', to: 'tunnel', label: 'HTTPS when the tunnel is used' },
  { id: 'tunnel-api', from: 'tunnel', to: 'api', label: 'HTTP origin · api:8080' },
  { id: 'tunnel-dashboard', from: 'tunnel', to: 'dashboard', label: 'HTTP origin · web:3000' },
  { id: 'api-db', from: 'api', to: 'db', label: 'parsed writes · data network' },
  { id: 'api-dashboard', from: 'api', to: 'dashboard', label: 'signed reads · web key' },
];

export const DIAGRAM_LAYOUTS: { readonly wide: DiagramLayout; readonly narrow: DiagramLayout } = {
  wide: { rows: [['strap', 'app', 'api', 'db'], ['tunnel', 'dashboard']] },
  narrow: { rows: [['strap'], ['app', 'tunnel'], ['api'], ['db', 'dashboard']] },
};

/** Resolve node ids to nodes; unknown ids are dropped instead of breaking the render. */
export function buildDiagram(
  nodes: readonly DiagramNode[] = DIAGRAM_NODES,
  edges: readonly DiagramEdge[] = DIAGRAM_EDGES,
  layout: DiagramLayout = DIAGRAM_LAYOUTS.wide,
): DiagramModel {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const rows = layout.rows.map((row) => row.flatMap((id) => {
    const node = byId.get(id);
    return node ? [node] : [];
  }));
  const resolved = edges.flatMap((edge) => {
    const fromNode = byId.get(edge.from);
    const toNode = byId.get(edge.to);
    return fromNode && toNode ? [{ ...edge, fromNode, toNode }] : [];
  });
  return { rows, edges: resolved };
}
