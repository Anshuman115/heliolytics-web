import { buildDemo, DEMO_SEED, type DemoDataset } from '@shared/lib/demo';

type Demo = { pre: DemoDataset; post: DemoDataset };

let demo: Demo | undefined;

/** The anchor day baked in at build time; the site never reads the clock. */
export function demoAnchor(): string {
  const anchor = process.env.NEXT_PUBLIC_DEMO_ANCHOR;
  if (!anchor) throw new Error('NEXT_PUBLIC_DEMO_ANCHOR is not set');
  return anchor;
}

/** Both datasets, built once per module from the build-time anchor and the fixed seed. */
export function getDemo(): Demo {
  demo ??= buildDemo({ seed: DEMO_SEED, anchor: demoAnchor() });
  return demo;
}
