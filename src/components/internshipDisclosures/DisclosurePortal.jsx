import { useEffect, useState } from 'react'
import { useOptionalAuth } from '../../context/AuthContext'
import { safeHttpUrl } from '../../utils/safeContent'
import { withCsrfHeaders } from '../../utils/csrf'
import { disclosure, fields, hosts } from './data'
import './portal.css'

function Evidence({ row }) {
  return <div>
    <q>{row.quote}</q>
    <p>{row.scope} · <a href={safeHttpUrl(row.url)} target="_blank" rel="noopener noreferrer">Source checked {row.checked}</a></p>
  </div>
}

function Comparison({ changes }) {
  return Object.entries(fields).map(([field, [label]]) => <section key={field}>
    <h3>{label}</h3>
    <div className="disclosure-pair">{Object.entries(hosts).map(([id, host]) => {
      const { status, evidence, history, checked } = disclosure(id, field, changes)
      return <article key={id}>
        <h4>{host.name}</h4>
        <strong>{status}</strong>
        {!evidence.length && <p>No statement found in the <a href={host.url} target="_blank" rel="noopener noreferrer">programme notice checked {checked}</a>.</p>}
        {evidence.map((row, i) => <Evidence key={i} row={row} />)}
        {status === 'Sources disagree' && <p>Ask the coordinator which statement applies before relying on either.</p>}
        {history.some(row => row.action) && <details><summary>Correction history</summary>
          {history.map((row, i) => <div key={i}>
            <strong>{row.action === 'replace' ? 'Replacement' : row.action ? 'Conflicting notice' : 'Original'}</strong>
            <Evidence row={row} />
          </div>)}
        </details>}
      </article>
    })}</div>
  </section>)
}

async function request(getToken, body, signal) {
  const token = await getToken?.()
  const headers = token ? { Authorization: 'Bearer ' + token } : {}
  const response = await fetch('/api/internship-disclosures', {
    signal, method: body ? 'POST' : 'GET', cache: 'no-store',
    headers: withCsrfHeaders({ ...headers, 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })
  if (!response.ok) throw Error(String(response.status))
  const data = await response.json()
  if (!Array.isArray(data.changes) || !Array.isArray(data.pending)) throw Error()
  return data
}

function Workspace({ getToken }) {
  const [data, setData] = useState(null)
  const [message, setMessage] = useState('Checking for corrections…')
  const [busy, setBusy] = useState(true)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    request(getToken, null, controller.signal).then(next => {
      if (!controller.signal.aborted) { setData(next); setMessage('') }
    }).catch(() => {
      if (!controller.signal.aborted) setMessage('Correction service unavailable. Showing original notices only. Confirm updates with the host.')
    }).finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [getToken, refresh])

  async function send(body, form) {
    setBusy(true)
    try {
      setData(await request(getToken, { ...body, revision: data.revision }))
      form.reset()
      setMessage(body.action === 'submit' ? 'Submitted for independent review.' : 'Review recorded.')
    } catch (error) {
      setMessage(error.message === '422' ? 'Check the official URL and remove personal details.' :
        'Could not confirm the change. Refresh and check for an existing submission or a changed record.')
    } finally { setBusy(false) }
  }

  return <>
    <p role="status">{message}</p>
    <Comparison changes={data?.changes || []} />
    <h3>Institution corrections</h3>
    <p>Verified host representatives can sign in to propose a published correction. An independent moderator checks the source before publication.</p>
    <button type="button" disabled={busy} onClick={() => {
      setData(null)
      setBusy(true)
      setMessage('Checking for corrections…')
      setRefresh(n => n + 1)
    }}>Refresh disclosures</button>
    {data?.host && <form onSubmit={event => {
      event.preventDefault()
      send({ action: 'submit', ...Object.fromEntries(new FormData(event.currentTarget)) }, event.currentTarget)
    }}>
      <fieldset disabled={busy}><legend>{hosts[data.host].name}</legend>
        <label>Field<select name="field">{Object.entries(fields).map(([id, [text]]) => <option key={id} value={id}>{text}</option>)}</select></label>
        <label>Scope<select name="scope"><option>Programme</option><option>Host institution</option></select></label>
        <label>Public HTTPS link on {hosts[data.host].domain} (no query or fragment)<input name="url" type="url" required maxLength={300} /></label>
        <label>Exact public excerpt without personal details, contact numbers or allegations<input name="quote" required minLength={5} maxLength={200} autoComplete="off" /></label>
        <button>Submit for moderation</button>
      </fieldset>
    </form>}
    {data?.pending.map(row => <form key={row.id} onSubmit={event => {
      event.preventDefault()
      send({ action: new FormData(event.currentTarget).get('action'), target: row.id }, event.currentTarget)
    }}>
      <fieldset disabled={busy}><legend>Review · {hosts[row.host].name} · {fields[row.field][0]}</legend>
        <p>{row.scope} · <q>{row.quote}</q></p>
        <a href={safeHttpUrl(row.url)} target="_blank" rel="noopener noreferrer">Inspect original notice</a>
        <p>Verify the exact wording, programme, scope and absence of personal information. Replace only when the old information is superseded.</p>
        <label>Decision<select name="action" required defaultValue="">
          <option value="">Choose…</option><option value="reject">Reject</option>
          <option value="replace">Publish replacement</option><option value="conflict">Publish alongside conflicting evidence</option>
        </select></label>
        <button>Record decision</button>
      </fieldset>
    </form>)}
  </>
}

export default function DisclosurePortal() {
  const auth = useOptionalAuth()
  return <section className="card disclosure-portal" aria-labelledby="disclosure-title">
    <h2 id="disclosure-title">Compare internship accessibility and safety disclosures</h2>
    <p>Undisclosed means the reviewed material did not answer the question. It says nothing about safety. Campus services may have separate access rules for interns.</p>
    <details><summary>Questions before accepting a placement</summary>
      {Object.entries(fields).map(([id, [, question]]) => <label key={id}><input type="checkbox" /> {question}</label>)}
      <p>Checks stay on this page only.</p>
    </details>
    <Workspace key={auth?.user?.id || 'guest'} getToken={auth?.getSessionToken} />
  </section>
}
