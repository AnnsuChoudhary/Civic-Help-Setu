import { describe, it, expect } from 'vitest'
import { plan, resume, sources, timeline, version } from './plan'

const input = { origin: 'GB', event: 'local', office: 'passport', evidence: 'checked' }
const time = Date.parse('2026-12-21')
const day = 86400000
const route = plan(input, time)
const done = route.steps.map((_, i) => !i)
const saved = JSON.stringify({ input, time, version, title: route.title, done })

describe('marriages abroad', () => {
  it.each([
    ['GB', 'local', 'passport', 'giving notice', 'passport office'],
    ['AU', 'local', 'registrar', 'celebrant', 'state registrar'],
    ['GB', 'registered', 'bank', '§17', 'bank’s'],
    ['AU', 'use', 'passport', 'DFAT', 'passport office'],
    ['AU', 'mission', 'unknown', 'Section 4', 'Identify'],
  ])('scopes %s %s for %s', (origin, event, office, rule, recipient) => {
    const result = plan({ ...input, origin, event, office }, time)
    const text = result.steps.join(' ')
    expect(text).toContain(rule)
    expect(text).toContain(recipient)
    expect(result.refs).not.toContain(origin === 'GB' ? 'AU' : 'GB')
    if (event === 'mission') expect(result.refs).toEqual(['law', 'canberra'])
    for (const id of result.links.filter(Boolean)) expect(result.refs).toContain(id)
  })

  it.each([{ origin: 'other' }, { evidence: 'unknown' }, { evidence: 'conflict' }])('pauses for %o', changes => {
    const result = plan({ ...input, ...changes }, time)
    expect(result.title).toContain('Pause')
    expect(result.steps.join(' ')).not.toContain('paper apostille')
  })

  it('rejects incomplete or invalid values', () => {
    expect(plan({})).toBeNull()
    expect(plan({ ...input, event: '__proto__' })).toBeNull()
  })

  it('checks the review boundary and malformed dates', () => {
    expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
    for (const date of [time - 1, time + 90 * day]) expect(plan(input, date).title).toContain('Pause')
    expect(plan(input, time, { ...sources, law: {} }).title).toContain('Pause')
  })

  it('restores validated snapshots only', () => {
    expect(resume(saved, time)).toEqual({ input, done })
    expect(() => resume(saved, time + 7 * day)).toThrow()
    expect(() => resume(saved.replace('true', '1'), time)).toThrow()
    expect(() => resume('{', time)).toThrow()
  })

  it('exports steps with their provenance', () => {
    const text = timeline(input, route, done)
    expect(text).toContain('1. [x]')
    for (const id of route.refs) expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
  })
})
