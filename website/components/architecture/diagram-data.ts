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

/**
 * How one edge is drawn between its two icon tiles. The beam anchors at the
 * icon centres, so the route only has to keep the line clear of the labels
 * under those icons: `bend` swings the arc sideways, `curvature` lifts or
 * drops it, and the offsets fine-tune the two ends.
 */
export interface DiagramRoute {
  curvature?: number;
  bend?: number;
  startXOffset?: number;
  startYOffset?: number;
  endXOffset?: number;
  endYOffset?: number;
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

/**
 * One route per edge and layout. Wide rows read left to right with the tunnel
 * row below; narrow rows stack, so the vertical edges there arc out to the
 * side of the labels. An edge without a route runs icon centre to icon centre.
 */
export const DIAGRAM_ROUTES: {
  readonly wide: Readonly<Record<string, DiagramRoute>>;
  readonly narrow: Readonly<Record<string, DiagramRoute>>;
} = {
  wide: {
    // Android app sits above the tunnel, Go API above the dashboard: both
    // diagonals swing out of their own captions, and the tunnel's reads swing
    // left of "signed HMAC".
    'app-tunnel': { bend: 90 },
    'tunnel-api': { bend: -60, curvature: 20 },
    'api-dashboard': { bend: 130 },
  },
  narrow: {
    // Every row is stacked, so the two downward diagonals from the app row
    // thread the gap between the app and tunnel captions.
    'strap-app': { bend: -70 },
    'app-api': { bend: 60, endXOffset: -12 },
    'tunnel-api': { bend: -60, endXOffset: 12 },
    'tunnel-dashboard': { bend: 150 },
    'api-db': { bend: -60, endXOffset: -8 },
    'api-dashboard': { bend: 60, endXOffset: 8 },
  },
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
