import { expect, it } from 'vitest'
import { plan, resume, sources, timeline, version } from './plan'

const input = { origin: 'GB', status: 'acquired', exception: 'none', evidence: 'clear' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const snapshot = { input, time, done, version, title: route.title }

it.each([
  ['GB', 'acquired', 'Passport Seva', '15 working days'],
  ['US', 'acquired', '15 working days', 'Passport Seva'],
  ['US', 'declare', 'Form XXII', '15 working days'],
  ['GB', 'declare', '60 days', 'Passport Seva'],
  ['GB', 'planning', 'pending application', 'Form XXII'],
  ['US', 'completed', 'voter ID', '15 working days'],
])('scopes %s %s procedures', (origin, status, include, exclude) => {
  const result = plan({ ...input, origin, status }, time)
  expect(result.steps.join(' ')).toContain(include)
  expect(result.steps.join(' ')).not.toContain(exclude)
  expect(result.refs).not.toContain(origin === 'GB' ? 'sf' : 'london')
  for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
})

it.each([{ origin: 'other' }, { status: 'unknown' }, { exception: 'minor' }, { exception: 'risk' },
  { exception: 'passport' }, { exception: 'other' }, { evidence: 'conflict' }, { evidence: 'uncertain' }])('pauses for %o', changes => {
  const result = plan({ ...input, ...changes }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.steps.join(' ')).not.toContain('Passport Seva')
})

it('keeps child and penalty warnings scoped', () => {
  expect(plan({ ...input, exception: 'minor' }, time).steps[0]).toContain('Section 8(2)')
  expect(plan({ ...input, origin: 'US', exception: 'passport' }, time).steps[0]).toContain('penalties')
})

it('rejects empty and forged choices', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, exception: 'constructor' })).toBeNull()
})

it('checks source dates and pauses expired guidance', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, law: {} }).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, sf: {} }).warnings).toEqual([])
})

it('validates snapshots and resets progress after a review boundary', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, done })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('true', '1'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 90 * day - 1 }), time + 90 * day).done).toEqual([])
})

it('exports ordered tasks and verification dates', () => {
  const text = timeline(input, route, done)
  expect(text).toContain('1. [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
