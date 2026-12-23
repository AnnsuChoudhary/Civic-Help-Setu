import { describe, it, expect, vi } from 'vitest'
import { createReviewHandler } from './scheme-rule-review.js'
import { graph, rules, sample } from '../../../src/components/admin/schemeRules/graph.js'

const now = Date.parse('2026-12-23')
const first = sample[0]
function setup(rows = rules, role = 'admin') {
  let value
  const ref = { get: async () => ({ data: () => value }) }
  const db = { collection: () => ({ doc: () => ref }),
    runTransaction: fn => fn({ get: ref.get, set: (_, result) => { value = result } }) }
  const database = vi.fn(async () => db)
  const handler = createReviewHandler({ rows, database, clock: () => now, secret: 'x'.repeat(32),
    verify: async () => role && ({ id: 'sensitive-user-id', role }) })
  async function call(body) {
    const res = { setHeader: vi.fn(), status(code) { this.code = code; return this }, json(data) { this.data = data } }
    await handler({ method: body ? 'POST' : 'GET', body }, res)
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
    return res
  }
  return { call, database }
}

describe('rule graph', () => {
  it('isolates jurisdictions and effective transitions', () => {
    const before = graph(sample, Date.parse('2025-12-31'))
    expect(before[0].active.map(row => row.id)).toEqual(['demo-1'])
    expect(graph(sample, Date.parse('2026-01-01'))[0].replaced).toEqual(['demo-1'])
    expect(graph(sample, now).map(g => g.conflict)).toEqual([true, false])
    expect(graph([], now)).toEqual([])
  })
  it('blocks stale data at the boundary', () => {
    expect(graph(rules, now + 90 * 86400000 - 1)[0].blocked).toBe(false)
    expect(graph(rules, now + 90 * 86400000)[0].blocked).toBe(true)
    expect(graph(rules, now - 1)[0].blocked).toBe(true)
  })
  it('rejects duplicates, impossible dates and broken replacements', () => {
    for (const row of [first, { ...first, id: 'bad', effective: '2026-02-30' },
      { ...sample[1], jurisdiction: 'East' }, { ...sample[1], version: 1 }]) {
      expect(() => graph([first, row], now)).toThrow()
    }
  })
})

describe('review API', () => {
  it.each([[null, 401], ['citizen', 403]])('denies %s before database access', async (role, code) => {
    const { call, database } = setup(rules, role)
    expect((await call()).code).toBe(code)
    expect((await call({})).code).toBe(code)
    expect(database).not.toHaveBeenCalled()
  })

  it('checks revision, preserves prior decisions and reopens after source changes', async () => {
    const rows = sample.map(row => ({ ...row }))
    const { call } = setup(rows)
    const { key } = (await call()).data.groups[0]
    const body = { key, revision: 0, reason: 'evidence', selected: 'demo-2' }
    expect((await call({ ...body, note: 'private' })).code).toBe(422)
    expect((await call({ ...body, selected: 'demo-1' })).code).toBe(409)
    const saved = await call(body)
    expect(saved.code).toBe(200)
    expect(saved.data.groups[0].history[0].versions[0]).toMatchObject({
      id: 'demo-2', source: 'Demo A', version: 2, effective: '2026-01-01', value: 4,
    })
    expect(JSON.stringify(saved.data)).not.toContain('sensitive-user-id')
    expect((await call(body)).code).toBe(409)
    expect((await call()).data.groups[0].selected).toBe('demo-2')
    const next = await call({ ...body, revision: 1, selected: null, reason: 'recheck' })
    expect(next.data.groups[0].selected).toBeNull()
    expect((await call({ ...body, revision: 2 })).code).toBe(200)
    rows[1].version++
    const changed = (await call()).data.groups[0]
    expect(changed.selected).toBeNull()
    expect(changed.history).toHaveLength(3)
    expect((await call({ ...body, revision: 3 })).code).toBe(409)
  })

  it('blocks stale official decisions and hides storage errors', async () => {
    const { call, database } = setup([{ ...rules[0], verified: '2020-01-01' }, { ...rules[1], value: 1 }])
    const { key } = (await call()).data.groups[0]
    expect((await call({ key, revision: 0, selected: 'pm-faq', reason: 'evidence' })).code).toBe(409)
    database.mockRejectedValueOnce(Error('private'))
    const failed = await call()
    expect(failed.code).toBe(503)
    expect(JSON.stringify(failed.data)).not.toContain('private')
  })
})
