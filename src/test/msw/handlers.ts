import { http, HttpResponse } from 'msw'

import { USGS_ENDPOINT } from '@/features/earthquakes/api/usgs'
import type { UsgsFeature } from '@/features/earthquakes/api/types'

/** Build a minimal but realistic USGS GeoJSON feature. */
export function usgsFeature(
  id: string,
  mag: number | null,
  time: number,
  coords: [number, number] = [0, 0],
  place: string | null = 'Test Region',
): UsgsFeature {
  return {
    type: 'Feature',
    id,
    properties: { mag, place, time },
    geometry: { type: 'Point', coordinates: [coords[0], coords[1], 10] },
  }
}

export function usgsCollection(features: UsgsFeature[]) {
  return {
    type: 'FeatureCollection',
    metadata: { count: features.length },
    features,
  }
}

/** Default handler: two valid events. Override per-test as needed. */
export const handlers = [
  http.get(USGS_ENDPOINT, () =>
    HttpResponse.json(
      usgsCollection([
        usgsFeature('eq1', 4.2, Date.parse('2024-01-10T08:00:00Z'), [-118, 34]),
        usgsFeature('eq2', 5.8, Date.parse('2024-01-20T22:30:00Z'), [140, 35]),
      ]),
    ),
  ),
]
