import { keepPreviousData, useQuery } from '@tanstack/react-query'

import type { EarthquakeQuery, EarthquakeResult } from '../api/types'
import { cacheKey } from '../lib/range'
import { queryEarthquakes } from '../workers/worker-client'

export function useEarthquakes(query: EarthquakeQuery | null) {
  return useQuery<EarthquakeResult>({
    queryKey: ['earthquakes', query ? cacheKey(query) : 'none'],
    queryFn: () => queryEarthquakes(query!),
    enabled: query !== null,
    placeholderData: keepPreviousData,
  })
}
