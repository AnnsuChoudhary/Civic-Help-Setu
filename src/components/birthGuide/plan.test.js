import { expect, it } from 'vitest'
import { plan, resume, sources, timeline, version } from './plan'

const input = { origin: 'GB', event: 'passport', age: 'infant', parent: 'yes', evidence: 'confirmed' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, index) => index === 0)
const snapshot = { input, time, version, title: route.title, done }

it.each([
  ['GB', 'passport', 'Annexure D', 'Dubai'],
  ['AE', 'passport', 'English translation', '42 days'],
  ['GB', 'birth', '42 days', 'Annexure D'],
  ['AE', 'birth', 'Form I', 'Dubai passport'],
])('scopes %s %s evidence', (origin, event, include, exclude) => {
  const result = plan({ ...input, origin, event }, time)
  expect(result.steps.join(' ')).toContain(include)
  expect(result.steps.join(' ')).not.toContain(exclude)
  for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
})

it.each([{ age: 'historic' }, { age: 'unknown' }, { evidence: 'conflict' },
  { evidence: 'uncertain' }, { parent: 'review' }, { origin: 'other' }])('pauses for %o', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.title).toContain('Pause')
  expect(result.steps.join(' ')).not.toContain('Annexure D')
})

it('distinguishes first birthday and later cases', () => {
  expect(plan({ ...input, age: 'older' }, time).steps.join(' ')).toContain('Central Government permission')
  expect(route.steps.join(' ')).toContain('within one year')
})

it('rejects empty and unexpected choices', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, age: 'constructor' })).toBeNull()
})

it('suppresses expired, missing or future guidance', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  for (const date of [time - 1, time + 90 * day]) expect(plan(input, date).title).toContain('Pause')
  expect(plan(input, time, { ...sources, law: {} }).title).toContain('Pause')
})

it('validates progress, expires after seven days and resets after a source change', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, done })
  expect(() => resume(raw, time + 7 * day)).toThrow()
  expect(() => resume(raw.replace('true', '1'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 89 * day }), time + 90 * day).done).toEqual([])
})

it('exports ordered steps and dated sources', () => {
  const text = timeline(input, route, done)
  expect(text).toContain('1. [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
