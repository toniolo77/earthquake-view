import type { EarthquakeQuery } from '../api/types'
import {
  cacheKey,
  covers,
  filterFeatures,
  isFresh,
  normalizeMag,
} from '../lib/range'
import { getDB, STORE, type CacheEntry } from './db'

/** Max number of cached queries kept before LRU eviction kicks in. */
export const MAX_ENTRIES = 30

export interface CacheHit {
  entry: CacheEntry
  /** `exact`: same key. `derived`: filtered from a wider cached entry. */
  kind: 'exact' | 'derived'
}

/**
 * Look up a query in the cache.
 *
 * 1. Exact key, still fresh → return it directly.
 * 2. Otherwise scan for a fresh entry whose range fully covers the request and
 *    derive the answer by filtering its features locally (no network).
 */
export async function lookup(
  query: EarthquakeQuery,
  now: number = Date.now(),
): Promise<CacheHit | null> {
  const db = await getDB()
  const key = cacheKey(query)

  const exact = await db.get(STORE, key)
  if (exact && isFresh(toRange(exact), now)) {
    await touch(exact.key, now)
    return { entry: exact, kind: 'exact' }
  }

  const all = await db.getAll(STORE)
  for (const entry of all) {
    if (entry.key === key) continue
    if (!isFresh(toRange(entry), now)) continue
    if (!covers(toRange(entry), query)) continue

    const features = filterFeatures(entry.collection, query)
    await touch(entry.key, now)
    return {
      kind: 'derived',
      entry: {
        ...entry,
        key,
        start: query.starttime,
        end: query.endtime,
        minMag: normalizeMag(query.minmagnitude),
        count: features.length,
        collection: { type: 'FeatureCollection', features },
      },
    }
  }

  return null
}

/** Write a freshly fetched result, then evict least-recently-used overflow. */
export async function put(entry: CacheEntry): Promise<void> {
  const db = await getDB()
  await db.put(STORE, entry)
  await evict()
}

export async function clear(): Promise<void> {
  const db = await getDB()
  await db.clear(STORE)
}

async function touch(key: string, now: number): Promise<void> {
  const db = await getDB()
  const entry = await db.get(STORE, key)
  if (entry) {
    entry.lastAccess = now
    await db.put(STORE, entry)
  }
}

/** Evict the oldest entries (by `lastAccess`) until under the size cap. */
async function evict(): Promise<void> {
  const db = await getDB()
  const count = await db.count(STORE)
  if (count <= MAX_ENTRIES) return

  const ordered = await db.getAllFromIndex(STORE, 'by-lastAccess')
  const surplus = count - MAX_ENTRIES
  const tx = db.transaction(STORE, 'readwrite')
  await Promise.all(
    ordered.slice(0, surplus).map((e) => tx.store.delete(e.key)),
  )
  await tx.done
}

function toRange(entry: CacheEntry) {
  return {
    start: entry.start,
    end: entry.end,
    minMag: entry.minMag,
    fetchedAt: entry.fetchedAt,
    truncated: entry.truncated,
  }
}
