import { useEffect, useMemo, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { withCsrfHeaders } from '../../utils/csrf.js';
import UntranslatedBadge from '../../components/common/UntranslatedBadge';
import { METRICS, RECORDS, REASONS, SOURCES, STAGES, STATES, SUBJECTS } from './catalog.js';
import { CHECKS, EMPTY_FILTERS, citation, cleanDraft, compareRecords, diffVersions, evidenceSummary, findConflicts,
  recordHealth, searchRecords, sourceHealth } from './model.js';
import './dashboard.css';

const endpoint = '/api/school-teacher-vacancy-dashboard';
const localKey = 'school-vacancy-coverage-draft-v1';
async function request(action, token, method = 'GET', body) {
  const headers = { ...(token ? { Authorization: 'Bearer ' + token } : {}), 'Content-Type': 'application/json' };
  const response = await fetch(endpoint + '?action=' + action, {
    method, headers: method === 'GET' ? headers : withCsrfHeaders(headers),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error || 'Request unavailable.');
  return data;
}
function download(name, content, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Select({ label, value, options, onChange, empty = 'All' }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">{empty}</option>
    {Object.entries(options).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
  </select></label>;
}
export default function Dashboard() {
  const auth = useOptionalAuth();
  return <Workspace key={auth?.user?.id || 'public'} auth={auth} />;
}
function Workspace({ auth }) {
  const { t } = useLanguage();
  const [catalog, setCatalog] = useState({ sources: SOURCES, records: RECORDS });
  const [load, setLoad] = useState('loading');
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });
  const [checks, setChecks] = useState([]);
  const [selected, setSelected] = useState([]);
  const [summary, setSummary] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [summaryCitations, setSummaryCitations] = useState([]);
  const [history, setHistory] = useState(null);
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('stale');
  const [mine, setMine] = useState(null);
  const [queue, setQueue] = useState(null);
  const [candidate, setCandidate] = useState('');
  const [proposalKind, setProposalKind] = useState('source');
  const [proposal, setProposal] = useState('');
  const [reviewId, setReviewId] = useState('');
  const [local, setLocal] = useState(false);
  const [redacted, setRedacted] = useState(false);
  const [busy, setBusy] = useState(false);
  const account = auth?.user?.id;
  const isAdmin = auth?.user?.role === 'admin';
  useEffect(() => {
    let active = true;
    request('catalog').then(data => {
      if (active) {
        setCatalog({ sources: data.sources, records: data.records });
        setLoad(data.offlineStore ? 'snapshot' : 'ready');
      }
    }).catch(() => { if (active) setLoad('offline'); });
    return () => { active = false; };
  }, []);
  const rows = useMemo(() => searchRecords(catalog.records, catalog.sources, filters), [catalog, filters]);
  const conflicts = useMemo(() => findConflicts(catalog.records), [catalog]);
  const chosen = catalog.records.filter(r => selected.includes(r.id));
  const comparison = compareRecords(chosen);
  const periods = Object.fromEntries([...new Set(catalog.records.map(r => r.period))].sort().reverse().map(p => [p,p]));
  const change = (key, value) => setFilters(f => ({ ...f, [key]: value }));
  const toggle = id => setSelected(items => items.includes(id) ? items.filter(x => x !== id) : [...items, id]);
  const act = async (action, method, body) => {
    setBusy(true); setMessage('');
    try {
      const token = await auth?.getSessionToken?.();
      if (!token) throw new Error('Sign in to use private account features.');
      const data = await request(action, token, method, body);
      if (action === 'mine') setMine(data);
      else if (action === 'queue') setQueue(data.items);
      else if (action === 'history') setHistory(data.items);
      else {
        setMessage('Saved. Refresh your account or review queue to see updates.');
        if (action === 'review') {
          const fresh = await request('catalog');
          setCatalog({ sources: fresh.sources, records: fresh.records });
          setQueue(null); setReviewId(''); setHistory(null);
        }
      }
      return data;
    } catch (error) { setMessage(error.message); return null; }
    finally { setBusy(false); }
  };
  const saveLocal = enabled => {
    setLocal(enabled);
    try {
      if (enabled) localStorage.setItem(localKey, JSON.stringify(cleanDraft({ filters, checks })));
      else localStorage.removeItem(localKey);
    } catch { setMessage('Local storage is unavailable.'); }
  };
  useEffect(() => {
    if (local) {
      try { localStorage.setItem(localKey, JSON.stringify(cleanDraft({ filters, checks }))); }
      catch { /* Storage may be disabled after consent. */ }
    }
  }, [local, filters, checks]);
  const restore = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(localKey) || 'null');
      if (!saved) { setMessage('No local draft found.'); return; }
      const draft = cleanDraft(saved);
      setFilters(draft.filters); setChecks(draft.checks); setMessage('Local draft restored.');
    } catch { setMessage('Local draft could not be restored.'); }
  };
  const makeSummary = () => {
    setSummaryCitations([...new Set(chosen.map(r => r.sourceId))].map(id => citation(catalog.sources.find(s => s.id === id))));
    setSummary(evidenceSummary(chosen, catalog.sources, undefined, catalog.records) + '\n\nAction checklist\n' +
      checks.map(k => '[x] ' + CHECKS[k]).join('\n'));
    setReviewed(false);
  };
  const exportSummary = () => {
    if (!reviewed || !summary) return;
    download('school-staffing-summary.txt', summary + '\n\nSource citations\n' + summaryCitations.join('\n'));
  };
  const upload = async file => {
    if (!file || file.type !== 'image/png' || file.size > 128 * 1024 || !/^[a-z0-9_-]+\.png$/i.test(file.name)) {
      setMessage('Choose a redacted RGB PNG under 128 KiB with a simple filename.'); return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const base64 = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
      await act('receipt', 'POST', { type: file.type, name: file.name, base64 });
    } catch { setMessage('Could not read the file.'); }
  };
  const selectedReview = queue?.find(item => item.id === reviewId);
  const targetRecord = selectedReview && (selectedReview.proposal || [...catalog.sources, ...catalog.records].find(r => r.id === selectedReview.targetId));
  return <main className="school-vacancies">
    <header>
      <p>{t('schoolVacancies.eyebrow', 'Education · Public disclosures')}</p>
      <h1>{t('schoolVacancies.title', 'Government School Teacher Vacancy and Subject Coverage Transparency Dashboard')}</h1>
      <p>Explore dated government school staffing disclosures. Figures reflect their published scope and period. They do not establish current vacancies or certify staffing adequacy.</p>
      <UntranslatedBadge />
    </header>
    <p role="status" aria-live="polite">{load === 'loading' ? 'Loading published records…' : load === 'offline'
      ? 'Source service unavailable. Showing the bundled historical snapshot only.'
      : load === 'snapshot' ? 'Live catalog storage unavailable. Showing the bundled historical snapshot.' : 'Published catalog loaded.'}</p>
    {(load === 'offline' || load === 'snapshot') && <button onClick={async () => {
      setLoad('loading');
      try {
        const data = await request('catalog');
        setCatalog({ sources: data.sources, records: data.records });
        setLoad(data.offlineStore ? 'snapshot' : 'ready');
      } catch { setLoad('offline'); }
    }}>Retry source service</button>}
    <section aria-labelledby="explore-heading">
      <h2 id="explore-heading">{t('schoolVacancies.explore', 'Explore disclosures')}</h2>
      <p>Search matches source titles, authorities, places, stages, subjects and metrics. Filters combine together. All subjects means the source does not provide a subject breakdown.</p>
      <div className="school-vacancies-filters">
        <label>Search<input value={filters.query} maxLength={100} onChange={e => change('query', e.target.value)} /></label>
        {Object.entries({ state: [STATES,'State or territory'], stage: [STAGES,'School stage'],
          subject: [SUBJECTS,'Subject or post'], metric: [METRICS,'Metric'], period: [periods,'Reporting period'] })
          .map(([key,[options,label]]) => <Select key={key} label={label} options={options} value={filters[key]} onChange={value => change(key,value)} />)}
        <button type="button" onClick={() => setFilters({ ...EMPTY_FILTERS })}>{t('schoolVacancies.reset', 'Reset filters')}</button>
      </div>
      <p role="status">{rows.length} matching records</p>
      {filters.state && <p>Subject coverage for {STATES[filters.state]} reflects only explicitly published subject or post counts. An all-subjects record cannot establish individual subject coverage.</p>}
      {filters.state && <p>Published subject or post categories in this catalog: {[...new Set(catalog.records.filter(r => r.state === filters.state && r.subject !== 'all' && r.status === 'reported').map(r => SUBJECTS[r.subject]))].join(', ') || 'None indexed'}.</p>}
      {!rows.length && <p>No matching disclosures. Absence of a record does not mean zero vacancies.</p>}
      {!!rows.length && <div className="school-vacancies-table">
        <table><caption>Dated government school disclosures</caption>
          <thead><tr>{['Compare','Jurisdiction','Stage and subject','Measure','Count','Period','Status','Source'].map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map(r => {
            const source = catalog.sources.find(s => s.id === r.sourceId);
            const status = conflicts.has(r.id) ? 'conflicting' : recordHealth(r, catalog.sources);
            return <tr key={r.id}>
              <td><input type="checkbox" aria-label={'Compare ' + r.id} checked={selected.includes(r.id)} onChange={() => toggle(r.id)} /></td>
              <th scope="row">{STATES[r.state]}{r.district && ' / ' + r.district}</th>
              <td>{STAGES[r.stage]} / {SUBJECTS[r.subject]}</td><td>{METRICS[r.metric]}<small>{r.note}</small></td>
              <td>{r.count === null ? '—' : r.count.toLocaleString('en-IN')}</td><td>{r.period}{r.asOf && ' · ' + r.asOf}</td>
              <td>{status}</td><td>{source ? <><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>
                <small>{source.authority} · Published {source.publishedOn} · Verified {source.verifiedOn}</small></> : 'Unavailable'}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </section>
    <section aria-labelledby="compare-heading">
      <h2 id="compare-heading">{t('schoolVacancies.compare', 'Compare selected records')}</h2>
      <p>Only matching measures, stages, subjects, periods and district scopes can be compared. Different disclosures may have different coverage.</p>
      {comparison ? <p>{comparison}</p> : <ul>{chosen.map(r => <li key={r.id}>{STATES[r.state]} · {METRICS[r.metric]} · {r.count} · {r.period} · {conflicts.has(r.id) ? 'conflicting' : recordHealth(r, catalog.sources)}</li>)}</ul>}
      <button type="button" onClick={() => setSelected([])}>Clear selection</button>
    </section>
    <section aria-labelledby="sources-heading">
      <h2 id="sources-heading">{t('schoolVacancies.sources', 'Sources and coverage limits')}</h2>
      <p>Vacant posts, notified recruitment posts and teachers in position are different measures. Do not subtract or combine them across sources. Missing subject data cannot establish subject shortages.</p>
      <ul>{catalog.sources.map(s => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> · {s.authority} · {s.jurisdiction === 'national' ? 'National' : STATES[s.jurisdiction]}
        <small>Published {s.publishedOn} · Verified {s.verifiedOn} · {sourceHealth(s)} · Review interval {s.refreshDays} days</small>
        <p>{s.note}</p></li>)}</ul>
      <p>For corrections, consult your state school education department through the <a href="https://www.education.gov.in/" target="_blank" rel="noreferrer">Ministry of Education website</a>. Recruitment notices in Tamil Nadu are published by the <a href="https://www.trb.tn.gov.in/" target="_blank" rel="noreferrer">Teachers Recruitment Board</a>. External channels handle any official request.</p>
    </section>
    <section aria-labelledby="check-heading">
      <h2 id="check-heading">{t('schoolVacancies.summary', 'Prepare an evidence summary')}</h2>
      {Object.entries(CHECKS).map(([key,label]) => <label className="school-vacancies-check" key={key}>
        <input type="checkbox" checked={checks.includes(key)} onChange={() => setChecks(c => c.includes(key) ? c.filter(x => x !== key) : [...c,key])} />{label}
      </label>)}
      <button type="button" onClick={makeSummary}>Generate dated summary</button>
      {summary && <>
        <label>Edit summary<textarea rows={8} value={summary} onChange={e => { setSummary(e.target.value); setReviewed(false); }} /></label>
        <label className="school-vacancies-check"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />I reviewed the summary and removed personal information.</label>
        <button type="button" disabled={!reviewed} onClick={exportSummary}>Download summary with citations</button>
        {reviewed && <pre className="school-vacancies-print">{summary}{'\n\n'}{summaryCitations.join('\n')}</pre>}
        <button type="button" disabled={!reviewed} onClick={() => window.print()}>Print reviewed summary</button>
      </>}
      <p>Draft storage retains only filters and checklist selections. Summary edits stay in this page until downloaded.</p>
      <label className="school-vacancies-check"><input type="checkbox" checked={local} onChange={e => saveLocal(e.target.checked)} />Remember filters and checklist on this device</label>
      <button type="button" onClick={restore}>Restore local draft</button>
    </section>
    <section aria-labelledby="account-heading">
      <h2 id="account-heading">{t('schoolVacancies.private', 'Private drafts and correction requests')}</h2>
      <p>Sign in to save an account draft or flag a disclosure for review. Requests are unverified and are not official complaints. Do not upload staff names, identity numbers or unredacted documents.</p>
      {account ? <>
        <button disabled={busy} onClick={() => act('draft','POST',{ draft: cleanDraft({ filters, checks }) })}>Save account draft</button>
        <button disabled={busy} onClick={() => act('mine')}>Load private account data</button>
        {mine && <>
          {mine.draft && <button onClick={() => { const d = cleanDraft(mine.draft); setFilters(d.filters); setChecks(d.checks); setMessage('Account draft restored.'); }}>Restore account draft</button>}
          <button disabled={busy} onClick={async () => { if (await act('draft','DELETE')) setMine(null); }}>Delete account draft</button>
          <p>{mine.corrections.length} correction requests</p>
          <ul>{mine.corrections.map(c => <li key={c.id}>{c.targetId}: {c.status}</li>)}</ul>
          {mine.receipt && <p>Private redacted PNG stored until {new Date(mine.receipt.expiresAt).toLocaleDateString()}.{' '}
            <button onClick={() => {
              const bytes = Uint8Array.from(atob(mine.receipt.base64), c => c.charCodeAt(0));
              download('private-redacted-receipt.png', bytes, 'image/png');
            }}>Download private PNG</button></p>}
          <button disabled={busy} onClick={async () => { if (await act('receipt','DELETE')) setMine(null); }}>Delete private PNG</button>
        </>}
        <label>Disclosure to flag<select value={target} onChange={e => setTarget(e.target.value)}>
          <option value="">Select a disclosure</option>
          {[...catalog.sources,...catalog.records].map(r => <option value={r.id} key={r.id}>{r.title || r.id}</option>)}
        </select></label>
        <Select label="Reason" value={reason} options={REASONS} onChange={setReason} />
        <button disabled={!target || !reason || busy} onClick={() => act('correction','POST',{
          targetId: target, reason, requestId: crypto.randomUUID(),
        })}>Request review</button>
        <p>Optional private evidence is limited to a redacted RGB PNG, 128 KiB and 1024 pixels per side. It is visible only to your account and expires after 30 days. Metadata is removed on receipt.</p>
        <label className="school-vacancies-check"><input type="checkbox" checked={redacted} onChange={e => setRedacted(e.target.checked)} />I removed personal details from this image.</label>
        <label>Upload redacted PNG<input type="file" accept="image/png,.png" disabled={busy || !redacted} onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} /></label>
      </> : <p>Sign in to access private account features.</p>}
      {isAdmin && <div>
        <h3>Maintainer review</h3>
        <p>Propose a validated source or record as JSON. Publication requires review. Use a stable identifier and version 1.</p>
        <Select label="Proposal type" value={proposalKind} options={{ source: 'Source', record: 'Record' }} onChange={setProposalKind} />
        <label>Proposal JSON<textarea rows={5} value={proposal} onChange={e => setProposal(e.target.value)} /></label>
        <button disabled={busy || !proposal || !proposalKind} onClick={() => {
          try { act('propose','POST',{ kind: proposalKind, candidate: JSON.parse(proposal), reason }); }
          catch { setMessage('Enter valid JSON.'); }
        }}>Submit for review</button>
        <button disabled={busy} onClick={() => act('queue')}>Load review queue</button>
        <button disabled={busy} onClick={() => act('history')}>Load change history</button>
        {history && <ul>{history.map((h,i) => <li key={i}>
          <details><summary>{h.at} · {h.targetId} · {h.decision} · {h.reason}</summary>
            <ul>{diffVersions(h.previous, h.next).map(change => <li key={change.field}>
              {change.field} · {String(change.before ?? 'None')} → {String(change.after ?? 'None')}
            </li>)}</ul>
          </details>
        </li>)}</ul>}
        {queue && <Select label="Pending request" value={reviewId} options={Object.fromEntries(queue.filter(q => q.status === 'pending').map(q => [q.id,q.targetId + ' · ' + q.reason]))}
          onChange={id => { setReviewId(id); const item = queue.find(q => q.id === id); const base = [...catalog.sources,...catalog.records].find(r => r.id === item?.targetId);
            setCandidate(item?.proposal ? JSON.stringify(item.proposal,null,2) : base ? JSON.stringify({ ...base, version: base.version + 1 },null,2) : ''); }} />}
        {targetRecord && <>
          <label>{selectedReview.proposal ? 'Proposed record JSON' : 'Next version JSON'}<textarea rows={10} readOnly={Boolean(selectedReview.proposal)} value={candidate} onChange={e => setCandidate(e.target.value)} /></label>
          <Select label="Review reason" value={reason} options={REASONS} onChange={setReason} />
          {(selectedReview.proposal ? ['approve','reject','revise'] : ['approve','reject','revise','retire']).map(decision => <button key={decision} disabled={busy} onClick={() => {
            let next;
            try { next = JSON.parse(candidate); } catch { setMessage('Enter valid JSON.'); return; }
            act('review','POST',{ id: reviewId, decision, reason, candidate: next });
          }}>{decision}</button>)}
        </>}
      </div>}
      <p role="status" aria-live="polite">{message}</p>
    </section>
  </main>;
}
