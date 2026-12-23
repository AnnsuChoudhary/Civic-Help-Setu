// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import NoticeConsistency from './NoticeConsistency'
import { notices } from './notices'
import { approved, compare, fields } from './pipeline'

afterEach(() => { cleanup(); vi.useRealTimers() })
const notice = notices[0]
const check = (field, en, hi) => compare({ en: { text: en }, hi: { text: hi } }).find(row => row.field === field).flags

it.each([
  ['Stipend', 'Rs. 5,000 per month', 'प्रति माह ६,००० रुपये', 'Number'],
  ['Dates', '31 March 2025', '३० मार्च २०२५', 'Date'],
  ['Eligibility', 'not full-time', 'पूर्णकालिक', 'Negation'],
  ['Documents', 'certificate required', 'अंकपत्र आवश्यक', 'Terminology'],
  ['Eligibility', 'at least 55% marks', 'अधिकतम 55% अंक', 'Terminology'],
  ['Contact', 'help@example.org', 'desk@example.org', 'Contact'],
  ['Documents', 'certificate', '', 'Missing excerpt'],
])('flags %s discrepancy %s', (field, en, hi, reason) => {
  expect(check(field, en, hi)).toContain(reason)
})

it('normalises dates, Devanagari numerals and grouped amounts', () => {
  expect(check('Dates', '31st March 2025', '३१ मार्च २०२५')).toEqual([])
  expect(check('Dates', '31/02/2025', '३१/०२/२०२५')).toContain('Date')
  expect(check('Stipend', 'Rs. 5,000 per month', '५००० रुपये प्रति माह')).toEqual([])
})

it('rejects self approval, machine drafts, incomplete reviews, stale versions and revocation', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime('2026-12-24')
  const record = { id: notice.id, date: '2026-12-23', author: 'fixture-a', reviewer: 'fixture-b',
    snapshot: JSON.stringify(notice), action: 'approve', humanVerified: true,
    fields: Object.fromEntries(fields.map(key => [key, key === 'Dates'
      ? { decision: 'confirmed', summary: 'Synthetic summary' } : { decision: 'withhold' }])) }
  expect(approved(notice, [record])).toHaveLength(1)
  for (const change of [{ reviewer: record.author }, { humanVerified: false }, { fields: {} },
    { action: 'withdraw' }, { snapshot: 'old' }, { action: 'pending' }]) {
    expect(approved(notice, [record, { ...record, ...change }])).toEqual([])
  }
  const changed = { ...notice, hi: { ...notice.hi, text: '30 मार्च 2025' } }
  const revised = { ...record, snapshot: JSON.stringify(changed) }
  expect(approved(changed, [revised])).toEqual([])
  revised.fields.Dates = { decision: 'corrected', summary: 'Synthetic correction', reason: 'Fixture date mismatch' }
  expect(approved(changed, [revised])[0].summary).toBe('Synthetic correction')
})

it('links both official versions and keeps reviewer controls private', () => {
  render(<NoticeConsistency />)
  expect(screen.getAllByRole('link').map(a => a.href)).toEqual([notice.en.url, notice.hi.url])
  expect(screen.queryByText('Download pending review')).toBeNull()
  fireEvent.change(screen.getByLabelText('Notice pair'), { target: { value: 'nfst' } })
  expect(screen.getByText(/At least 55%/)).toBeTruthy()
  expect(screen.getByText(/No approved explanation/)).toBeTruthy()
})

it('requires an explanation before preparing a review', () => {
  render(<NoticeConsistency reviewer />)
  fireEvent.click(screen.getByText(/Reviewer workspace/))
  fireEvent.change(screen.getAllByLabelText('Decision')[0], { target: { value: 'confirmed' } })
  fireEvent.click(screen.getByText('Download pending review'))
  expect(screen.getByText(/Supply a summary/)).toBeTruthy()
})

it('detects amounts swapped with duration even if the same numbers appear', () => {
  expect(check('Stipend', 'Rs. 5000 per month for 12 months', '5000 महीने के लिए 12 रुपये प्रति माह')).toContain('Amount')
})

it('rejects unofficial or identical source pairs', () => {
  expect(approved({ ...notice, hi: notice.en }, [])).toEqual([])
  expect(approved({ ...notice, hi: { ...notice.hi, url: 'https://example.org' } }, [])).toEqual([])
})
