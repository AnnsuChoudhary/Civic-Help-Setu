// @vitest-environment jsdom
import { expect, it, afterEach } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { notices, schedule, overlap, compare, calendar, indiaToday, day } from './calendar.js'
import CalendarPlanner from './CalendarPlanner.jsx'

afterEach(cleanup)
const [sure, srf, school] = notices
const single = date => ({ start: date, end: date, mode: 'required' })

it('uses India midnight independently of browser location', () => {
  expect(indiaToday(new Date('2026-03-13T18:29:59Z'))).toBe('2026-03-13')
  expect(indiaToday(new Date('2026-03-13T18:30:00Z'))).toBe('2026-03-14')
})

it('includes both boundary days and treats next day as separate', () => {
  expect(overlap(school, single(school.end))).toBeTruthy()
  expect(overlap(school, single(school.start))).toBeTruthy()
  expect(overlap(school, single('2026-06-20'))).toBeNull()
  expect(() => day('2026-02-29')).toThrow()
  expect(Number.isFinite(day('2028-02-29'))).toBe(true)
  expect(() => overlap(school, { start: school.end, end: school.start })).toThrow()
})

it('compares all pairs without upgrading estimates or preferences', () => {
  expect(compare([sure, srf, school])).toHaveLength(3)
  expect(compare([sure, school])[0].kind).toMatch(/Possible/)
  expect(compare([school, { ...single(school.start), mode: 'preference' }])[0].kind).toMatch(/Preference/)
  expect(compare([school, single(school.end)])[0].kind).toMatch(/Incompatible/)
  expect(compare([notices.at(-1), single('2027-01-11')])).toEqual([])
})

it('distinguishes personal full-time blocks from programme windows', () => {
  expect(schedule(srf, { start: srf.start })).toBeNull()
  expect(schedule(srf, srf)).toBeNull()
  const a = schedule(srf, { start: '2026-05-13', end: '2026-07-07' })
  const b = schedule(sure, { start: '2026-06-01', end: '2026-06-30' })
  expect(compare([a, b])[0].kind).toMatch(/Incompatible/)
})

it('exports only current verified dates with exclusive end and source links', () => {
  const raw = calendar([...notices, single('2028-01-01')], new Date('2026-12-23T00:00:00Z'))
  for (const line of raw.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  const text = raw.replaceAll('\r\n ', '')
  expect(text).toContain('DTEND;VALUE=DATE:20260620')
  expect(text).toContain('20260314')
  expect(text).not.toMatch(/20260310|20270110|20280101/)
  expect(text).toContain(school.joiningUrl)
  expect(text.match(/URL:https:/g)).toHaveLength(11)
  expect(calendar([notices.at(-1)])).toBeNull()
})

it('renders revision alerts, original links and coordinator questions', () => {
  render(<CalendarPlanner />)
  expect(screen.getByText('Deadline extended')).toBeTruthy()
  expect(screen.getByRole('button').disabled).toBe(true)
  for (const item of notices) expect(screen.getAllByRole('link').some(link => link.href === item.url)).toBe(true)
  fireEvent.click(screen.getByLabelText(sure.name))
  expect(screen.getByText(/Which joining date/)).toBeTruthy()
  expect(screen.getByRole('button').disabled).toBe(false)
})
