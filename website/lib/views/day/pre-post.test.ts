import { describe, expect, it } from 'vitest';
import type { DemoDataset } from '@shared/lib/demo';
import type { ViewResult } from '@shared/lib/views/types';
import { activeMinutesView } from './active-minutes';
import { batteryView } from './battery';
import { distanceView } from './distance';
import { energyView } from './energy';
import { floorsView } from './floors';
import { heartPointsView } from './heart-points';
import { nightVitalsView } from '@shared/lib/views/day/night-vitals';
import { onYourFeetView } from './on-your-feet';
import { recoveryTimeView } from './recovery-time';
import { sleepScoreView } from './sleep-score';
import { stepsView } from './steps';
import { stressView } from './stress';
import { ANCHOR, dayOf, post, pre, STRAP_OFF_INDEX } from '@shared/lib/views/day/test-data';
import { wearView } from './wear';
import { yourNormalView } from './your-normal';

type View = (dataset: DemoDataset, day: string) => ViewResult<unknown>;

const NIGHT_READERS: [string, View][] = [
  ['energy', energyView],
  ['nightVitals', nightVitalsView],
  ['sleepScore', sleepScoreView],
  ['yourNormal', yourNormalView],
];

const DAY_READERS: [string, View][] = [
  ['activeMinutes', activeMinutesView],
  ['battery', batteryView],
  ['distance', distanceView],
  ['floors', floorsView],
  ['heartPoints', heartPointsView],
  ['onYourFeet', onYourFeetView],
  ['recoveryTime', recoveryTimeView],
  ['steps', stepsView],
  ['stress', stressView],
  ['wear', wearView],
];

describe('pre-sync to post-sync', () => {
  it('changes only the views that read the anchor night', () => {
    for (const [name, view] of NIGHT_READERS) {
      expect(view(pre, ANCHOR).status, name).toBe('no_data');
      expect(view(post, ANCHOR).status, name).toBe('ok');
    }
    for (const [name, view] of DAY_READERS) {
      expect(view(pre, ANCHOR), name).toEqual(view(post, ANCHOR));
    }
  });

  it('says no data on every strap-off day instead of a zero or a neighbour', () => {
    const gap = [STRAP_OFF_INDEX, STRAP_OFF_INDEX + 1, STRAP_OFF_INDEX + 2];
    for (const index of gap) {
      const date = dayOf(post, index).date;
      for (const [name, view] of [...NIGHT_READERS, ...DAY_READERS]) {
        expect(view(post, date), `${name} on ${date}`).toEqual({ status: 'no_data' });
      }
    }
  });

  it('returns an explicit status for every day of the year', () => {
    for (const day of post.days) {
      for (const [name, view] of [...NIGHT_READERS, ...DAY_READERS]) {
        const result = view(post, day.date);
        expect(['ok', 'no_data', 'insufficient'], `${name} on ${day.date}`).toContain(result.status);
        if (day.steps === null) expect(result, `${name} on ${day.date}`).toEqual({ status: 'no_data' });
      }
    }
  });
});
