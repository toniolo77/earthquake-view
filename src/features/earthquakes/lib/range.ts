import type {
  BBox,
  EarthquakeQuery,
  QuakeCollection,
  QuakeFeature,
  UsgsFeature,
} from '../api/types'

export interface CachedRange {
  start: string
  end: string
  minMag: number
  fetchedAt: number
  truncated: boolean
}

export const LIVE_TTL_MS = 5 * 60_000 //  5 minutes
export const HISTORICAL_TTL_MS = 24 * 60 * 60_000 //  24 hours

/** Normalize a magnitude to one decimal so cache keys are stable. */
export function normalizeMag(mag: number): number {
  return Math.round(mag * 10) / 10
}

export function cacheKey(query: EarthquakeQuery): string {
  return `${query.starttime}|${query.endtime}|${normalizeMag(query.minmagnitude)}`
}

export function isFresh(entry: CachedRange, now: number = Date.now()): boolean {
  const endMs = Date.parse(`${entry.end}T23:59:59Z`)
  const wasLive = endMs >= entry.fetchedAt
  const ttl = wasLive ? LIVE_TTL_MS : HISTORICAL_TTL_MS
  return now - entry.fetchedAt < ttl
}

export function covers(entry: CachedRange, query: EarthquakeQuery): boolean {
  if (entry.truncated) return false
  return (
    entry.start <= query.starttime &&
    entry.end >= query.endtime &&
    entry.minMag <= normalizeMag(query.minmagnitude)
  )
}

/** Inclusive epoch-ms bounds for a calendar-day query range. */
export function queryTimeBounds(query: EarthquakeQuery): [number, number] {
  const start = Date.parse(`${query.starttime}T00:00:00Z`)
  const end = Date.parse(`${query.endtime}T23:59:59.999Z`)
  return [start, end]
}

export function filterFeatures(
  collection: QuakeCollection,
  query: EarthquakeQuery,
): QuakeFeature[] {
  const [from, to] = queryTimeBounds(query)
  const minMag = normalizeMag(query.minmagnitude)
  return collection.features.filter((f) => {
    const { time, mag } = f.properties
    return time >= from && time <= to && mag >= minMag
  })
}

export function computeBBox(features: QuakeFeature[]): BBox | null {
  if (features.length === 0) return null
  let west = Infinity
  let south = Infinity
  let east = -Infinity
  let north = -Infinity
  for (const f of features) {
    const [lng, lat] = f.geometry.coordinates
    if (lng < west) west = lng
    if (lng > east) east = lng
    if (lat < south) south = lat
    if (lat > north) north = lat
  }
  return [west, south, east, north]
}

export function slimFeatures(raw: UsgsFeature[]): QuakeFeature[] {
  const out: QuakeFeature[] = []
  for (const f of raw) {
    const mag = f.properties.mag
    if (mag === null || mag === undefined) continue
    if (!f.geometry || f.geometry.type !== 'Point') continue
    const [lng, lat] = f.geometry.coordinates
    if (typeof lng !== 'number' || typeof lat !== 'number') continue
    out.push({
      type: 'Feature',
      id: f.id,
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: {
        id: f.id,
        mag,
        place: f.properties.place ?? null,
        time: f.properties.time,
      },
    })
  }
  return out
}
