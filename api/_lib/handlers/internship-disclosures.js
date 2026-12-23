/* global process */
import { randomUUID, createHmac } from 'node:crypto'
import { getFirestoreAdmin } from '../firebaseAdmin.js'
import { bearerToken } from '../firebaseToken.js'
import { resolveRole } from '../../../src/services/roleService.js'
import { fields, hosts } from '../../../src/components/internshipDisclosures/data.js'

async function authenticate(req) {
  const token = bearerToken(req.headers)
  if (!token) return null
  const { verifyToken, createClerkClient } = await import('@clerk/backend')
  const secretKey = process.env.CLERK_SECRET_KEY
  const claims = await verifyToken(token, { secretKey }).catch(() => null)
  if (!claims?.sub) return null
  const user = await createClerkClient({ secretKey }).users.getUser(claims.sub)
  const host = user.privateMetadata?.internshipHost
  return { id: claims.sub, admin: resolveRole(user.publicMetadata) === 'admin',
    host: typeof host === 'string' && Object.hasOwn(hosts, host) ? host : null }
}

function valid(body, host) {
  if (Object.keys(body).sort().join() !== 'action,field,quote,revision,scope,url' ||
      typeof body.field !== 'string' || !Object.hasOwn(fields, body.field) ||
      !['Programme', 'Host institution'].includes(body.scope) ||
      typeof body.quote !== 'string' || body.quote.trim().length < 5 || body.quote.length > 200 ||
      /[\p{Cc}<>@]|\b\d[\d .()-]{7,}\d|https?:|www\./iu.test(body.quote) ||
      typeof body.url !== 'string' || body.url.length > 300 ||
      !/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9_./-]*$/.test(body.url)) return false
  try {
    const url = new URL(body.url)
    const domain = hosts[host].domain
    return url.href === body.url && (url.hostname === domain || url.hostname.endsWith('.' + domain))
  } catch { return false }
}

function view(events, actor) {
  const changes = events.filter(e => ['replace', 'conflict'].includes(e.action))
    .map(({ host, field, scope, quote, url, checked, action }) => ({ host, field, scope, quote, url, checked, action }))
  const pending = actor?.admin ? events.filter(e => e.action === 'submit' && !events.some(d => d.target === e.id))
    .map(({ id, host, field, scope, quote, url }) => ({ id, host, field, scope, quote, url })) : []
  return { changes, pending, host: actor?.host || null, revision: actor ? events.length : null }
}

export function createHandler({ verify = authenticate, database = getFirestoreAdmin,
  secret = process.env.INTERNSHIP_REVIEW_SECRET } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store')
    const fail = status => res.status(status).json({ error: 'Correction unavailable' })
    try {
      if (!['GET', 'POST'].includes(req.method)) return fail(405)
      const actor = await verify(req)
      if (req.method === 'POST' && !actor?.id) return fail(401)
      const refDb = await database()
      if (!refDb) return fail(503)
      const ref = refDb.collection('internshipDisclosures').doc('history-v1')
      if (req.method === 'GET') return res.status(200).json(view((await ref.get()).data()?.events || [], actor))
      const body = req.body
      if (!body || !Number.isSafeInteger(body.revision)) return fail(422)
      const submit = body.action === 'submit'
      if (submit ? !actor.host : !actor.admin) return fail(403)
      if (submit ? !valid(body, actor.host) : Object.keys(body).sort().join() !== 'action,revision,target' ||
          !['reject', 'replace', 'conflict'].includes(body.action)) return fail(422)
      if (!secret || secret.length < 32) return fail(503)
      const by = createHmac('sha256', secret).update(actor.id).digest('hex')
      const result = await refDb.runTransaction(async tx => {
        const events = (await tx.get(ref)).data()?.events || []
        if (events.length !== body.revision || events.length >= 500) return null
        const entry = { id: randomUUID(), by, at: new Date().toISOString(), action: body.action }
        if (submit) {
          const { field, quote, url, scope } = body
          if (events.length >= 480 || events.some(e => e.action === 'submit' && e.field === field &&
              e.host === actor.host && !events.some(d => d.target === e.id))) return null
          Object.assign(entry, { host: actor.host, field, quote, url, scope })
        } else {
          const item = events.find(e => e.id === body.target && e.action === 'submit')
          if (!item || item.by === by || actor.host === item.host || events.some(e => e.target === item.id)) return null
          entry.target = item.id
          const { field, quote, url, scope, host } = item
          if (body.action !== 'reject') Object.assign(entry, { host, field, quote, url, scope, checked: entry.at.slice(0, 10) })
        }
        const next = [...events, entry]
        tx.set(ref, { events: next })
        return view(next, actor)
      })
      return result ? res.status(200).json(result) : fail(409)
    } catch { return fail(503) }
  }
}
export default createHandler()
