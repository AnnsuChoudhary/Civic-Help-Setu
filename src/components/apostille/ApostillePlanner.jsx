import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { fields, key, plan, resume, sources, timeline, version } from './plan'
import './planner.css'

function Reference({ id }) {
  const { url, authority } = sources[id]
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority}</a>
}

export default function ApostillePlanner() {
  const [input, setInput] = useState({})
  const [ticks, setTicks] = useState({})
  const [message, setMessage] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(Date.now)
  const result = plan(input, now)
  const done = ticks.title === result?.title ? ticks.values || [] : []

  useEffect(() => {
    function refresh() {
      setOnline(navigator.onLine)
      setNow(Date.now())
      try {
        const raw = localStorage.getItem(key)
        if (raw && Date.now() - JSON.parse(raw)?.time >= 7 * 86400000) {
          localStorage.removeItem(key)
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

  function handleStorage(action, timestamp) {
    try {
      if (action === 'Save') {
        const snapshot = {
          version, time: timestamp, input, title: result.title,
          done: result.steps.map((_, i) => !!done[i]),
        }
        localStorage.setItem(key, JSON.stringify(snapshot))
        setMessage('Snapshot saved on this browser. Save again to update it.')
      } else if (action === 'Resume') {
        const raw = localStorage.getItem(key)
        if (!raw) return setMessage('No saved plan on this browser.')
        const saved = resume(raw, timestamp)
        setInput(saved.input)
        setTicks({ title: plan(saved.input, timestamp).title, values: saved.done })
        setNow(timestamp)
        setMessage('Saved plan restored.')
      } else {
        localStorage.removeItem(key)
        setMessage('Saved copy deleted.')
      }
    } catch {
      setMessage('Cannot use the saved copy. Storage may be blocked or the plan damaged or expired.')
    }
  }

  return (
    <details className="apostille">
      <summary>Foreign certificates for India · Apostille and legalisation planner</summary>
      <p>For public civil registry records issued abroad. Preparation only. This does not file documents, guarantee acceptance or replace legal advice. Seek qualified advice for disputed records.</p>
      {!online && <p role="status">Offline. Keep this tab open. Verify links when reconnected.</p>}
      <div className="ap-fields">
        {Object.entries(fields).map(([name, [label, choices]]) => (
          <label key={name}>{label}
            <select value={input[name] || ''} onChange={event => {
              setInput({ ...input, [name]: event.target.value })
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
        <h2>{result?.title || 'Choose all four options to start'}</h2>
        {result?.warnings.map(text => <p key={text}><strong>{text}</strong></p>)}
      </div>
      {result && <>
        <p>{result.detail} {!result.warnings.length && <Reference id={input.origin} />}</p>
        <p>Under the Hague Convention, check both countries’ effective dates, territorial coverage and objections. <Reference id="status" /> <Reference id="objections" /></p>
        <p>An apostille authenticates the signature, official capacity and seal where applicable, not the facts recorded. <Reference id="treaty" /></p>
        <p>India’s MEA says further legalisation should generally be unnecessary for a valid Convention apostille. Filing rules remain separate. <Reference id="india" /></p>
        <h3>Official sources · v{version}</h3>
        <ul>{result.refs.map(id => {
          const s = sources[id]
          return <li key={id}><Reference id={id} />
            <small> · Effective {s.effective} · Verified {s.verified}</small></li>
        })}</ul>
        <fieldset>
          <legend>Preparation checklist · {done.filter(Boolean).length} of {result.steps.length}</legend>
          {result.steps.map((step, i) => (
            <label key={step}>
              <input type="checkbox" checked={!!done[i]} onChange={() =>
                setTicks({ title: result.title, values: result.steps.map((_, j) => i === j ? !done[j] : !!done[j]) })} />
              {step}
            </label>
          ))}
        </fieldset>
      </>}
      <p><strong>Glossary.</strong> Legalisation is official authentication, potentially through a consulate. A competent authority is the office authorised to authenticate. A certified copy is a copy attested as matching the original.</p>
      <div className="ap-actions">
        <p>Changing a choice resets ticks. Save stores choices and ticks on this browser for seven days, deleted on the next visit or focus after expiry. Avoid shared devices. Only share downloaded files yourself.</p>
        {['Save', 'Resume', 'Delete saved copy'].map(action =>
          <button type="button" key={action} disabled={!result && action === 'Save'} onClick={() => handleStorage(action, Date.now())}>{action}</button>)}
        {result && <>
          <button type="button" onClick={() => window.print()}>Print checklist</button>
          <a download="certificate-timeline.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(timeline(input, result, done))}>Download timeline</a>
        </>}
        <p role="status">{message}</p>
      </div>
    </details>
  )
}
