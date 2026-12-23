import { useState } from 'react'
import { safeHttpUrl } from '../../utils/safeContent'
import { documents, filterIndex, publish } from './index.js'
import './appeals.css'

const labels = { benefits: 'Benefit', issue: 'Issue', authority: 'Authority', type: 'Document type', date: 'Document date' }

export default function AppealIndex() {
  const [filters, setFilters] = useState({})
  const rows = documents.map(row => publish(row)).filter(Boolean)
  const matches = filterIndex(rows, filters)
  return <section className="card education-appeals" aria-labelledby="appeal-heading">
    <h2 id="appeal-heading">Education benefit appeal index</h2>
    <p>Find the document for your institution and academic session. Check the original for deadlines and any newer instructions. This index cannot determine eligibility or predict a decision.</p>
    <p>Original records may identify individuals. Avoid sharing personal details from them.</p>
    <div className="appeal-filters">
      {Object.entries(labels).map(([key, label]) => <label key={key}>{label}
        <select className="input-field" value={filters[key] || ''} onChange={event =>
          setFilters({ ...filters, [key]: event.target.value })}>
          <option value="">All</option>
          {[...new Set(rows.flatMap(row => row[key]))].sort().map(value => <option key={value}>{value}</option>)}
        </select>
      </label>)}
    </div>
    <button type="button" className="btn btn-secondary" onClick={() => setFilters({})}>Clear filters</button>
    <p role="status">{matches.length ? matches.length + ' documents found' : 'No matching documents. Clear filters to see other routes.'}</p>
    {rows.length < documents.length && <p role="alert">Some records are unavailable pending source checks.</p>}
    {matches.map(row => <article key={row.id}>
      <strong>{row.type}</strong> · <time dateTime={row.date}>{row.date}</time> · {row.authority}
      <h3>{row.title}</h3>
      <p>{row.benefits.join(' / ')} · {row.issue}</p>
      <p>{row.scope}</p>
      {row.lesson ? <p>{row.lesson} · Reviewed {row.reviewedOn}</p> : <p>Plain-language review pending. Read the original before acting.</p>}
      <a href={safeHttpUrl(row.url)} target="_blank" rel="noopener noreferrer">{row.citation} (PDF)</a>
      <p>Source checked {row.checked}</p>
    </article>)}
  </section>
}
