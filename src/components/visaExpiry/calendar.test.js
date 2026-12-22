import { it, expect } from 'vitest'
import { blank, calendar, day, events, guidance, resume, revise, timeline, valid, version } from './calendar'

const now = Date.parse('2026-12-22')
const entry = { ...blank, country: 'US', purpose: 'study', date: '2028-03-01', lead: '1' }
const records = revise([], entry, 0, false, now)
const snapshot = JSON.stringify({ version, time: now, records })

it('separates admission, employment and UK extension sources', () => {
  expect(guidance(entry, now).refs[0].text).toContain('I-94')
  expect(guidance({ ...entry, kind: 'work' }, now).refs[1].text).toContain('EAD')
  for (const purpose of ['visit', 'study', 'work']) {
    const { refs } = guidance({ ...entry, country: 'GB', purpose }, now)
    expect(refs[1].url).toMatch(/^https:\/\/www.gov.uk\//)
    expect(refs[1].text).toMatch(/extension/)
  }
})

it('suppresses conflicting, stale, unknown and unsupported advice', () => {
  expect(guidance(entry, now + 90 * day - 1).warnings).toEqual([])
  for (const time of [now - 1, now + 90 * day]) expect(guidance(entry, time).refs[0].text).toBe('')
  expect(guidance(entry, now, {}).warnings.length).toBe(1)
  expect(guidance({ ...entry, country: 'other' }, now).refs).toEqual([])
  for (const status of ['unknown', 'conflict']) {
    const changed = { ...entry, status, date: '', lead: '', notice: '' }
    expect(guidance(changed, now).warnings.length).toBe(1)
    expect(events(revise([], changed))).toEqual([])
  }
})

it.each([{ date: '2027-02-29' }, { date: '' }, { lead: '366' }, { notice: '-1' },
  { country: 'constructor' }, { purpose: [] }, { status: 'unknown' }, { note: 'private' }])('rejects invalid record %j', change => {
  expect(valid({ ...entry, ...change })).toBe(false)
})

it('orders leap day, past and today across UTC boundaries', () => {
  const result = events(records, Date.parse('2028-02-29T23:59Z'))
  expect(result.map(e => e.days)).toEqual([-29, 0, 1])
  expect(result[1].date).toBe('2028-02-29')
})

it('retains revisions but schedules only the latest date', () => {
  const updated = revise(records, { ...entry, date: '2029-01-01' }, 0)
  expect(updated[0]).toHaveLength(2)
  expect(records[0]).toHaveLength(1)
  expect(events(updated).at(-1).date).toBe('2029-01-01')
  expect(events(revise(updated, entry))).toHaveLength(6)
})

it('validates saved records and retention', () => {
  expect(resume(snapshot, now)).toEqual(records)
  expect(() => resume(snapshot, now + day)).toThrow()
  expect(() => resume(snapshot.replace('study', 'invalid'), now)).toThrow()
  expect(() => resume('{', now)).toThrow()
})

it('exports sources and generic calendar reminders', () => {
  expect(timeline(records, now)).toContain('Verified 2026-12-22 · https://travel.state.gov/')
  const file = calendar(records, now)
  expect(file).toContain('DTSTART;VALUE=DATE:20280131')
  expect(file).not.toMatch(/study|visa|20280301/i)
  expect(calendar(records, Date.parse('2028-02-01'))).toBe('')
})
