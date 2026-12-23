import { it, expect, vi } from 'vitest'
import { createHandler } from './internship-disclosures.js'
import { disclosure } from '../../../src/components/internshipDisclosures/data.js'

const rep = { id: 'institution-private', host: 'iith' }
const admin = { id: 'moderator-private', admin: true }
const submission = { action: 'submit', field: 'housing', scope: 'Programme', quote: 'Synthetic housing notice', url: 'https://iith.ac.in/mock', revision: 0 }
function setup() {
  let state
  const ref = { get: async () => ({ data: () => state }) }
  const database = async () => ({ collection: () => ({ doc: () => ref }),
    runTransaction: work => work({ get: ref.get, set: (_, value) => { state = value } }) })
  const handler = createHandler({ database, secret: 'z'.repeat(32), verify: req => req.actor })
  return async (actor, body) => {
    const res = { setHeader: vi.fn(), status(code) { this.code = code; return this }, json(data) { this.data = data } }
    await handler({ actor, method: body ? 'POST' : 'GET', body }, res)
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
    return res
  }
}

it('keeps absent accessibility information undisclosed', () => {
  expect(disclosure('iist', 'access').status).toBe('Undisclosed')
})

it('limits submissions to verified hosts and public evidence', async () => {
  const call = setup()
  expect((await call(null, submission)).code).toBe(401)
  expect((await call({ id: 'guest' }, submission)).code).toBe(403)
  for (const changes of [{ host: 'iist' }, { url: 'https://iith.ac.in.fake.org/file' },
    { url: 'https://iith.ac.in/file?token=private' }, { quote: 'mail user@example.org' },
    { quote: 'Call 9999999999' }, { field: 'constructor' }]) {
    expect((await call(rep, { ...submission, ...changes })).code).toBe(422)
  }
})

it.each(['conflict', 'replace', 'reject'])('records a moderated %s with private pending data', async action => {
  const call = setup()
  expect((await call(rep, submission)).code).toBe(200)
  expect(JSON.stringify((await call()).data)).not.toContain(submission.quote)
  const target = (await call(admin)).data.pending[0].id
  const decision = { action, target, revision: 1 }
  expect((await call(rep, decision)).code).toBe(403)
  expect((await call({ ...rep, admin: true }, decision)).code).toBe(409)
  expect((await call(admin, decision)).code).toBe(200)
  expect((await call(admin, decision)).code).toBe(409)
  const result = (await call()).data
  expect(result.pending).toEqual([])
  expect(JSON.stringify(result)).not.toMatch(/private|target|by"/)
  const field = disclosure('iith', 'housing', result.changes)
  expect(field.history.length).toBe(action === 'reject' ? 1 : 2)
  expect(field.status).toBe(action === 'conflict' ? 'Sources disagree' : 'Published')
  expect(field.evidence.length).toBe(action === 'conflict' ? 2 : 1)
  if (action === 'reject') expect(JSON.stringify(result)).not.toContain(submission.quote)
  if (action === 'replace') expect(field.evidence[0].quote).toBe(submission.quote)
})
