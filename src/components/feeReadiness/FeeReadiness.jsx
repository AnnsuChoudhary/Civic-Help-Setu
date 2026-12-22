import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { calendar, reminder, fields, key, validDate, plan, resume, sources, timeline, version } from './plan'
import './guide.css'

function Reference({ id }) {
  const { url, authority } = sources[id]
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority}</a>
}

export default function FeeReadiness() {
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
    link.download = asCalendar ? 'reminders.ics' : 'fee-timeline.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function handleStorage(action, timestamp) {
    try {
      if (action === 'Save') {
        const snapshot = {
          version, time: timestamp, input, title: result.title,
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
    <details className="fee-readiness">
      <summary>Study abroad · Education loans, forex and fee payments</summary>
      <p>General education only. This guide cannot make payments, give financial or tax advice, or guarantee recognition, admission, loans or visas. Never enter account numbers, passport details, passwords, OTPs or scans.</p>
      <p><strong>Changed bank details or urgent payment demand?</strong> Pause. Verify independently with the university and bank using established contacts. If already sent, contact your bank immediately.</p>
      {!online && <p role="status">Offline. Keep this tab open. Verify links when reconnected.</p>}
      <div className="fr3935-fields">
        {Object.entries(fields).map(([name, [label, choices]]) => (
          <label key={name}>{label}
            <select value={input[name] || ''} onChange={event => {
              setInput({ ...input, [name]: event.target.value })
              if (name !== 'status' || input.status === 'unknown' || event.target.value === 'unknown') setTicks({})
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
          <legend>Payment preparation · {done.filter(Boolean).length} of {result.steps.length}</legend>
          {result.steps.map((step, i) => (
            <div key={step} className="fr3935-task">
              {i === result.start && <strong>Current milestone</strong>}
              <label>
                <input type="checkbox" checked={!!done[i]} onChange={() =>
                  setTicks({ count: result.steps.length, dates, values: result.steps.map((_, j) => i === j ? !done[j] : !!done[j]) })} />
                <span>{i + 1}. {step}</span>
              </label>
              {result.links[i] && <small><Reference id={result.links[i]} /> · Verified {sources[result.links[i]].verified}</small>}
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
      <p><strong>Glossary.</strong> Disbursement means the lender releases funds. Margin is your share of costs. Forex means foreign exchange. A remittance is a transfer of money. LRS is India’s Liberalised Remittance Scheme.</p>
      <div className="fr3935-actions">
        <p>Changing the route resets dates and ticks. Moving between known milestones keeps them. Dates are personal targets in UTC. Import the calendar file yourself for one-day alerts on unfinished tasks. Your calendar controls notifications. Save stores choices, dates and ticks on this tab for up to one day, deleted on the next visit or focus after expiry. Avoid shared devices. Only share downloaded files yourself.</p>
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
