import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { actions, channels, validEvent, safety, fields, key, validDate, plan, resume, sources, timeline, version } from './plan'
import './guide.css'

function Reference({ id }) {
  const { url, authority, name } = sources[id]
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority} · {name}</a>
}

export default function InsuranceClaim() {
  const [input, setInput] = useState({})
  const [log, setLog] = useState([])
  const [ticks, setTicks] = useState({})
  const [message, setMessage] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(Date.now)
  const result = plan(input, now)
  const emergency = safety(input.origin, now)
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
      const blob = new Blob([timeline(input, result, done, dates, log)], { type: 'text/plain;charset=utf-8' })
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
    try {
      if (action === 'Save') {
        const snapshot = {
          version, time: timestamp, input, log,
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
        setLog(saved.log)
        setTicks({ count: saved.done.length, values: saved.done, dates: saved.dates })
        setNow(timestamp)
        setMessage('Plan restored. Check your selections.')
      } else {
        setInput({})
        setLog([])
        setTicks({})
        sessionStorage.removeItem(key)
        setMessage('Saved copy deleted.')
      }
    } catch {
      setMessage('Cannot use the saved copy. Storage may be blocked or the plan damaged or expired.')
    }
  }

  return (
    <details className="insurance-claim">
      <summary>Travel insurance · Prepare a claim or dispute</summary>
      <div className="ic3929-urgent">
        <h2>Safety first</h2>
        <p>Get local emergency help for immediate danger. Do not delay urgent care to collect evidence.</p>
        <p aria-live="polite">{emergency && <>{emergency.text} <Reference id={emergency.id} /> · Verified {sources[emergency.id].verified}</>}</p>
      </div>
      <p>This workspace contacts nobody and files nothing. Keep originals, policy numbers, names, medical details, passwords and one-time codes outside this tool.</p>
      {!online && <p role="status">Offline. Keep this tab open. Verify links when reconnected.</p>}
      <div className="ic3929-fields">
        {Object.entries(fields).map(([name, [label, choices]]) => (
          <label key={name}>{label}
            <select value={input[name] || ''} onChange={event => {
              const value = event.target.value
              const next = { ...input, [name]: value }
              const updated = plan(next, now)
              if (name === 'stage' && result && updated) {
                const indices = updated.steps.map(step => result.steps.indexOf(step))
                setTicks({ count: indices.length, values: indices.map(i => !!done[i]), dates: indices.map(i => dates[i] || '') })
              } else {
                setTicks({})
                setLog([])
              }
              setInput(next)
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
        <p><strong>Policy jurisdiction · {result.jurisdiction}</strong></p>
        <p>{result.detail}</p>
        <h3>{result.refs.length ? 'Official sources' : 'No verified destination sources'} · v{version}</h3>
        <ul>{result.refs.map(id => {
          const s = sources[id]
          return <li key={id}><Reference id={id} />
            <small> · {s.effective} · Verified {s.verified}</small></li>
        })}</ul>
        <fieldset>
          <legend>Evidence checklist · {done.filter(Boolean).length} of {result.steps.length}</legend>
          {result.steps.map((step, i) => (
            <div key={step} className="ic3929-task">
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
        <h3>Incident and insurer contact log</h3>
        <form className="ic3929-fields" onSubmit={event => {
          event.preventDefault()
          const form = event.currentTarget
          const item = Object.fromEntries(new FormData(form))
          if (!validEvent(item)) return setMessage('Choose a valid date, event and channel.')
          setLog([...log, item].sort((a, b) => a.date.localeCompare(b.date)))
          form.reset()
          setMessage('Entry added. Save to update your snapshot.')
        }} key={input.origin + input.category + input.policy}>
          <label>Date<input name="date" type="date" required /></label>
          <label>Event<select name="event">{actions.map(action => <option key={action}>{action}</option>)}</select></label>
          <label>Channel<select name="channel" defaultValue="Not applicable">{channels.map(channel => <option key={channel}>{channel}</option>)}</select></label>
          <button type="submit">Add entry</button>
        </form>
        {!log.length && <p>No entries yet. Keep reference numbers privately.</p>}
        <ol>{log.map((item, i) => <li key={i}>{item.date} · {item.event} · {item.channel}{' '}
          <button type="button" aria-label={'Remove log entry ' + (i + 1)} onClick={() => setLog(log.filter((_, index) => index !== i))}>Remove</button>
        </li>)}</ol>
      </>}
      <p><strong>Glossary.</strong> A deductible is the part you bear. An exclusion limits cover. An endorsement changes policy terms. An Ombudsman reviews eligible disputes.</p>
      <div className="ic3929-actions">
        <p>Changing country, incident or issuer clears the working log and checklist. Changing situation preserves matching evidence. Record dates are for your private timeline. Save keeps this tab’s choices, log, ticks and dates for up to 24 hours. Expired copies are cleared on return or focus. Avoid shared devices. Printouts and downloads reveal the situation. Share only if safe. No notifications are sent.</p>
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
        </>}
        <p role="status">{message}</p>
      </div>
    </details>
  )
}
