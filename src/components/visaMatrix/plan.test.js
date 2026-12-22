import { it, expect } from 'vitest'
import { calendar, plan, reminder, resume, sources, timeline, validDate, version } from './plan'

const input = { origin: 'US', category: 'tourism', status: 'check' }
const time = Date.parse('2026-12-22')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const dates = route.steps.map((_, i) => ['2028-02-29', '2027-02-01'][i] || '')
const snapshot = { input, time, version, done, dates }

for (const origin of ['US', 'GB']) {
  it.each(['tourism', 'study', 'work', 'business', 'family', 'transit'])('checks ' + origin + ' %s references', category => {
    const result = plan({ ...input, origin, category }, time)
    expect(result.rows).toHaveLength(8)
    for (const { id, text } of result.rows) {
      if (!id) expect(text).toMatch(/^Unconfirmed/)
      else {
        expect(result.refs).toContain(id)
        expect(new URL(sources[id].url).hostname).toBe(origin === 'US' ? 'travel.state.gov' : 'www.gov.uk')
      }
    }
  })
}

it('keeps student evidence scoped to its destination', () => {
  const study = origin => plan({ ...input, origin, category: 'study' }, time).steps.join(' ')
  expect(study('GB')).toContain('CAS')
  expect(study('US')).toContain('I-20')
  expect(study('GB')).not.toContain('DS-160')
})

it.each([{ origin: 'other' }, { category: 'other' }, { status: 'conflict' }, { status: 'unknown' }])('pauses guidance for %j', changes => {
  const result = plan({ ...input, ...changes }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.rows).toEqual([])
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
  expect(reminder('2026-12-22', false, time + day - 1)).toBe('Today')
  expect(reminder('2026-12-23', false, time)).toBe('Due in 1 day')
  expect(reminder('2026-12-29', false, time)).toBe('Due in 7 days')
  expect(reminder('2026-12-30', false, time)).toBe('')
  expect(reminder('2026-12-22', true, time)).toBe('')
})

it('exports only outstanding upcoming events without visa details', () => {
  const file = calendar([...dates, '2026-01-01'], done, time)
  expect(file).toContain('DTSTART;VALUE=DATE:20270201\r\n')
  expect(file).toContain('TRIGGER:-P1D')
  expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(1)
  expect(file).not.toMatch(/tourism|visitor|DS-160/)
  expect(calendar([], [], time)).toBe('')
})

it('checks source freshness', () => {
  expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 90 * day).warnings.length).toBe(1)
  expect(plan(input, time - 1).warnings.length).toBe(1)
  expect(plan(input, time, { ...sources, visitor: {} }).warnings.length).toBe(1)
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
  expect(text).toContain('Tourism')
  expect(text.indexOf('2027-02-01')).toBeLessThan(text.indexOf('2028-02-29'))
  expect(text).toContain('2028-02-29 · [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
