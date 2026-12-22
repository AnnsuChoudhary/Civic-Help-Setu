import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { origin: 'GB', category: 'wages' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it('keeps labour rules within the right jurisdiction', () => {
  expect(route.steps.join(' ')).toContain('minimum wage')
  const sg = plan({ origin: 'SG', category: 'wages' }, time)
  expect(sg.steps.join(' ')).toContain('conciliation')
  expect(sg.refs).not.toContain('acas')
  expect(plan({ origin: 'SG', category: 'contract' }, time).refs).toContain('SGcontract')
  expect(plan({ ...input, category: 'contract' }, time).steps.join(' ')).toContain('your agreement')
})

it.each(['abuse', 'confinement', 'exit'])('includes support for %s', category => {
  for (const origin of ['SG', 'GB']) {
    const result = plan({ origin, category }, time)
    expect(result.refs).toContain(origin + 'support')
    expect(result.refs).toContain(origin + 'mission')
    for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
  }
})

it.each(['unknown', 'conflict', 'other'])('avoids local procedures for %s', origin => {
  const result = plan({ ...input, origin }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.refs).toEqual(['india', 'planning'])
  expect(result.steps.join(' ')).not.toContain('minimum wage')
})

it('flags conflicting advice and suppresses expired numbers', () => {
  expect(plan({ ...input, category: 'conflict' }, time).warnings.length).toBe(1)
  expect(safety(time)[0].text).toContain('999')
  expect(safety(time + 90 * day).every(item => !/\d/.test(item.text))).toBe(true)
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
