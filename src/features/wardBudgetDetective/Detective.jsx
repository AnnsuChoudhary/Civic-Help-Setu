import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNetwork } from '../../context/NetworkContext';
import { loadCases, replay, restore, storageKey, VERSION } from './engine';
import './detective.css';

import { fields, money } from './levels';
import { sources, sourceStatus } from './guidance';

function Records({ item }) {
  return (
    <figure>
      <table>
        <caption>
          {item.ref} · {item.period} · Fictional amounts in Indian rupees
        </caption>
        <thead>
          <tr>
            <th scope="col">Record</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(fields).map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              <td>
                {money(item[key])}
                <span
                  className="wbd-bar"
                  aria-hidden="true"
                  style={{ width: (item[key] / item.budget) * 100 + '%' }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        Bars share a zero baseline. The full width represents the ward budget.
      </figcaption>
      <p>
        <strong>C4 cites</strong> · {item.attachment}
      </p>
      <p>
        <strong>Public index</strong> · B1, T2, W3, C4 and {item.included}
      </p>
    </figure>
  );
}
function Sources() {
  return (
    <aside aria-label="Official RTI references">
      <h2>Right to Information (RTI) routes</h2>
      {sources.map((source) => (
        <article key={source.url}>
          <h3>
            <a href={source.url}>{source.title}</a>
          </h3>
          <p>{source.note}</p>
          <p>
            {source.scope} ·{' '}
            {source.effective
              ? 'Effective ' + source.effective
              : 'FAQ effective date not published'}
          </p>
          <p>
            <strong>{sourceStatus(source)}</strong> · Checked {source.checked} · Next review{' '}
            {source.due}
          </p>
        </article>
      ))}
    </aside>
  );
}
function Decision({ stage, choose }) {
  return (
    <>
      <article>
        <h3>{stage.document}</h3>
        <p>{stage.evidence}</p>
      </article>
      <details>
        <summary>Show hint</summary>
        <p>{stage.hint}</p>
      </details>
      <h3>Choose your answer</h3>
      <div className="wbd-options">
        {Object.entries(stage.options).map(([key, [action]]) => (
          <button key={key} onClick={() => choose(key)}>
            {action}
          </button>
        ))}
      </div>
    </>
  );
}

function Review({ entry, practice }) {
  const { stage, action, result, finding, points } = entry;
  return (
    <article>
      <h3>
        {stage.document} · {finding || 'Supported by the records'}
        {!practice && ' · ' + points + '/1'}
      </h3>
      <p>
        <strong>{action}</strong> — {result}
      </p>
      {finding && <p>Preferred action — {stage.options[stage.preferred][0]}</p>}
      <p>{stage.reason}</p>
    </article>
  );
}

function Journey({ item, game, update, heading }) {
  const { answers, practice, review } = game;
  const { stage, score, log } = replay(item, answers);
  const done = !stage && !review;
  const count = item.levels.length;
  const last = log.at(-1);
  const findings = log.filter((e) => e.finding);
  return (
    <>
      <p>
        {item.title} · {practice ? 'Practice' : 'Challenge'} · {answers.length} of {count} decisions
        recorded
      </p>
      <progress aria-label="Decisions recorded" max={count} value={answers.length} />
      <h2 tabIndex={-1} ref={heading}>
        {done ? 'Case debrief' : review ? 'Decision review · ' + last.stage.title : stage.title}
      </h2>
      {done ? (
        <>
          <p>
            {!practice && (
              <strong>
                Learning score {score}/{count}.{' '}
              </strong>
            )}
            {findings.length
              ? `Check the evidence below and try the case again.`
              : 'You traced the difference without assuming why it occurred.'}
          </p>
          <h3>Sample records request</h3>
          <blockquote>{item.sample}</blockquote>
          {log.map((e) => (
            <Review key={e.stage.id} entry={e} practice={practice} />
          ))}
        </>
      ) : review ? (
        <>
          <Review entry={last} practice={practice} />
          <button onClick={() => update({ ...game, review: false })}>
            {stage ? 'Continue to ' + stage.title : 'View debrief'}
          </button>
        </>
      ) : (
        <>
          {last && (
            <details>
              <summary>Earlier answers ({log.length})</summary>
              {log.map((e) => (
                <Review key={e.stage.id} entry={e} practice={practice} />
              ))}
            </details>
          )}
          <Records item={item} />
          <Decision
            key={stage.id}
            stage={stage}
            choose={(key) => update({ ...game, answers: [...answers, key], review: true })}
          />
        </>
      )}
      <button
        className="wbd-secondary"
        onClick={() => update({ ...game, answers: [], review: false })}
      >
        {done ? 'Replay' : 'Restart'} case
      </button>
    </>
  );
}

export default function Detective({ loader = loadCases }) {
  const { isOnline } = useNetwork();
  const [cases, setCases] = useState(null);
  const [attempt, retry] = useState(0);
  const [game, setGame] = useState(null);
  const [saved, setSaved] = useState(null);
  const [notice, setNotice] = useState('');
  const [consent, setConsent] = useState(false);
  const [practice, setPractice] = useState(false);
  const heading = useRef(null);
  useEffect(() => {
    let active = true;
    loader()
      .then((data) => {
        if (!active) return;
        setCases(data);
        try {
          const raw = localStorage.getItem(storageKey);
          if (raw !== null) setSaved(restore(data, raw));
        } catch {
          setNotice('Saved file unavailable or outdated. Clear it or start without saving.');
        }
      })
      .catch(() => {
        if (active) setCases(false);
      });
    return () => {
      active = false;
    };
  }, [loader, attempt]);
  useEffect(() => {
    heading.current?.focus();
  }, [game]);
  function update(next) {
    setGame(next);
    if (!consent) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      setNotice('');
    } catch {
      setConsent(false);
      setNotice('Saving unavailable. You can finish in this tab.');
    }
  }
  function reset() {
    setGame(null);
    setConsent(false);
    setSaved(null);
    setPractice(false);
    try {
      localStorage.removeItem(storageKey);
      setNotice('Saved file cleared.');
    } catch {
      setNotice('Device storage unavailable. Could not clear the saved file.');
    }
  }
  const item = cases && cases.find((c) => c.id === game?.id);
  return (
    <section lang="en" aria-labelledby="wbd-title" className="section budget-detective">
      <div className="container">
        <Link to="/learn">← Learn</Link>
        <h1 id="wbd-title">Ward Budget Detective</h1>
        <p>
          Fictional records for learning only. No personal details needed. Nothing is filed. A
          difference in amounts does not prove wrongdoing.
        </p>
        {!isOnline && <p role="status">Offline · You can continue with a loaded file.</p>}
        {notice && <p role="status">{notice}</p>}
        {cases === null ? (
          <p role="status">Loading case file…</p>
        ) : cases === false ? (
          <p role="alert">
            Could not load the file.{' '}
            <button
              onClick={() => {
                setCases(null);
                retry(attempt + 1);
              }}
            >
              Retry
            </button>
          </p>
        ) : !cases.length ? (
          <p role="status">No cases available.</p>
        ) : !game ? (
          <>
            <h2 ref={heading} tabIndex={-1}>
              Choose a case
            </h2>
            <p>
              Follow the records from budget to completion. Each evidence-backed answer earns one
              point. Both modes are untimed.
            </p>
            {saved && (
              <button
                onClick={() => {
                  setConsent(true);
                  setGame(saved);
                }}
              >
                Resume saved case and keep saving locally
              </button>
            )}
            <label>
              <input
                type="checkbox"
                checked={practice}
                onChange={(e) => setPractice(e.target.checked)}
              />{' '}
              Practice without scores
            </label>
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />{' '}
              Save on this device and replace any previous file when starting
            </label>
            {cases.map((c) => (
              <article key={c.id}>
                <h3>{c.title}</h3>
                <p>{c.objective}</p>
                <button
                  onClick={() =>
                    update({ version: VERSION, id: c.id, practice, answers: [], review: false })
                  }
                >
                  Start {c.ref} · {c.levels.length} stages
                </button>
              </article>
            ))}
          </>
        ) : item ? (
          <Journey item={item} game={game} update={update} heading={heading} />
        ) : (
          <p role="alert">Case unavailable.</p>
        )}
        {game && (
          <>
            <p>{consent ? 'Saving on this device' : 'Session only'}</p>
            <button
              className="wbd-secondary"
              onClick={() => {
                setGame(null);
                setConsent(false);
              }}
            >
              Return to case selection
            </button>
          </>
        )}
        <button className="wbd-secondary" onClick={reset}>
          Reset and clear saved progress
        </button>
        <Sources />
      </div>
    </section>
  );
}
