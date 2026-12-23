// @vitest-environment jsdom
import { afterEach, it, expect, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import DisclosurePortal from './DisclosurePortal.jsx'

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('retains dated evidence, missing states and a local checklist during failure', async () => {
  const fetch = vi.fn().mockRejectedValue(Error('private'))
  vi.stubGlobal('fetch', fetch)
  render(<DisclosurePortal />)
  await screen.findByText(/Correction service unavailable/)
  expect(screen.getByText('Undisclosed')).toBeTruthy()
  expect(screen.getAllByRole('link')).toHaveLength(8)
  for (const link of screen.getAllByRole('link')) {
    expect(link.textContent).toContain('2026-12-23')
    expect(link.rel).toBe('noopener noreferrer')
  }
  fireEvent.click(screen.getByText(/Questions before/))
  const box = screen.getAllByRole('checkbox')[0]
  fireEvent.click(box)
  expect(box.checked).toBe(true)
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Submit for moderation')).toBeNull()
})

it('displays conflicting evidence side by side and preserves history', async () => {
  const changes = [{ action: 'conflict', host: 'iist', field: 'housing', quote: 'Synthetic alternative',
    checked: '2026-12-23', url: 'https://iist.ac.in/example', scope: 'Programme' }]
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ changes, pending: [] }) }))
  render(<DisclosurePortal />)
  await screen.findByText('Sources disagree')
  expect(screen.getByText('Correction history')).toBeTruthy()
  expect(screen.getAllByText('Synthetic alternative').length).toBeGreaterThan(0)
})
