import { useState } from 'react'
import { rules, cases } from './catalog'
import { reviews } from './reviews'
import { diagnostics, run } from './engine'
import { release } from './publication'
import { safeHttpUrl } from '../../utils/safeContent'
import './lab.css'

export default function EducationLab() {
  const [id, setId] = useState(rules[0].id)
  const [filter, setFilter] = useState('all')
  const [results, setResults] = useState(() => run(rules, cases))
  const rule = rules.find(item => item.id === id)
  const suite = results.filter(row => row.programme === id)
  const visible = suite.filter(row => filter === 'all' || (filter === 'review' ? row.outcome === 'needs-review' : !row.pass))
  const approved = release(rules, cases, reviews, new Date().toISOString().slice(0, 10)).find(item => item.id === id)
  return <section className="education-lab" aria-labelledby="education-lab-title">
    <h4 id="education-lab-title">Student programme simulations</h4>
    <p>Historical notice checks using fictional cases only. Matches and outside describe the modelled clauses. Neither predicts admission or an award.</p>
    {diagnostics(rules).map(issue => <p key={issue} role="alert">{issue}</p>)}
    <label>Programme <select value={id} onChange={event => { setId(event.target.value); setFilter('all') }}>
      {rules.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></label>
    <p>Version {rule.version} · Simulation window {rule.from} – {rule.through} {rule.cutoff}</p>
    <a href={safeHttpUrl(rule.source)} target="_blank" rel="noopener noreferrer">{rule.section}</a> · Checked {rule.checked}
    <details><summary>Rules, evidence and draft explanation</summary>
      <ul>{rule.branches.map(branch => <li key={branch.tracks[0]}>{branch.tracks.join(', ')} · {branch.clauses.map(c => c.join(' ')).join(' / ')}</li>)}</ul>
      <p>Exceptions · {rule.exceptions.map(item => item.reason).join(', ')}</p>
      <p>Evidence · {rule.evidence.join(', ')}</p>
      <p>Draft · {rule.draft}</p>
    </details>
    <p>{approved ? 'Expert expectations and explanation approved on ' + approved.reviewed : 'Provisional expectations · human sign-off required. Publication blocked.'}</p>
    <label>Results <select value={filter} onChange={e => setFilter(e.target.value)}>
      <option value="all">All cases</option><option value="review">Needs review</option><option value="different">Mismatches</option>
    </select></label>
    <button type="button" className="btn btn-secondary" onClick={() => setResults(run(rules, cases))}>Run regression suite</button>
    <p role="status">{visible.length} shown · {suite.filter(row => !row.pass).length} mismatches · {suite.filter(row => row.outcome === 'needs-review').length} need review</p>
    {!visible.length && <p>No matching cases. Select all cases to reset.</p>}
    {visible.map(row => <details key={row.label}>
      <summary>{row.label} · {row.pass ? 'As expected' : 'Mismatch'} · {row.outcome}</summary>
      <p>{row.date} · Expected {row.expected} · Computed {row.outcome}</p>
      <p>Fictional input · {JSON.stringify(row.profile)}</p>
      <ol>{row.trace.map((step, i) => <li key={i}>{step}</li>)}</ol>
    </details>)}
  </section>
}
