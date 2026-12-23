// @vitest-environment jsdom
import { afterEach, it, expect, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import DelayDashboard from './DelayDashboard'
import { services, compare, publicCounts } from './standards'

afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers() })
const input = { submitted: '2026-10-01', received: '2026-10-02', state: 'complete', confirmed: true }

it('excludes receipt, weekends and duplicate holidays once', () => {
  const holidays = ['2026-10-03', '2026-10-05', '2026-10-05']
  expect(compare('standard', { ...input, holidays }, '2026-10-06')).toMatchObject({ elapsed: 5, count: 1 })
  expect(compare('urgent', input, '2026-10-05').message).toContain('not exceeded')
  expect(compare('urgent', input, '2026-10-06').message).toContain('Above')
  expect(compare('standard', { ...input, confirmed: false }, '2026-10-06').review).toBe(true)
})

it.each(['incomplete', 'exception', ''])('withholds comparison for %s', state => {
  expect(compare('refund', { ...input, state }, '2026-11-01').count).toBeUndefined()
})

it('keeps receipt separate from submission and respects refund boundary', () => {
  expect(compare('refund', { ...input, received: '' }, '2026-10-17').review).toBe(true)
  expect(compare('refund', input, '2026-10-17')).toMatchObject({ elapsed: 16, count: 15 })
  expect(() => compare('refund', { ...input, received: '2026-09-30' })).toThrow()
  expect(() => compare('refund', input, '2026-02-30')).toThrow()
})

it('selects the revision in effect and keeps prior deadlines in history', () => {
  expect(compare('verification', input, '2026-10-30').message).toContain('2026-11-15')
  expect(compare('verification', input, '2026-10-31').message).toContain('2026-11-30')
  expect(compare('verification', input, '2026-11-30').message).toContain('today')
  expect(compare('verification', input, '2026-12-01').message).toContain('passed')
  expect(compare('admission', input, '2026-12-01').review).toBe(true)
  for (const item of Object.values(services)) for (const version of item.versions)
    expect(new URL(version.url).protocol).toBe('https:')
})

it('suppresses small groups, duplicate, unreviewed and identifying rows', () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ id: String(i).padStart(32, '0'), service: 'refund',
    decision: 'approved', privacyChecked: true }))
  expect(publicCounts([...rows.slice(0, 4), rows[0], { ...rows[4], email: 'private' },
    { ...rows[5], decision: 'pending' }, { ...rows[6], privacyChecked: false }])).toEqual({})
  expect(publicCounts(rows)).toEqual({ refund: 5 })
})

it('saves only on request, restores, reconfirms holidays and clears', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime('2026-12-23T10:00:00Z')
  const view = render(<DelayDashboard />)
  const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
  change(/Service and scope/, 'standard')
  change('Submission', input.submitted)
  change(/Acknowledgement/, input.received)
  change(/Application status/, 'complete')
  fireEvent.click(screen.getByLabelText(/checked holidays/))
  expect(localStorage.length).toBe(0)
  fireEvent.click(screen.getByText('Save locally'))
  view.unmount()
  vi.setSystemTime('2026-12-24T10:00:00Z')
  render(<DelayDashboard />)
  fireEvent.click(screen.getByText('Resume'))
  expect(screen.getByLabelText('Submission').value).toBe(input.submitted)
  expect(screen.getByLabelText(/checked holidays/).checked).toBe(false)
  fireEvent.click(screen.getByText('Clear dates and saved record'))
  expect(localStorage.length).toBe(0)
})

it('reports damaged storage without exposing contents', () => {
  localStorage.setItem('student-delay-v1', 'private')
  render(<DelayDashboard />)
  fireEvent.click(screen.getByText('Resume'))
  expect(screen.getByText(/storage is unavailable/)).toBeTruthy()
  expect(screen.queryByText('private')).toBeNull()
})

it('ships only suppressed or rounded totals for listed services', async () => {
  const { default: totals } = await import('./totals.json')
  for (const [id, count] of Object.entries(totals)) {
    expect(Object.hasOwn(services, id)).toBe(true)
    expect(Number.isSafeInteger(count) && count >= 5 && count % 5 === 0).toBe(true)
  }
})
