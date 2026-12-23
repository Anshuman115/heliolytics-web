/** The sample data: the dataset after the sync, so the newest day has its score. */
import { buildDemo, DEMO_SEED, healthDays } from '@shared/lib/demo';

const { post } = buildDemo({ seed: DEMO_SEED, anchor: process.env.NEXT_PUBLIC_DEMO_ANCHOR! });

export const DAYS = healthDays(post);
export const COVERAGE = post.coverage;
export const FIRST_DAY = DAYS[0]!.date;
export const LATEST_DAY = DAYS.at(-1)!.date;
export const LATEST_SCORED_DAY = DAYS.findLast((day) => day.readiness.status === 'scored')!.date;
