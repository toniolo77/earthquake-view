import type { EarthquakeQuery, UsgsResponse } from './types'

export const USGS_ENDPOINT =
  'https://earthquake.usgs.gov/fdsnws/event/1/query'
export const RESULT_LIMIT = 10_000


export class UsgsError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'UsgsError'
  }
}

// Advance a `YYYY-MM-DD` calendar day by `days` and return it in the same
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y!, m! - 1, d! + days))
  return dt.toISOString().slice(0, 10)
}


export function buildQueryUrl(query: EarthquakeQuery): string {
  const params = new URLSearchParams({
    format: 'geojson',
    starttime: query.starttime,
    endtime: addDays(query.endtime, 1),
    minmagnitude: String(query.minmagnitude),
    orderby: 'time',
    limit: String(RESULT_LIMIT),
  })
  return `${USGS_ENDPOINT}?${params.toString()}`
}

export async function fetchUsgs(
  query: EarthquakeQuery,
  signal?: AbortSignal,
): Promise<UsgsResponse> {
  const url = buildQueryUrl(query)
  const res = await fetch(url, { signal })

  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).trim()
    const message =
      detail ||
      `USGS request failed with status ${res.status} ${res.statusText}`
    throw new UsgsError(message, res.status)
  }

  return (await res.json()) as UsgsResponse
}
