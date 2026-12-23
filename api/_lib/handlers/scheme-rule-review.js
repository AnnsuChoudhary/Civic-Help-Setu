/* global process */
import { createHash, createHmac } from 'node:crypto'
import { graph, rules } from '../../../src/components/admin/schemeRules/graph.js'
import { getFirestoreAdmin } from '../firebaseAdmin.js'
import { bearerToken } from '../firebaseToken.js'
import { resolveRole } from '../../../src/services/roleService.js'

async function authenticate(req) {
  const token = bearerToken(req.headers)
  if (!token) return null
  const secretKey = process.env.CLERK_SECRET_KEY
  if (!secretKey) throw Error('Unavailable')
  const { verifyToken, createClerkClient } = await import('@clerk/backend')
  const claims = await verifyToken(token, { secretKey }).catch(() => null)
  if (!claims?.sub) return null
  const user = await createClerkClient({ secretKey }).users.getUser(claims.sub)
  return { id: claims.sub, role: resolveRole(user.publicMetadata) }
}

function view(rows, events, now) {
  return graph(rows, now).map(group => {
    const scope = JSON.stringify([group.scheme, group.jurisdiction, group.benefit, group.history[0].kind === 'sample'])
    const key = createHash('sha256').update(JSON.stringify(group.history, (name, value) =>
      name === 'stale' ? undefined : value)).digest('hex')
    const history = events.filter(event => event.scope === scope)
    const current = history.filter(event => event.key === key).at(-1)
    return { ...group, scope, key, history, records: group.history, selected: current?.selected || null }
  })
}

export function createReviewHandler({ verify = authenticate, database = getFirestoreAdmin,
  rows = rules, clock = Date.now, secret = process.env.SCHEME_REVIEW_SECRET } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store')
    const fail = code => res.status(code).json({ error: 'Review unavailable' })
    try {
      if (!['GET', 'POST'].includes(req.method)) return fail(405)
      const actor = await verify(req)
      if (!actor?.id) return fail(401)
      if (actor.role !== 'admin') return fail(403)
      const db = await database()
      if (!db) return fail(503)
      const ref = db.collection('schemeRuleReviews').doc('ledger-v1')
      if (req.method === 'GET') {
        const events = (await ref.get()).data()?.events ?? []
        return res.status(200).json({ revision: events.length, groups: view(rows, events, clock()) })
      }
      const body = req.body
      if (!body || Object.keys(body).sort().join() !== 'key,reason,revision,selected' ||
          !Number.isSafeInteger(body.revision) || typeof body.key !== 'string' ||
          !['evidence', 'correction', 'recheck'].includes(body.reason) ||
          (body.selected === null) !== (body.reason === 'recheck')) return fail(422)
      if (!secret || secret.length < 32) return fail(503)
      const reviewer = createHmac('sha256', secret).update(actor.id).digest('hex').slice(0, 16)
      const result = await db.runTransaction(async tx => {
        const events = (await tx.get(ref)).data()?.events ?? []
        const now = clock()
        const group = view(rows, events, now).find(item => item.key === body.key)
        if (!group || events.length !== body.revision || !group.conflict || events.length >= 300) return null
        if (body.selected === null ? !group.selected :
          group.blocked || group.selected || !group.active.some(row => row.id === body.selected)) return null
        const event = { scope: group.scope, key: group.key, reviewer, at: new Date(now).toISOString(),
          selected: body.selected, reason: body.reason, versions: group.active.map(({ id, version, value, source, effective, verified, kind, url }) =>
            ({ id, version, value, source, effective, verified, kind, url: url || null })) }
        const next = [...events, event]
        tx.set(ref, { events: next })
        return { revision: next.length, groups: view(rows, next, now) }
      })
      return result ? res.status(200).json(result) : fail(409)
    } catch {
      return fail(503)
    }
  }
}
export default createReviewHandler()
