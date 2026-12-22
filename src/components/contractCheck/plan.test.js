import { it, expect } from 'vitest'
import { clauses, edit, emptyRows, plan, resume, risk, safety, sources, timeline, validDate, version } from './plan'

const input = { a: { country: 'SG', service: 'employee' }, b: { country: 'GB', service: 'domestic' } }
const time = Date.parse('2026-12-22')
const day = 86400000
const rows = emptyRows()
rows[0] = { a: 'first', b: 'second', done: true, date: '2028-02-29' }
rows[1].date = '2027-03-01'
const snapshot = { input, time, rows, version }

it('keeps domestic work and employee guidance separate', () => {
  expect(plan(input.a, time).map(n => n.id)).toEqual(['scope', 'SG', 'tadm', 'passport'])
  expect(plan({ ...input.a, service: 'domestic' }, time).map(n => n.id)).toEqual(['SGdomestic', 'passport'])
  expect(plan(input.b, time).map(n => n.id)).toEqual(['GBdomestic', 'acas'])
  expect(plan({ ...input.b, service: 'employee' }, time)[0].id).toBe('GB')
})

it.each([{ country: 'other' }, { country: 'conflict' }, { service: 'unknown' }])('withholds jurisdiction advice for %j', change => {
  expect(plan({ ...input.a, ...change }, time).map(n => n.id)).toEqual([''])
})

it('validates choices and dates', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input.a, country: 'constructor' })).toBeNull()
  expect(validDate('2027-02-29')).toBe(false)
  expect(validDate('2028-02-29')).toBe(true)
  expect(validDate('2027-01-01\ninvalid')).toBe(false)
})

it('explains risks for all clauses and resets only changed evidence', () => {
  expect(clauses).toHaveLength(10)
  clauses.forEach((_, i) => expect(risk('second', i)).toBeTruthy())
  const next = edit(rows, 0, 'b', 'conflict')
  expect(next[0]).toEqual({ a: 'first', b: 'conflict', done: false, date: '' })
  expect(next[1]).toEqual(rows[1])
  expect(rows[0].done).toBe(true)
})

it('checks each source independently at the review boundary', () => {
  expect(plan(input.a, time + 90 * day - 1)[0].text).toContain('2016')
  expect(plan(input.a, time + 90 * day)[0].text).toContain('overdue')
  expect(safety(time - 1)).toContain('overdue')
  const result = plan(input.a, time, { ...sources, scope: {} })
  expect(result[0].text).toContain('overdue')
  expect(result[1].text).toContain('salary')
})

it('validates version, expiry and stored evidence', () => {
  const raw = JSON.stringify(snapshot)
  expect(resume(raw, time)).toEqual({ input, rows })
  expect(() => resume(raw, time + day)).toThrow()
  expect(() => resume(raw.replace('2028', '2027'), time)).toThrow()
  expect(() => resume(raw.replace('first', 'free text'), time)).toThrow()
  expect(() => resume(JSON.stringify({ ...snapshot, version: 'old' }), time)).toThrow()
})

it('exports both sides, chronological tasks and applicable sources', () => {
  const text = timeline(input, rows, time)
  expect(text.indexOf('2027-03-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x] Salary')
  expect(text).toContain('B · Variable pay')
  expect(text).toContain(sources.passport.url)
  expect(text).not.toContain(sources.SGdomestic.url)
})
