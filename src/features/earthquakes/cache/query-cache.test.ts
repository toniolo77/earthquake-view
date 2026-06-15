import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { getDB, STORE, type CacheEntry } from './db'
import { clear, lookup, MAX_ENTRIES, put } from './query-cache'

function entry(over: Partial<CacheEntry> = {}): CacheEntry {
  const fetchedAt = over.fetchedAt ?? Date.now()
  return {
    key: '2024-01-01|2024-01-31|4',
    start: '2024-01-01',
    end: '2024-01-31',
    minMag: 4,
    fetchedAt,
    lastAccess: fetchedAt,
    truncated: false,
    count: 0,
    bbox: null,
    collection: { type: 'FeatureCollection', features: [] },
    ...over,
  }
}

beforeEach(async () => {
  await clear()
})

afterEach(async () => {
  await clear()
})

describe('query-cache', () => {
  it('returns an exact fresh hit', async () => {
    await put(entry())
    const hit = await lookup({
      starttime: '2024-01-01',
      endtime: '2024-01-31',
      minmagnitude: 4,
    })
    expect(hit?.kind).toBe('exact')
  })

  it('misses when the entry has expired (historical TTL)', async () => {
    const old = Date.now() - 25 * 60 * 60_000 // 25h ago
    await put(entry({ fetchedAt: old, lastAccess: old }))
    const hit = await lookup({
      starttime: '2024-01-01',
      endtime: '2024-01-31',
      minmagnitude: 4,
    })
    expect(hit).toBeNull()
  })

  it('does not derive from a truncated entry', async () => {
    await put(entry({ truncated: true, minMag: 2 }))
    const hit = await lookup({
      starttime: '2024-01-10',
      endtime: '2024-01-20',
      minmagnitude: 5,
    })
    expect(hit).toBeNull()
  })

  it('caps the store and evicts the least-recently-used entry', async () => {
    const base = Date.now()
    for (let i = 0; i < MAX_ENTRIES + 3; i++) {
      await put(
        entry({
          key: `k${i}`,
          fetchedAt: base,
          lastAccess: base + i, // k0 is the oldest, k(n) the newest
        }),
      )
    }
    const db = await getDB()
    expect(await db.count(STORE)).toBe(MAX_ENTRIES)
    expect(await db.get(STORE, 'k0')).toBeUndefined()
    expect(await db.get(STORE, 'k1')).toBeUndefined()
    expect(await db.get(STORE, `k${MAX_ENTRIES + 2}`)).toBeDefined()
  })
})
