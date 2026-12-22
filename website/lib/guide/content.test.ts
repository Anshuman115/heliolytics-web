import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  COMMANDS,
  CONFIGS,
  GUIDE_SECTIONS,
  SOURCE_COMMITS,
  type SourceRef,
} from './content';
import { GUIDE_STEPS } from '../links';

const websiteRoot = fileURLToPath(new URL('../..', import.meta.url));
const websiteRepo = execFileSync('git', ['-C', websiteRoot, 'rev-parse', '--show-toplevel'], {
  encoding: 'utf8',
}).trim();
const projectsRoot = dirname(websiteRepo);

const REPOS: Record<SourceRef['repo'], string> = {
  heliolytics: process.env.HELIOLYTICS_BACKEND_DIR ?? join(projectsRoot, 'heliolytics'),
  'heliolytics-app': process.env.HELIOLYTICS_APP_DIR ?? join(projectsRoot, 'heliolytics-app'),
  'heliolytics-web': websiteRepo,
};

const missing = [REPOS.heliolytics, REPOS['heliolytics-app']].filter(
  (dir) => !existsSync(join(dir, '.git')),
);

function show(source: SourceRef): string {
  return execFileSync('git', ['-C', REPOS[source.repo], 'show', `${source.sha}:${source.path}`], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
}

function quoteLines(block: { code: string; source: SourceRef }): string[] {
  const text = show(block.source);
  return block.code
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .filter((line) => {
      if (line.startsWith('git clone ')) {
        return !text.includes(line.slice('git clone '.length));
      }
      return !text.includes(line);
    });
}

describe('guide content is quoted from its sources', () => {
  if (missing.length > 0) {
    it.skip(
      `source repository missing: ${missing.join(', ')} (set HELIOLYTICS_BACKEND_DIR and HELIOLYTICS_APP_DIR to their checkouts)`,
      () => {},
    );
    return;
  }

  it('pins the commits the sources were read at', () => {
    expect(SOURCE_COMMITS.backend).toHaveLength(40);
    expect(SOURCE_COMMITS.app).toHaveLength(40);
    expect(SOURCE_COMMITS.website).toHaveLength(40);
  });

  for (const block of Object.values(COMMANDS)) {
    it(`command ${block.id} appears in ${block.source.repo}:${block.source.path}`, () => {
      expect(quoteLines(block)).toEqual([]);
    });
  }

  for (const block of Object.values(CONFIGS)) {
    it(`config ${block.id} appears in ${block.source.repo}:${block.source.path}`, () => {
      expect(quoteLines(block)).toEqual([]);
    });
  }

  it('keeps the twelve step anchors in the navigation order', () => {
    expect(GUIDE_SECTIONS.slice(0, GUIDE_STEPS.length).map((section) => section.id)).toEqual(
      GUIDE_STEPS.map((step) => step.id),
    );
  });
});
