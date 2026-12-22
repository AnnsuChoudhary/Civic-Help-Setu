import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { calendar, reminder, fields, key, validDate, plan, resume, sources, timeline, version } from './plan'
import './guide.css'

function Reference({ id }) {
  const { url, authority, name } = sources[id]
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority} · {name}</a>
}

function Comparison({ primary, now }) {
  const [other, setOther] = useState({ origin: primary.jurisdiction === 'United States' ? 'GB' : 'US', category: 'study', status: 'check' })
  const second = plan(other, now)
  return <details className="vm3932-compare">
    <summary>Compare another destination or purpose</summary>
    <p>Only the primary checklist is saved and exported.</p>
    <div className="vm3932-fields">
      {['origin', 'category'].map(id => <label key={id}>Compare {fields[id][0]}
        <select value={other[id]} onChange={event => setOther({ ...other, [id]: event.target.value })}>
          {Object.entries(fields[id][1]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>)}
    </div>
    <div aria-live="polite">{second.warnings.map(warning => <p key={warning}>{warning}</p>)}</div>
    {!!second.rows.length && <table>
      <caption>Evidence by visa route</caption>
      <thead><tr><th scope="col">Topic</th>{[primary, second].map((route, i) =>
        <th key={i} scope="col">{route.jurisdiction} · {route.title}</th>)}</tr></thead>
      <tbody>{primary.rows.map(({ topic }, i) => <tr key={topic}>
        <th scope="row">{topic}</th>
        {[primary.rows[i], second.rows[i]].map(({ text, id }, j) =>
          <td key={j}>{text}{id && <small><Reference id={id} /> · {sources[id].effective} · Verified {sources[id].verified}</small>}</td>)}
      </tr>)}</tbody>
    </table>}
  </details>
}

export default function VisaMatrix() {
  const [input, setInput] = useState({})
  const [ticks, setTicks] = useState({})
  const [message, setMessage] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(Date.now)
  const result = plan(input, now)
  const matches = ticks.count === result?.steps.length
  const done = matches ? ticks.values || [] : []
  const dates = matches ? ticks.dates || [] : []

  useEffect(() => {
    function refresh() {
      setOnline(navigator.onLine)
      setNow(Date.now())
      try {
        const raw = sessionStorage.getItem(key)
        if (raw && Date.now() - JSON.parse(raw)?.time >= 86400000) {
          sessionStorage.removeItem(key)
          setMessage('Expired local copy deleted.')
        }
      } catch {
        setMessage('Local storage unavailable or damaged. You can still plan here.')
      }
    }
    refresh()
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  function download(asCalendar = false) {
    const text = asCalendar ? calendar(dates, done) : timeline(input, result, done, dates)
    if (!text) return setMessage('Add a date today or later to an unfinished task first.')
    const link = document.createElement('a')
    const file = new Blob([text], { type: asCalendar ? 'text/calendar;charset=utf-8' : 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(file)
    link.href = url
    link.download = asCalendar ? 'reminders.ics' : 'visa-matrix-checklist.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function handleStorage(action, timestamp) {
    try {
      if (action === 'Save') {
        const snapshot = {
          version, time: timestamp, input,
          dates: result.steps.map((_, i) => dates[i] || ''),
          done: result.steps.map((_, i) => !!done[i]),
        }
        sessionStorage.setItem(key, JSON.stringify(snapshot))
        setMessage('Snapshot saved on this tab. Save again to update it.')
      } else if (action === 'Resume') {
        const raw = sessionStorage.getItem(key)
        if (!raw) return setMessage('No saved plan on this tab.')
        const saved = resume(raw, timestamp)
        setInput(saved.input)
        setTicks({ count: saved.done.length, values: saved.done, dates: saved.dates })
        setNow(timestamp)
        setMessage('Plan restored. Check your selections.')
      } else {
        setInput({})
        setTicks({})
        sessionStorage.removeItem(key)
        setMessage('Saved copy deleted.')
      }
    } catch {
      setMessage('Cannot use the saved copy. Storage may be blocked or the plan damaged or expired.')
    }
  }

  return (
    <details className="visa-matrix">
      <summary>Visa document matrix · Compare requirements for Indian applicants</summary>
      <p>Choose a route for a preparation checklist. Family means a short visit. Work covers selected sponsored routes. Check the exact subclass and any exceptions before relying on this list.</p>
      <p>Keep Indian document procedures and private provider services separate from visa requirements. This tool does not submit applications or guarantee approval. Never enter passwords, codes, identifiers or scans.</p>
      {!online && <p role="status">Offline. Keep this tab open. Verify links when reconnected.</p>}
      <div className="vm3932-fields">
        {Object.entries(fields).map(([name, [label, choices]]) => (
          <label key={name}>{label}
            <select value={input[name] || ''} onChange={event => {
              const value = event.target.value
              setInput({ ...input, [name]: value })
              setTicks({})
              setMessage('')
              setNow(Date.now())
            }}>
              <option value="">Choose…</option>
              {Object.entries(choices).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
            <span>{choices[input[name]]}</span>
          </label>
        ))}
      </div>
      <div aria-live="polite">
        <h2>{result?.title || 'Choose all options to start'}</h2>
        {result?.warnings.map(text => <p key={text}><strong>{text}</strong></p>)}
      </div>
      {result && <>
        <p><strong>Destination jurisdiction · {result.jurisdiction}</strong></p>
        <p>{result.detail}</p>
        <h3>{result.refs.length ? 'Official sources' : 'No verified destination sources'} · v{version}</h3>
        <ul>{result.refs.map(id => {
          const s = sources[id]
          return <li key={id}><Reference id={id} />
            <small> · {s.effective} · Verified {s.verified}</small></li>
        })}</ul>
        {!!result.rows.length && <Comparison primary={result} now={now} />}
        <fieldset>
          <legend>Document checklist · {done.filter(Boolean).length} of {result.steps.length}</legend>
          {result.steps.map((step, i) => (
            <div key={step} className="vm3932-task">
              <label>
                <input type="checkbox" checked={!!done[i]} onChange={() =>
                  setTicks({ count: result.steps.length, dates, values: result.steps.map((_, j) => i === j ? !done[j] : !!done[j]) })} />
                <span>{i + 1}. {step}</span>
              </label>
              {result.links[i] && <small><Reference id={result.links[i]} /> · Verified {sources[result.links[i]].verified}</small>}
              {!result.links[i] && <small>General planning suggestion</small>}
              <strong role="status">{reminder(dates[i], done[i], now)}</strong>
              <label>My target date (optional)
                <input type="date" aria-label={'Target date for ' + step}
                  value={dates[i] || ''} onChange={event => {
                    const value = event.target.value
                    if (!validDate(value)) return setMessage('Enter a valid calendar date.')
                    setTicks({ count: result.steps.length, values: done,
                      dates: result.steps.map((_, j) => i === j ? value : dates[j] || '') })
                  }} />
              </label>
            </div>
          ))}
        </fieldset>
      </>}
      <p><strong>Glossary.</strong> Biometrics are identity features such as fingerprints. Notarisation means confirmation by a notary. A certified translation includes an attestation of accuracy.</p>
      <div className="vm3932-actions">
        <p>Changing the route resets dates and ticks. Dates are personal targets in UTC. Import the calendar file yourself for one-day alerts on unfinished tasks. Your calendar controls notifications. Save stores choices, dates and ticks on this tab for up to one day, deleted on the next visit or focus after expiry. Avoid shared devices. The timeline includes your selected route. Keep it private. Calendar exports contain task numbers and dates only.</p>
        {['Save', 'Resume', 'Clear choices and saved copy'].map(action =>
          <button type="button" key={action} disabled={!result && action === 'Save'} onClick={() => handleStorage(action, Date.now())}>{action}</button>)}
        {result && <>
          <button type="button" onClick={event => {
            const panel = event.currentTarget.closest('details')
            panel.dataset.print = 'true'
            window.addEventListener('afterprint', () => { delete panel.dataset.print }, { once: true })
            window.print()
          }}>Print checklist</button>
          <button type="button" onClick={() => download()}>Download timeline</button>
          <button type="button" onClick={() => download(true)}>Export reminders (.ics)</button>
        </>}
        <p role="status">{message}</p>
      </div>
    </details>
  )
}
