import { useEffect, useRef, useState } from 'react'
import { safeHttpUrl } from '../../utils/safeContent'
import { blank, calendar, day, events, fields, guidance, iso, key, label, resume, revise, timeline, valid, version } from './calendar'
import './guide.css'

function Advice({ entry, now }) {
  const { warnings, refs } = guidance(entry, now)
  return <>
    {warnings.map(w => <p key={w}><strong>{w}</strong></p>)}
    <ul>{refs.map(s => <li key={s.url}>{s.text} <a href={safeHttpUrl(s.url)} target="_blank" rel="noopener noreferrer">{s.authority} · {s.name}</a>
      <small> · {s.effective} · Verified {s.verified}</small></li>)}</ul>
  </>
}

export default function VisaExpiry() {
  const [records, setRecords] = useState([])
  const [draft, setDraft] = useState(blank)
  const [editing, setEditing] = useState()
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(Date.now)
  const [online, setOnline] = useState(navigator.onLine)
  const form = useRef(null)
  const dates = events(records, now)

  useEffect(() => {
    function refresh() {
      const time = Date.now()
      setNow(time)
      setOnline(navigator.onLine)
      try {
        const raw = sessionStorage.getItem(key)
        if (raw && time - JSON.parse(raw)?.time >= day) {
          sessionStorage.removeItem(key)
          setMessage('Expired saved copy removed.')
        }
      } catch {
        setMessage('Local storage unavailable or damaged. You can still plan here.')
      }
    }
    refresh()
    const timer = setInterval(refresh, 60000)
    const names = ['online', 'offline', 'focus']
    names.forEach(name => window.addEventListener(name, refresh))
    return () => {
      clearInterval(timer)
      names.forEach(name => window.removeEventListener(name, refresh))
    }
  }, [])

  function reset() {
    setDraft(blank)
    setEditing(undefined)
  }

  function storage(action, time) {
    try {
      if (action === 'Save') {
        sessionStorage.setItem(key, JSON.stringify({ version, records, time }))
        setMessage('Saved on this tab. Save again after changes.')
      } else if (action === 'Resume') {
        const raw = sessionStorage.getItem(key)
        if (!raw) return setMessage('No saved calendar on this tab.')
        setRecords(resume(raw))
        reset()
        setMessage('Calendar restored.')
      } else {
        reset()
        setRecords([])
        sessionStorage.removeItem(key)
        setMessage('Calendar and saved copy cleared.')
      }
    } catch {
      setMessage('Storage blocked, full or saved copy damaged or expired. Check before leaving this tab.')
    }
  }

  function download(reminders) {
    try {
      const text = reminders ? calendar(records) : timeline(records)
      if (!text) return setMessage('No upcoming reminder dates. Review past targets now.')
      const link = document.createElement('a')
      const url = URL.createObjectURL(new Blob([text], { type: reminders ? 'text/calendar' : 'text/plain' }))
      link.href = url
      link.download = reminders ? 'reminders.ics' : 'timeline.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setMessage('Export unavailable. Try printing the checklist.')
    }
  }

  return <details className="visa-expiry">
    <summary>Visa and residence permit expiry calendar</summary>
    <p>Track each document and renewal deadline separately. Only the destination authority decides your status. Never assume an extension or grace period. Indian passport procedures and private booking policies are separate.</p>
    <p>Use dates from official records. Check local cutoffs with the issuer. Dates here use UTC. Never enter identifiers, passwords, codes or scans. Nothing is filed.</p>
    {!online && <p role="status">Offline. Keep this page open and check official links when connected.</p>}
    <form ref={form} onSubmit={event => {
      event.preventDefault()
      if (!valid(draft)) return setMessage('Check your selections, calendar date and whole days from 0 to 365.')
      setRecords(revise(records, draft, editing))
      setMessage(editing === undefined ? 'Record added. Add another to compare.' : 'Record updated. Check it again.')
      reset()
    }}>
      <div className="ve-fields">
        {Object.entries(fields).map(([id, [title, options]]) => <label key={id}>{title}
          <select required value={draft[id]} onChange={event => {
            const value = event.target.value
            const change = id === 'status' ? { date: '', lead: value === 'dated' ? blank.lead : '', notice: value === 'dated' ? blank.notice : '' } : {}
            setDraft({ ...draft, ...change, [id]: value })
          }}>
            <option value="" disabled>Choose…</option>
            {Object.entries(options).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>)}
        {draft.status === 'dated' && <>
          <label>Official date<input required type="date" value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></label>
          {Object.entries({ notice: 'Reminder days before', lead: 'Appointment lead time in days' }).map(([id, title]) =>
            <label key={id}>{title}<input required type="number" min="0" max="365" value={draft[id]} onChange={e => setDraft({ ...draft, [id]: e.target.value })} /></label>)}
        </>}
      </div>
      <p>Lead time means how early you want to start arranging an appointment. Both offsets are personal choices, independent of official deadlines.</p>
      {draft.country && draft.purpose && <Advice entry={draft} now={now} />}
      <button type="submit">{editing === undefined ? 'Add record' : 'Update record'}</button>
      {editing !== undefined && <button type="button" onClick={reset}>Cancel edit</button>}
    </form>
    <p role="status">{message}</p>
    <h2>Upcoming and past dates · {iso(now)} UTC</h2>
    {!records.length && <p>Add a record to start your calendar.</p>}
    <ol>{dates.map(e => <li key={e.index + e.topic}>
      <strong>{e.date} · {e.days < 0 ? 'Past date' : e.days === 0 ? 'Today' : e.days + ' days left'}</strong>
      {' · '}{e.topic} · #{e.index + 1} {label(records[e.index].at(-1).entry)}
    </li>)}</ol>
    {dates.some(e => e.days <= 0) && <p><strong>Review today’s and past dates now. Confirm urgent questions with the authority or qualified immigration counsel.</strong></p>}
    <div className="ve-cards">{records.map((history, index) => {
      const { entry, done } = history.at(-1)
      return <section key={index}>
        <h3>#{index + 1} {label(entry)}</h3>
        <strong>{entry.date || fields.status[1][entry.status]}</strong>
        <Advice entry={entry} now={now} />
        <label><input type="checkbox" checked={done} onChange={() => setRecords(revise(records, entry, index, !done))} /> Compared with official record</label>
        <button type="button" onClick={() => {
          setEditing(index)
          setDraft(entry)
          form.current.querySelector('select').focus()
        }}>Edit record {index + 1}</button>
        <details><summary>Change history ({history.length})</summary>
          <ol>{history.map(({ entry: old, at, done: checked }, i) =>
            <li key={i}>{new Date(at).toISOString()} · {label(old)} · {old.date ? old.date + ' · reminder ' + old.notice + ' days · lead ' + old.lead + ' days' : fields.status[1][old.status]} · {checked ? 'Checked' : 'Unchecked'}</li>)}</ol>
        </details>
      </section>
    })}</div>
    <div className="ve-actions">
      <p>Save keeps records and history on this tab for up to 24 hours. Resume replaces current changes. Clear removes all records and the snapshot. Avoid shared devices. Printed and text copies include dates and routes. Import reminders yourself. Calendar apps control alerts and receive only reminder dates and record numbers.</p>
      {['Save', 'Resume', 'Clear all'].map(action => <button key={action} type="button" disabled={action === 'Save' && !records.length} onClick={() => storage(action, Date.now())}>{action}</button>)}
      {!!records.length && <>
        <button type="button" onClick={e => {
          const panel = e.currentTarget.closest('details')
          panel.dataset.print = 'true'
          window.addEventListener('afterprint', () => { delete panel.dataset.print }, { once: true })
          window.print()
        }}>Print checklist</button>
        <button type="button" onClick={() => download(false)}>Download timeline</button>
        <button type="button" onClick={() => download(true)}>Export reminders (.ics)</button>
      </>}
    </div>
  </details>
}
