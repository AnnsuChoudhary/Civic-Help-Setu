import { useEffect, useRef, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { useSourceReviews } from '../../hooks/useSourceReviews';
import { authorities } from './catalog';
import { assess, blankDraft, canAdvance, changes, directory, events, filterRecords, tasks, today, validDay, validDraft } from './engine';
import { translate } from './copy';
import './workspace.css';

const endpoint = '/api/district-renewable-disclosures';
const storageKey = 'district-renewable-follow-up-v1';
const initialFilters = { query: '', state: '', district: '', locality: '', authority: '', type: '', sort: 'ascending' };
const labels = {
  'reported-complete': 'Reported complete', 'tender-notice': 'Tender notice', 'audit-note': 'Audit note',
  withdrawn: 'Withdrawn', conflicting: 'Conflicting', incomplete: 'Incomplete',
  listed: 'Source listed', stale: 'Source review overdue', unavailable: 'Source review unavailable',
  'under-review': 'Source needs review', withheld: 'Source withheld',
};
const eventLabels = { 'source-reviewed': 'Source reviewed', 'authority-contacted': 'Authority contacted', 'response-received': 'Response received' };
const reasonLabels = { broken: 'Broken', changed: 'Changed', conflict: 'Conflict', appeal: 'Appeal' };
const taskLabels = { generation: 'Generation', maintenance: 'Maintenance', correction: 'Correction' };
const option = (value, label) => <option key={value} value={value}>{label}</option>;
const distinct = values => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en'));
const link = source => source.url + (source.page ? '#page=' + source.page : '');
const external = source => <a href={link(source)} target="_blank" rel="noreferrer">{source.title} ↗</a>;
const fieldValue = value => {
  if (value == null) return 'Unavailable';
  if (typeof value !== 'object') return String(value);
  if ('url' in value) return [value.title, value.url, value.section, value.checked].filter(Boolean).join(' · ');
  return Object.values(value).join(' · ');
};

function Select({ label, value, onChange, children }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>{children}</select></label>;
}

function saveText(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'renewable-asset-follow-up.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SourceCard({ record, review, status, submit, auth, t, onPrepare, maxCapacity }) {
  const [reason, setReason] = useState('broken');
  const [message, setMessage] = useState('');
  const [attested, setAttested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(null);
  const assessment = assess(record, review);
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  async function send(action, why) {
    setBusy(true); setMessage('');
    try {
      await submit(record, review?.revision || 0, action, why, admin);
      setMessage(action === 'submit' ? t('Flag recorded.') : 'Editorial decision recorded.');
      setAttested(false);
    } catch { setMessage(t('Could not save. Retry.')); }
    finally { setBusy(false); }
  }
  async function loadHistory() {
    setBusy(true); setMessage('');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const token = await admin?.getSessionToken?.();
      if (!token) throw Error();
      const response = await fetch(endpoint + '?history=' + encodeURIComponent(record.id), {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', signal: controller.signal,
      });
      if (!response.ok) throw Error();
      setHistory(await response.json());
    } catch { setMessage('Review history unavailable. Please retry.'); }
    finally { clearTimeout(timer); setBusy(false); }
  }
  const available = assessment.visible && status !== 'failed' && status !== 'offline' && status !== 'loading';
  return <article className="drd-card">
    <h3>{record.title}</h3>
    <p>{record.state} · {record.jurisdiction} · {record.district || t('District') + ' ' + t('Not published')}</p>
    <p>{authorities[record.authority].name} · {t(labels[assessment.status])}</p>
    <p>{external(record.source)} · {record.source.section}</p>
    {record.source.note && <p className="drd-warning">{t(record.source.note)}</p>}
    <p>{t('Published')}: {record.source.published || t('Not published')} · {t('Last checked')}: {review?.checked || record.source.checked}</p>
    {record.source.documentDate && <p>Document date: {record.source.documentDate}</p>}
    {available ? <>
      <p><strong>{t(labels[record.status])}</strong> · {record.period}</p>
      {record.capacity && <div>
        <p>{t('Capacity')}: {record.capacity.value} {record.capacity.unit} · {t(record.capacity.basis === 'proposed' ? 'Proposed' : 'Reported installed')}</p>
        <meter min="0" max={maxCapacity || 1} value={record.capacity.value}
          aria-label={t('Capacity') + ' · ' + record.capacity.unit} />
        <small>Scale: 0–{maxCapacity} {record.capacity.unit}, for the same capacity category.</small>
      </div>}
      <p>{t('Generation')}: {record.generation
        ? record.generation.value + ' ' + record.generation.unit + ' · ' + t(record.generation.basis === 'metered' ? 'Metered' : 'Calculated in source')
        : t('Unavailable')}</p>
      {record.generation && <p>{t(record.generation.note)}</p>}
      <p>{t('Maintenance')}: {record.maintenance ? t(record.maintenance) : t('Unavailable')}</p>
    </> : <p className="drd-warning">{t('Source needs review')} · {t('Unavailable')}</p>}
    <details>
      <summary>{t('Version history')}</summary>
      <ol>{record.history.map((v, i) => <li key={v.version}>
        v{v.version} · {t(labels[v.status])} · {external(v.source)} · {t('Last checked')} {v.source.checked}
        {i > 0 && <div>{t('Changed fields')}:
          <ul>{changes(record.history[i - 1], v).map(field => <li key={field}>
            {field}{available && <> · {fieldValue(record.history[i - 1][field])} → {fieldValue(v[field])}</>}
          </li>)}</ul>
        </div>}
        {i < record.history.length - 1 && <p>Superseded by a later version.</p>}
      </li>)}</ol>
    </details>
    {assessment.status === 'stale' && <p className="drd-warning">{t('Source review overdue')} · 90-day editorial review window.</p>}
    <button type="button" onClick={() => onPrepare(record.id)}>{t('Prepare follow-up')}</button>
    <details>
      <summary>{t('Flag source issue')}</summary>
      <p>{t('Flags concern the source only. They do not file a complaint or publish an allegation.')}</p>
      <Select label={t('Flag source issue')} value={reason} onChange={setReason}>
        {Object.entries(reasonLabels).map(([key, label]) => option(key, t(label)))}
      </Select>
      <button type="button" disabled={busy || !review} onClick={() => send('submit', reason)}>{t('Send for review')}</button>
    </details>
    {admin && review && <details lang="en">
      <summary>Editorial review</summary>
      <p>Pending flags: {review.pending.join(', ') || 'None'}. Confirm the original document before publishing.</p>
      <label className="drd-check"><input type="checkbox" checked={attested} onChange={e => setAttested(e.target.checked)} />I checked the source and jurisdiction.</label>
      <div className="drd-actions">
        <button type="button" disabled={busy || !attested || !available && assessment.status === 'conflicting'}
          onClick={() => send('publish', 'verified')}>Confirm source</button>
        <button type="button" disabled={busy} onClick={() => send('withhold', 'changed')}>Withhold for correction</button>
        <button type="button" disabled={busy} onClick={loadHistory}>Load review history</button>
      </div>
      {history && <div><p>Review history · {history.source}</p>
        {history.truncated && <p>Only the latest 100 events are shown.</p>}
        {history.events.length ? <ol>{history.events.map(e => <li key={e.revision}>
          Revision {e.revision} · source version {e.version} · {e.at} · {e.action} · {e.reason} · {e.from} → {e.to}
        </li>)}</ol> : <p>No editorial events recorded.</p>}
      </div>}
    </details>}
    <p role="status">{message}</p>
  </article>;
}

function Register({ t, auth, onPrepare, reviews }) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(0);
  const update = (key, value) => {
    setPage(0);
    setFilters(old => ({ ...old, [key]: value, ...(key === 'state' && { district: '', locality: '', authority: '' }),
      ...(key === 'district' && { locality: '', authority: '' }) }));
  };
  const byState = directory.records.filter(r => !filters.state || r.state === filters.state);
  const byDistrict = byState.filter(r => !filters.district || r.district === filters.district);
  const results = filterRecords(directory.records, filters);
  const pages = Math.max(1, Math.ceil(results.length / 3));
  const visible = results.slice(page * 3, page * 3 + 3);
  const ready = !['loading', 'failed', 'offline'].includes(reviews.status);
  return <section aria-labelledby="drd-register">
    <h2 id="drd-register">{t('Register')}</h2>
    <form className="drd-grid" onSubmit={e => e.preventDefault()}>
      <label>{t('Search terms')}<input value={filters.query} maxLength={80} onChange={e => update('query', e.target.value)} /></label>
      <Select label={t('State')} value={filters.state} onChange={v => update('state', v)}>
        {option('', t('All'))}{distinct(directory.records.map(r => r.state)).map(v => option(v, v))}
      </Select>
      <Select label={t('District')} value={filters.district} onChange={v => update('district', v)}>
        {option('', t('All'))}{distinct(byState.map(r => r.district)).map(v => option(v, v))}
      </Select>
      <Select label={t('Locality')} value={filters.locality} onChange={v => update('locality', v)}>
        {option('', t('All'))}{distinct(byDistrict.map(r => r.jurisdiction)).map(v => option(v, v))}
      </Select>
      <Select label={t('Authority')} value={filters.authority} onChange={v => update('authority', v)}>
        {option('', t('All'))}{distinct(byDistrict.map(r => r.authority)).map(v => option(v, authorities[v].name))}
      </Select>
      <Select label={t('Record type')} value={filters.type} onChange={v => update('type', v)}>
        {option('', t('All'))}{['reported-complete', 'tender-notice', 'audit-note'].map(v => option(v, t(labels[v])))}
      </Select>
      <Select label={t('Sort')} value={filters.sort} onChange={v => update('sort', v)}>
        {option('ascending', t('Title A–Z'))}{option('descending', t('Title Z–A'))}
      </Select>
      <button type="button" onClick={() => { setFilters(initialFilters); setPage(0); }}>{t('Reset')}</button>
    </form>
    <p>{t('Search matches the published title, location, authority or source title. Districts are shown only where documented.')}</p>
    <div role="status" aria-live="polite">
      {reviews.status === 'loading' && <p>{t('Loading source reviews…')}</p>}
      {!ready && reviews.status !== 'loading' && <p>{t('Source reviews unavailable. Retry to view current review status.')} <button type="button" onClick={reviews.reload}>{t('Retry')}</button></p>}
      {reviews.status === 'partial' && <p className="drd-warning">Some source reviews are unavailable. <button type="button" onClick={reviews.reload}>{t('Retry')}</button></p>}
      {directory.partial && <p className="drd-warning">Some catalogue records failed validation and are excluded.</p>}
      {!results.length && <p>{t('No matching records. Reset or change filters.')}</p>}
      {!!results.length && <p>{results.length} records · {page + 1} / {pages}</p>}
    </div>
    <div className="drd-cards">{visible.map(record => <SourceCard key={record.id} record={record}
      review={ready ? reviews.reviews[record.id] : null} status={reviews.status} submit={reviews.submit}
      auth={auth} t={t} onPrepare={onPrepare}
      maxCapacity={Math.max(1, ...directory.records.filter(r => r.capacity && record.capacity && r.capacity.unit === record.capacity.unit &&
        r.capacity?.basis === record.capacity?.basis && assess(r, reviews.reviews[r.id]).visible)
        .map(r => r.capacity.value))} />)}</div>
    <div className="drd-actions">
      <button type="button" disabled={!page} onClick={() => setPage(n => n - 1)}>{t('Previous')}</button>
      <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(n => n + 1)}>{t('Next')}</button>
    </div>
  </section>;
}

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (!saved || !validDraft(saved.draft, directory.records)) return null;
    const step = saved.step === 3 && canAdvance(2, saved.draft, directory.records) ? 3 :
      saved.step === 2 && canAdvance(1, saved.draft, directory.records) ? 2 : 1;
    return { draft: saved.draft, step };
  } catch { return null; }
}

function FollowUp({ t, initialId, reviews }) {
  const [saved] = useState(restore);
  const [draft, setDraft] = useState(() => initialId ? { ...blankDraft(), recordId: initialId } : saved?.draft || blankDraft());
  const [step, setStep] = useState(() => initialId ? 1 : saved?.step || 1);
  const [remember, setRemember] = useState(!!saved && !initialId);
  const [error, setError] = useState('');
  const [eventType, setEventType] = useState(events[0]);
  const [eventDate, setEventDate] = useState(today);
  const heading = useRef(null);
  const record = directory.records.find(r => r.id === draft.recordId);
  const review = record && reviews.reviews[record.id];
  const assessment = record ? assess(record, review) : null;
  const available = assessment?.visible && !['loading', 'failed', 'offline'].includes(reviews.status);
  useEffect(() => {
    try {
      if (remember && validDraft(draft, directory.records)) sessionStorage.setItem(storageKey, JSON.stringify({ draft, step }));
      else sessionStorage.removeItem(storageKey);
    } catch { /* Session storage may be disabled. */ }
  }, [draft, step, remember]);
  function move(n) { setStep(n); setError(''); setTimeout(() => heading.current?.focus(), 0); }
  function advance() {
    if (!canAdvance(step, draft, directory.records)) { setError(t('Choose a record and complete the required checks.')); return; }
    move(step + 1);
  }
  function addEvent() {
    const next = { ...draft, events: [...draft.events, { type: eventType, date: eventDate }] };
    if (!validDraft(next, directory.records) || !validDay(eventDate)) {
      setError('Choose a valid past or current date and a unique event.'); return;
    }
    setDraft(next); setError('');
  }
  function clear() {
    setDraft(blankDraft()); setRemember(false); move(1);
    try { sessionStorage.removeItem(storageKey); } catch { /* optional storage */ }
  }
  const summary = record ? [
    'Renewable asset follow-up · private preparation only', record.title,
    [record.state, record.district || 'District not published', record.jurisdiction].join(' · '),
    t('Authority') + ': ' + authorities[record.authority].name,
    'Source: ' + record.source.title, link(record.source), record.source.section,
    'Publication: ' + (record.source.published || 'not published'),
    'Last checked: ' + (review?.checked || record.source.checked),
    t('Source state') + ': ' + (available ? t(labels[assessment.status]) : t('Source review unavailable')),
    t('Version') + ': ' + record.version, t('Focus') + ': ' + t(taskLabels[draft.task] || 'not selected'),
    ...(tasks[draft.task] || []).map((item, i) => (draft.checked.includes(i) ? '[x] ' : '[ ] ') + t(item)),
    t('Personal reminder') + ': ' + (draft.reminder || 'none'),
    ...[...draft.events].sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type))
      .map(e => t('User-entered event') + ': ' + e.date + ' · ' + t(eventLabels[e.type])),
    t('This is guidance, not a live asset monitor or an official submission.'),
  ].join('\n') : '';
  return <section aria-labelledby="drd-followup">
    <h2 id="drd-followup">{t('Private follow-up')}</h2>
    <p>{t('This is guidance, not a live asset monitor or an official submission.')}</p>
    <p>{step} / 3</p>
    <h3 ref={heading} tabIndex={-1}>{t(['', 'Step 1: Select a record', 'Step 2: Prepare checks', 'Step 3: Review summary'][step])}</h3>
    {step === 1 && <>
      <Select label={t('Record')} value={draft.recordId} onChange={id => {
        setDraft({ ...blankDraft(), recordId: id }); setError('');
      }}>
        {option('', t('All'))}{directory.records.map(r => option(r.id, r.title + ' · ' + r.jurisdiction))}
      </Select>
      <label className="drd-check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
        {t('Keep draft in this browser session')}</label>
      <button type="button" onClick={advance}>{t('Continue')}</button>
    </>}
    {step === 2 && <>
      <Select label={t('Focus')} value={draft.task} onChange={task => {
        setDraft(old => ({ ...old, task, checked: [] })); setError('');
      }}>
        {option('', t('All'))}{Object.keys(tasks).map(k => option(k, t(taskLabels[k])))}
      </Select>
      {tasks[draft.task]?.map((item, i) => <label className="drd-check" key={item}>
        <input type="checkbox" checked={draft.checked.includes(i)} onChange={e => {
          setDraft(old => ({ ...old, checked: e.target.checked ? [...old.checked, i] : old.checked.filter(n => n !== i) }));
          setError('');
        }} />{t(item)}
      </label>)}
      <label>{t('Reminder date (optional)')}<input type="date" value={draft.reminder}
        onChange={e => setDraft(old => ({ ...old, reminder: e.target.value }))} /></label>
      <fieldset>
        <legend>{t('Local event history')}</legend>
        <Select label={t('Event')} value={eventType} onChange={setEventType}>
          {events.map(k => option(k, t(eventLabels[k])))}
        </Select>
        <label>{t('Date')}<input type="date" max={today()} value={eventDate} onChange={e => setEventDate(e.target.value)} /></label>
        <button type="button" onClick={addEvent}>{t('Add event')}</button>
        <ol>{[...draft.events].sort((a, b) => a.date.localeCompare(b.date)).map(e => <li key={e.type + e.date}>
          {e.date} · {t(eventLabels[e.type])} <button type="button" onClick={() =>
            setDraft(old => ({ ...old, events: old.events.filter(v => v.type !== e.type || v.date !== e.date) }))}>{t('Remove event')}</button>
        </li>)}</ol>
      </fieldset>
      <div className="drd-actions"><button type="button" onClick={() => move(1)}>{t('Back')}</button>
        <button type="button" onClick={advance}>{t('Continue')}</button></div>
    </>}
    {step === 3 && record && <>
      <div id="drd-print"><pre>{summary}</pre>
        <div className="drd-actions">
          <button type="button" onClick={() => saveText(summary)}>{t('Download summary')}</button>
          <button type="button" onClick={() => window.print()}>{t('Print summary')}</button>
        </div>
      </div>
      <button type="button" onClick={() => move(2)}>{t('Back')}</button>
    </>}
    <p role="alert">{error}</p>
    <button type="button" onClick={clear}>{t('Clear draft')}</button>
  </section>;
}

export default function Workspace() {
  const auth = useOptionalAuth();
  const reviews = useSourceReviews(endpoint, directory);
  const [language, setLanguage] = useState('en');
  const [selection, setSelection] = useState({ id: '', revision: 0 });
  const followUp = useRef(null);
  const t = value => translate(language, value);
  function prepare(id) {
    setSelection(old => ({ id, revision: old.revision + 1 }));
    followUp.current?.scrollIntoView?.({ behavior: 'smooth' });
    followUp.current?.focus();
  }
  return <div className="drd-workspace" lang={language}>
    <header>
      <h1>{t('District renewable energy disclosures')}</h1>
      <Select label={t('Language')} value={language} onChange={setLanguage}>{option('en', 'English')}{option('hi', 'हिन्दी')}</Select>
      <p>{t('Translations are unofficial. Source titles remain in their original language.')}</p>
      <p className="drd-warning">{t('This is guidance, not a live asset monitor or an official submission.')}</p>
      <p>{t('Explore published public-asset reports, distinguish calculated generation from meter readings, and prepare questions for the responsible office.')}</p>
      <nav aria-label={t('On this page')}><a href="#drd-register">{t('Register')}</a> · <a href="#drd-followup">{t('Private follow-up')}</a></nav>
    </header>
    <Register t={t} auth={auth} onPrepare={prepare} reviews={reviews} />
    <div ref={followUp} tabIndex={-1}><FollowUp key={selection.revision} t={t} initialId={selection.id} reviews={reviews} /></div>
  </div>;
}
