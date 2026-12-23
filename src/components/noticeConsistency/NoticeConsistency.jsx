import { useState } from 'react'
import { safeHttpUrl } from '../../utils/safeContent'
import { notices, decisions } from './notices'
import { approved, compare } from './pipeline'
import './consistency.css'

function Links({ notice }) {
  return <p>
    <a href={safeHttpUrl(notice.en.url)} target="_blank" rel="noopener noreferrer">Original · English</a>
    {' · '}<a href={safeHttpUrl(notice.hi.url)} target="_blank" rel="noopener noreferrer" hrefLang="hi">Published Hindi version</a>
  </p>
}

function Draft({ notice, rows }) {
  const [message, setMessage] = useState('')
  function prepare(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const fields = {}
    for (const { field, flags } of rows) {
      const decision = data.get(field)
      const summary = data.get(field + '-summary')?.trim()
      const reason = data.get(field + '-reason')?.trim()
      if (decision !== 'withhold' && (!summary || (flags.length && !reason))) {
        setMessage('Supply a summary and explain each correction, or withhold the field.')
        return
      }
      fields[field] = decision === 'withhold' ? { decision } : { decision, summary, reason }
    }
    const draft = { id: notice.id, action: 'pending', snapshot: JSON.stringify(notice), fields }
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }))
      link.download = notice.id + '-review.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      setMessage('Draft prepared. Independent editorial review is still required.')
    } catch { setMessage('Download unavailable. Keep this page open and retry.') }
  }
  return <form onSubmit={prepare} autoComplete="off">
    <h4>Prepare a review draft</h4>
    <p>Use public wording only. Exclude personal details. Downloading cannot publish a decision.</p>
    {rows.map(({ field, source, translation, flags }) => <fieldset key={field}>
      <legend>{field}</legend>
      <label>Decision<select name={field}>
        <option value="withhold">Withhold</option>
        {source && translation && (flags.length
          ? <option value="corrected">Correct after checking both notices</option>
          : <option value="confirmed">Confirm after checking both notices</option>)}
      </select></label>
      {source && translation && <>
        <label>Plain-language explanation<textarea maxLength={600} name={field + '-summary'} /></label>
        <label>Review reason<input maxLength={300} name={field + '-reason'} /></label>
      </>}
    </fieldset>)}
    <button type="submit" className="btn btn-secondary">Download pending review</button>
    <p role="status">{message}</p>
  </form>
}

export default function NoticeConsistency({ reviewer = false }) {
  const [id, setId] = useState(notices[0]?.id)
  const notice = notices.find(item => item.id === id)
  if (!notice) return <p>No bilingual programme notices are available.</p>
  const rows = compare(notice)
  const summaries = approved(notice, decisions)
  return <section className="card notice-consistency" aria-labelledby="programme-notice-title">
    <h2 id="programme-notice-title">Internship and fellowship notices</h2>
    <p>Selected public excerpts only. Automated checks can miss differences. Machine translation cannot establish a policy requirement.</p>
    <label>Notice pair<select value={id} onChange={event => setId(event.target.value)}>
      {notices.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></label>
    <p>Press Information Bureau · Revision {notice.revision} · Checked {notice.checked}</p>
    <Links notice={notice} />
    <p role="status">{summaries.length ? summaries.length + ' reviewed explanations' : 'No approved explanation yet. Check both originals.'}</p>
    {rows.map(row => {
      const summary = summaries.find(item => item.field === row.field)
      return <article key={row.field}>
        <h3>{row.field}</h3>
        <div className="notice-columns">
          <div><strong>English excerpt</strong><p>{row.source || 'Not extracted'}</p></div>
          <div><strong>Hindi excerpt</strong>{row.translation ? <p lang="hi">{row.translation}</p> : <p>Not extracted</p>}</div>
          {summary && <div><strong>Human reviewed · {summary.date}</strong><p>{summary.summary}</p><Links notice={notice} /></div>}
        </div>
        <p>{row.flags.length ? 'Check manually · ' + row.flags.join(', ') : 'No automated mismatch detected. Verify context.'}</p>
      </article>
    })}
    {reviewer && <details><summary>Reviewer workspace and decision history</summary>
      {decisions.filter(entry => entry.id === id).map((entry, i) =>
        <p key={i}>{entry.date} · {entry.action} · {entry.reviewer}</p>)}
      <Draft key={id} notice={notice} rows={rows} />
    </details>}
  </section>
}
