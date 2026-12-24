import { expect, it } from 'vitest'
import { fields, plan, resume, sources, timeline, version } from './plan'

const input = { domain: 'voting', status: 'nri', origin: 'GB', state: 'KL', evidence: 'checked' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => i === 0)
const snapshot = { input, time, done, title: route.title, version }

it.each(Object.keys(fields.domain[1]))('compares every status for %s', domain => {
  for (const status of ['resident', 'nri', 'oci', 'foreign']) {
    const result = plan({ ...input, domain, status }, time)
    expect(result.rows).toHaveLength(4)
    expect(result.steps[0]).toBe(result.rows.find(row => row.id === status).text)
    for (const row of result.rows) {
      expect(result.refs).toContain(row.source)
      expect(sources[row.source].url).toMatch(/^https:/)
    }
  }
})

it('separates citizen and OCI voting routes and local evidence', () => {
  expect(route.steps[0]).toContain('Form 6A')
  const result = plan({ ...input, status: 'oci', state: 'MH', origin: 'AE' }, time)
  expect(result.steps[0]).toContain('requires citizenship')
  expect(result.steps.join(' ')).toContain('Aaple Sarkar')
  expect(result.refs).toContain('AE')
  expect(result.refs).not.toContain('GB')
  expect(result.refs).not.toContain('KL')
})

it.each([{ origin: 'other' }, { state: 'other' }, { status: 'unknown' },
  { evidence: 'unclear' }, { evidence: 'conflict' }])('pauses personal guidance for %o', changes => {
  const result = plan({ ...input, ...changes }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.steps.join(' ')).not.toContain('Form 6A')
})

it('rejects empty and forged fields', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, domain: 'constructor' })).toBeNull()
})

it('checks relevant source dates and suppresses expired comparisons', () => {
  expect(plan(input, time + 90 * day - 1).rows).toHaveLength(4)
  expect(plan(input, time + 90 * day).rows).toEqual([])
  expect(plan(input, time - 1).rows).toEqual([])
  expect(plan(input, time, { ...sources, vote: {} }).rows).toEqual([])
  expect(plan(input, time, { ...sources, MH: {} }).rows).toHaveLength(4)
})

it('validates, expires and resets saved progress when sources expire', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, done })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('true', '1'), time)).toThrow()
  expect(resume(JSON.stringify({ ...snapshot, time: time + 90 * day - 1 }), time + 90 * day).done).toEqual([])
})

it('exports all rows, steps and dated sources', () => {
  const text = timeline(input, route, done)
  expect(text).toContain('1. [x]')
  for (const row of route.rows) expect(text).toContain(row.text)
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
