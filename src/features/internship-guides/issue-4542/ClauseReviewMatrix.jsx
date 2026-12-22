import { useMemo, useState } from 'react';
import './clause-review-matrix.css';

const CLAUSES = [
  { id: 'duration', name: 'Duration and extension', group: 'Commitment', prompt: 'Is the start date, end date and any extension process written clearly?', concern: 'An open-ended commitment can make it difficult to understand when the placement ends.', ask: 'Can the agreement state a definite end date and explain how any extension is mutually approved?' },
  { id: 'bond', name: 'Minimum service or bond period', group: 'Commitment', prompt: 'Does the clause specify a minimum period, the reason for it and the exact consequence of early exit?', concern: 'A broad repayment promise may not explain the basis or calculation of the amount.', ask: 'What specific cost is being recovered, how is it evidenced, and when does the obligation reduce or end?' },
  { id: 'training', name: 'Training-cost recovery', group: 'Money', prompt: 'Are actual training costs itemised and distinguishable from ordinary business expenses?', concern: 'A lump sum without explanation is difficult to assess.', ask: 'Please provide an itemised explanation and supporting policy for each proposed recoverable cost.' },
  { id: 'deposit', name: 'Security deposit or advance payment', group: 'Money', prompt: 'Is a deposit requested, who holds it, when is it returned and what deductions are permitted?', concern: 'An unexplained deposit or pressure to pay before verification is a warning sign.', ask: 'Please identify the written basis, refund date and independent receipt process. Do not pay under pressure.' },
  { id: 'notice', name: 'Notice and termination', group: 'Exit', prompt: 'Can both sides end the arrangement, and are notice periods and handover expectations clear?', concern: 'One-sided or unclear exit terms can create avoidable disputes.', ask: 'Can the same notice and handover rules be explained for both parties, including host-initiated termination?' },
  { id: 'stipend', name: 'Stipend and deductions', group: 'Money', prompt: 'Are the amount, payment date, eligibility conditions and permitted deductions stated?', concern: 'Unclear payment conditions can create disagreements about amounts due.', ask: 'Please confirm the gross amount, payment schedule, attendance rule and any authorised deductions.' },
  { id: 'hours', name: 'Working hours and leave', group: 'Working conditions', prompt: 'Are expected hours, breaks, weekly rest and leave arrangements explained?', concern: 'An internship label should not be used to obscure the actual work arrangement.', ask: 'Please share the applicable schedule, leave policy and contact for reporting excessive hours.' },
  { id: 'role', name: 'Role and learning objectives', group: 'Learning', prompt: 'Are duties, supervision, learning outcomes and review arrangements described?', concern: 'A vague role can turn a learning placement into undefined work.', ask: 'Can the role description and named supervisor be attached to the agreement?' },
  { id: 'ip', name: 'Intellectual property', group: 'Ownership', prompt: 'Does the agreement explain ownership of assigned work and pre-existing personal projects?', concern: 'Overbroad wording may appear to cover unrelated work or personal creations.', ask: 'Can the clause distinguish assigned deliverables from pre-existing work and unrelated personal projects?' },
  { id: 'confidentiality', name: 'Confidentiality and data', group: 'Privacy', prompt: 'Does it define confidential information, permitted use, retention and return/deletion?', concern: 'A broad clause may not explain ordinary academic discussion or safe portfolio use.', ask: 'What information is confidential, what can be discussed in an academic setting, and how is data returned?' },
  { id: 'noncompete', name: 'Post-placement restrictions', group: 'Restrictions', prompt: 'Does it restrict future study, work, clients or competitors after the internship?', concern: 'A restriction may be broader than the stated training or confidentiality purpose.', ask: 'What legitimate information or interest does this restriction protect, and can it be narrowed?' },
  { id: 'disputes', name: 'Governing law and dispute route', group: 'Process', prompt: 'Does it identify the relevant location, contact and dispute-resolution process?', concern: 'A distant or unclear forum can make it harder to seek help.', ask: 'Which office receives concerns and which jurisdiction or procedure is intended to apply?' },
];

const GROUPS = ['All', 'Commitment', 'Money', 'Exit', 'Working conditions', 'Learning', 'Ownership', 'Privacy', 'Restrictions', 'Process'];

export function getClauseSummary(reviewed) {
  const total = CLAUSES.length;
  const count = CLAUSES.filter((item) => reviewed.includes(item.id)).length;
  return { total, reviewed: count, remaining: total - count, percent: total ? Math.round((count / total) * 100) : 0 };
}

export default function ClauseReviewMatrix() {
  const [group, setGroup] = useState('All');
  const [query, setQuery] = useState('');
  const [reviewed, setReviewed] = useState([]);
  const [expanded, setExpanded] = useState('bond');
  const summary = useMemo(() => getClauseSummary(reviewed), [reviewed]);
  const visible = useMemo(() => CLAUSES.filter((item) => {
    const matchesGroup = group === 'All' || item.group === group;
    const matchesQuery = [item.name, item.group, item.prompt, item.concern, item.ask].join(' ').toLowerCase().includes(query.trim().toLowerCase());
    return matchesGroup && matchesQuery;
  }), [group, query]);
  const toggleReviewed = (id) => setReviewed((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const reset = () => { setReviewed([]); setGroup('All'); setQuery(''); setExpanded('bond'); };

  return (
    <section className="ig-card ig-clause-matrix" aria-labelledby="clause-matrix-title">
      <h2 id="clause-matrix-title">Agreement clause review matrix</h2>
      <p className="ig-muted">Use these prompts to identify questions for the organisation or a qualified adviser. A flagged clause is not automatically unlawful, and this tool does not assess enforceability.</p>
      <div className="ig-heading-row"><strong>{summary.reviewed} of {summary.total} clause areas reviewed</strong><span>{summary.percent}%</span></div>
      <div className="ig-progress" role="progressbar" aria-label="Agreement clause review progress" aria-valuemin="0" aria-valuemax={summary.total} aria-valuenow={summary.reviewed}><span style={{ width: summary.percent + '%' }} /></div>
      <div className="ig-grid">
        <label>Filter by topic<select value={group} onChange={(event) => setGroup(event.target.value)}>{GROUPS.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Search clause terms<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search wording or questions" /></label>
      </div>
      <div className="ig-steps">
        {visible.map((item) => <article className="ig-step" key={item.id} style={{ display: 'block' }}>
          <div className="ig-heading-row"><label><input type="checkbox" checked={reviewed.includes(item.id)} onChange={() => toggleReviewed(item.id)} /> <b>{item.name}</b></label><small>{item.group}</small></div>
          <p>{item.prompt}</p>
          <button type="button" className="ig-secondary" aria-expanded={expanded === item.id} onClick={() => setExpanded((current) => current === item.id ? '' : item.id)}>{expanded === item.id ? 'Hide review prompts' : 'Show review prompts'}</button>
          {expanded === item.id && <div className="ig-muted"><p><strong>Why to review:</strong> {item.concern}</p><p><strong>Question to ask:</strong> {item.ask}</p></div>}
        </article>)}
        {!visible.length && <p className="ig-muted" role="status">No clauses match the selected filters.</p>}
      </div>
      <div className="ig-actions"><button type="button" className="ig-secondary" onClick={reset}>Reset clause review</button><span className="ig-muted">{summary.remaining} areas still to review</span></div>
    </section>
  );
}
