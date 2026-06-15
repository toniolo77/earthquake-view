export interface EarthquakeQuery {
  starttime: string
  endtime: string
  minmagnitude: number
}

export interface QuakeProps {
  id: string
  mag: number
  place: string | null
  /** Unix epoch milliseconds (UTC). */
  time: number
}

export interface QuakeFeature {
  type: 'Feature'
  id: string
  geometry: { type: 'Point'; coordinates: [number, number] }
  properties: QuakeProps
}

export interface QuakeCollection {
  type: 'FeatureCollection'
  features: QuakeFeature[]
}

export type BBox = [number, number, number, number]

export type ResultSource = 'network' | 'cache' | 'cache-derived'

export interface EarthquakeResult {
  collection: QuakeCollection
  bbox: BBox | null
  count: number
  truncated: boolean
  source: ResultSource
  fetchedAt: number
}

export interface UsgsFeature {
  type: 'Feature'
  id: string
  properties: {
    mag: number | null
    place: string | null
    time: number
    [key: string]: unknown
  }
  geometry: {
    type: 'Point'
    coordinates: [number, number, number]
  } | null
}

export interface UsgsResponse {
  type: 'FeatureCollection'
  features: UsgsFeature[]
  metadata?: { count?: number; title?: string }
}
