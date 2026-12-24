import { useContext, useEffect, useRef, useState } from 'react';
import { LanguageContext } from '../../context/LanguageContext';
import './ddrs.css';

const loadDirectory = () => import('./catalog.js');
const copy = {
  en: {
    title: 'DDRS rehabilitation projects',
    state: 'Project state',
    district: 'Project district',
    category: 'Service category',
    all: 'All',
    reset: 'Clear filters',
  },
};

export default function DdrsDirectory({ load = loadDirectory }) {
  const language = useContext(LanguageContext)?.language || 'en';
  const [catalog, setCatalog] = useState(null);
  const [phase, setPhase] = useState('closed');
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  async function toggle() {
    if (phase === 'loading') return;
    if (phase === 'open') {
      setPhase('closed');
      return;
    }
    setPhase('loading');
    try {
      const result = await load();
      if (
        !Array.isArray(result?.projects) ||
        !result.filter ||
        !result.status ||
        !result.categories
      )
        throw Error();
      setCatalog(result);
      setPhase('open');
    } catch {
      setPhase('error');
    }
  }
  const labels = copy[language] || copy.en;
  return (
    <section id="ddrs" className="ddrs" lang="en" aria-labelledby="ddrs-title" tabIndex={-1}>
      <h2 id="ddrs-title">{labels.title}</h2>
      {language !== 'en' && (
        <p>English fallback. Official documents retain their original wording.</p>
      )}
      <button
        aria-controls="ddrs-body"
        aria-expanded={phase !== 'closed'}
        aria-disabled={phase === 'loading'}
        onClick={toggle}
      >
        {phase === 'open'
          ? 'Close project directory'
          : phase === 'error'
            ? 'Retry directory'
            : 'Browse funded projects'}
      </button>
      <p role="status">
        {phase === 'loading'
          ? 'Loading project records…'
          : offline
            ? 'Offline. Loaded records remain available. Reconnect to check external sources.'
            : ''}
      </p>
      <div id="ddrs-body" hidden={phase === 'closed'} aria-busy={phase === 'loading'}>
        {phase === 'error' && (
          <p role="alert">
            Directory unavailable. Reconnect and retry or visit the{' '}
            <a href="https://depwd.gov.in/en/ddrs/">official DDRS index</a>.
          </p>
        )}
        {phase === 'open' && <Results c={catalog} labels={labels} />}
      </div>
    </section>
  );
}

function Source({ c, s }) {
  const state = c.status(s);
  if (state === 'unavailable') return <p>Source unavailable. Confirm with DEPwD.</p>;
  return (
    <p className="dd-source">
      <a href={s.url} target="_blank" rel="noreferrer">
        {s.title}
      </a>{' '}
      · {c.statuses[state]}
      <br />
      {s.authority} · {s.jurisdiction}
      <br />
      {s.dateLabel} {s.date || 'unknown'} · Last verified {s.checked || 'unknown'}
    </p>
  );
}

const initial = { state: '', district: '', category: '' };
function Results({ c, labels }) {
  const [filters, setFilters] = useState(initial);
  const [request, setRequest] = useState(null);
  const [message, setMessage] = useState('');
  const first = useRef(null);
  const opener = useRef(null);
  const rows = c.filter(filters);
  const states = c.unique(c.projects.map((p) => p.state));
  const districts = c.unique(
    c.projects.filter((p) => p.state === filters.state).map((p) => p.district),
  );
  function change(next) {
    setFilters(next);
    setRequest(null);
    setMessage('');
  }
  function download() {
    try {
      const text = c.correction(request.row, request.reason);
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'directory-correction.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Download requested. Nothing submitted.');
    } catch {
      setMessage('Download unavailable. Copy the preview manually.');
    }
  }
  return (
    <>
      <p>
        <strong>Selected historical records only.</strong> Current funding, recognition, service
        quality and vacancies are unverified. A missing result does not mean services are absent.
        Active reference means the source was checked recently.
      </p>
      {c.status(c.scheme) === 'active' ? (
        <p>
          The Deendayal Disabled Rehabilitation Scheme (DDRS) provides grants to non-governmental
          organisations for rehabilitation projects. These providers operate independently of
          government offices. Project types include early intervention, special education, therapy,
          counselling and rehabilitation.
        </p>
      ) : (
        <p>Scheme details need rechecking with DEPwD.</p>
      )}
      <Source c={c} s={c.scheme} />
      <h3>Find a project</h3>
      <div className="dd-fields">
        <label>
          {labels.state}
          <select
            ref={first}
            value={filters.state}
            onChange={(e) => change({ ...filters, state: e.target.value, district: '' })}
          >
            <option value="">{labels.all}</option>
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          {labels.district}
          <select
            disabled={!filters.state}
            value={filters.district}
            onChange={(e) => change({ ...filters, district: e.target.value })}
          >
            <option value="">{filters.state ? labels.all : 'Choose a state first'}</option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          {labels.category}
          <select
            value={filters.category}
            onChange={(e) => change({ ...filters, category: e.target.value })}
          >
            <option value="">{labels.all}</option>
            {Object.entries(c.categories).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        onClick={() => {
          change(initial);
          first.current.focus();
        }}
      >
        {labels.reset}
      </button>
      <p role="status" aria-atomic="true">
        {!rows
          ? 'Invalid combination. Clear filters and try again.'
          : rows.length
            ? rows.length + ' project records.'
            : 'No matching records. Broaden your filters or check the official index.'}
      </p>
      <details open>
        <summary>Access, referrals and complaints</summary>
        <ol>
          <li>
            Ask the organisation or district disability office to confirm the current service
            location, age range, eligibility, fees, accessible formats and waiting list before
            travelling. Ask whether a referral is needed and who can issue it. A grant entry cannot
            determine personal eligibility.
          </li>
          <li>
            If a service is unavailable, ask for an alternative provider. For a concern, ask the
            organisation for its grievance contact and keep any acknowledgement privately.
          </li>
          <li>
            For a disability rights concern, use the{' '}
            <a href="/disability-grievance-navigator">disability grievance navigator</a> to check
            jurisdiction.
            {c.status(c.complaints) === 'active' && (
              <>
                {' '}
                For public authority service delivery, check{' '}
                <a href="https://pgportal.gov.in/" target="_blank" rel="noreferrer">
                  CPGRAMS
                </a>
                . Confirm the responsible department before filing.
              </>
            )}
          </li>
        </ol>
        <Source c={c} s={c.complaints} />
      </details>
      {rows?.map((p) => (
        <article key={p.row} aria-labelledby={'dd-' + p.row}>
          <h4 id={'dd-' + p.row}>
            {p.name} · {p.district}, {p.state}
          </h4>
          {c.status(p.source) === 'active' ? (
            <p>
              {c.categories[p.category]} · Grant instalment for {p.period} · Register row {p.row}
            </p>
          ) : (
            <p>Historical grant details withheld pending source review.</p>
          )}
          <p>Current service status · {c.statuses[p.current] || 'Unverified'}</p>
          <Source c={c} s={p.source} />
          <button
            aria-expanded={request?.row === p.row}
            aria-label={'Prepare correction for register row ' + p.row}
            onClick={(e) => {
              opener.current = e.currentTarget;
              setMessage('');
              setRequest(request?.row === p.row ? null : { row: p.row, reason: c.reasons[0] });
            }}
          >
            Prepare correction
          </button>
          {request?.row === p.row && (
            <div>
              <label>
                Field to recheck
                <select
                  value={request.reason}
                  onChange={(e) => {
                    setMessage('');
                    setRequest({ ...request, reason: e.target.value });
                  }}
                >
                  {c.reasons.map((reason) => (
                    <option key={reason}>{reason}</option>
                  ))}
                </select>
              </label>
              <p>
                Review the public details below. No personal information is needed. Nothing is
                stored or sent by this directory.
              </p>
              <pre>{c.correction(p.row, request.reason)}</pre>
              <button onClick={download}>Download request</button>
              <button
                onClick={() => {
                  opener.current?.focus();
                  setRequest(null);
                }}
              >
                Discard request
              </button>
              <p role="status">{message}</p>
              <p>
                For an error on this site, use{' '}
                <a href="/structured-feedback">Civic Help Setu feedback</a>. For the published
                source, check{' '}
                <a href="https://depwd.gov.in/en/feedback/" target="_blank" rel="noreferrer">
                  DEPwD feedback
                </a>
                . Share only after reviewing the receiving form.
              </p>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
