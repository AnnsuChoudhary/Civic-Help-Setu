import { useState } from 'react'
import { safeHttpUrl } from '../../utils/safeContent'
import { calendar, compare, indiaToday, notices, schedule } from './calendar.js'
import './planner.css'

function Boundary({ date, items }) {
  const source = items.find(item => !item.personal && item.url && [item.start, item.end].includes(date))
  return source ? <Source url={source.url}>{date}</Source> : <span>{date} (your date)</span>
}

function Source({ url, children }) {
  return <a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{children}</a>
}

export default function CalendarPlanner() {
  const [ids, setIds] = useState([])
  const [personal, setPersonal] = useState({ start: '', end: '', mode: 'preference', name: 'My academic calendar' })
  const [blocks, setBlocks] = useState({})
  const [error, setError] = useState(false)
  const selected = notices.filter(item => ids.includes(item.id))
  const today = indiaToday()
  const incomplete = Boolean(personal.start) !== Boolean(personal.end)
  const invalid = incomplete || (personal.end && personal.start > personal.end)
  const periods = selected.map(item => schedule(item, blocks[item.id]) || item)
  const items = personal.start && !invalid ? [...periods, personal] : periods
  const pairs = compare(items)
  const reports = selected.filter(item => item.joining && items.some(other =>
    other.id !== item.id && other.mode !== 'disputed' && other.start <= item.joining && other.end >= item.joining))
  const available = selected.filter(item => item.mode !== 'disputed')
  function download() {
    try {
      const blob = new Blob([calendar(available)], { type: 'text/calendar;charset=utf-8' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'programme-dates.ics'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      setError(false)
    } catch { setError(true) }
  }
  return <section className="card internship-calendar" aria-labelledby="calendar-heading">
    <h2 id="calendar-heading">Compare programme calendars</h2>
    <p>Select programmes to compare with each other or your studies. Dates include both endpoints. Past cycles are for reference only. No ranking, endorsement or place is guaranteed.</p>
    <p>Official notices checked 23 December 2026. Updates appear here after manual review. Confirm revisions with coordinators.</p>
    <div className="programme-grid">{notices.map(item => <article key={item.id}>
      <label><input type="checkbox" checked={ids.includes(item.id)} onChange={event =>
        setIds(event.target.checked ? [...ids, item.id] : ids.filter(id => id !== item.id))} /> <strong>{item.name}</strong></label>
      <p>{item.deadlines.at(-1) < today && 'Past · '}Deadline <Source url={item.url}>{item.deadlines.at(-1)} {item.cutoff}</Source></p>
      {item.deadlines.length > 1 && <p className="calendar-alert"><strong>Deadline extended</strong> · Previous dates {item.deadlines.slice(0, -1).map(date => <Source key={date} url={item.url}>{date} </Source>)}</p>}
      {item.mode === 'disputed' && <strong className="calendar-alert">Conflicting notice</strong>}
      <p><Source url={item.url}>{item.start} – {item.end}</Source></p>
      {item.joining && <p>Round 1 reporting · <Source url={item.joiningUrl}>{item.joining}</Source></p>}
      <p>{item.detail}</p>
      {item.fullTime && ids.includes(item.id) && <fieldset>
        <legend>My confirmed full-time dates (optional)</legend>
        {['start', 'end'].map(key => <label key={key}>Block {key}
          <input type="date" min={item.start} max={item.end} value={blocks[item.id]?.[key] || ''}
            onChange={e => setBlocks({ ...blocks, [item.id]: { ...blocks[item.id], [key]: e.target.value } })} />
        </label>)}
        {!schedule(item, blocks[item.id]) && <p role="alert">Check both dates against the window and duration. Comparing the published window until corrected.</p>}
      </fieldset>}
    </article>)}</div>
    <fieldset><legend>My academic calendar (optional, private)</legend>
      <label>Commitment <select value={personal.mode} onChange={e => setPersonal({ ...personal, mode: e.target.value })}>
        <option value="preference">Preferred time off</option><option value="required">Required full-time attendance</option>
      </select></label>
      {['start', 'end'].map(key => <label key={key}>{key === 'start' ? 'First day' : 'Last day'}
        <input type="date" min="1000-01-01" max="9999-12-31" value={personal[key]} onChange={e => {
          if (e.target.validity.valid) setPersonal({ ...personal, [key]: e.target.value })
        }} /></label>)}
      {invalid && <p role="alert">Enter both dates with the last day on or after the first.</p>}
    </fieldset>
    <h3>Schedule checks</h3>
    <p role="status">{invalid ? 'Personal dates excluded.' : available.length + Number(!!personal.start) < 2
      ? 'Select two comparable schedules.' : pairs.length ? pairs.length + ' overlaps to review.' : 'No attendance overlap found in the available periods.'}</p>
    {reports.map(item => <p className="calendar-alert" key={item.id}>Possible reporting clash · <Source url={item.joiningUrl}>{item.joining}</Source> falls inside another period. Confirm whether round-one reporting applies.</p>)}
    {pairs.map(({ a, b, kind, start, end }) => <article key={a.name + b.name}>
      <strong>{kind}</strong>
      <p>{[a, b].map(item => item.url ? <Source key={item.id} url={item.url}>{item.name} </Source> : item.name)}</p>
      <p>Calculated intersection · <Boundary date={start} items={[a, b]} /> – <Boundary date={end} items={[a, b]} /></p>
      {kind.startsWith('Incompatible') && <p>Ask both coordinators whether a different block is allowed before accepting both commitments.</p>}
    </article>)}
    {!!selected.length && <><h3>Questions for coordinators</h3>
      <ul>{selected.map(item => <li key={item.id}>{item.name} · {item.question}</li>)}</ul></>}
    <p>Export includes selected official dates as all-day references. Check cutoff times separately. Private dates and disputed notices stay out of the file.</p>
    <button type="button" className="btn btn-secondary" disabled={!available.length} onClick={download}>Download calendar (.ics)</button>
    {error && <p role="alert">Download unavailable. Use the page’s print option.</p>}
  </section>
}
