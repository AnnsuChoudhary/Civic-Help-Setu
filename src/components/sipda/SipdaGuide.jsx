import { useContext, useEffect, useState } from 'react';
import { LanguageContext } from '../../context/LanguageContext';
import './sipda.css';

const loadRules = () => import('./rules.js');
const copy = {
  en: {
    title: 'SIPDA accessibility grants',
    open: 'Explore support and report barriers',
    close: 'Close guide',
    scope: 'Who manages the facility?',
    task: 'What do you need?',
    choose: 'Select an option',
  },
};

export default function SipdaGuide({ load = loadRules }) {
  const language = useContext(LanguageContext)?.language || 'en';
  const labels = copy[language] || copy.en;
  const [phase, setPhase] = useState('closed');
  const [catalog, setCatalog] = useState(null);
  const [offline, setOffline] = useState(false);
  const [scope, setScope] = useState('');
  const [task, setTask] = useState('');
  useEffect(() => {
    const change = () => setOffline(!navigator.onLine);
    change();
    window.addEventListener('online', change);
    window.addEventListener('offline', change);
    return () => {
      window.removeEventListener('online', change);
      window.removeEventListener('offline', change);
    };
  }, []);
  async function toggle() {
    if (phase === 'ready') {
      setPhase('closed');
      return;
    }
    if (phase === 'loading') return;
    setPhase('loading');
    try {
      const result = await load();
      if (
        !result?.selectRules ||
        !result.sources ||
        !result.statusOf ||
        !result.jurisdictions ||
        !result.audiences
      )
        throw Error();
      setCatalog(result);
      setPhase('ready');
    } catch {
      setPhase('failed');
    }
  }
  const open = phase !== 'closed';
  const records = phase === 'ready' && scope && task ? catalog.selectRules(scope, task) : [];
  return (
    <section className="sipda" aria-labelledby="sipda-heading" lang="en">
      <h2 id="sipda-heading">{labels.title}</h2>
      {language !== 'en' && (
        <p>This guide is available in English. Official sources retain their original wording.</p>
      )}
      <button
        aria-expanded={open}
        aria-controls="sipda-content"
        aria-disabled={phase === 'loading'}
        onClick={toggle}
      >
        {phase === 'failed' ? 'Retry loading guide' : open ? labels.close : labels.open}
      </button>
      <div hidden={!open} id="sipda-content" aria-busy={phase === 'loading'}>
        <p role="status">
          {phase === 'loading'
            ? 'Loading the local guide…'
            : offline
              ? 'Offline. External documents and reporting services need a connection.'
              : ''}
        </p>
        {phase === 'failed' && (
          <p role="alert">
            Guide unavailable. Reconnect and retry or check the{' '}
            <a href="https://depwd.gov.in/en/creation-of-barrier-free-environment/">
              official DEPwD index
            </a>
            .
          </p>
        )}
        {phase === 'ready' && (
          <>
            <p>
              Use this guide to prepare questions. No application or complaint is sent. Your
              selections stay in memory. No private notes are collected.
            </p>
            <div className="sipda-fields">
              <label>
                {labels.scope}
                <select value={scope} onChange={(e) => setScope(e.target.value)}>
                  <option value="">{labels.choose}</option>
                  {Object.entries(catalog.jurisdictions).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {labels.task}
                <select value={task} onChange={(e) => setTask(e.target.value)}>
                  <option value="">{labels.choose}</option>
                  {Object.entries(catalog.audiences).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p role="status">
              {!scope || !task
                ? 'Choose both options to see the relevant steps.'
                : !records
                  ? 'Invalid selection. Choose again.'
                  : !records.length
                    ? 'No verified guidance for this selection.'
                    : catalog.jurisdictions[scope] +
                      ' · ' +
                      catalog.audiences[task] +
                      ' · ' +
                      records.length +
                      ' topics'}
            </p>
            {!!records?.length && (
              <>
                <p className="sipda-note">
                  Application window and local project status are unverified. Active reference means
                  the source was checked recently. Confirm changes with the issuing authority.
                </p>
                {records.map((rule) => {
                  const s = catalog.sources[rule.source];
                  const status = catalog.statusOf(s);
                  return (
                    <article key={rule.id}>
                      <h3>{rule.title}</h3>
                      {status === 'active' ? (
                        <p>{rule.text}</p>
                      ) : (
                        <p>
                          <strong>{catalog.statuses[status]}</strong> · Guidance withheld. Check the
                          latest official document.
                        </p>
                      )}
                      {status !== 'unavailable' && (
                        <footer>
                          <a
                            href={s.url + (rule.page ? '#page=' + rule.page : '')}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {s.title}
                            {rule.page ? ' · p. ' + rule.page : ''}
                          </a>
                          <div>
                            {s.authority} · {s.jurisdiction}
                          </div>
                          <div>
                            {catalog.statuses[status]} · Published {s.published || 'unknown'} · Last
                            verified {s.checked || 'unknown'}
                          </div>
                        </footer>
                      )}
                    </article>
                  );
                })}
                <nav aria-label="SIPDA next steps">
                  <a
                    href="https://depwd.gov.in/en/creation-of-barrier-free-environment/"
                    rel="noreferrer"
                    target="_blank"
                  >
                    Check DEPwD for revised guidelines
                  </a>
                  <a
                    href="https://play.google.com/store/apps/details?hl=en_IN&amp;id=com.geostat.sugamyabharatMOH"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Sugamya Bharat App on Google Play
                  </a>
                  <a href="/accessibility-complaint-tracker">Prepare a barrier report</a>
                  <a href="/disability-grievance-navigator">Find a grievance route</a>
                </nav>
                <button
                  onClick={() => {
                    setScope('');
                    setTask('');
                    document.getElementById('sipda-content')?.querySelector('select')?.focus();
                  }}
                >
                  Clear selections
                </button>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
