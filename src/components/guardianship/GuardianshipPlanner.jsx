import { useState, useRef } from 'react';
import './planner.css';

const loadRules = () => import('./rules');
const translations = {
  en: {
    title: 'National Trust legal guardianship planner',
    place: 'State or Union territory',
    area: 'Residence and LLC area',
    role: 'Applicant or task',
    choose: 'Choose an option',
    reset: 'Clear plan',
  },
};
const links = {
  area: [
    'Registered LLC directory',
    'https://thenationaltrust.in/content/registered_organization.php?btnsubmit=Search&district=&search_area=llc&search_value=&select_state=',
  ],
  apply: [
    'National Trust application portal',
    'https://thenationaltrust.in/auth/lg-registration.php',
  ],
  removal: ['National Trust guardianship contact', 'https://nationaltrust.nic.in/contact-us/'],
};

export default function GuardianshipPlanner({
  language = 'en',
  offline = false,
  load = loadRules,
}) {
  const [phase, setPhase] = useState('closed');
  const [catalog, setCatalog] = useState(null);
  const copy = translations[language] || translations.en;
  async function toggle() {
    if (phase === 'loading') return;
    if (phase === 'ready') {
      setPhase('closed');
      return;
    }
    setPhase('loading');
    try {
      const result = await load();
      if (
        !result?.sources ||
        !result.roles ||
        !result.places ||
        !result.areas ||
        !result.status ||
        !result.plan
      )
        throw Error();
      setCatalog(result);
      setPhase('ready');
    } catch {
      setPhase('failed');
    }
  }
  return (
    <section
      id="llc-planner"
      className="sn-panel llc"
      aria-labelledby="llc-title"
      lang="en"
      tabIndex={-1}
    >
      <h2 id="llc-title">{copy.title}</h2>
      {language !== 'en' && (
        <p>English fallback. Official documents retain their original wording.</p>
      )}
      <p>
        Prepare questions for a Local Level Committee (LLC). This is general information, not legal
        advice. Only the authority can decide a case.
      </p>
      <button
        type="button"
        className="sn-btn"
        onClick={toggle}
        aria-controls="llc-body"
        aria-expanded={phase !== 'closed'}
        aria-disabled={phase === 'loading'}
      >
        {phase === 'ready'
          ? 'Close and clear planner'
          : phase === 'failed'
            ? 'Retry planner'
            : 'Open guardianship planner'}
      </button>
      <p role="status">
        {phase === 'loading'
          ? 'Loading guidance…'
          : offline
            ? 'Offline. Loaded guidance remains readable. Reconnect for official links.'
            : ''}
      </p>
      <div id="llc-body" hidden={phase === 'closed'} aria-busy={phase === 'loading'}>
        {phase === 'failed' && (
          <p role="alert">
            Planner unavailable. Reconnect and retry or check the{' '}
            <a href="https://nationaltrust.nic.in/guardianship/" rel="noreferrer">
              National Trust guidance
            </a>
            .
          </p>
        )}
        {phase === 'ready' && <Checklist c={catalog} copy={copy} />}
      </div>
    </section>
  );
}

const initial = { place: '', area: '', role: '' };
function Checklist({ c, copy }) {
  const [answers, setAnswers] = useState(initial);
  const [done, setDone] = useState([]);
  const first = useRef(null);
  const { place, area, role } = answers;
  const complete = place && area && role;
  const steps = complete ? c.plan(place, area, role) : [];
  const current = steps?.filter((step) => c.status(c.sources[step.source]) === 'active') || [];
  const blocked = current.length !== steps?.length;
  function change(next) {
    setAnswers(next);
    setDone([]);
  }
  return (
    <>
      <p>
        This planner keeps choices in memory only. Changing answers resets progress. Closing clears
        it. Keep identity, disability and property records out of this site, including the separate
        Samarth notes. Nothing is filed here.
      </p>
      <div className="llc-grid">
        {Object.entries({ place: c.places, area: c.areas, role: c.roles }).map(
          ([field, options]) => (
            <label key={field}>
              {copy[field]}
              <select
                ref={field === 'place' ? first : null}
                value={answers[field]}
                onChange={(e) => change({ ...answers, [field]: e.target.value })}
              >
                <option value="">{copy.choose}</option>
                {Object.entries(options).map(([key, text]) => (
                  <option value={key} key={key}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          ),
        )}
      </div>
      <button
        className="sn-btn"
        onClick={() => {
          change(initial);
          first.current.focus();
        }}
      >
        {copy.reset}
      </button>
      <p role="status" aria-atomic="true">
        {!complete
          ? 'Choose all three options. Use the unsure options if necessary.'
          : !steps
            ? 'Invalid combination. Clear the plan and try again.'
            : !steps.length
              ? 'No steps available. Check with the National Trust.'
              : done.length + ' of ' + current.length + ' available steps reviewed.'}
      </p>
      {!!steps?.length && (
        <>
          <p>
            Active reference means recently checked. Local availability, appointment and renewal
            terms remain unverified. Links open external services. Confirm the destination before
            sharing documents.
          </p>
          {blocked && (
            <p role="alert">
              Some guidance is stale or unavailable. Confirm the complete procedure with the
              National Trust before applying.
            </p>
          )}
          <ol>
            {steps.map((step) => {
              const source = c.sources[step.source];
              const state = c.status(source);
              const link = links[step.id];
              return (
                <li key={step.id}>
                  <h3>{step.title}</h3>
                  {state === 'active' ? (
                    <>
                      <p>{step.text}</p>
                      {link && !(step.id === 'apply' && blocked) && (
                        <a href={link[1]} target="_blank" rel="noreferrer">
                          {link[0]}
                        </a>
                      )}
                    </>
                  ) : (
                    <p>Guidance withheld pending verification.</p>
                  )}
                  <p className="llc-source">
                    <strong>{c.statuses[state]}</strong>
                    {state !== 'unavailable' && (
                      <>
                        {' '}
                        ·{' '}
                        <a href={source.url} target="_blank" rel="noreferrer">
                          {source.title}
                        </a>
                        <br />
                        {source.authority} · {source.jurisdiction}
                        <br />
                        {source.basis} {source.date || 'unknown'} · Last verified{' '}
                        {source.checked || 'unknown'}
                      </>
                    )}
                  </p>
                  {state === 'active' && (
                    <label>
                      <input
                        type="checkbox"
                        checked={done.includes(step.id)}
                        onChange={(e) =>
                          setDone(
                            e.target.checked
                              ? [...done, step.id]
                              : done.filter((id) => id !== step.id),
                          )
                        }
                      />{' '}
                      Reviewed: {step.title}
                    </label>
                  )}
                </li>
              );
            })}
          </ol>
          <a href="/disability-grievance-navigator">Explore disability grievance routes</a>
        </>
      )}
    </>
  );
}
