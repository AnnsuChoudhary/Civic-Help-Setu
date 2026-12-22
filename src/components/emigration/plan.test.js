import { it, expect } from 'vitest'
import { plan, safety, resume, sources, timeline, validDate, version } from './plan'

const input = { country: 'AE', passport: 'ecr', occupation: 'general', employer: 'company', route: 'agent' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it('separates clearance, work permission and agent checks', () => {
  expect(route.steps.join(' ')).toContain('skilled ECR')
  expect(route.links).toContain('AEwork')
  expect(route.links).toContain('safety')
  const direct = plan({ ...input, country: 'SA', route: 'direct', passport: 'non' }, time)
  expect(direct.steps.join(' ')).toContain('generally does not apply')
  expect(direct.steps.join(' ')).toContain('Direct offer')
  expect(direct.links).toContain('SAwork')
  expect(direct.refs).not.toContain('AEwork')
})

it.each(['SA', 'AE'])('does not infer exemptions for special occupations in %s', country => {
  for (const [occupation, employer] of [['nurse', 'hospital'], ['domestic', 'household']]) {
    const result = plan({ ...input, country, passport: 'non', occupation, employer }, time)
    expect(result.title).toBe('Special occupation review')
    expect(result.steps.join(' ')).not.toContain('generally does not apply')
    if (occupation === 'nurse') expect(result.links).toContain('nursing')
    for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
  }
})

it.each([{ country: 'other' }, { country: 'conflict' }, { occupation: 'other' }, { employer: 'household' },
  { employer: 'unknown' }, { passport: 'unknown' }, { route: 'unknown' }, { route: 'conflict' }])('pauses uncertain routes %j', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.links).not.toContain('AEwork')
})

it('pauses expired advisory wording', () => {
  expect(safety(time + 90 * day)).toContain('overdue')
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
  expect(plan(input, time, { ...sources, AE: {} }).warnings.length).toBe(1)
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
  expect(text).toContain('United Arab Emirates')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
