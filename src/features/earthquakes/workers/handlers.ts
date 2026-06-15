import type { EarthquakeQuery, EarthquakeResult } from '../api/types'
import { fetchUsgs, RESULT_LIMIT, UsgsError } from '../api/usgs'
import { cacheKey, computeBBox, normalizeMag, slimFeatures } from '../lib/range'
import { lookup, put } from '../cache/query-cache'
import type { QueryFailure } from './protocol'


export async function handleQuery(
  query: EarthquakeQuery,
  options: { forceRefresh?: boolean; signal?: AbortSignal } = {},
): Promise<EarthquakeResult> {
  if (!options.forceRefresh) {
    const hit = await lookup(query)
    if (hit) {
      return {
        collection: hit.entry.collection,
        bbox: hit.entry.bbox,
        count: hit.entry.count,
        truncated: hit.entry.truncated,
        source: hit.kind === 'exact' ? 'cache' : 'cache-derived',
        fetchedAt: hit.entry.fetchedAt,
      }
    }
  }

  const response = await fetchUsgs(query, options.signal)
  const features = slimFeatures(response.features)
  const bbox = computeBBox(features)
  const truncated = response.features.length >= RESULT_LIMIT
  const fetchedAt = Date.now()
  const collection = { type: 'FeatureCollection' as const, features }

  await put({
    key: cacheKey(query),
    start: query.starttime,
    end: query.endtime,
    minMag: normalizeMag(query.minmagnitude),
    fetchedAt,
    lastAccess: fetchedAt,
    truncated,
    count: features.length,
    bbox,
    collection,
  }).catch(() => {
    // A cache write failure (e.g. private-mode IndexedDB) must not fail the query.
  })

  return {
    collection,
    bbox,
    count: features.length,
    truncated,
    source: 'network',
    fetchedAt,
  }
}

export function toFailure(id: number, err: unknown): QueryFailure {
  if (err instanceof UsgsError) {
    return { id, type: 'error', error: { kind: 'usgs', message: err.message } }
  }
  if (err instanceof DOMException && err.name === 'AbortError') {
    return { id, type: 'error', error: { kind: 'network', message: 'Request cancelled' } }
  }
  if (err instanceof TypeError) {
    return {
      id,
      type: 'error',
      error: { kind: 'network', message: 'Network error — check your connection and try again.' },
    }
  }
  return {
    id,
    type: 'error',
    error: { kind: 'internal', message: err instanceof Error ? err.message : 'Unexpected error' },
  }
}
