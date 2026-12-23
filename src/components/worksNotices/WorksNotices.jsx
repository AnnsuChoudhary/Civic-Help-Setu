import { useEffect, useRef, useState } from 'react';
import { actions, authorities, citation, describe, filterNotices, ingest, notices, readEvidence, validDate, worksLabels } from './catalog';
import './works.css';

const endpoint = '/api/works-reviews';
const defaults = { term: '', owner: '', place: '', from: '', to: '', order: 'recent' };
const hints = {
  hi: 'सूची की अंतिम तारीख आपत्ति की समय सीमा नहीं है। मूल सूचना देखें।',
  bn: 'তালিকার শেষ তারিখ আপত্তির সময়সীমা নয়। মূল বিজ্ঞপ্তি দেখুন।',
  ta: 'பட்டியலின் முடிவு தேதி ஆட்சேபனைக்கான காலக்கெடு அல்ல. அசல் அறிவிப்பைப் பார்க்கவும்.'
};

function Draft({ source }) {
  const [impact, setImpact] = useState('');
  const [request, setRequest] = useState('');
  const [evidence, setEvidence] = useState('');
  const [reviewed, setReviewed] = useState('');
  const [message, setMessage] = useState('');
  const [reading, setReading] = useState(false);
  const preview = ['Private, unverified draft · Nothing submitted', source, 'Local impact', impact,
    'Requested action', request, 'Evidence references', evidence,
    'Checklist', 'Confirm amendments, cutoff time and receiving office.',
    'Check accepted formats and keep a receipt if you submit externally.'].join('\n');
  const ready = reviewed === preview && !reading;

  async function importText(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setReading(true);
    setReviewed('');
    try {
      setEvidence(await readEvidence(file));
      setMessage('Text imported locally. Check it for personal details.');
    } catch {
      setMessage('Choose plain UTF-8 text up to 8 KB without markup or binary content.');
    } finally { setReading(false); }
  }

  async function output(kind) {
    if (!ready) return;
    try {
      if (kind === 'copy') await navigator.clipboard.writeText(preview);
      else if (kind === 'print') window.print();
      else {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([preview], { type: 'text/plain;charset=utf-8' }));
        link.download = 'works-checklist.txt';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
      setMessage(kind === 'copy' ? 'Copied. Clear the clipboard on shared devices.' : 'Output requested. Nothing submitted.');
    } catch { setMessage('Output unavailable. Check browser permissions.'); }
  }

  return (
    <section className="works-draft">
      <h4>Prepare a private objection or checklist</h4>
      <p>These optional notes stay in memory until you clear them or leave this panel. No upload or filing occurs.
        Exported copies remain on your device. Omit names, identifiers and allegations.</p>
      <div onChange={() => { setReviewed(''); setMessage(''); }}>
        <label>Local impact<textarea maxLength={2000} value={impact} onChange={e => setImpact(e.target.value)} /></label>
        <label>Requested action<textarea maxLength={2000} value={request} onChange={e => setRequest(e.target.value)} /></label>
        <label>Evidence references<textarea disabled={reading} maxLength={8192} value={evidence} onChange={e => setEvidence(e.target.value)} /></label>
        <label>Replace references from a local .txt file (8 KB maximum). File metadata is discarded. Text may still identify you.
          <input type="file" accept=".txt,text/plain" disabled={reading} onChange={importText} />
        </label>
      </div>
      <p className={'works-preview' + (ready ? ' reviewed' : '')}>{preview}</p>
      <label><input type="checkbox" checked={ready} disabled={reading}
        onChange={e => setReviewed(e.target.checked ? preview : '')} /> I reviewed the dates, wording and personal details.</label>
      <button type="button" disabled={!ready} onClick={() => output('copy')}>Copy draft</button>
      <button type="button" disabled={!ready} onClick={() => output('download')}>Export checklist</button>
      <button type="button" disabled={!ready} onClick={() => output('print')}>Print</button>
      <button type="button" disabled={reading} onClick={() => {
        setEvidence(''); setImpact(''); setRequest(''); setReviewed(''); setMessage('Draft cleared.');
      }}>Clear draft</button>
      <p role="status">{message}</p>
    </section>
  );
}

export default function WorksNotices({ auth, language = 'en' }) {
  const [filters, setFilters] = useState(defaults);
  const [reviews, setReviews] = useState([]);
  const [state, setState] = useState('Loading review status…');
  const [reload, setReload] = useState(0);
  const [online, setOnline] = useState(() => globalThis.navigator?.onLine !== false);
  const [now, setNow] = useState(Date.now);
  const [editing, setEditing] = useState('');
  const [saving, setSaving] = useState(false);
  const search = useRef(null);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 60000);
    const update = () => {
      setOnline(navigator.onLine);
      setReviews([]);
      setState(navigator.onLine ? 'Loading review status…' : 'Offline. Showing bundled sources. Confirm updates when connected.');
    };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      clearInterval(tick);
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (!online) return;
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!Array.isArray(data)) throw Error();
        const valid = data.filter(r => notices.some(n => n.id === r?.id && n.revision === r.revision) &&
          typeof r.status === 'string' && Object.hasOwn(actions, r.status) && Number.isSafeInteger(r.version));
        if (active) {
          setReviews(valid);
          setState(valid.length === notices.length ? 'Review queue loaded.' : 'Partial review data. Verify missing decisions.');
        }
      } catch {
        if (active) setState('Review service unavailable. Source dates are unconfirmed.');
      }
    }
    load();
    return () => { active = false; };
  }, [online, reload]);

  function refresh() {
    setReviews([]);
    setState('Loading review status…');
    setReload(value => value + 1);
  }

  async function moderate(record, status) {
    setSaving(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch(endpoint, { method: 'POST', credentials: 'omit',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...record, status }) });
      if (res.status !== 204) throw Error();
      refresh();
    } catch { setState('Decision not confirmed. Reload and check access or concurrent edits.'); }
    finally { setSaving(false); }
  }

  const input = key => ({ value: filters[key], onChange: e => setFilters({ ...filters, [key]: e.target.value }) });
  const invalid = [filters.from, filters.to].some(d => d && !validDate(d)) ||
    (filters.from && filters.to && filters.from > filters.to);
  let rows;
  try { rows = invalid ? [] : filterNotices(ingest(notices), filters); }
  catch { return <p role="alert">Source validation failed. Contact the project maintainers before relying on dates.</p>; }

  return (
    <section className="works-notices">
      <h2>{worksLabels[language]}</h2>
      {hints[language] && <p>Unofficial translation · <span lang={language}>{hints[language]}</span></p>}
      <p>Listing dates show when a notice appears online. A hearing is a meeting. Neither confirms the objection cutoff.
        Source excerpts below are distinct from our guidance. Verify the binding text and any amendments with the issuing office.</p>
      <p role="status">{online ? state : 'Offline. Showing bundled sources. Confirm updates when connected.'}</p>
      <button type="button" disabled={!online || saving} onClick={refresh}>Refresh review status</button>
      <p>Search matches text in the citation. All filters apply together. Date filters and newest order use issue date,
        then listing start or scheduled hearing when missing. Deadlines sort earliest first, unknown dates last.</p>
      <div className="works-controls">
        <label>Search works<input ref={search} type="search" {...input('term')} /></label>
        <label>Authority<select {...input('owner')}><option value="">All authorities</option>
          {Object.entries(authorities).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>Place<select {...input('place')}><option value="">All places</option>
          {[...new Set(Object.values(authorities).map(a => a[2]))].map(place => <option key={place}>{place}</option>)}</select></label>
        <label>From date<input type="date" {...input('from')} /></label>
        <label>Through date<input type="date" {...input('to')} /></label>
        <label>Order<select {...input('order')}><option value="recent">Newest first</option><option value="deadline">Objection deadline</option></select></label>
      </div>
      <button type="button" onClick={() => { setFilters(defaults); search.current.focus(); }}>Reset filters</button>
      <p role="status">{invalid ? 'Check the date range.' : rows.length ? rows.length + ' matching notices' : 'No matches. Reset filters to see all records.'}</p>
      <p>Leaving this tab, filtering out a notice or switching drafts clears private notes. Export first. No objection is sent here.</p>
      {rows.map(n => {
        const review = reviews.find(r => r.id === n.id);
        const status = describe(n, review?.status || 'unconfirmed', now);
        const source = citation(n, status);
        return (
          <article key={n.id}>
            <h3>{n.title}</h3>
            <strong>{status}</strong>
            <p className="works-source">{source}</p>
            <a href={n.url} target="_blank" rel="noopener noreferrer">Open official source · {n.source}</a>
            <p>Confirm who can object, where to send it and how to obtain acknowledgement on the official site.</p>
            {auth?.user?.isClerk && auth.user.role === 'admin' && review && (
              <fieldset><legend>Source review · revision {n.revision}</legend>
                {actions[review.status].map(action => <button type="button" key={action} disabled={saving || !online}
                  onClick={() => moderate(review, action)}>Move to {action}</button>)}
              </fieldset>
            )}
            {!['retired', 'rejected'].includes(review?.status) &&
              <button type="button" aria-expanded={editing === n.id} onClick={() => setEditing(editing === n.id ? '' : n.id)}>
                {editing === n.id ? 'Close and discard draft' : 'Prepare checklist for ' + n.title}</button>}
            {editing === n.id && <Draft source={source} />}
          </article>
        );
      })}
      <p>For a source correction or appeal, cite the official URL and revised notice in the{' '}
        <a href="https://github.com/GoldRay19/Civic-Help-Setu/issues/4354" rel="noreferrer" target="_blank">public project issue</a>.
        Never post your draft or personal information there. Formal objections and appeals go to the responsible authority.</p>
    </section>
  );
}
