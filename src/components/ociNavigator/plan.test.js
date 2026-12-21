import { expect, it } from 'vitest'
import { plan, resume, sources, timeline, version } from './plan'

const input = { origin: 'GB', status: 'former', review: 'none', evidence: 'ready' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const snapshot = { input, time, done, version, title: route.title }

it.each([
  ['GB', 'former', 'Section 8', 'San Francisco'],
  ['US', 'former', 'Surrender Certificate', 'London'],
  ['GB', 'minor', 'custody', 'California'],
  ['US', 'family', 'every generation', 'General Register Office'],
  ['GB', 'spouse', 'two years', 'California'],
  ['US', 'passport', 'regardless of age', 'joint declaration'],
  ['GB', 'partner', 'joint declaration', 'California'],
  ['US', 'details', 'Changed particulars', 'three months'],
])('scopes %s %s', (origin, status, include, exclude) => {
  const result = plan({ ...input, origin, status }, time)
  const text = result.steps.join(' ')
  expect(text).toContain(include)
  expect(text).not.toContain(exclude)
  for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
  expect(result.refs).not.toContain(origin === 'GB' ? 'US' : 'GB')
})

it.each([{ origin: 'other' }, { status: 'unknown' }, { review: 'history' }, { review: 'service' },
  { review: 'exception' }, { review: 'unknown' }, { evidence: 'conflict' }, { evidence: 'missing' }])('pauses %o', changes => {
  const result = plan({ ...input, ...changes }, time)
  expect(result.title).toBe('Official review needed')
  expect(result.steps.join(' ')).not.toContain('Application ·')
})

it('rejects empty and forged selections', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, review: 'constructor' })).toBeNull()
})

it('suppresses expired, missing and future sources', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, rules: {} }).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, US: {} }).warnings).toEqual([])
})

it('rejects damaged or expired snapshots and resets after source expiry', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, done })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('true', '1'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 90 * day - 1 }), time + 90 * day).done).toEqual([])
})

it('exports steps, source dates and official links', () => {
  const text = timeline(input, route, done)
  expect(text).toContain('1. [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
