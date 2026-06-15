import { describe, expect, it } from 'vitest'

import { addDays, buildQueryUrl, RESULT_LIMIT } from './usgs'

describe('addDays', () => {
  it('advances a calendar day', () => {
    expect(addDays('2024-01-31', 1)).toBe('2024-02-01')
  })

  it('handles leap years', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
  })

  it('handles year boundaries', () => {
    expect(addDays('2023-12-31', 1)).toBe('2024-01-01')
  })
})

describe('buildQueryUrl', () => {
  const query = {
    starttime: '2024-01-01',
    endtime: '2024-01-31',
    minmagnitude: 4,
  }

  it('targets the USGS geojson endpoint', () => {
    const url = new URL(buildQueryUrl(query))
    expect(url.origin + url.pathname).toBe(
      'https://earthquake.usgs.gov/fdsnws/event/1/query',
    )
    expect(url.searchParams.get('format')).toBe('geojson')
  })

  it('passes the start date through unchanged', () => {
    const url = new URL(buildQueryUrl(query))
    expect(url.searchParams.get('starttime')).toBe('2024-01-01')
  })

  it('makes endtime inclusive by sending the following day', () => {
    const url = new URL(buildQueryUrl(query))
    expect(url.searchParams.get('endtime')).toBe('2024-02-01')
  })

  it('caps results and orders by time to stay under the USGS limit', () => {
    const url = new URL(buildQueryUrl(query))
    expect(url.searchParams.get('limit')).toBe(String(RESULT_LIMIT))
    expect(url.searchParams.get('orderby')).toBe('time')
  })

  it('serializes the minimum magnitude', () => {
    const url = new URL(buildQueryUrl({ ...query, minmagnitude: 2.5 }))
    expect(url.searchParams.get('minmagnitude')).toBe('2.5')
  })
})
