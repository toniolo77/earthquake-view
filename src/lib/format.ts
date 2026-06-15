const timeFmt = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})

const dayFmt = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const numberFmt = new Intl.NumberFormat(undefined)

/** USGS event time (epoch ms, UTC) rendered in the viewer's local zone. */
export function formatTime(epochMs: number): string {
  return timeFmt.format(new Date(epochMs))
}

/** A `YYYY-MM-DD` calendar day rendered as e.g. "May 12, 2026". */
export function formatDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  return dayFmt.format(new Date(y!, m! - 1, d!))
}

/** Magnitude to one decimal, e.g. `5` → "5.0". */
export function formatMagnitude(mag: number): string {
  return mag.toFixed(1)
}

/** Thousands-separated count. */
export function formatCount(n: number): string {
  return numberFmt.format(n)
}
