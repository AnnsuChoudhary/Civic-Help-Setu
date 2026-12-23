import { useState } from 'react'
import { safeHttpUrl } from '../../utils/safeContent'
import { services, standard, checked, compare, today } from './standards'
import totals from './totals.json'
import './dashboard.css'

const empty = { submitted: '', received: '', state: '', holidays: [], confirmed: false }
const key = 'student-delay-v1'

function Notice({ version }) {
  return <a href={safeHttpUrl(version.url)} target="_blank" rel="noopener noreferrer">Official notice · {version.issued}</a>
}

export default function DelayDashboard() {
  const [id, setId] = useState('')
  const [input, setInput] = useState(empty)
  const [holiday, setHoliday] = useState('')
  const [message, setMessage] = useState('')
  const [generation, setGeneration] = useState(0)
  const service = services[id]
  const current = service?.versions.at(-1)
  const now = today()
  let result
  if (service && input.submitted) {
    try { result = compare(id, input, now) }
    catch (error) { result = { error: error.message } }
  }

  function reset(next, values = empty) {
    setId(next)
    setInput(values)
    setHoliday('')
    setMessage('')
    setGeneration(n => n + 1)
  }

  function storage(action) {
    try {
      if (action === 'clear') {
        reset('')
        localStorage.removeItem(key)
        setMessage('Local record removed.')
      } else if (action === 'save') {
        localStorage.setItem(key, JSON.stringify({ id, input, savedOn: now, version: current.issued }))
        setMessage('One local snapshot saved. Save again to update it.')
      } else {
        const raw = localStorage.getItem(key)
        if (!raw) return setMessage('No saved record on this device.')
        const saved = JSON.parse(raw)
        const data = saved.input
        if (!Array.isArray(data.holidays) || !data.holidays.every(x => typeof x === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(x)) ||
            typeof data.confirmed !== 'boolean' || typeof data.received !== 'string' ||
            !['', 'complete', 'incomplete', 'exception'].includes(data.state)) throw Error()
        if (saved.savedOn !== now || saved.version !== services[saved.id]?.versions.at(-1).issued) data.confirmed = false
        compare(saved.id, data, now)
        reset(saved.id, Object.fromEntries(Object.keys(empty).map(k => [k, data[k]])))
        setMessage(saved.version === services[saved.id].versions.at(-1).issued
          ? 'Record restored.' : 'Notice changed since saving. Check the updated timeline and your dates.')
      }
    } catch { setMessage('Local storage is unavailable or invalid. Continue manually or clear the saved record.') }
  }

  return <section className="card delay-dashboard" aria-labelledby="delay-title">
    <h2 id="delay-title">Student service timelines</h2>
    <p>Compare published commitments with your own records. Passing a date does not establish a violation or entitlement.</p>
    <label>Service and scope<select value={id} onChange={e => reset(e.target.value)}>
      <option value="">Select a service</option>
      {Object.entries(services).map(([value, item]) => <option key={value} value={value}>{item.title}</option>)}
    </select></label>
    {service && <>
      <article>
        <h3>Official standard · {standard(service)}</h3>
        <p>{service.office}</p><p>{service.scope}</p>
        <Notice version={current} /> · Checked {checked}
        <details><summary>Source history ({service.versions.length})</summary>
          {service.versions.map((v, i) => <p key={v.issued}>v{i + 1} · {v === current ? 'Latest indexed' : 'Superseded'} · <Notice version={v} /> {v.cutoff && ' · cutoff ' + v.cutoff}</p>)}
        </details>
      </article>
      <fieldset><legend>Your dates · private</legend>
        <label>Submission<input type="date" max={now} value={input.submitted} onChange={e => setInput({ ...input, submitted: e.target.value })} /></label>
        <label>Acknowledgement confirming receipt (optional)<input type="date" max={now} value={input.received} onChange={e => setInput({ ...input, received: e.target.value, confirmed: false })} /></label>
        <label>Application status<select value={input.state} onChange={e => setInput({ ...input, state: e.target.value })}>
          <option value="">Unsure</option><option value="complete">Complete and in scope</option>
          <option value="incomplete">Incomplete</option><option value="exception">Paused or exception reported</option>
        </select></label>
        {service.basis === 'working' && <>
          <label>Gazetted holiday from institute calendar<input type="date" max={now} value={holiday} onChange={e => { setHoliday(e.target.value); setInput({ ...input, confirmed: false }) }} /></label>
          <button type="button" disabled={!holiday || holiday > now} onClick={() => {
            setInput({ ...input, holidays: [...new Set([...input.holidays, holiday])], confirmed: false })
            setHoliday('')
          }}>Add holiday</button>
          {input.holidays.map(date => <button type="button" key={date} onClick={() =>
            setInput({ ...input, holidays: input.holidays.filter(x => x !== date), confirmed: false })}>Remove {date}</button>)}
          <label><input type="checkbox" disabled={!!holiday} checked={input.confirmed} onChange={e => setInput({ ...input, confirmed: e.target.checked })} /> I checked holidays through today, including if there were none.</label>
        </>}
      </fieldset>
      <div role="status">{result?.error || (result ? <>
        <p>{result.elapsed} calendar days since submission · as of {now} in India</p>
        {result.count !== undefined && <p>Estimate · {result.count} {service.basis === 'working' ? 'working' : 'calendar'} days after receipt, excluding receipt day.</p>}
        <strong>{result.message}</strong>
      </> : 'Enter your submission date to compare.')}</div>
      <fieldset key={generation}><legend>Follow-up checklist</legend>
        <label><input type="checkbox" /> Match the scope and version against the <Notice version={current} />.</label>
        <label><input type="checkbox" /> Keep your submission and receipt proof privately.</label>
        <label><input type="checkbox" /> Ask {service.office} to confirm outstanding steps, exceptions and the next update.</label>
      </fieldset>
      <h3>Moderated public delay reports</h3>
      <p>{totals[id] ? 'At least ' + totals[id] + ' reviewed reports. These are reports, not findings.' : 'No publishable aggregate. Small groups are withheld.'}</p>
    </>}
    <p>Changing services clears working dates. Save stores one record in this browser until cleared or replaced. Avoid shared devices. No dates or reports are submitted.</p>
    <button type="button" disabled={!result || !!result.error} onClick={() => storage('save')}>Save locally</button>
    <button type="button" onClick={() => storage('resume')}>Resume</button>
    <button type="button" onClick={() => storage('clear')}>Clear dates and saved record</button>
    <p role="status">{message}</p>
  </section>
}
