import type { DemoDay } from '@shared/lib/demo';
import { asleepMinutes } from '@shared/lib/views/day/helpers';

/** Minutes asleep in the main session (stages without wake), or null without a session. */
export function minutesAsleep(day: DemoDay): number | null {
  const main = day.sleep.main;
  return main ? asleepMinutes(main) : null;
}
