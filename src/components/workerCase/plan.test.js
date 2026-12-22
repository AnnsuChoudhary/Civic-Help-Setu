import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { country: 'SG', issue: 'wages', promised: 'fixed', actual: 'fixed', terms: 'same' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it.each([
  ['SG', 'wages', 'salary'], ['SG', 'unsafe', 'report'], ['SG', 'contract', 'contact'],
  ['SG', 'coercion', 'report'], ['GB', 'wages', 'advice'], ['GB', 'contract', 'advice'],
  ['GB', 'unsafe', 'hazard'], ['GB', 'coercion', 'GB'],
])('scopes %s %s support', (country, issue, id) => {
  const result = plan({ ...input, country, issue }, time)
  expect(result.links).toContain(id)
  expect(result.refs).not.toContain(country === 'SG' ? 'GB' : 'SG')
})

it.each(['other', 'conflict'])('withholds local advice for %s', country => {
  expect(plan({ ...input, country }, time).refs).toEqual(['india'])
  expect(safety(country, time)).not.toMatch(/999/)
})

it('flags discrepancies and conflicts separately', () => {
  expect(plan({ ...input, actual: 'hourly', terms: 'conflict' }, time).warnings).toHaveLength(2)
})

it('pauses expired advisory wording', () => {
  expect(safety('SG', time + 90 * day)).toContain('overdue')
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
  expect(plan(input, time, { ...sources, SG: {} }).warnings.length).toBe(1)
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
  expect(text).toContain('Singapore')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
