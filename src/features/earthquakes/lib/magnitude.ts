export const MAG_STOPS = [2, 4, 5.5, 7] as const

export const MAG_COLORS: Record<(typeof MAG_STOPS)[number], string> = {
  2: '#e8c468',
  4: '#e08a1e',
  5.5: '#c2410c',
  7: '#7a1f0c',
}

export const RADIUS_STOPS: Array<[number, number]> = [
  [1, 3],
  [4, 8],
  [6, 18],
  [8, 36],
]

export function colorForMagnitude(mag: number): string {
  const stops = MAG_STOPS
  if (mag <= stops[0]) return MAG_COLORS[stops[0]]
  for (let i = 1; i < stops.length; i++) {
    if (mag <= stops[i]!) return MAG_COLORS[stops[i] as (typeof MAG_STOPS)[number]]
  }
  return MAG_COLORS[stops[stops.length - 1] as (typeof MAG_STOPS)[number]]
}
