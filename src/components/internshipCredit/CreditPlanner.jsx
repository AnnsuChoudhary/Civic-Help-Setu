import { useState } from 'react'
import { approvals, hours, loads, milestones, modes, owners, reasons, reconcile, record, report } from './reconcile'
import './credit.css'

function Choice({ label, name, options }) {
  return <label>{label}<select name={name}><option value="">Unconfirmed</option>
    {options.map(option => <option key={option}>{option}</option>)}</select></label>
}

function Dates({ prefix }) {
  return <><label>Start date<input type="date" name={prefix + 'Start'} required={prefix === 'plan'} /></label>
    <label>End date<input type="date" name={prefix + 'End'} required={prefix === 'plan'} /></label></>
}

function Terms({ id }) {
  const actual = id === 'plan'
  return <fieldset><legend>{actual ? 'My placement and attendance evidence' : owners[id]}</legend>
    {!actual && <label>Document title or clause and revision<input name={id + 'Ref'} required maxLength={64} /></label>}
    <Dates prefix={id} />
    <Choice label="Workload" name={id + 'Load'} options={loads} />
    <Choice label="Work setting" name={id + 'Mode'} options={modes} />
    <label>{actual ? 'Recorded attendance total' : 'Minimum attendance total'}
      <input name={id + 'Total'} type="number" min="0" max="999999.99" step="0.01" /></label>
    <Choice label="Attendance unit" name={id + 'Unit'} options={hours} />
    <Choice label="Supervisor approval" name={id + 'Approval'} options={actual ? approvals : ['Required', 'Not required']} />
    {milestones.map((label, i) => <label key={label}>{label} {actual ? 'submitted' : 'due'}
      <input type="date" name={id + 'Task' + i} /></label>)}
  </fieldset>
}

export default function CreditPlanner() {
  const [history, setHistory] = useState([])
  const [index, setIndex] = useState(0)
  const [error, setError] = useState('')
  const [detailed, setDetailed] = useState(false)
  const [dirty, setDirty] = useState(false)
  const entry = history[index]
  const findings = entry ? reconcile(entry) : []

  function add(event) {
    event.preventDefault()
    try {
      const next = record(Object.fromEntries(new FormData(event.currentTarget)), history)
      setHistory([...history, next])
      setIndex(history.length)
      setDirty(false)
      setDetailed(false)
      setError('')
    } catch (problem) { setError(problem.message) }
  }

  function download() {
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([report(history, detailed)], { type: 'text/plain;charset=utf-8' }))
      link.download = 'internship-review.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      setDetailed(false)
    } catch { setError('Download unavailable. Review the questions below.') }
  }

  return <section className="card credit-planner" aria-labelledby="credit-heading">
    <h2 id="credit-heading">Reconcile internship requirements</h2>
    <p>Only your institution decides academic credit. Enter your planned dates and evidence, then copy each owner’s requirements from its document. Leave uncertain values blank. No automatic hour conversion.</p>
    <p>Keep names, IDs and private details out of references. Versions stay in memory until you leave or reload. Export before leaving.</p>
    <form autoComplete="off" onSubmit={add} onChange={() => { setDirty(true); setDetailed(false) }}>
      <Terms id="plan" />
      <fieldset><legend>Academic commitment to avoid (optional)</legend><Dates prefix="academic" /></fieldset>
      <fieldset><legend>Placement interruption (optional)</legend><Dates prefix="pause" /></fieldset>
      {Object.keys(owners).map(id => <Terms key={id} id={id} />)}
      {entry && <Choice key={history.length} label="Amendment reason" name="reason" options={reasons.slice(1)} />}
      <button className="btn btn-primary">{entry ? 'Record new version' : 'Create discrepancy report'}</button>
      <button type="button" className="btn btn-secondary" onClick={event => {
        event.currentTarget.form.reset()
        setHistory([]); setIndex(0); setError(''); setDetailed(false); setDirty(false)
      }}>Clear worksheet and history</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {entry && <>
      <h3>Discrepancy report</h3>
      <p role="status">Version {entry.version} · {findings.length} questions. {dirty && 'Unrecorded edits are excluded.'}</p>
      <label>View recorded version<select value={index} onChange={event => setIndex(Number(event.target.value))}>
        {history.map((item, i) => <option value={i} key={item.version}>v{item.version} · {item.reason}</option>)}
      </select></label>
      <p>Viewing history leaves the editable worksheet unchanged.</p>
      <details><summary>Recorded plan and source requirements</summary>
        {Object.entries({ plan: entry.plan, academic: entry.academic, pause: entry.pause, ...entry.rules }).map(([key, row]) =>
          <article key={key}><h4>{owners[key] || key}</h4>
            {Object.entries(row).map(([name, value]) => <div key={name}>{name} · {value || '—'}</div>)}</article>)}
      </details>
      {Object.entries(owners).map(([key, owner]) => {
        const rows = findings.filter(row => row.key === key)
        return <article key={key}><h4>{owner} · {entry.rules[key].reference}</h4>
          {rows.length ? <ul>{rows.map(row => <li key={row.issue}><strong>{row.issue}</strong> — {row.question}</li>)}</ul>
            : <p>No discrepancy flagged. Confirm with the owner.</p>}</article>
      })}
      <p>Default export contains questions and version numbers only. Questions may reveal placement circumstances. Keep the file private.</p>
      <label><input type="checkbox" checked={detailed} onChange={event => setDetailed(event.target.checked)} /> Include all entered details and references for every version</label>
      <button type="button" className="btn btn-secondary" onClick={download}>Download {detailed ? 'detailed' : 'redacted'} report · all versions</button>
    </>}
  </section>
}
