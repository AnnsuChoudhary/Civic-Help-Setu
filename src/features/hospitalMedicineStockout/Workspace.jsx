import { useCallback, useEffect, useRef, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { authorities, jurisdictions, kinds, medicines, references, recordStatuses } from './catalog';
import { compareVersions, estimate, officialUrl, sourceState, today, validDay, validQuantity, validateRecord } from './model';
import { downloadText, readDetail, requestRegister } from './client';
import { translate } from './copy';
import './workspace.css';

const blankFilters = { q: '', state: '', district: '', municipality: '', medicine: '', kind: '', status: '', sort: 'newest' };
const blankDraft = { medicine: '', stock: '', daily: '', observed: '' };
const storageKey = 'hospital-medicine-planning-v1';
const titles = { stock: 'Stock', order: 'Order', receipt: 'Receipt', quality: 'Quality', notice: 'Notice',
  published: 'Published record', withdrawn: 'Withdrawn', conflicting: 'Conflicting',
  incomplete: 'Incomplete', stale: 'Stale', expired: 'Expired', future: 'Future', unavailable: 'Unavailable source' };
const reasons = { 'broken-link': 'Broken link', 'changed-source': 'Changed source',
  'conflicting-record': 'Conflicting record', duplicate: 'Duplicate' };
const option = (value, label) => <option key={value} value={value}>{label}</option>;
const external = (url, label) => <a href={url} target="_blank" rel="noreferrer">{label} ↗</a>;
const number = value => value === '' ? null : Number(value);

function restoreDraft() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (!saved || !Object.hasOwn(medicines, saved.medicine) ||
      ![saved.stock, saved.daily, saved.observed].every(v => typeof v === 'string' && v.length <= 20)) return null;
    const source = saved.source;
    const safeSource = source && officialUrl(source.url, 'rmscl') && validDay(source.checked) &&
      validDay(source.observed) && /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,59}$/.test(source.reference) &&
      Number.isSafeInteger(source.version) ? source : null;
    return { medicine: saved.medicine, stock: saved.stock, daily: saved.daily, observed: saved.observed, source: safeSource };
  } catch { return null; }
}

function Select({ label, value, onChange, children }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>{children}</select></label>;
}

function Register({ t, onPlan }) {
  const [filters, setFilters] = useState(blankFilters);
  const [applied, setApplied] = useState(blankFilters);
  const [rows, setRows] = useState([]);
  const [next, setNext] = useState(null);
  const [status, setStatus] = useState('loading');
  const [detail, setDetail] = useState(null);
  const [detailStatus, setDetailStatus] = useState('');
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState('broken-link');
  const active = useRef(null);
  const detailRequest = useRef(null);
  const appliedRef = useRef(blankFilters);

  const load = useCallback(async (criteria, cursor = null) => {
    active.current?.abort();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setStatus('offline'); return; }
    const controller = new AbortController();
    active.current = controller;
    setStatus('loading');
    if (!cursor) { setRows([]); setNext(null); }
    try {
      const result = await requestRegister({ body: { action: 'search',
        filters: { ...criteria, ...(cursor && { cursor }) } }, signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!Array.isArray(result.records)) throw Error();
      setRows(old => cursor ? [...old, ...result.records.filter(r => !old.some(o => o.id === r.id))] : result.records);
      setNext(result.next || null);
      setStatus('ready');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    }
  }, []);
  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => { if (mounted) load(appliedRef.current); });
    const online = () => load(appliedRef.current);
    const offline = () => { active.current?.abort(); setStatus('offline'); };
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => { mounted = false; active.current?.abort(); detailRequest.current?.abort();
      window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, [load]);
  const field = (key, value) => setFilters(old => ({ ...old, [key]: value }));
  function search(e) {
    e.preventDefault();
    appliedRef.current = filters; setApplied(filters); setDetail(null); setMessage('');
    detailRequest.current?.abort();
    load(filters);
  }
  function reset() {
    appliedRef.current = blankFilters; setFilters(blankFilters); setApplied(blankFilters); setDetail(null); setMessage('');
    detailRequest.current?.abort(); load(blankFilters);
  }
  async function inspect(id) {
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    setDetail(null); setDetailStatus('loading'); setMessage('');
    try {
      const data = await readDetail(id, controller.signal);
      if (!controller.signal.aborted) { setDetail(data); setDetailStatus(''); }
    } catch { if (!controller.signal.aborted) setDetailStatus('error'); }
  }
  async function flag() {
    setMessage('');
    try {
      const result = await requestRegister({ body: { action: 'flag', id: detail.record.id, version: detail.record.version, reason } });
      setMessage(t(result.status === 'duplicate' ? 'Flag already recorded.' : 'Flag recorded for review.'));
    } catch { setMessage(t('Could not save. Please retry.')); }
  }
  return <section aria-labelledby="hms-register">
    <h2 id="hms-register">{t('Register')}</h2>
    <p>{t('Only published records entered by authorized reviewers appear here. No hospital stock is assumed.')}</p>
    <form onSubmit={search} className="hms-grid">
      <label>{t('Search terms')}<input value={filters.q} maxLength={80} onChange={e => field('q', e.target.value)} /></label>
      <Select label={t('State')} value={filters.state} onChange={v => field('state', v)}>
        {option('', t('All'))}{jurisdictions.map(v => option(v, v))}
      </Select>
      <label>{t('District')}<input value={filters.district} maxLength={80} onChange={e => field('district', e.target.value)} /></label>
      <label>{t('Municipality')}<input value={filters.municipality} maxLength={80} onChange={e => field('municipality', e.target.value)} /></label>
      <Select label={t('Medicine')} value={filters.medicine} onChange={v => field('medicine', v)}>
        {option('', t('All'))}{Object.entries(medicines).map(([id, m]) => option(id, m.name))}
      </Select>
      <Select label={t('Record type')} value={filters.kind} onChange={v => field('kind', v)}>
        {option('', t('All'))}{kinds.map(v => option(v, t(titles[v])))}
      </Select>
      <Select label={t('Source status')} value={filters.status} onChange={v => field('status', v)}>
        {option('', t('All'))}{[...recordStatuses, 'stale', 'expired', 'future'].map(v => option(v, t(titles[v])))}
      </Select>
      <Select label={t('Sort')} value={filters.sort} onChange={v => field('sort', v)}>
        {option('newest', t('Newest first'))}{option('oldest', t('Oldest first'))}
      </Select>
      <div className="hms-actions"><button>{t('Search')}</button><button type="button" onClick={reset}>{t('Reset')}</button></div>
    </form>
    <p className="hms-muted">{t('Matches use the selected fields and words in the public record title, reference or location. Search terms are sent only to the register, not included in links.')}</p>
    <div role="status" aria-live="polite">
      {status === 'loading' && <p>{t('Loading register…')}</p>}
      {status === 'offline' && <p>{t('Register unavailable. Check your connection and retry.')} <button type="button" onClick={() => load(applied)}>{t('Retry')}</button></p>}
      {status === 'error' && <p>{t('Register unavailable. Check your connection and retry.')} <button type="button" onClick={() => load(applied, rows.length ? next : null)}>{t('Retry')}</button></p>}
      {status === 'ready' && !rows.length && <p>{t('No matching published records. Try another filter or check the official source.')}</p>}
      {!!rows.length && <p>{rows.length} records shown</p>}
    </div>
    <ul className="hms-records">{rows.map(row => <li key={row.id}>
      <h3>{t(titles[row.kind])} · {medicines[row.scope.medicine]?.name}</h3>
      <p>{row.scope.state} · {row.scope.district} · {row.scope.municipality} · {row.scope.facility}</p>
      <p>{authorities[row.scope.authority]?.name} · {t(titles[sourceState(row)])}</p>
      <p>{t('Published')} {row.published || t('Unavailable')} · {t('Last checked')} {row.checked}</p>
      {row.batch && <p>Public batch reference: {row.batch}</p>}
      {row.kind === 'quality' && <p>Published quality disposition: {row.outcome}</p>}
      {row.kind === 'stock' && <p>{t('Observed')} {row.observed || t('Unavailable')} · {t('Quantity')} {row.quantity ?? t('Unavailable')} {medicines[row.scope.medicine]?.unit}</p>}
      <button type="button" onClick={() => inspect(row.id)}>{t('Inspect history')}</button>
    </li>)}</ul>
    {next && <button type="button" disabled={status === 'loading'} onClick={() => load(applied, next)}>{t('Load more')}</button>}
    {detailStatus === 'loading' && <p role="status">{t('Loading register…')}</p>}
    {detailStatus === 'error' && <p role="alert">{t('Register unavailable. Check your connection and retry.')}</p>}
    {detail?.record && <article className="hms-detail" aria-label={t('Version history')}>
      <h3>{t('Version history')}</h3>
      <p>{detail.record.sourceTitle} · {detail.record.reference}</p>
      <p>{t('Source')}: {external(detail.record.url, detail.record.sourceTitle)}</p>
      <p>Record ID <code>{detail.record.id}</code></p>
      <button type="button" onClick={() => downloadText('hospital-medicine-record.txt', [
        'Public record transcription — not a live stock or quality determination',
        detail.record.sourceTitle, detail.record.reference,
        [detail.record.scope.state, detail.record.scope.district, detail.record.scope.municipality, detail.record.scope.facility].join(' · '),
        ...detail.history.map(v => ['Version ' + v.version, v.kind, v.status, 'Published ' + (v.published || 'unavailable'),
          'Checked ' + v.checked, 'Observed ' + (v.observed || 'unavailable'), 'Quantity ' + (v.quantity ?? 'unavailable'),
          'Batch ' + (v.batch || 'unavailable'), 'Disposition ' + (v.outcome || 'not applicable'), v.url].join(' · ')),
        'Confirm current availability with the hospital pharmacy.',
      ].join('\n'))}>{t('Download summary')}</button>
      {detail.record.related && <p>{t('Related record')}: <button type="button" onClick={() => inspect(detail.record.related)}>{detail.record.related}</button></p>}
      <ol>{detail.history.map((v, i) => <li key={v.version}>
        Version {v.version} · {i < detail.history.length - 1 ? t('Superseded') : t(titles[sourceState(v)])} · {t('Last checked')} {v.checked}
        {' · '}{t('Published')} {v.published || t('Unavailable')} · {t('Effective')} {v.effective || t('Unavailable')}
        {' · '}{external(v.url, t('Source'))}
        <p>Reviewed {v.checkedAt || v.checked} · {t('Expires')} {v.expires || t('Unavailable')}</p>
        {i > 0 && <div>{t('Changed fields')}:
          <ul>{compareVersions(detail.history[i - 1], v).map(field => <li key={field}>
            {field}: {String(detail.history[i - 1][field] ?? t('Unavailable'))} → {String(v[field] ?? t('Unavailable'))}
          </li>)}</ul>
          {!compareVersions(detail.history[i - 1], v).length && ' Verification date'}
        </div>}
      </li>)}</ol>
      {detail.record.kind === 'stock' && sourceState(detail.record) === 'published' &&
        <button type="button" onClick={() => onPlan(detail.record)}>{t('Planning worksheet')}</button>}
      <fieldset><legend>{t('Report source issue')}</legend>
        <p>{t('Flags contain only the record ID and selected reason. They are not official complaints.')}</p>
        <Select label={t('Report source issue')} value={reason} onChange={setReason}>
          {Object.entries(reasons).map(([v, name]) => option(v, t(name)))}
        </Select>
        <button type="button" onClick={flag}>{t('Send for review')}</button>
      </fieldset>
      <p role="status">{message}</p>
    </article>}
  </section>;
}

function Planner({ t, initial }) {
  const [saved] = useState(restoreDraft);
  const [draft, setDraft] = useState(initial ? { medicine: initial.scope.medicine,
    stock: String(initial.quantity), daily: '', observed: initial.observed || '' } : saved || blankDraft);
  const [remember, setRemember] = useState(!initial && !!saved);
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [source, setSource] = useState(initial || saved?.source || null);
  const heading = useRef(null);
  useEffect(() => {
    try {
      if (remember) sessionStorage.setItem(storageKey, JSON.stringify({ ...draft, source: source ? {
        reference: source.reference, url: source.url, checked: source.checked, observed: source.observed, version: source.version,
      } : null }));
      else sessionStorage.removeItem(storageKey);
    } catch { /* Storage may be disabled. The worksheet still works in memory. */ }
  }, [draft, remember, source]);
  const result = estimate(number(draft.stock), number(draft.daily), draft.observed);
  function move(n) { setStep(n); setError(''); setTimeout(() => heading.current?.focus(), 0); }
  function update(key, value) { setDraft(old => ({ ...old, [key]: value })); setError(''); }
  function advance(e) {
    e.preventDefault();
    if (!Object.hasOwn(medicines, draft.medicine) || !validQuantity(number(draft.stock)) || !result) {
      setError(t('Invalid figures or date. Use a date within the past 30 days, a whole stock quantity and positive daily use.'));
      return;
    }
    move(2);
  }
  const summary = result ? [
    t('Hospital medicine planning scenario — not a live stock status or medical advice'),
    t('Medicine') + ': ' + medicines[draft.medicine]?.name, t('Observation date') + ': ' + draft.observed,
    t('Units on observation date') + ': ' + draft.stock, t('Average units used per day') + ': ' + draft.daily,
    t('Estimated days remaining') + ': ' + result.daysFromToday.toFixed(1),
    t(result.assumption), t('Confirm availability with the hospital pharmacy.'),
    ...(source ? ['Reference record: ' + source.reference + ' · version ' + source.version,
      source.url + ' · last checked ' + source.checked, 'Source observation: ' + source.observed] : ['Source: user-entered scenario']),
  ].join('\n') : '';
  function clear() {
    setDraft(blankDraft); setSource(null); setRemember(false); move(1);
    try { sessionStorage.removeItem(storageKey); } catch { /* optional storage */ }
  }
  return <section aria-labelledby="hms-plan">
    <h2 id="hms-plan">{t('Planning worksheet')}</h2>
    <p>{t('Use only non-personal figures. This is a planning estimate, not a stock forecast or medical advice.')}</p>
    <p>{t('Scenario only')} · {step} / 3</p>
    <h3 ref={heading} tabIndex={-1}>{t(['', 'Step 1: Enter figures', 'Step 2: Review estimate', 'Step 3: Summary'][step])}</h3>
    {step === 1 && <form onSubmit={advance}>
      <div className="hms-grid">
        <Select label={t('Medicine')} value={draft.medicine} onChange={v => update('medicine', v)}>
          {option('', t('Unavailable'))}{Object.entries(medicines).map(([id, m]) => option(id, m.name))}
        </Select>
        <label>{t('Units on observation date')}<input type="number" min="0" max="1000000000" step="1" value={draft.stock} onChange={e => update('stock', e.target.value)} /></label>
        <label>{t('Average units used per day')}<input type="number" min="0" max="1000000000" step="any" value={draft.daily} onChange={e => update('daily', e.target.value)} /></label>
        <label>{t('Observation date')}<input type="date" max={today()} value={draft.observed} onChange={e => update('observed', e.target.value)} /></label>
      </div>
      {source && <p>Starting values from {external(source.url, source.reference)} · {source.checked}. Changes remain a private scenario.</p>}
      <label className="hms-check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />{t('Keep this draft in this browser session')}</label>
      <p role="alert">{error}</p>
      <button>{t('Continue')}</button>
    </form>}
    {step > 1 && result && <div>
      <p>{t('Review the figures and assumptions before continuing.')}</p>
      <p>{medicines[draft.medicine]?.name} · {draft.stock} / {draft.daily} · {draft.observed}</p>
      <p>{t('Constant daily use and no deliveries since the observation.')}</p>
      <p><strong>{t('Estimated days remaining')}: {result.daysFromToday.toFixed(1)}</strong></p>
      {result.daysFromToday < 7 && <p className="hms-warning">{t('Planning warning: less than seven days in this scenario.')}</p>}
      <div className="hms-actions"><button type="button" onClick={() => move(step - 1)}>{t('Back')}</button>
        {step === 2 && <button type="button" onClick={() => move(3)}>{t('Continue')}</button>}
      </div>
      {step === 3 && <div id="hms-print">
        <h4>{t('Planning worksheet')}</h4><pre>{summary}</pre>
        <div className="hms-actions">
          <button type="button" onClick={() => downloadText('medicine-planning-summary.txt', summary)}>{t('Download summary')}</button>
          <button type="button" onClick={() => window.print()}>{t('Print summary')}</button>
        </div>
      </div>}
    </div>}
    <button className="hms-clear" type="button" onClick={clear}>{t('Clear draft')}</button>
  </section>;
}

const emptyRecord = () => ({
  scope: { authority: 'rmscl', state: 'Rajasthan', district: '', municipality: '', facility: '', medicine: '' },
  kind: 'stock', reference: '', sourceTitle: '', url: '', published: null, effective: null,
  expires: null, observed: null, status: 'incomplete', quantity: null, related: null,
  batch: null, outcome: null,
});

function Editorial({ auth }) {
  const [record, setRecord] = useState(emptyRecord);
  const [version, setVersion] = useState(0);
  const [series, setSeries] = useState(null);
  const [attested, setAttested] = useState(false);
  const [id, setId] = useState('');
  const [flags, setFlags] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key, value) => {
    setRecord(old => key === 'kind' ? { ...old, kind: value, observed: null, related: null,
      outcome: value === 'quality' ? 'not-stated' : null } : { ...old, [key]: value });
    setAttested(false);
  };
  const scope = (key, value) => { setRecord(old => ({ ...old, scope: { ...old.scope, [key]: value } })); setAttested(false); };
  async function run(action) {
    if (busy) return;
    setBusy(true); setMessage('');
    try {
      const token = await auth.getSessionToken?.();
      if (!token) throw Error('Sign in again.');
      await action(token);
    } catch (error) { setMessage(error.message || 'Operation unavailable. Retry.'); }
    finally { setBusy(false); }
  }
  function publish(e) {
    e.preventDefault();
    if (!attested || !validateRecord(record)) { setMessage('Check the fields and official source before publishing.'); return; }
    run(async token => {
      const result = await requestRegister({ token, body: { action: 'publish', record, expectedVersion: version, expectedId: series, attested } });
      setVersion(result.record.version); setSeries(result.record.id); setId(result.record.id); setAttested(false);
      setMessage('Version ' + result.record.version + ' recorded. Refresh the public register to see it.');
    });
  }
  function open() {
    run(async () => {
      const { record: row } = await readDetail(id);
      const { scope: location, kind, reference, sourceTitle, url, published, effective, expires, observed, status, quantity, related, batch, outcome } = row;
      setRecord({ scope: location, kind, reference, sourceTitle, url, published, effective, expires, observed, status, quantity, related, batch, outcome });
      setVersion(row.version); setSeries(row.id); setAttested(false); setMessage('Loaded version ' + row.version + '. Check the source again before saving.');
    });
  }
  function queue() {
    run(async token => {
      const result = await requestRegister({ token, queue: true });
      setFlags(result.flags); setMessage('Pending source flags loaded.');
    });
  }
  function decide(flagId, decision) {
    run(async token => {
      await requestRegister({ token, body: { action: 'review', id: flagId, decision } });
      setFlags(old => old.filter(f => f.id !== flagId)); setMessage('Review decision recorded.');
    });
  }
  return <section>
    <details lang="en">
      <summary>Authorized editorial review</summary>
      <p>Review public source documents only. Never enter patient, staff or contact details. Publishing records does not change government systems.</p>
      <div className="hms-grid">
        <label>Existing public record ID<input value={id} maxLength={64} onChange={e => setId(e.target.value)} /></label>
        <button type="button" disabled={busy || !/^[a-f0-9]{64}$/.test(id)} onClick={open}>Load version for correction</button>
        <button type="button" disabled={busy} onClick={() => { setRecord(emptyRecord()); setVersion(0); setSeries(null); setAttested(false); setId(''); setMessage('New record.'); }}>New record</button>
      </div>
      <form onSubmit={publish}>
        <div className="hms-grid">
          <Select label="Authority" value={record.scope.authority} onChange={v => scope('authority', v)}>
            {Object.entries(authorities).map(([v, a]) => option(v, a.name))}
          </Select>
          <Select label="State" value={record.scope.state} onChange={v => scope('state', v)}>{jurisdictions.map(v => option(v, v))}</Select>
          {['district', 'municipality', 'facility'].map(k => <label key={k}>{k === 'facility' ? 'Public facility code' : k}
            <input value={record.scope[k]} maxLength={80} onChange={e => scope(k, e.target.value)} /></label>)}
          <Select label="Medicine" value={record.scope.medicine} onChange={v => scope('medicine', v)}>
            {option('', 'Select medicine')}{Object.entries(medicines).map(([v, m]) => option(v, m.name))}
          </Select>
          <Select label="Record type" value={record.kind} onChange={v => set('kind', v)}>{kinds.map(v => option(v, titles[v]))}</Select>
          <Select label="Record status" value={record.status} onChange={v => set('status', v)}>{recordStatuses.map(v => option(v, titles[v]))}</Select>
          {['reference', 'sourceTitle', 'url'].map(k => <label key={k}>{{ reference: 'Public document reference', sourceTitle: 'Source title', url: 'Official document URL' }[k]}
            <input value={record[k]} maxLength={k === 'url' ? 1000 : 160} onChange={e => set(k, e.target.value)} /></label>)}
          {['published', 'effective', 'expires', ...(record.kind === 'stock' ? ['observed'] : [])].map(k => <label key={k}>{k}
            <input type="date" value={record[k] || ''} onChange={e => set(k, e.target.value || null)} /></label>)}
          <label>Quantity in listed medicine units, if published<input type="number" min="0" max="1000000000" step="1" value={record.quantity ?? ''}
            onChange={e => set('quantity', number(e.target.value))} /></label>
          <label>Related record ID, if sourced<input value={record.related || ''} maxLength={64} onChange={e => set('related', e.target.value || null)} /></label>
          <label>Public batch reference, if published<input value={record.batch || ''} maxLength={60} onChange={e => set('batch', e.target.value || null)} /></label>
          {record.kind === 'quality' && <Select label="Published quality disposition" value={record.outcome} onChange={v => set('outcome', v)}>
            {['not-stated', 'pending', 'released', 'rejected', 'recalled'].map(v => option(v, v))}
          </Select>}
        </div>
        <p>Link an order to a receipt, a receipt to quality review, and a receipt or quality review to stock. Leave unknown links empty. Changing a series identity creates a different record.</p>
        <label className="hms-check"><input type="checkbox" checked={attested} onChange={e => setAttested(e.target.checked)} />
          I checked the original public source, jurisdiction, dates and values.</label>
        <button disabled={busy}>Save reviewed version</button>
      </form>
      <h3>Source flags</h3>
      <button type="button" disabled={busy} onClick={queue}>Load pending flags</button>
      {flags && (flags.length ? <ul>{flags.map(f => <li key={f.id}>
        <code>{f.recordId}</code> · version {f.version} · {f.reason}
        <div className="hms-actions">
          <button type="button" disabled={busy} onClick={() => decide(f.id, 'needs-correction')}>Needs correction</button>
          <button type="button" disabled={busy} onClick={() => decide(f.id, 'dismissed')}>Dismiss</button>
        </div>
      </li>)}</ul> : <p>No pending flags.</p>)}
      <p role="status">{message}</p>
    </details>
  </section>;
}

export default function Workspace() {
  const auth = useOptionalAuth();
  const [language, setLanguage] = useState('en');
  const [initial, setInitial] = useState(null);
  const [planRevision, setPlanRevision] = useState(0);
  const t = useCallback(message => translate(language, message), [language]);
  const planner = useRef(null);
  function plan(record) {
    setInitial(record); setPlanRevision(n => n + 1);
    planner.current?.scrollIntoView?.({ behavior: 'smooth' });
    planner.current?.focus();
  }
  return <div className="hms-workspace" lang={language}>
    <header>
      <h1>{t('Hospital medicine stock and procurement')}</h1>
      <Select label={t('Language')} value={language} onChange={setLanguage}>
        {option('en', 'English')}{option('hi', 'हिन्दी')}
      </Select>
      <p>{t('Translations are unofficial. Source titles remain in their original language.')}</p>
      <p className="hms-warning">{t('This register is not a live pharmacy inventory. Confirm availability with the hospital pharmacy.')}</p>
      <nav aria-label={t('On this page')}><a href="#hms-register">{t('Register')}</a> · <a href="#hms-plan">{t('Planning worksheet')}</a> · <a href="#hms-sources">{t('Source references')}</a></nav>
    </header>
    <Register t={t} onPlan={plan} />
    <div ref={planner} tabIndex={-1}><Planner key={planRevision} t={t} initial={initial} /></div>
    <section aria-labelledby="hms-sources">
      <h2 id="hms-sources">{t('Official references')}</h2>
      <p>{t('National medicine references and Rajasthan procurement guidance have different scopes. These links do not establish hospital stock.')}</p>
      <ul>{references.map(r => <li key={r.url}>
        {external(r.url, r.title)} · {r.authority} · {r.scope}
        <p>{t('Published')}: {r.published || t('Publication date unavailable')} · {t('Last checked')}: {r.checked}</p>
        <p>{t(r.note)}</p>
      </li>)}</ul>
    </section>
    {auth?.user?.isClerk && auth.user.role === 'admin' && <Editorial auth={auth} />}
  </div>;
}
