import { describe, expect, it } from 'vitest'

import { buildQuakePopup } from './quake-popup'

describe('buildQuakePopup', () => {
  it('renders magnitude, place and a human-readable time', () => {
    const el = buildQuakePopup({
      id: 'eq1',
      mag: 5.2,
      place: '10km NE of Somewhere',
      time: Date.parse('2024-01-15T22:30:00Z'),
    })
    expect(el.textContent).toContain('M 5.2')
    expect(el.textContent).toContain('10km NE of Somewhere')
    // Time is formatted (contains the year), not a raw epoch.
    expect(el.textContent).toContain('2024')
    expect(el.textContent).not.toContain('1705')
  })

  it('falls back to "Unknown location" when place is null', () => {
    const el = buildQuakePopup({ id: 'x', mag: 3, place: null, time: Date.now() })
    expect(el.textContent).toContain('Unknown location')
  })
})
