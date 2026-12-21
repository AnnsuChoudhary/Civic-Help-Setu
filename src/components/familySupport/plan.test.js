import { expect, it } from 'vitest'
import { fields, plan, resume, sources, timeline, version } from './plan'

const time = Date.parse('2026-12-22')
const day = 86400000
const input = { origin: 'GB', event: 'move', evidence: 'order' }
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const saved = JSON.stringify({ version, time, input, title: route.title, done })

it.each(['GB', 'AU'])('checks all %s routes and references', origin => {
  for (const event of Object.keys(fields.event[1])) {
    const result = plan({ ...input, origin, event }, time)
    expect(result.refs).toContain(origin)
    expect(result.refs).not.toContain(origin === 'GB' ? 'AU' : 'GB')
    expect(result.refs.includes('treaty')).toBe(event === 'move')
    expect(result.refs.includes('court')).toBe(event !== 'abuse')
    for (const id of result.links.filter(Boolean)) {
      expect(result.refs).toContain(id)
      expect(sources[id].url).toMatch(/^https:/)
    }
  }
})

it.each([{ origin: 'other' }, { evidence: 'conflict' }, { evidence: 'unknown' }])('limits uncertain routes %o', change => {
  const result = plan({ ...input, ...change }, time)
  expect(result.warnings.length).toBeGreaterThan(0)
  expect(result.steps.join(' ')).not.toContain('HCCH table')
  expect(result.steps[0]).toContain('urgent')
})

it('rejects empty and invalid values', () => {
  expect(plan({})).toBeNull()
  expect(plan({ ...input, event: 'constructor' })).toBeNull()
})

it('keeps safety advice when sources expire or dates are missing', () => {
  expect(plan(input, time + 89 * day - 1).warnings).toEqual([])
  expect(plan(input, time + 89 * day).warnings.length).toBe(1)
  expect(plan(input, time - 2 * day).warnings.length).toBe(1)
  const result = plan({ ...input, event: 'abuse' }, time, { ...sources, britain: {} })
  expect(result.warnings.length).toBe(1)
  expect(result.steps[0]).toContain('safe device')
})

it('validates and expires opt-in progress', () => {
  expect(resume(saved, time)).toEqual({ input, done })
  expect(() => resume(saved, time + day)).toThrow()
  expect(() => resume(saved.replace('true', '1'), time)).toThrow()
  expect(() => resume('{', time)).toThrow()
})

it('exports an ordered checklist and source dates', () => {
  const text = timeline(input, route, done)
  expect(text).toContain('1. [x]')
  for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
})
