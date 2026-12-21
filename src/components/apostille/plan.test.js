import { describe, expect, it } from 'vitest'
import { plan, resume, sources, timeline, version } from './plan'

const input = { origin: 'GB', document: 'birth', office: 'state', evidence: 'yes' }
const time = Date.parse('2026-12-21')
const day = 86400000
const done = [true, false, false, false, false, false]
const snapshot = { input, time, done, version, title: plan(input, time).title }

describe('foreign civil certificates for India', () => {
  it.each([
    ['GB', 'marriage', 'yes', 'paper apostille'],
    ['DE', 'death', 'yes', 'consular legalisation'],
    ['other', 'birth', 'yes', 'Pause'],
    ['DE', 'marriage', 'conflict', 'Pause'],
    ['GB', 'death', 'unknown', 'Pause'],
  ])('routes %s %s with %s evidence', (origin, document, evidence, title) => {
    const result = plan({ ...input, origin, document, evidence }, time)
    expect(result.title).toContain(title)
    expect(result.steps[1]).toContain(document)
    expect(result.refs).toContain('objections')
  })

  it('rejects empty and forged choices', () => {
    expect(plan({})).toBeNull()
    expect(plan({ ...input, origin: 'constructor' })).toBeNull()
    expect(plan({ ...input, office: 'unknown' }, time).title).toContain('Pause')
  })

  it('blocks stale, future or missing verification for relevant sources only', () => {
    expect(plan(input, time + 90 * day - 1).warnings).toEqual([])
    expect(plan(input, time + 90 * day).title).toContain('Pause')
    expect(plan(input, time - 1).title).toContain('Pause')
    expect(plan(input, time, { ...sources, GB: {} }).title).toContain('Pause')
    expect(plan(input, time, { ...sources, DE: {} }).warnings).toEqual([])
  })

  it('restores only valid current progress and clears ticks on review expiry', () => {
    const raw = JSON.stringify(snapshot)
    expect(resume(raw, time)).toEqual({ input, done })
    expect(() => resume(raw, time + 7 * day)).toThrow()
    expect(() => resume('{', time)).toThrow()
    expect(() => resume(JSON.stringify({ ...snapshot, done: ['yes'] }), time)).toThrow()
    expect(resume(JSON.stringify({ ...snapshot, time: time + 89 * day }), time + 90 * day).done).toEqual([])
  })

  it('exports ordered evidence with official HTTPS links and verification dates', () => {
    const result = plan(input, time)
    const text = timeline(input, result, done)
    expect(text).toContain('1. [x]')
    expect(text).toContain('6. [ ]')
    for (const s of Object.values(sources)) {
      expect(s.url).toMatch(/^https:\/\/www\.(hcch.net|mea.gov.in|gov.uk|auswaertiges-amt.de)\//)
    }
    for (const id of result.refs) {
      expect(text).toContain(sources[id].verified + ' · ' + sources[id].url)
    }
  })
})
