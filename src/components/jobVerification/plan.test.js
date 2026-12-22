import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { country: 'AE', agent: 'match', employer: 'match', offer: 'match', fees: 'match' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it('scopes destination checks and separates direct offers', () => {
  expect(route.links).toContain('AE')
  const sg = plan({ ...input, country: 'SG', agent: 'direct', fees: 'none' }, time)
  expect(sg.links).toContain('SG')
  expect(sg.refs).not.toContain('AE')
  expect(sg.steps.join(' ')).not.toMatch(/active recruiting|service charge/)
})

it.each(['other', 'conflict'])('withholds local advice for %s', country => {
  const result = plan({ ...input, country }, time)
  expect(result.refs).toEqual(['safety', 'portal', 'faq'])
  expect(result.warnings).toHaveLength(1)
})

it('flags independent concerns without certifying the employer', () => {
  const result = plan({ ...input, agent: 'unknown', employer: 'conflict', offer: 'visit', fees: 'conflict' }, time)
  expect(result.warnings).toHaveLength(4)
  expect(result.title).toMatch(/Pause/)
  expect(route.title).toMatch(/Review/)
})

it('pauses expired advisory wording', () => {
  expect(safety(time + 90 * day)).toContain('overdue')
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
  expect(plan(input, time, { ...sources, AE: {} }).warnings.length).toBe(1)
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
  expect(text).toContain('United Arab Emirates')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})

it('keeps disputed official records unresolved', () => {
  const result = plan({ ...input, agent: 'disputed' }, time)
  expect(result.warnings[0]).toMatch(/Conflicting official records/)
  expect(result.steps[0]).toMatch(/unresolved/)
})
