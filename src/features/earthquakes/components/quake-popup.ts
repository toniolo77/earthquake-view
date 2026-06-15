import { formatMagnitude, formatTime } from '@/lib/format'
import type { QuakeProps } from '../api/types'
import { colorForMagnitude } from '../lib/magnitude'

/**
 * Build the popup body for a clicked earthquake. Returns a detached DOM node so
 * it can be handed straight to MapLibre's `Popup.setDOMContent` — and unit
 * tested without a map. Pure DOM, no React.
 */
export function buildQuakePopup(props: QuakeProps): HTMLElement {
  const root = document.createElement('div')
  root.className = 'min-w-56 max-w-72 p-3'

  const header = document.createElement('div')
  header.className = 'flex items-center gap-2'

  const badge = document.createElement('span')
  badge.className =
    'inline-flex items-center rounded-md px-2 py-0.5 font-mono text-sm font-semibold text-white tabular-nums'
  badge.style.backgroundColor = colorForMagnitude(props.mag)
  badge.textContent = `M ${formatMagnitude(props.mag)}`
  header.appendChild(badge)
  root.appendChild(header)

  const place = document.createElement('p')
  place.className = 'mt-2 text-sm font-medium leading-snug text-foreground'
  place.textContent = props.place ?? 'Unknown location'
  root.appendChild(place)

  const time = document.createElement('p')
  time.className = 'mt-1 font-mono text-xs text-muted-foreground tabular-nums'
  time.textContent = formatTime(props.time)
  root.appendChild(time)

  return root
}
