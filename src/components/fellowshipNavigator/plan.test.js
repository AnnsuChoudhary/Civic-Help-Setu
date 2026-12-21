import { expect, it } from 'vitest'
import { plan, resume, sources, timeline, validDate, version } from './plan'

const input = { origin: 'GB', award: 'newton', host: 'oxford', status: 'applicant', evidence: 'clear' }
const us = { ...input, origin: 'US', award: 'fulbright', host: 'stanford' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it.each(['applicant', 'offered', 'active', 'extension', 'return'])('selects %s for each round', status => {
  for (const example of [input, us]) {
    const result = plan({ ...example, status }, time)
    expect(result.steps[result.start]).toContain({
      applicant: 'Eligibility', offered: 'Acceptance', active: 'Progress',
      extension: 'Changes', return: 'Closeout',
    }[status])
    expect(result.steps.join(' ').includes('ATAS')).toBe(example === input)
    expect(result.steps.join(' ').includes('does not permit extensions')).toBe(example === us)
    for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
  }
})

it.each([{ origin: 'other' }, { award: 'other' }, { host: 'stanford' }, { award: 'fulbright' },
  { status: 'unknown' }, { evidence: 'missing' }, { evidence: 'conflict' }, { evidence: 'exception' }])('limits %o', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.steps).toHaveLength(2)
})

it('keeps unsupported host guidance generic', () => {
  const result = plan({ ...us, host: 'other' }, time)
  expect(result.refs).not.toContain('stanford')
  expect(result.steps.join(' ')).toContain('Host unverified')
})

it('rejects malformed intake and dates', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, award: 'constructor' })).toBeNull()
  expect(validDate('2028-02-29')).toBe(true)
  expect(validDate('2027-02-29')).toBe(false)
  expect(validDate('not a date')).toBe(false)
})

it('checks source age and relevant authorities', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, oxford: {} }).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, US: {} }).warnings).toEqual([])
})

it('validates, resets and expires saved progress', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, done, dates })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('2028', '2027'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 90 * day - 1 }), time + 90 * day).dates).toEqual([])
})

it('exports chronological tasks before undated ones with provenance', () => {
  const text = timeline(input, route, done, dates)
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  expect(text.indexOf('Undated')).toBeGreaterThan(text.indexOf('2028-02-29'))
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
