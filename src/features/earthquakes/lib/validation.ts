import { z } from 'zod'

import type { EarthquakeQuery } from '../api/types'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Today's calendar day as `YYYY-MM-DD` in the viewer's local zone. */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** `YYYY-MM-DD` `daysAgo` days before `now`, local zone. */
export function daysAgoISO(daysAgo: number, now: Date = new Date()): string {
  const dt = new Date(now)
  dt.setDate(dt.getDate() - daysAgo)
  return todayISO(dt)
}

export const MIN_MAGNITUDE = 0
export const MAX_MAGNITUDE = 10

export const earthquakeQuerySchema = z
  .object({
    starttime: z
      .string()
      .regex(ISO_DATE, 'Use a valid date')
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Use a valid date'),
    endtime: z
      .string()
      .regex(ISO_DATE, 'Use a valid date')
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Use a valid date'),
    minmagnitude: z.coerce
      .number({ message: 'Enter a number' })
      .min(MIN_MAGNITUDE, `Must be ≥ ${MIN_MAGNITUDE}`)
      .max(MAX_MAGNITUDE, `Must be ≤ ${MAX_MAGNITUDE}`),
  })
  .refine((v) => v.starttime <= v.endtime, {
    path: ['endtime'],
    message: 'End date must be on or after the start date',
  })
  .refine((v) => v.endtime <= todayISO(), {
    path: ['endtime'],
    message: 'End date cannot be in the future',
  })

export type EarthquakeQueryInput = z.input<typeof earthquakeQuerySchema>

/** the last 30 days, magnitude 4.0 and up. */
export function defaultQuery(now: Date = new Date()): EarthquakeQuery {
  return {
    starttime: daysAgoISO(30, now),
    endtime: todayISO(now),
    minmagnitude: 4,
  }
}

/**  Show warning when date are bigger than a year and magnitude floor is low. */
export function isLikelyHugeQuery(query: EarthquakeQuery): boolean {
  const spanDays =
    (Date.parse(query.endtime) - Date.parse(query.starttime)) / 86_400_000
  return spanDays > 365 && query.minmagnitude < 2.5
}
