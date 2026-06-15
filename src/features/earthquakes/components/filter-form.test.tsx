import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { EarthquakeQuery } from '../api/types'
import { FilterForm } from './filter-form'

const DEFAULTS: EarthquakeQuery = {
  starttime: '2024-01-01',
  endtime: '2024-01-31',
  minmagnitude: 4,
}

function setup() {
  const onSubmit = vi.fn()
  render(<FilterForm defaultValues={DEFAULTS} onSubmit={onSubmit} />)
  return { onSubmit, user: userEvent.setup() }
}

describe('FilterForm', () => {
  it('submits a parsed query with defaults', async () => {
    const { onSubmit, user } = setup()
    await user.click(screen.getByRole('button', { name: /search/i }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      starttime: '2024-01-01',
      endtime: '2024-01-31',
      minmagnitude: 4,
    })
  })

  it('blocks submission when start is after end', async () => {
    const { onSubmit, user } = setup()
    const start = screen.getByLabelText(/start date/i)
    await user.clear(start)
    await user.type(start, '2024-02-15')

    await user.click(screen.getByRole('button', { name: /search/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(
      await screen.findByText(/end date must be on or after the start date/i),
    ).toBeInTheDocument()
  })

  it('rejects a magnitude above 10', async () => {
    const { onSubmit, user } = setup()
    const mag = screen.getByLabelText(/minimum magnitude/i)
    await user.clear(mag)
    await user.type(mag, '11')

    await user.click(screen.getByRole('button', { name: /search/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(await screen.findByText(/must be ≤ 10/i)).toBeInTheDocument()
  })

  it('coerces the magnitude string to a number on submit', async () => {
    const { onSubmit, user } = setup()
    const mag = screen.getByLabelText(/minimum magnitude/i)
    await user.clear(mag)
    await user.type(mag, '5.5')

    await user.click(screen.getByRole('button', { name: /search/i }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ minmagnitude: 5.5 }),
    )
  })
})
