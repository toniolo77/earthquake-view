import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { USGS_ENDPOINT } from '../api/usgs'
import { clear } from '../cache/query-cache'
import { server } from '@/test/msw/server'
import { usgsCollection, usgsFeature } from '@/test/msw/handlers'
import { handleQuery } from './handlers'

const QUERY = {
  starttime: '2024-01-01',
  endtime: '2024-01-31',
  minmagnitude: 4,
}

beforeEach(async () => {
  await clear()
})

afterEach(async () => {
  await clear()
})

describe('handleQuery', () => {
  it('fetches from the network on a cold cache and slims features', async () => {
    const result = await handleQuery(QUERY)
    expect(result.source).toBe('network')
    expect(result.count).toBe(2)
    expect(result.collection.features[0]).toMatchObject({
      type: 'Feature',
      properties: { id: 'eq1', mag: 4.2 },
    })
    // depth is stripped from coordinates
    expect(result.collection.features[0]!.geometry.coordinates).toHaveLength(2)
  })

  it('drops features without a magnitude', async () => {
    server.use(
      http.get(USGS_ENDPOINT, () =>
        HttpResponse.json(
          usgsCollection([
            usgsFeature('a', 4.5, Date.parse('2024-01-10T00:00:00Z')),
            usgsFeature('b', null, Date.parse('2024-01-11T00:00:00Z')),
          ]),
        ),
      ),
    )
    const result = await handleQuery(QUERY)
    expect(result.count).toBe(1)
  })

  it('serves an exact repeat from cache', async () => {
    await handleQuery(QUERY)
    const second = await handleQuery(QUERY)
    expect(second.source).toBe('cache')
  })

  it('derives a narrower sub-range from a cached superset', async () => {
    server.use(
      http.get(USGS_ENDPOINT, () =>
        HttpResponse.json(
          usgsCollection([
            usgsFeature('lo', 4.1, Date.parse('2024-01-05T00:00:00Z')),
            usgsFeature('hi', 6.0, Date.parse('2024-01-15T00:00:00Z')),
          ]),
        ),
      ),
    )
    await handleQuery(QUERY) // cache the wide, low-mag query
    const sub = await handleQuery({
      starttime: '2024-01-10',
      endtime: '2024-01-20',
      minmagnitude: 5,
    })
    expect(sub.source).toBe('cache-derived')
    expect(sub.count).toBe(1)
    expect(sub.collection.features[0]!.properties.id).toBe('hi')
  })

  it('bypasses the cache when forceRefresh is set', async () => {
    await handleQuery(QUERY)
    const refreshed = await handleQuery(QUERY, { forceRefresh: true })
    expect(refreshed.source).toBe('network')
  })

  it('throws a UsgsError carrying the API message on a 400', async () => {
    server.use(
      http.get(USGS_ENDPOINT, () =>
        HttpResponse.text('Bad Request: parameter minmagnitude is invalid', {
          status: 400,
        }),
      ),
    )
    await expect(handleQuery(QUERY)).rejects.toThrow(/minmagnitude is invalid/)
  })
})
