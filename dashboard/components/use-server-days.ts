'use client';

import { useQueries, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { DOT_COUNT } from '@shared/lib/dashboard/selection';
import { addDays } from '@shared/lib/dates';
import { BLOCK_COUNT, HISTORY_DAYS, historyBlocks, overlaps, type Block } from '@/lib/server/blocks';
import { healthDays, type Answer, type DailyRow, type Night, type ServerActivity } from '@/lib/server/health';
import { loadState, readOf, type Read } from '@/lib/server/reads';
import { FRESH_MS, useRead } from './live-provider';

const ENDPOINTS = ['daily-metrics', 'sleep', 'activities'] as const;

type Rows = { days: DailyRow[] } | { days: Night[] } | { activities: ServerActivity[] };

/** Outside the hook, so that the result changes only when an answer does. */
function combine(results: UseQueryResult<Block & Rows>[]) {
  return {
    answers: results.map((result) => result.data),
    reads: results.map(readOf),
  };
}

/** The entries of one endpoint in a list that holds every block of each endpoint in turn. */
function ofEndpoint<T>(list: readonly T[], endpoint: number): T[] {
  return list.slice(endpoint * BLOCK_COUNT, (endpoint + 1) * BLOCK_COUNT);
}

/**
 * The year ending on `latest`. Only the blocks that the 30 days up to `windowEnd`
 * touch are asked for; the load states speak for those, as they stand for the selected `day`.
 */
export function useServerDays(anchor: string, latest: string, windowEnd: string, day: string) {
  const client = useQueryClient();
  const read = useRead();
  const blocks = historyBlocks(anchor, latest);
  const newest = blocks[0]!.from;
  const first = addDays(latest, 1 - HISTORY_DAYS);
  const dotsStart = addDays(windowEnd, 1 - DOT_COUNT);
  const onScreen = blocks.map((block) => overlaps(block, dotsStart > first ? dotsStart : first, windowEnd));

  const { answers, reads } = useQueries({
    queries: ENDPOINTS.flatMap((endpoint) =>
      blocks.map(({ from, to }, index) => ({
        queryKey: [endpoint, from],
        queryFn: async ({ signal }: { signal: AbortSignal }): Promise<Block & Rows> => {
          const rows = await read<Rows>(`/api/${endpoint}?from=${from}&to=${to}`, signal);
          return { from, to, ...rows };
        },
        enabled: onScreen[index],
        staleTime: index === 0 ? FRESH_MS : Infinity,
      })),
    ),
    combine,
  });

  // New days join the newest block, which is then read again up to them.
  useEffect(() => {
    if (latest <= anchor) return;
    for (const endpoint of ENDPOINTS) void client.invalidateQueries({ queryKey: [endpoint, newest] });
  }, [client, anchor, latest, newest]);

  const days = useMemo(() => {
    const of = <T,>(endpoint: number) => ofEndpoint(answers, endpoint) as Answer<T>[];
    return healthDays(latest, of<{ days: DailyRow[] }>(0), of<{ days: Night[] }>(1), of<{ activities: ServerActivity[] }>(2));
  }, [latest, answers]);

  const [daily, sleep, activities] = ENDPOINTS.map((_, endpoint) =>
    ofEndpoint(reads, endpoint).filter((_, index) => onScreen[index]),
  ) as [Read[], Read[], Read[]];

  // A newest block that ends before the selected day has not answered for it, so the cards wait for its next read.
  const cards = (endpoint: number, shown: Read[]) => {
    const newestRead = reads[endpoint * BLOCK_COUNT]!;
    const answer = answers[endpoint * BLOCK_COUNT];
    if (!answer || answer.to >= day) return loadState(shown);
    return loadState(shown.map((read) => (read === newestRead ? { ...read, loadedAt: 0 } : read)));
  };

  return {
    days,
    load: { daily: cards(0, daily), sleep: cards(1, sleep), activities: cards(2, activities) },
    reads: [...daily, ...sleep, ...activities],
  };
}
