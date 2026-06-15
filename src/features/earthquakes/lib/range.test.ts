import { describe, expect, it } from 'vitest'

import type { QuakeCollection, UsgsFeature } from '../api/types'
import {
  cacheKey,
  computeBBox,
  covers,
  filterFeatures,
  HISTORICAL_TTL_MS,
  isFresh,
  LIVE_TTL_MS,
  normalizeMag,
  slimFeatures,
  type CachedRange,
} from './range'

describe('normalizeMag / cacheKey', () => {
  it('rounds magnitude to one decimal', () => {
    expect(normalizeMag(4.55)).toBe(4.6)
  })

  it('builds a stable key', () => {
    expect(
      cacheKey({ starttime: '2024-01-01', endtime: '2024-01-31', minmagnitude: 4.5 }),
    ).toBe('2024-01-01|2024-01-31|4.5')
  })
})

describe('covers', () => {
  const entry: CachedRange = {
    start: '2024-01-01',
    end: '2024-01-31',
    minMag: 3,
    fetchedAt: Date.now(),
    truncated: false,
  }

  it('accepts an exact match', () => {
    expect(
      covers(entry, { starttime: '2024-01-01', endtime: '2024-01-31', minmagnitude: 3 }),
    ).toBe(true)
  })

  it('accepts a contained narrower range', () => {
    expect(
      covers(entry, { starttime: '2024-01-10', endtime: '2024-01-20', minmagnitude: 5 }),
    ).toBe(true)
  })

  it('rejects a wider date range', () => {
    expect(
      covers(entry, { starttime: '2023-12-01', endtime: '2024-01-31', minmagnitude: 5 }),
    ).toBe(false)
  })

  it('rejects a lower magnitude floor than cached', () => {
    expect(
      covers(entry, { starttime: '2024-01-10', endtime: '2024-01-20', minmagnitude: 2 }),
    ).toBe(false)
  })

  it('never reuses a truncated entry', () => {
    expect(
      covers(
        { ...entry, truncated: true },
        { starttime: '2024-01-10', endtime: '2024-01-20', minmagnitude: 5 },
      ),
    ).toBe(false)
  })
})

describe('isFresh', () => {
  it('keeps a historical window for 24h', () => {
    const fetchedAt = Date.parse('2026-01-10T00:00:00Z')
    const entry: CachedRange = {
      start: '2024-01-01',
      end: '2024-01-31',
      minMag: 4,
      fetchedAt,
      truncated: false,
    }
    expect(isFresh(entry, fetchedAt + HISTORICAL_TTL_MS - 1)).toBe(true)
    expect(isFresh(entry, fetchedAt + HISTORICAL_TTL_MS + 1)).toBe(false)
  })

  it('expires a live window after 5 minutes', () => {
    const fetchedAt = Date.parse('2026-06-11T12:00:00Z')
    const entry: CachedRange = {
      start: '2026-06-01',
      end: '2026-06-11', // end day reaches "now" → live
      minMag: 4,
      fetchedAt,
      truncated: false,
    }
    expect(isFresh(entry, fetchedAt + LIVE_TTL_MS - 1)).toBe(true)
    expect(isFresh(entry, fetchedAt + LIVE_TTL_MS + 1)).toBe(false)
  })
})

describe('filterFeatures', () => {
  const collection: QuakeCollection = {
    type: 'FeatureCollection',
    features: [
      feature('a', 2, Date.parse('2024-01-05T00:00:00Z'), 0, 0),
      feature('b', 5, Date.parse('2024-01-15T00:00:00Z'), 10, 10),
      feature('c', 6, Date.parse('2024-02-10T00:00:00Z'), 20, 20),
    ],
  }

  it('filters by time window and magnitude', () => {
    const out = filterFeatures(collection, {
      starttime: '2024-01-01',
      endtime: '2024-01-31',
      minmagnitude: 4,
    })
    expect(out.map((f) => f.id)).toEqual(['b'])
  })
})

describe('computeBBox', () => {
  it('returns null for an empty set', () => {
    expect(computeBBox([])).toBeNull()
  })

  it('computes [west, south, east, north]', () => {
    const out = computeBBox([
      feature('a', 4, 0, -10, -5),
      feature('b', 4, 0, 20, 15),
    ])
    expect(out).toEqual([-10, -5, 20, 15])
  })
})

describe('slimFeatures', () => {
  it('drops features without a magnitude or point geometry', () => {
    const raw: UsgsFeature[] = [
      {
        type: 'Feature',
        id: 'ok',
        properties: { mag: 4.2, place: 'Somewhere', time: 1 },
        geometry: { type: 'Point', coordinates: [1, 2, 3] },
      },
      {
        type: 'Feature',
        id: 'no-mag',
        properties: { mag: null, place: 'X', time: 1 },
        geometry: { type: 'Point', coordinates: [1, 2, 3] },
      },
      {
        type: 'Feature',
        id: 'no-geom',
        properties: { mag: 5, place: 'Y', time: 1 },
        geometry: null,
      },
    ]
    const out = slimFeatures(raw)
    expect(out).toHaveLength(1)
    expect(out[0]!.id).toBe('ok')
    expect(out[0]!.geometry.coordinates).toEqual([1, 2])
  })
})

function feature(
  id: string,
  mag: number,
  time: number,
  lng: number,
  lat: number,
) {
  return {
    type: 'Feature' as const,
    id,
    geometry: { type: 'Point' as const, coordinates: [lng, lat] as [number, number] },
    properties: { id, mag, place: null, time },
  }
}
