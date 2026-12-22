import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { country: 'AU', issue: 'danger', campus: 'mel' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it.each([
  ['AU', 'danger', 'mel'], ['AU', 'fees', 'melFunding'], ['AU', 'harassment', 'nso'],
  ['GB', 'medical', 'international'], ['GB', 'fees', 'uclFunding'], ['GB', 'academic', 'oia'],
  ['GB', 'housing', 'ucl'], ['GB', 'registration', 'oia'],
])('scopes %s %s support', (country, issue, id) => {
  const result = plan({ country, issue, campus: country === 'GB' ? 'ucl' : 'mel' }, time)
  expect(result.links).toContain(id)
  expect(result.refs).not.toContain(country === 'AU' ? 'GB' : 'AU')
})

it.each(['other', 'conflict'])('withholds local advice for %s', country => {
  expect(plan({ ...input, country }, time).refs).toEqual(['india'])
  expect(safety(country, time)).not.toMatch(/999|000/)
})

it.each(['ucl', 'conflict', 'other'])('withholds campus routing for %s', campus => {
  const result = plan({ ...input, campus }, time)
  expect(result.warnings).toHaveLength(1)
  expect(result.refs).toEqual(['AU', 'india'])
})

it('pauses expired advisory wording', () => {
  expect(safety('AU', time + 90 * day)).toContain('overdue')
})

it('rejects malformed choices and dates', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, country: 'constructor' })).toBeNull()
  expect(validDate('2027-02-29')).toBe(false)
  expect(validDate('2028-02-29')).toBe(true)
  expect(validDate('2027-01-01\nSUMMARY:bad')).toBe(false)
})

it('checks source freshness', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, AU: {} }).warnings.length).toBe(1)
})

it('checks retention and resets progress after expiry', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, dates, done })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('2028', '2027'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 90 * day - 1 }), time + 90 * day).dates).toEqual([])
})

it('exports chronological evidence and sources', () => {
  const text = timeline(input, route, done, dates)
  expect(text).toContain('Australia')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
