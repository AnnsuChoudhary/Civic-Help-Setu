import { useEffect, useMemo, useState } from 'react';
import {
  buildSubmissionDraft, catalogueSnapshots, noticeTiming, NOTICE_MONITOR_SOURCES, snapshotChanges, snapshotFreshness,
  validateMonitorCorrection, validateProof,
} from '../../services/hearingNoticeMonitor';
import './HearingNoticeMonitor.css';

const steps = [
  'Read the original notice and check for corrigenda.',
  'Confirm the receiving office, deadline and accepted channel.',
  'Review the comment and remove unnecessary personal information.',
  'If you submit independently, keep the acknowledgement.',
];
const channels = [['portal', 'Portal'], ['counter', 'In person'], ['post', 'Post'], ['email', 'Email'], ['other', 'Other']];
const blankProof = { date: '', channel: 'other', suffix: '' };
const blankCorrection = { reason: 'amendment', url: '', note: '' };
const indiaDate = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);

function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'hearing-readiness.txt'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function NoticeDetail({ group, language, today }) {
  const n = group.current;
  const [reference, setReference] = useState('');
  const [grounds, setGrounds] = useState('');
  const [request, setRequest] = useState('');
  const [draft, setDraft] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [checked, setChecked] = useState([]);
  const [proof, setProof] = useState(blankProof);
  const [proofs, setProofs] = useState([]);
  const [correction, setCorrection] = useState(blankCorrection);
  const [corrections, setCorrections] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const update = (setter, patch) => setter(old => ({ ...old, ...patch }));
  const report = (text, failed = false) => { setError(failed ? text : ''); setMessage(failed ? '' : text); };
  const output = n ? [
    'Private hearing readiness — no submission made', n.title, n.authority, 'Source: ' + n.url,
    'Snapshot revision ' + n.revision + ' · checked ' + n.checked,
    'Hearing: ' + (n.hearingDate || 'unknown'), 'Venue: ' + (n.venue || 'unknown'),
    'Deadline: ' + (n.deadline || 'unknown'), 'Participation: ' + n.participation,
    'Checklist', ...steps.map((s, i) => (checked.includes(i) ? '[x] ' : '[ ] ') + s),
    'Editable comment', draft, 'User-recorded proof', ...proofs.map(p => [p.date, p.channel, p.suffix].join(' · ')),
    'Local correction notes', ...corrections.map(c => [c.reason, c.url, c.note].join(' · ')),
  ].join('\n') : '';

  function prepare(event) {
    event.preventDefault();
    const result = buildSubmissionDraft(n, { reference, grounds, request });
    if (!result.ok) return report(result.error, true);
    if (draft && !window.confirm('Replace the current editable draft?')) return;
    setDraft(result.text); setReviewed(false); report('Draft prepared for your review.');
  }
  function addProof(event) {
    event.preventDefault();
    const result = validateProof(proof, today);
    if (!result.ok) return report(result.error, true);
    setProofs(old => [...old, result.value]); setProof(blankProof); setReviewed(false);
    report('User-reported proof recorded locally. The authority has not confirmed it here.');
  }
  function addCorrection(event) {
    event.preventDefault();
    const result = validateMonitorCorrection(correction);
    if (!result.ok) return report(result.error, true);
    setCorrections(old => [...old, { ...result.value, recorded: today }]);
    setCorrection(blankCorrection); setReviewed(false);
    report('Correction saved locally for review. The source snapshot remains unchanged.');
  }

  const correctionForm = <section><h4>Report a source correction</h4>
    <p>Record a possible amendment, inaccessible document or conflict for manual follow-up.
      This local note does not change the official snapshot or reach the authority.</p>
    <form onSubmit={addCorrection}>
      <label>Reason<select value={correction.reason} onChange={e => update(setCorrection, { reason: e.target.value })}>
        <option value="amendment">New or amended notice</option><option value="broken">Document inaccessible</option>
        <option value="conflict">Conflicting information</option><option value="other">Other correction</option></select></label>
      <label>Official source link<input required type="url" value={correction.url} onChange={e => update(setCorrection, { url: e.target.value })} /></label>
      <label>Brief correction note<textarea required maxLength={600} value={correction.note}
        onChange={e => update(setCorrection, { note: e.target.value })} /></label>
      <button>Record correction for review</button>
    </form>
    <p role="status">{message}</p>{error && <p role="alert">{error}</p>}
  </section>;
  if (!n) return <div className="hn-detail">
    <p role="alert">Conflicting snapshots or duplicate source records require maintainer review.
      No current notice fields are selected.</p>
    <ul>{group.snapshots.map(s => <li key={s.revision}>Revision {s.revision} ·
      {' '}<a href={s.url}>Source document</a></li>)}</ul>
    {correctionForm}
    {corrections.map((c, i) => <p key={i}>Local proposal · {c.recorded} · {c.reason} ·
      {' '}<a href={c.url}>Proposed source</a> · {c.note}</p>)}
  </div>;
  return <div className="hn-detail">
    <h3>{n.title}</h3>
    <p><strong>Issuing authority</strong> {n.authority}</p>
    <p><strong>Source snapshot</strong> Revision {n.revision} · checked {n.checked} · issued {n.issued || 'unknown'}</p>
    {snapshotFreshness(n.checked, today) !== 'within review interval' &&
      <p role="status">Source review due or date uncertain. Check the original notice before relying on this snapshot.</p>}
    <p><a href={n.url}>{n.sourceKind === 'listing' ? 'Official notice listing' : 'Original document'}</a>
      {n.catalogueUrl !== n.url && <> · <a href={n.catalogueUrl}>Authority listing</a></>}</p>
    <blockquote lang="en">{n.excerpt}</blockquote>
    <p>Official excerpt · consult the original for full wording and amendments.</p>
    <p><strong>Non-official summary</strong> <span lang={language}>{n.summary[language] || n.summary.en}</span></p>
    <dl>
      <dt>Scheduled hearing</dt><dd>{n.hearingDate || 'Unknown'}</dd>
      <dt>Venue</dt><dd>{n.venue || 'Unknown'}</dd>
      <dt>Participation method · summary</dt><dd>{n.participation}</dd>
      <dt>Accessibility arrangements</dt><dd>{n.accessibility || 'Not stated in this snapshot — confirm with the authority'}</dd>
      <dt>Submission deadline</dt><dd>{n.deadline || 'Unknown — confirm with the authority'}</dd>
      {n.listingFrom && <><dt>Website listing period only</dt><dd>{n.listingFrom} to {n.listingTo || 'unknown'}</dd></>}
    </dl>
    <p role="status">{noticeTiming(n, today)}{corrections.length > 0 && ' · Local correction pending review'}</p>
    {corrections.length > 0 && <p role="alert">These snapshot details may be outdated or inaccessible.
      Confirm them with the issuing authority before acting.</p>}
    <details><summary>Source snapshot history</summary>
      <ol>{group.snapshots.map((s, i) => <li key={s.revision}>Revision {s.revision} · checked {s.checked} ·
        {' '}<a href={s.url}>Source document</a><p>{s.excerpt}</p>
        {snapshotChanges(group.snapshots[i - 1], s).map(change => <p key={change.field}>
          {change.field}: {change.before || 'unknown'} → {change.after || 'unknown'}
        </p>)}</li>)}</ol>
      {corrections.map((c, i) => <p key={i}>Local proposal · {c.recorded} · {c.reason} ·
        {' '}<a href={c.url}>Proposed source</a> · {c.note}</p>)}
    </details>
    <section><h4>Submission readiness checklist</h4>
      {steps.map((s, i) => <label key={s}><input type="checkbox" checked={checked.includes(i)}
        onChange={e => { setChecked(old => e.target.checked ? [...old, i] : old.filter(x => x !== i)); setReviewed(false); }} /> {s}</label>)}
    </section>
    <section><h4>Draft a citizen comment</h4>
      <form onSubmit={prepare}>
        <label>Source passage or section reference<input required maxLength={240} value={reference} onChange={e => setReference(e.target.value)} /></label>
        <label>Grounds and evidence<textarea required maxLength={4000} value={grounds} onChange={e => setGrounds(e.target.value)} /></label>
        <label>Requested action<textarea required maxLength={4000} value={request} onChange={e => setRequest(e.target.value)} /></label>
        <button>Prepare editable draft</button>
      </form>
      {draft && <label>Editable comment<textarea rows={8} value={draft}
        onChange={e => { setDraft(e.target.value); setReviewed(false); }} /></label>}
    </section>
    <section><h4>Proof-of-submission log</h4>
      <p>Record only an action you took independently. This hub does not file or verify submissions.
        Use only a short masked suffix, never a full receipt or personal identifier.</p>
      <form onSubmit={addProof}>
        <label>Submission date<input required type="date" max={today} value={proof.date} onChange={e => update(setProof, { date: e.target.value })} /></label>
        <label>Channel<select value={proof.channel} onChange={e => update(setProof, { channel: e.target.value })}>
          {channels.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Optional masked suffix (up to 8 letters or digits)<input maxLength={8} value={proof.suffix}
          onChange={e => update(setProof, { suffix: e.target.value })} /></label>
        <button>Record local proof</button>
      </form>
      <ul>{proofs.map((p, i) => <li key={i}>{p.date} · {p.channel} · {p.suffix || 'No suffix'} · user-reported</li>)}</ul>
    </section>
    {correctionForm}
    <label><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />
      I reviewed the wording and private details before exporting.</label>
    <button disabled={!reviewed} onClick={() => download(output)}>Download private readiness summary</button>
  </div>;
}

export default function HearingNoticeMonitor({ language = 'en', records = NOTICE_MONITOR_SOURCES }) {
  const catalogue = useMemo(() => {
    try { return { groups: catalogueSnapshots(records), error: false }; }
    catch { return { groups: [], error: true }; }
  }, [records]);
  const [selected, setSelected] = useState(() => catalogue.groups[0]?.id || '');
  const [reset, setReset] = useState(0);
  const [today, setToday] = useState(indiaDate);
  useEffect(() => {
    const timer = setInterval(() => setToday(indiaDate()), 60000);
    return () => clearInterval(timer);
  }, []);
  const activeId = catalogue.groups.some(g => g.id === selected) ? selected : catalogue.groups[0]?.id || '';
  return <section className="hearing-notice-monitor" lang="en">
    <h2>Official notice monitor</h2>
    <p>Published snapshots are historical or date-limited. Website listing dates do not establish
      objection deadlines. Check the original authority notice for
      amendments. Summaries are non-official translations. Drafts and proof logs stay in this session only.</p>
    {catalogue.error ? <p role="alert">The source catalogue could not be validated. Check the authority directly.</p> :
      !catalogue.groups.length ? <p role="status">No notices are available.</p> : <>
        <label>Choose a notice<select value={activeId} onChange={e => setSelected(e.target.value)}>
          {catalogue.groups.map(g => <option key={g.id} value={g.id}>{g.current?.title || g.id + ' · review required'}</option>)}
        </select></label>
        {catalogue.groups.map(g => <div key={g.id + ':' + reset} hidden={activeId !== g.id}>
          <NoticeDetail group={g} language={language} today={today} />
        </div>)}
        <button onClick={() => {
          if (window.confirm('Clear all local drafts, proof logs and correction notes?')) setReset(v => v + 1);
        }}>Clear session</button>
      </>}
  </section>;
}
