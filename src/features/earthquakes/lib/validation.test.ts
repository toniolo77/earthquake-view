import { describe, expect, it } from 'vitest'

import {
  daysAgoISO,
  defaultQuery,
  earthquakeQuerySchema,
  isLikelyHugeQuery,
  todayISO,
} from './validation'

const NOW = new Date('2026-06-11T12:00:00')

function parse(input: Record<string, unknown>) {
  return earthquakeQuerySchema.safeParse(input)
}

describe('todayISO / daysAgoISO', () => {
  it('formats today', () => {
    expect(todayISO(NOW)).toBe('2026-06-11')
  })

  it('subtracts days', () => {
    expect(daysAgoISO(30, NOW)).toBe('2026-05-12')
  })
})

describe('defaultQuery', () => {
  it('defaults to the last 30 days at magnitude 4', () => {
    expect(defaultQuery(NOW)).toEqual({
      starttime: '2026-05-12',
      endtime: '2026-06-11',
      minmagnitude: 4,
    })
  })
})

describe('earthquakeQuerySchema', () => {
  it('accepts a valid query and coerces magnitude from a string', () => {
    const result = parse({
      starttime: '2024-01-01',
      endtime: '2024-01-31',
      minmagnitude: '4.5',
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.minmagnitude).toBe(4.5)
  })

  it('rejects start after end', () => {
    const result = parse({
      starttime: '2024-02-01',
      endtime: '2024-01-01',
      minmagnitude: 4,
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain('endtime')
    }
  })

  it('rejects a future end date', () => {
    const result = parse({
      starttime: '2024-01-01',
      endtime: '2999-01-01',
      minmagnitude: 4,
    })
    expect(result.success).toBe(false)
  })

  it('rejects magnitude above 10', () => {
    const result = parse({
      starttime: '2024-01-01',
      endtime: '2024-01-31',
      minmagnitude: 11,
    })
    expect(result.success).toBe(false)
  })

  it('rejects magnitude below 0', () => {
    const result = parse({
      starttime: '2024-01-01',
      endtime: '2024-01-31',
      minmagnitude: -1,
    })
    expect(result.success).toBe(false)
  })

  it('rejects a malformed date', () => {
    const result = parse({
      starttime: '01/01/2024',
      endtime: '2024-01-31',
      minmagnitude: 4,
    })
    expect(result.success).toBe(false)
  })
})

describe('isLikelyHugeQuery', () => {
  it('flags wide low-magnitude ranges', () => {
    expect(
      isLikelyHugeQuery({
        starttime: '2020-01-01',
        endtime: '2024-01-01',
        minmagnitude: 1,
      }),
    ).toBe(true)
  })

  it('does not flag a tight range', () => {
    expect(
      isLikelyHugeQuery({
        starttime: '2024-01-01',
        endtime: '2024-01-31',
        minmagnitude: 4,
      }),
    ).toBe(false)
  })
})
