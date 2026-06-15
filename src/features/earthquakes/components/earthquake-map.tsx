import type { FeatureCollection, Point } from 'geojson'
import {
  Map as MaplibreMap,
  NavigationControl,
  Popup,
  type GeoJSONSource,
  type LngLatBoundsLike,
  type MapGeoJSONFeature,
  type MapMouseEvent,
} from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

import type { BBox, QuakeCollection, QuakeProps } from '../api/types'
import { MAG_COLORS, MAG_STOPS, RADIUS_STOPS } from '../lib/magnitude'
import { buildQuakePopup } from './quake-popup'

const BASEMAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
const SOURCE_ID = 'quakes'
const LAYER_ID = 'quakes-circles'

const EMPTY: QuakeCollection = { type: 'FeatureCollection', features: [] }

interface EarthquakeMapProps {
  collection: QuakeCollection
  bbox: BBox | null
}

export function EarthquakeMap({ collection, bbox }: EarthquakeMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MaplibreMap | null>(null)
  const popupRef = useRef<Popup | null>(null)
  const [ready, setReady] = useState(false)

  // Initialise the map exactly once.
  useEffect(() => {
    if (!containerRef.current) return

    const map = new MaplibreMap({
      container: containerRef.current,
      style: BASEMAP_STYLE,
      center: [0, 20],
      zoom: 1.4,
      attributionControl: { compact: true },
    })
    mapRef.current = map

    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    map.on('load', () => {
      map.addSource(SOURCE_ID, { type: 'geojson', data: EMPTY })
      map.addLayer({
        id: LAYER_ID,
        type: 'circle',
        source: SOURCE_ID,
        paint: {
          'circle-radius': [
            'interpolate',
            ['exponential', 1.6],
            ['get', 'mag'],
            ...RADIUS_STOPS.flat(),
          ],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['get', 'mag'],
            ...MAG_STOPS.flatMap((s) => [s, MAG_COLORS[s]]),
          ],
          'circle-opacity': 0.75,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#fffdf9',
        },
      })
      setReady(true)
    })

    const popup = new Popup({
      closeButton: true,
      closeOnClick: true,
      maxWidth: '320px',
    })
    popupRef.current = popup

    const onClick = (
      e: MapMouseEvent & { features?: MapGeoJSONFeature[] },
    ) => {
      const feature = e.features?.[0]
      if (!feature) return
      const props = parseProps(feature.properties)
      const coords = (feature.geometry as Point).coordinates.slice(0, 2)
      popup
        .setLngLat(coords as [number, number])
        .setDOMContent(buildQuakePopup(props))
        .addTo(map)
    }
    const onEnter = () => void (map.getCanvas().style.cursor = 'pointer')
    const onLeave = () => void (map.getCanvas().style.cursor = '')

    map.on('click', LAYER_ID, onClick)
    map.on('mouseenter', LAYER_ID, onEnter)
    map.on('mouseleave', LAYER_ID, onLeave)

    return () => {
      map.remove()
      mapRef.current = null
      popupRef.current = null
      setReady(false)
    }
  }, [])

  // Push new data and frame it whenever results change.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return

    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined
    source?.setData(collection as FeatureCollection)
    popupRef.current?.remove()

    if (bbox) {
      map.fitBounds(bbox as LngLatBoundsLike, {
        padding: 64,
        maxZoom: 10,
        duration: 800,
      })
    }
  }, [collection, bbox, ready])

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Map of earthquake locations"
      className="absolute inset-0 size-full"
    />
  )
}

/** MapLibre serializes feature properties to strings; restore typed values. */
function parseProps(raw: Record<string, unknown>): QuakeProps {
  return {
    id: String(raw.id ?? ''),
    mag: Number(raw.mag),
    place: raw.place != null ? String(raw.place) : null,
    time: Number(raw.time),
  }
}
