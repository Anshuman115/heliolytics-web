'use client';

import { useQuery } from '@tanstack/react-query';
import { addDays } from '@shared/lib/dates';
import { samplesOf, type CompactDay } from '@/lib/server/health';
import { readOf } from '@/lib/server/reads';
import { FRESH_MS, useRead } from './live-provider';

/** The samples behind the Vitals day charts, asked for only while they are `shown`. */
export function useServerVitals(day: string, shown: boolean) {
  const read = useRead();
  const samples = async (metric: string, from: string, signal: AbortSignal) => {
    const answer = await read<{ days: CompactDay[] }>(`/api/metrics/${metric}?from=${from}&to=${day}`, signal);
    return samplesOf(answer.days);
  };
  const heartRate = useQuery({
    queryKey: ['hr', day],
    queryFn: ({ signal }) => samples('hr', day, signal),
    enabled: shown,
    staleTime: FRESH_MS,
  });
  // The night before the day starts on the evening before it.
  const temperature = useQuery({
    queryKey: ['temperature', day],
    queryFn: ({ signal }) => samples('temperature', addDays(day, -1), signal),
    enabled: shown,
    staleTime: FRESH_MS,
  });

  return {
    heartRate: { samples: heartRate.data, read: readOf(heartRate) },
    temperature: { samples: temperature.data, read: readOf(temperature) },
  };
}
