import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { origin: 'US', category: 'entry' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it('keeps safety tied to location and transit tied to the connection', () => {
  const result = plan({ ...input, category: 'transit', transit: 'GB' }, time)
  expect(result.refs).toContain('GBtransit')
  expect(result.refs).not.toContain('GBsafe')
  expect(safety('US', time).text).toContain('911')
  expect(safety('GB', time).text).toContain('999')
  expect(safety('other', time)).toBeNull()
  expect(safety('US', time + 90 * day).text).not.toContain('911')
  expect(plan({ ...input, category: 'transit' }, time)).toBeNull()
})

it.each(['US', 'GB'])('separates carriage, admission and removal in %s', origin => {
  for (const category of ['airline', 'entry', 'removal']) {
    const result = plan({ origin, category }, time)
    expect(result.refs).toContain(category === 'airline' ? 'airline' : origin + category)
    for (const id of result.links.filter(Boolean)) {
      expect(result.refs).toContain(id)
      expect(sources[id].url).toMatch(/^https:/)
    }
  }
})

it.each([{ origin: 'other' }, { category: 'conflict' }, { category: 'unknown' }])('withholds border rules for %j', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.refs).not.toContain('USentry')
})

it('rejects malformed choices and dates', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, origin: 'constructor' })).toBeNull()
  expect(validDate('2027-02-29')).toBe(false)
  expect(validDate('2028-02-29')).toBe(true)
  expect(validDate('2027-01-01\nSUMMARY:bad')).toBe(false)
})

it('checks source freshness', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, USentry: {} }).warnings.length).toBe(1)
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
  expect(text).not.toContain('Where do you change flights')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
