import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { categories, ordered, validDate, fields, key, plan, resume, sources, timeline, version } from './plan'
import './guide.css'

function Reference({ id }) {
  const { url, authority } = sources[id]
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority}</a>
}

export default function PropertyPlanner() {
  const [events, setEvents] = useState([])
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
    const file = new Blob([timeline(input, result, done, events)], { type: 'text/plain;charset=utf-8' })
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
          version, time: timestamp, input, events, title: result.title,
          done: result.steps.map((_, i) => !!done[i]),
        }
        sessionStorage.setItem(key, JSON.stringify(snapshot))
        setMessage('Snapshot saved on this tab. Save again to update it.')
      } else if (action === 'Resume') {
        const raw = sessionStorage.getItem(key)
        if (!raw) return setMessage('No saved plan on this tab.')
        const saved = resume(raw, timestamp)
        setInput(saved.input)
        setEvents(saved.events)
        setTicks({ title: plan(saved.input, timestamp).title, values: saved.done })
        setNow(timestamp)
        setMessage('Plan restored. Check your selections.')
      } else {
        setInput({})
        setEvents([])
        setTicks({})
        sessionStorage.removeItem(key)
        setMessage('Saved copy deleted.')
      }
    } catch {
      setMessage('Cannot use the saved copy. Storage may be blocked or the plan damaged or expired.')
    }
  }

  return (
    <details className="property-planner">
      <summary>NRI property disputes · Evidence and case planner</summary>
      <p>Organise evidence without filing a case. Do not confront occupants. For immediate danger contact local emergency services. Seek prompt Indian legal advice about deadlines and urgent relief.</p>
      {!online && <p role="status">Offline. Keep this tab open. Verify links when reconnected.</p>}
      <div className="pp3941-fields">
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
        <EvidenceTimeline events={events} setEvents={setEvents} />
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
      <p><strong>Glossary.</strong> Title is the legal basis for ownership. An encumbrance is a burden such as a mortgage. Mutation updates land records. A power of attorney (POA) authorises someone to act for you.</p>
      <div className="pp3941-actions">
        <p>Changing choices resets ticks but keeps dated entries. Clear before starting a different case. Save stores choices, dates and ticks on this tab for up to one day, deleted on the next visit or focus after expiry. Avoid shared devices. Only share downloaded files yourself.</p>
        {['Save', 'Resume', 'Clear choices and saved copy'].map(action =>
          <button type="button" key={action} disabled={!result && action === 'Save'} onClick={() => handleStorage(action, Date.now())}>{action}</button>)}
        {result && <>
          <button type="button" onClick={() => window.print()}>Print checklist</button>
          <button type="button" onClick={download}>Download timeline</button>
        </>}
        <p role="status">{message}</p>
      </div>
    </details>
  )
}

function EvidenceTimeline({ events, setEvents }) {
  const [date, setDate] = useState('')
  const [category, setCategory] = useState('deed')
  const [notice, setNotice] = useState('')

  function addEvent() {
    if (!validDate(date)) return setNotice('Enter a valid date today or earlier (UTC).')
    if (events.length >= 100) return setNotice('This timeline holds up to 100 entries.')
    if (events.some(item => item.date === date && item.category === category)) {
      return setNotice('This category is already listed for that date.')
    }
    setEvents([...events, { category, date }])
    setDate('')
    setNotice('Added to the timeline.')
  }

  return (
    <section className="pp3941-timeline">
      <h3>Evidence timeline</h3>
      <div className="pp3941-fields">
        <label>Record type
          <select value={category} onChange={e => setCategory(e.target.value)}>
            {Object.entries(categories).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label>Event date
          <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        </label>
        <button type="button" onClick={addEvent}>Add entry</button>
      </div>
      <p role="status">{notice}</p>
      {!events.length && <p>No dates recorded yet. Keep names, addresses and document numbers out of this planner.</p>}
      <ol>{ordered(events).map(item => (
        <li key={item.date + item.category}>
          <time>{item.date}</time> · {categories[item.category]}{' '}
          <button type="button" aria-label={'Remove ' + categories[item.category] + ' ' + item.date}
            onClick={() => {
              setEvents(events.filter(entry => entry !== item))
              setNotice('Entry removed.')
            }}>Remove</button>
        </li>
      ))}</ol>
    </section>
  )
}
