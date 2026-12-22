import { expect, it } from 'vitest'
import { calendar, plan, reminder, resume, sources, timeline, validDate, version } from './plan'

const input = { origin: 'GB', award: 'nos', host: 'oxford', status: 'offered', evidence: 'clear' }
const us = { ...input, origin: 'US', award: 'fulbright', host: 'stanford' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

it.each(['offered', 'active', 'extension', 'return', 'service'])('routes %s by scheme', status => {
  for (const sample of [input, us]) {
    const result = plan({ ...sample, status }, time)
    expect(result.steps[result.start]).toBeTruthy()
    expect(result.steps.join(' ').includes('30 days')).toBe(sample === input)
    expect(result.steps.join(' ').includes('J-1')).toBe(sample === us)
    expect(result.steps.join(' ').includes('two sureties')).toBe(sample === input)
    for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
  }
})

it.each([{ origin: 'other' }, { host: 'stanford' }, { award: 'fulbright' }, { award: 'other' },
  { status: 'unknown' }, { evidence: 'missing' }, { evidence: 'exception' }, { evidence: 'conflict' }])('pauses for %o', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.steps.join(' ')).not.toContain('30 days')
})

it('keeps unknown host advice generic and scopes immigration', () => {
  const result = plan({ ...us, host: 'other', award: 'nos' }, time)
  expect(result.refs).not.toContain('stanford')
  expect(result.steps.join(' ')).toContain('F-1')
  expect(result.steps.join(' ')).toContain('Host unknown')
})

it('rejects malformed choices and dates', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, origin: 'constructor' })).toBeNull()
  expect(validDate('2027-02-29')).toBe(false)
  expect(validDate('2028-02-29')).toBe(true)
  expect(validDate('2027-01-01\nSUMMARY:bad')).toBe(false)
})

it('checks UTC reminders at day boundaries', () => {
  expect(reminder('2026-12-20', false, time)).toBe('Past target')
  expect(reminder('2026-12-21', false, time + day - 1)).toBe('Today')
  expect(reminder('2026-12-22', false, time)).toBe('Due in 1 day')
  expect(reminder('2026-12-28', false, time)).toBe('Due in 7 days')
  expect(reminder('2026-12-29', false, time)).toBe('')
  expect(reminder('2026-12-21', true, time)).toBe('')
})

it('exports only outstanding upcoming events without award or institution names', () => {
  const file = calendar([...dates, '2026-01-01'], done, time)
  expect(file).toContain('DTSTART;VALUE=DATE:20270201\r\n')
  expect(file).toContain('TRIGGER:-P1D')
  expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(1)
  expect(file).not.toMatch(/Oxford|NOS/)
  expect(calendar([], [], time)).toBe('')
})

it('checks source freshness', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, nos: {} }).warnings.length).toBe(1)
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
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
