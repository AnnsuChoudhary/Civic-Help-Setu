import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { fields, key, plan, resume, sources, timeline, version } from './plan'
import './guide.css'

function Reference({ id }) {
  const { url, authority } = sources[id]
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority}</a>
}

export default function OciNavigator() {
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

  function download() {
    const link = document.createElement('a')
    const file = new Blob([timeline(input, result, done)], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(file)
    link.href = url
    link.download = 'checklist.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function handleStorage(action, timestamp) {
    try {
      if (action === 'Save') {
        const snapshot = {
          version, time: timestamp, input, title: result.title,
          done: result.steps.map((_, i) => !!done[i]),
        }
        sessionStorage.setItem(key, JSON.stringify(snapshot))
        setMessage('Snapshot saved on this tab. Save again to update it.')
      } else if (action === 'Resume') {
        const raw = sessionStorage.getItem(key)
        if (!raw) return setMessage('No saved plan on this tab.')
        const saved = resume(raw, timestamp)
        setInput(saved.input)
        setTicks({ title: plan(saved.input, timestamp).title, values: saved.done })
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
    <details className="oci-navigator">
      <summary>OCI · Eligibility, application evidence and lifelong updates</summary>
      <p>Prepare for an application or update. This guide does not determine eligibility, grant travel permission or submit forms. Use categories only. Never enter document numbers, credentials or scans.</p>
      <p>For new applications, check the applicant’s and family’s citizenship history through great-grandparents, including Pakistan, Bangladesh and any other notified country. Flag military or police service, including conscription, for review. <Reference id="rules" /> · Verified {sources.rules.verified}</p>
      {!online && <p role="status">Offline. Keep this tab open. Verify links when reconnected.</p>}
      <div className="oci3938-fields">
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
        <h2>{result?.title || 'Choose all options to start'}</h2>
        {result?.warnings.map(text => <p key={text}><strong>{text}</strong></p>)}
      </div>
      {result && <>
        <p>{result.detail}</p>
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
              <span>{step} {result.links[i] && <Reference id={result.links[i]} />}</span>
            </label>
          ))}
        </fieldset>
      </>}
      <p><strong>Glossary.</strong> OCI means Overseas Citizen of India. A mission is an Indian embassy, high commission or consulate. Miscellaneous Services is the OCI portal section for changes after registration.</p>
      <div className="oci3938-actions">
        <p>Changing a choice resets ticks. Save stores choices and ticks on this tab for up to one day, deleted on the next visit or focus after expiry. Avoid shared devices. Only share downloaded files yourself.</p>
        {['Save', 'Resume', 'Clear choices and saved copy'].map(action =>
          <button type="button" key={action} disabled={!result && action === 'Save'} onClick={() => handleStorage(action, Date.now())}>{action}</button>)}
        {result && <>
          <button type="button" onClick={event => {
            const panel = event.currentTarget.closest('details')
            panel.dataset.printOci = 'true'
            window.addEventListener('afterprint', () => { delete panel.dataset.printOci }, { once: true })
            window.print()
          }}>Print checklist</button>
          <button type="button" onClick={download}>Download timeline</button>
        </>}
        <p role="status">{message}</p>
      </div>
    </details>
  )
}
