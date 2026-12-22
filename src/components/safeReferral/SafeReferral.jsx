import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { safety, fields, key, validDate, plan, resume, sources, timeline, version } from './plan'
import './guide.css'

function Reference({ id }) {
  const { url, authority, name } = sources[id]
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority} · {name}</a>
}

export default function SafeReferral() {
  const [input, setInput] = useState({})
  const [consent, setConsent] = useState(false)
  const [ticks, setTicks] = useState({})
  const [message, setMessage] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(Date.now)
  const result = plan(input, now)
  const emergency = safety(now)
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
    const check = setInterval(refresh, 60000)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(check)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  function download() {
    try {
      const blob = new Blob([timeline(input, result, done, dates)], { type: 'text/plain;charset=utf-8' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.href = url
      link.download = 'checklist.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setMessage('Download unavailable. Try printing the checklist.')
    }
  }

  function handleStorage(action, timestamp) {
    setConsent(false)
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
    <details className="safe-referral">
      <summary>Missing person or suspected trafficking abroad · Safe referrals</summary>
      <div className="sr3926-urgent">
        <h2>Immediate safety</h2>
        <p>If someone is in danger, seek emergency help now from a safe place. Use the number for where you are calling from. Elsewhere, use local emergency services.</p>
        {emergency.map(({ id, text }) => <p key={id}><strong>{text}</strong> · <Reference id={id} /> · {sources[id].effective} · Verified {sources[id].verified}</p>)}
        {result?.links.includes('child') && <p role="status"><strong>{result.steps[result.links.indexOf('child')]}</strong> <Reference id="child" /> · Verified {sources.child.verified}</p>}
        <p>If a device may be monitored, use a safer one. Links may appear in browser history. Do not publish names, photos, travel plans or contact details.</p>
      </div>
      <p>Choose the last confirmed country, even if you are elsewhere. No names, passwords, one-time codes or scans are needed. This page does not send reports.</p>
      {!online && <p role="status">Offline. Keep this tab open. Verify links when reconnected.</p>}
      <div className="sr3926-fields">
        {Object.entries(fields).map(([name, [label, choices]]) => (
          <label key={name}>{label}
            <select value={input[name] || ''} onChange={event => {
              const value = event.target.value
              setInput({ ...input, [name]: value })
              setConsent(false)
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
        <p><strong>Last confirmed country · {result.jurisdiction}</strong></p>
        <p>{result.detail}</p>
        <fieldset>
          <legend>Follow-up checklist · {done.filter(Boolean).length} of {result.steps.length}</legend>
          {result.steps.map((step, i) => (
            <div key={step} className="sr3926-task">
              <label>
                <input type="checkbox" checked={!!done[i]} onChange={() =>
                  setTicks({ count: result.steps.length, dates, values: result.steps.map((_, j) => i === j ? !done[j] : !!done[j]) })} />
                <span>{i + 1}. {step}</span>
              </label>
              {result.links[i] && <small><Reference id={result.links[i]} /> · Verified {sources[result.links[i]].verified}</small>}
              {!result.links[i] && <small>General planning suggestion</small>}
              <label>Record date (optional)
                <input type="date" aria-label={'Record date for ' + step}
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
        <h3>{result.refs.length ? 'Sources and support services' : 'No verified destination sources'} · v{version}</h3>
        <ul>{result.refs.map(id => {
          const s = sources[id]
          return <li key={id}><Reference id={id} />
            <small> · {s.effective} · Verified {s.verified}</small></li>
        })}</ul>
      </>}
      <p><strong>Glossary.</strong> Trafficking involves exploitation through means such as force, deception or coercion. Safeguarding means protecting someone from harm. A referral connects someone with an appropriate service.</p>
      <div className="sr3926-actions">
        <p>Changing selections clears working progress. Clear also deletes the saved copy. Record dates are for your private timeline. Save keeps this tab’s choices, ticks and dates for up to 24 hours. Expired copies are cleared on return or focus. Avoid shared devices. Printouts and downloads reveal the situation. Clearing cannot remove downloads, prints or browsing history. No notifications are sent.</p>
        {['Save', 'Resume', 'Clear choices and saved copy'].map(action =>
          <button type="button" key={action} disabled={!result && action === 'Save'} onClick={() => handleStorage(action, Date.now())}>{action}</button>)}
        {result && <>
          <label className="sr3926-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> I have permission to make a private copy. I will share it only with authorised people.</label>
          <button type="button" disabled={!consent} onClick={event => {
            const panel = event.currentTarget.closest('details')
            panel.dataset.print = 'true'
            window.addEventListener('afterprint', () => { delete panel.dataset.print }, { once: true })
            window.print()
          }}>Print checklist</button>
          <button type="button" disabled={!consent} onClick={() => download()}>Download timeline</button>
        </>}
        <p role="status">{message}</p>
      </div>
    </details>
  )
}
