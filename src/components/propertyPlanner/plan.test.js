import { expect, it } from 'vitest'
import { fields, plan, resume, sources, timeline, validDate, version } from './plan'

const input = { status: 'nri', origin: 'GB', state: 'KL', issue: 'fraud', records: 'consistent' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const events = [{ date: '2026-02-01', category: 'complaint' }, { date: '2024-02-29', category: 'deed' }]
const snapshot = { input, time, version, done, events, title: route.title }

it.each([['nri', 'overseas residence'], ['citizen', 'directly'], ['oci', 'OCI evidence'],
  ['foreign', 'permissions']])('scopes %s status', (status, text) => {
  expect(plan({ ...input, status }, time).steps.join(' ')).toContain(text)
})

it.each([['GB', 'KL'], ['AE', 'MH'], ['GB', 'MH'], ['IN', 'KL']])('routes %s and %s', (origin, state) => {
  for (const issue of Object.keys(fields.issue[1])) {
    const result = plan({ ...input, origin, state, issue }, time)
    expect(result.refs.includes('thuna')).toBe(state === 'KL')
    expect(result.refs.includes('land')).toBe(state === 'MH')
    expect(result.steps.join(' ').includes('Dubai')).toBe(origin === 'AE')
    for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
  }
})

it.each([{ status: 'unknown' }, { state: 'other' }, { origin: 'other' },
  { records: 'conflict' }, { records: 'missing' }])('limits uncertain routes %o', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.steps.join(' ')).not.toContain('Indian civil remedies')
})

it('rejects empty, forged, invalid and future entries', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, issue: 'constructor' })).toBeNull()
  for (const date of ['2025-02-29', '2026-12-22', '', '2026-04-31']) expect(validDate(date, time)).toBe(false)
  expect(validDate('2024-02-29', time)).toBe(true)
})

it('checks source age', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, civil: {} }).warnings.length).toBe(1)
})

it('restores validated dated evidence and expires after a day', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, events, done })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('deed', 'bad'), time)).toThrow()
  expect(() => resume(raw.replace('true', '1'), time)).toThrow()
})

it('exports chronological records and source dates', () => {
  const text = timeline(input, route, done, events)
  expect(text).toContain('2024-02-29 · Title deed\n2026-02-01 · Police complaint')
  expect(text).toContain('1. [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
