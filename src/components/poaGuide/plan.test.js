import { expect, it } from 'vitest'
import { plan, resume, sources, timeline, version } from './plan'

const input = { status: 'nri', origin: 'GB', state: 'KL', purpose: 'property', evidence: 'checked' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const snapshot = { time, version, input, done, title: route.title }

it.each([
  ['nri', 'overseas residence'], ['citizen', 'ordinary residence'],
  ['oci', 'foreign national'], ['foreign', 'service eligibility'],
])('distinguishes %s identity evidence', (status, text) => {
  expect(plan({ ...input, status }, time).steps.join(' ')).toContain(text)
})

it.each([['GB', 'KL'], ['AE', 'MH'], ['GB', 'MH'], ['AE', 'KL']])('scopes %s and %s', (origin, state) => {
  const result = plan({ ...input, origin, state }, time)
  const text = result.steps.join(' ')
  expect(text.includes('three months')).toBe(state === 'MH')
  expect(text.includes('§17(1)(g)')).toBe(state === 'KL')
  expect(text.includes('UK Legalisation Office')).toBe(origin === 'GB')
  expect(text.includes('Dubai')).toBe(origin === 'AE')
  for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
})

it.each([{ status: 'unknown' }, { origin: 'other' }, { state: 'other' },
  { evidence: 'unknown' }, { evidence: 'conflict' }])('pauses for %o', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.title).toContain('Pause')
  expect(result.steps.join(' ')).not.toContain('Draft with counsel')
})

it('separates revocation and rejects malformed choices', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, status: 'constructor' })).toBeNull()
  const result = plan({ ...input, purpose: 'revoke' }, time)
  expect(result.steps[0]).toContain('agent interest')
  expect(result.steps.join(' ')).not.toContain('Draft with counsel')
})

it('checks dates only for applicable sources', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).title).toContain('Pause')
  expect(plan(input, time - 1).title).toContain('Pause')
  expect(plan(input, time, { ...sources, law: {} }).title).toContain('Pause')
  expect(plan(input, time, { ...sources, AE: {} }).warnings).toEqual([])
})

it('validates snapshots and clears progress when review expires', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, done })
  expect(() => resume(raw, time + 7 * day)).toThrow()
  expect(() => resume(raw.replace('true', '1'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 89 * day }), time + 90 * day).done).toEqual([])
})

it('exports ordered evidence and dated source links', () => {
  const text = timeline(input, route, done)
  expect(text).toContain('1. [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
