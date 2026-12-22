import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { port: 'AU', flag: 'GB', category: 'wages' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it('distinguishes registration from the visiting port', () => {
  expect(route.steps.join(' ')).toContain('UK-registered ship')
  expect(route.steps.join(' ')).toContain('In Australia')
  expect(route.warnings).toEqual([])
  const reverse = plan({ ...input, port: 'GB', flag: 'AU' }, time)
  expect(reverse.steps.join(' ')).toContain('Australian registration')
  expect(reverse.steps.join(' ')).toContain('UK port')
})

it.each([['contract', 'employment agreement'], ['wages', 'ITF inspector'], ['return', 'relief'],
  ['injury', 'urgent care'], ['abandonment', 'financial security']])('routes %s', (category, term) => {
  const result = plan({ ...input, category }, time)
  expect(result.steps.join(' ')).toContain(term)
  for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
})

it.each(['other', 'unknown', 'conflict'])('withholds only the uncertain flag route for %s', flag => {
  const result = plan({ ...input, flag }, time)
  expect(result.warnings.length).toBe(1)
  expect(result.refs).not.toContain('GB')
  expect(result.refs).toContain('AU')
})

it('keeps an at-sea route and stale warning', () => {
  const result = plan({ ...input, port: 'sea' }, time)
  expect(result.steps.join(' ')).toContain('next port')
  expect(result.refs).not.toContain('AU')
  expect(safety(time + 90 * day)).toContain('overdue')
})

it('rejects malformed choices and dates', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, flag: 'constructor' })).toBeNull()
  expect(validDate('2027-02-29')).toBe(false)
  expect(validDate('2028-02-29')).toBe(true)
  expect(validDate('2027-01-01\nSUMMARY:bad')).toBe(false)
})

it('checks source freshness', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, GB: {} }).warnings.length).toBe(1)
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
  expect(text).toContain('United Kingdom')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
