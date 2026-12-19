import { Cloud } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import {
  buildDiagram,
  DIAGRAM_EDGES,
  DIAGRAM_LAYOUTS,
  DIAGRAM_NODES,
  type DiagramEdge,
  type DiagramNode,
} from './diagram-data';

const LAYOUTS = ['wide', 'narrow'] as const;

describe('architecture diagram data', () => {
  for (const name of LAYOUTS) {
    it(`places every node exactly once in the ${name} layout`, () => {
      const model = buildDiagram(DIAGRAM_NODES, DIAGRAM_EDGES, DIAGRAM_LAYOUTS[name]);
      const placed = model.rows.flat().map((node) => node.id);
      expect([...placed].sort()).toEqual(DIAGRAM_NODES.map((node) => node.id).sort());
      expect(new Set(placed).size).toBe(placed.length);
      expect(model.edges).toHaveLength(DIAGRAM_EDGES.length);
    });
  }

  it('resolves every edge to its two nodes', () => {
    const model = buildDiagram();
    for (const edge of model.edges) {
      expect(edge.fromNode.id).toBe(edge.from);
      expect(edge.toNode.id).toBe(edge.to);
    }
  });

  it('renders a new node and edge from data alone', () => {
    const mcp: DiagramNode = {
      id: 'mcp',
      title: 'MCP server',
      detail: 'planned',
      role: 'An agent reads your history through the API.',
      glyph: { kind: 'lucide', icon: Cloud },
    };
    const edge: DiagramEdge = {
      id: 'api-mcp',
      from: 'api',
      to: 'mcp',
      label: 'MCP · agent token',
    };
    const nodes = [...DIAGRAM_NODES, mcp];
    const edges = [...DIAGRAM_EDGES, edge];
    const layout = { rows: [...DIAGRAM_LAYOUTS.wide.rows.map((row) => [...row]), ['mcp']] };

    const model = buildDiagram(nodes, edges, layout);

    expect(model.rows.flat().map((node) => node.id)).toContain('mcp');
    const added = model.edges.find((entry) => entry.id === edge.id);
    expect(added?.fromNode.id).toBe('api');
    expect(added?.toNode.title).toBe('MCP server');
  });
});
