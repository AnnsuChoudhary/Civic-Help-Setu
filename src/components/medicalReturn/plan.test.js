import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { origin: 'US', category: 'hospital', access: 'confirmed' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it('separates country and operating carrier', () => {
  expect(plan({ ...input, category: 'flight' }, time)).toBeNull()
  const flight = { ...input, category: 'flight', carrier: 'airIndia' }
  const result = plan(flight, time)
  expect(result.refs).toContain('airIndia')
  expect(result.refs).not.toContain('aviation')
  const uk = plan({ ...flight, origin: 'GB', carrier: 'other' }, time)
  expect(uk.refs).toContain('aviation')
  expect(uk.refs).not.toContain('airIndia')
  expect(uk.steps.join(' ')).not.toContain('MEDIF')
  expect(safety('other', time)).toBeNull()
  expect(safety('US', time + 90 * day).text).not.toContain('911')
})

it.each(['unknown', 'conflict'])('pauses handover and transport for %s instructions', access => {
  const result = plan({ ...input, category: 'transfer', access }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.steps.join(' ')).not.toMatch(/Specialist transport|Receiving care|Records ·/)
})

it('keeps discharge distinct from medical transfer', () => {
  const local = plan({ ...input, category: 'discharge' }, time)
  expect(local.steps.join(' ')).toContain('Receiving care')
  expect(local.steps.join(' ')).not.toContain('Clinical assessment')
  const transfer = plan({ ...input, category: 'transfer' }, time)
  expect(transfer.steps.join(' ')).toContain('Specialist transport')
  for (const id of transfer.links.filter(Boolean)) expect(transfer.refs).toContain(id)
})

it('does not import location rules into unsupported countries', () => {
  const result = plan({ ...input, origin: 'other' }, time)
  expect(result.refs).toEqual(['india'])
  expect(result.warnings.length).toBe(1)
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
  expect(plan(input, time, { ...sources, US: {} }).warnings.length).toBe(1)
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
  expect(text).not.toContain('Operating carrier')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
