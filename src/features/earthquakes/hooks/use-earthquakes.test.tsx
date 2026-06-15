import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { EarthquakeQuery, EarthquakeResult } from '../api/types'
import { useEarthquakes } from './use-earthquakes'

// jsdom has no Worker; mock the RPC client the hook delegates to.
const queryEarthquakes = vi.fn<
  (q: EarthquakeQuery) => Promise<EarthquakeResult>
>()
vi.mock('../workers/worker-client', () => ({
  queryEarthquakes: (q: EarthquakeQuery) => queryEarthquakes(q),
}))

const QUERY: EarthquakeQuery = {
  starttime: '2024-01-01',
  endtime: '2024-01-31',
  minmagnitude: 4,
}

const RESULT: EarthquakeResult = {
  collection: { type: 'FeatureCollection', features: [] },
  bbox: null,
  count: 7,
  truncated: false,
  source: 'network',
  fetchedAt: Date.now(),
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('useEarthquakes', () => {
  it('stays idle while the query is null', () => {
    queryEarthquakes.mockResolvedValue(RESULT)
    const { result } = renderHook(() => useEarthquakes(null), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
    expect(queryEarthquakes).not.toHaveBeenCalled()
  })

  it('resolves the processed result from the worker', async () => {
    queryEarthquakes.mockResolvedValue(RESULT)
    const { result } = renderHook(() => useEarthquakes(QUERY), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.count).toBe(7)
    expect(queryEarthquakes).toHaveBeenCalledWith(QUERY)
  })

  it('surfaces worker errors', async () => {
    queryEarthquakes.mockRejectedValue(new Error('USGS exploded'))
    const { result } = renderHook(() => useEarthquakes(QUERY), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('USGS exploded')
  })
})
