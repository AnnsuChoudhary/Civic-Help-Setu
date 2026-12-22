import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { country: 'GB', citizen: 'indian', passport: 'lost', destination: 'india', transit: 'direct', urgency: 'urgent' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const note = 'Appointment arranged'
const snapshot = { input, time, version, done, dates, note }

it.each(['other', 'conflict'])('withholds mission instructions for %s', country => {
  const result = plan({ ...input, country }, time)
  expect(result.refs).not.toContain('GB')
  expect(result.refs).not.toContain('AE')
  expect(result.warnings).toHaveLength(1)
})

it.each([{ citizen: 'other' }, { citizen: 'unknown' }, { destination: 'other' }, { passport: 'valid' }, { passport: 'unknown' }])('avoids EC assumptions for %o', changes => {
  expect(plan({ ...input, ...changes }, time).links).not.toContain('GB')
})

it.each(['UK', 'SG'])('separates transit and mission for %s', transit => {
  const result = plan({ ...input, country: 'AE', transit, passport: 'expired' }, time)
  expect(result.links).toContain('AE')
  expect(result.links).toContain(transit)
  expect(result.links).not.toContain('GB')
})

it('rejects arbitrary note content', () => {
  expect(() => resume(JSON.stringify({ ...snapshot, note: '123456' }), time)).toThrow()
})

it('pauses expired advisory wording', () => {
  expect(safety(input, time + 90 * day)).toContain('overdue')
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
  expect(plan(input, time, { ...sources, GB: {} }).warnings.length).toBe(1)
})

it('checks retention and resets progress after expiry', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, dates, done, note })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('2028', '2027'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 90 * day - 1 }), time + 90 * day).dates).toEqual([])
})

it('exports chronological evidence and sources', () => {
  const text = timeline(input, route, done, dates, note)
  expect(text).toContain(note)
  expect(text).toContain('London')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
