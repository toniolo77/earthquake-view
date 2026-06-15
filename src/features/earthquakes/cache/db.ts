import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

import type { BBox, QuakeCollection } from '../api/types'

export interface CacheEntry {
  key: string
  start: string
  end: string
  minMag: number
  /** When the data was fetched from USGS, epoch ms. */
  fetchedAt: number
  /** Last time this entry was read, epoch ms — drives LRU eviction. */
  lastAccess: number
  /** True when USGS capped the underlying result set. */
  truncated: boolean
  count: number
  bbox: BBox | null
  collection: QuakeCollection
}

interface QuakesDB extends DBSchema {
  queries: {
    key: string
    value: CacheEntry
    indexes: { 'by-lastAccess': number }
  }
}

const DB_NAME = 'usgs-quakes'
const DB_VERSION = 1
export const STORE = 'queries'

let dbPromise: Promise<IDBPDatabase<QuakesDB>> | null = null

export function getDB(): Promise<IDBPDatabase<QuakesDB>> {
  dbPromise ??= openDB<QuakesDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const store = db.createObjectStore(STORE, { keyPath: 'key' })
      store.createIndex('by-lastAccess', 'lastAccess')
    },
  })
  return dbPromise
}

export function resetDBForTests(): void {
  dbPromise = null
}
