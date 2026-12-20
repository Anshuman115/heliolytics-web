import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));

const SKIP_DIRS = new Set(['node_modules', '.next', 'out', 'playwright-report', 'test-results']);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP_DIRS.has(name) || name.startsWith('.nfs')) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const SELECTED: Record<string, string[]> = {
  ui: [
    'button', 'tabs', 'toggle-group', 'toggle', 'tooltip', 'sheet', 'scroll-area', 'chart', 'card',
    'accordion', 'progress', 'switch', 'input', 'table', 'calendar',
    // Select is a registry dependency of Kibo Code Block (language picker).
    'select',
  ],
  effects: [
    'light-rays', 'dot-pattern', 'noise-texture', 'backlight', 'border-beam', 'magic-card',
    'progressive-blur', 'animated-beam', 'dot-grid',
  ],
  motion: [
    'blur-fade', 'animated-list', 'scroll-progress', 'text-effect', 'sliding-number',
    'transition-panel', 'animated-background',
  ],
  device: ['iphone'],
  // chart-frame is the dashboard's shared chart card (custom, wraps the installed shadcn Chart);
  // hypnogram is the custom sleep-stage strip (Recharts has no hypnogram); chart-card,
  // chart-preview and lazy-chart are the chart-free card and the deferred chart mount the
  // capability sections use.
  charts: ['contribution-graph', 'mini-calendar', 'chart-frame', 'hypnogram', 'chart-card', 'chart-preview', 'lazy-chart'],
  docs: ['snippet', 'code-block', 'code-block-server', 'code-highlight', 'file-tree', 'terminal', 'terminal-frame', 'toc'],
  sections: ['features-with-panel'],
};

describe('component inventory', () => {
  const files = walk(join(root, 'components'));

  it('has every selected component exactly once and nothing else in the foundation folders', () => {
    const found = files
      .map((f) => relative(join(root, 'components'), f).split('/'))
      .filter(([folder]) => folder in SELECTED)
      .map(([folder, file]) => `${folder}/${basename(file, extname(file))}`);
    const expected = Object.entries(SELECTED).flatMap(([folder, names]) => names.map((n) => `${folder}/${n}`));
    expect([...found].sort()).toEqual([...expected].sort());
  });

  it('keeps foundation components out of the other component folders', () => {
    const names = Object.values(SELECTED).flat();
    for (const file of files) {
      const [folder] = relative(join(root, 'components'), file).split('/');
      if (folder in SELECTED) continue;
      expect(names).not.toContain(basename(file, extname(file)));
    }
  });
});

describe('upstream default colours', () => {
  const FORBIDDEN = [
    ['#ffaa', '40'], ['#9c40', 'ff'], ['#9E7A', 'FF'], ['#FE8B', 'BB'], ['#6b21', 'ef'], ['#ee4f', '27'],
    ['rgba(160', ',210,255'], ['#3a34', '46'], ['github', '-dark'], ['github', '-light'],
  ].map((parts) => parts.join(''));
  const SCANNED = new Set(['.ts', '.tsx', '.css', '.mjs', '.md', '.json']);

  it('appears nowhere in the website source', () => {
    const hits: string[] = [];
    for (const file of walk(root)) {
      if (!SCANNED.has(extname(file)) || basename(file) === 'package-lock.json') continue;
      const text = readFileSync(file, 'utf8').replace(/\s+/g, '');
      for (const needle of FORBIDDEN) {
        if (text.toLowerCase().includes(needle.replace(/\s+/g, '').toLowerCase())) hits.push(`${relative(root, file)}: ${needle}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
