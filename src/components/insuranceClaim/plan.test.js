import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { origin: 'US', category: 'baggage', policy: 'indian', stage: 'dispute' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const log = [{ date: '2027-05-01', event: 'Insurer notified', channel: 'Phone' }]
const snapshot = { log, input, time, version, done, dates }

it('separates incident and policy jurisdiction', () => {
  expect(route.refs).toEqual(['US', 'USbag', 'india', 'cio'])
  const gb = plan({ ...input, origin: 'GB', policy: 'foreign' }, time)
  expect(gb.refs).toEqual(['GB', 'GBbag'])
  expect(gb.steps.join(' ')).toContain('Property Irregularity Report')
  expect(plan({ ...input, stage: 'prepare' }, time).refs).not.toContain('cio')
  expect(safety('other', time)).toBeNull()
  expect(safety('US', time + 90 * day).text).not.toContain('911')
})

it.each([['medical', 'Hospital'], ['theft', 'police'], ['delay', 'itinerary']])('selects %s evidence', (category, term) => {
  const result = plan({ ...input, category }, time)
  expect(result.steps.join(' ')).toContain(term)
  expect(result.refs).not.toContain('USbag')
})

it.each([{ origin: 'other' }, { category: 'other' }, { policy: 'unknown' }, { stage: 'conflict' }])('flags uncertainty %j', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  if (change.stage) expect(result.links.filter(Boolean)).toEqual([])
})

it('rejects unexpected contact details in storage', () => {
  for (const change of [{ event: 'free text' }, { channel: 'private' }, { date: '2027-02-29' }, { note: 'sensitive' }]) {
    expect(() => resume(JSON.stringify({ ...snapshot, log: [{ ...log[0], ...change }] }), time)).toThrow()
  }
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
  expect(plan(input, time, { ...sources, USbag: {} }).warnings.length).toBe(1)
})

it('checks retention and resets progress after expiry', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, dates, done, log })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('2028', '2027'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 90 * day - 1 }), time + 90 * day).dates).toEqual([])
})

it('exports chronological evidence and sources', () => {
  const text = timeline(input, route, done, dates, log)
  expect(text).toContain('2027-05-01 · Insurer notified · Phone')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
