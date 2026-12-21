import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNetwork } from '../../context/NetworkContext';
import { loadCases, replay, restore, storageKey, VERSION } from './engine';
import './maze.css';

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
      <h3>What would you choose?</h3>
      <div className="maze-options">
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
        {stage.document} · {finding || 'Preferred choice'}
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
      <ol aria-label="Maze path" className="maze-path">
        {item.levels.map((level, i) => (
          <li
            key={level.id}
            aria-current={!done && i === answers.length - Number(review) ? 'step' : undefined}
          >
            {i < answers.length ? '✓ ' : ''}
            {level.title}
          </li>
        ))}
      </ol>
      <h2 tabIndex={-1} ref={heading}>
        {done ? 'Maze debrief' : review ? 'Decision review · ' + last.stage.title : stage.title}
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
              ? `Review the choices below and try a different path.`
              : 'You completed every task with the minimum sharing needed.'}
          </p>
          <p>Try a different path to see how earlier permissions change later requests.</p>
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
              <summary>Your path so far ({log.length})</summary>
              {log.map((e) => (
                <Review key={e.stage.id} entry={e} practice={practice} />
              ))}
            </details>
          )}
          <Decision
            key={stage.id}
            stage={stage}
            choose={(key) => update({ ...game, answers: [...answers, key], review: true })}
          />
        </>
      )}
      <button
        className="maze-secondary"
        onClick={() => update({ ...game, answers: [], review: false })}
      >
        {done ? 'Replay' : 'Restart'} maze
      </button>
    </>
  );
}

export default function Maze({ loader = loadCases }) {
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
          setNotice('Saved progress unavailable or outdated. Clear it or start without saving.');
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
  function stopSaving() {
    setConsent(false);
    setSaved(null);

    try {
      localStorage.removeItem(storageKey);
      setNotice('Saved progress cleared.');
    } catch {
      setNotice('Device storage unavailable. Could not clear the saved progress.');
    }
  }
  function reset() {
    setGame(null);
    setPractice(false);
    stopSaving();
  }
  const item = cases && cases.find((c) => c.id === game?.id);
  return (
    <section lang="en" aria-labelledby="maze-title" className="section consent-maze">
      <div className="container">
        <Link to="/learn">← Learn</Link>
        <h1 id="maze-title">Digital Consent Maze</h1>
        <p>
          Fictional apps and sample data. No real permissions change. Never enter personal details
          or codes. Scores are for learning only.
        </p>
        {!isOnline && <p role="status">Offline · You can continue with a loaded scenario.</p>}
        {notice && <p role="status">{notice}</p>}
        {cases === null ? (
          <p role="status">Loading scenarios…</p>
        ) : cases === false ? (
          <p role="alert">
            Could not load scenarios.{' '}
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
          <p role="status">No scenarios available.</p>
        ) : !game ? (
          <>
            <h2 ref={heading} tabIndex={-1}>
              Choose a path
            </h2>
            <p>
              Choose how to complete each task with the least sharing. Each preferred choice earns
              one point. Both modes are untimed.
            </p>
            {saved && (
              <button
                onClick={() => {
                  setConsent(true);
                  setGame(saved);
                }}
              >
                Resume saved maze and keep saving locally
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
              Save game choices on this device until cleared. Starting with this checked replaces
              the previous save.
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
                  Start maze · {c.levels.length} stages
                </button>
              </article>
            ))}
          </>
        ) : item ? (
          <Journey item={item} game={game} update={update} heading={heading} />
        ) : (
          <p role="alert">Scenario unavailable.</p>
        )}
        {game && (
          <>
            {consent && (
              <button className="maze-secondary" onClick={stopSaving}>
                Stop saving and erase saved copy
              </button>
            )}
            <p>{consent ? 'Saving on this device' : 'Session only'}</p>
            <button
              className="maze-secondary"
              onClick={() => {
                setGame(null);
                setConsent(false);
              }}
            >
              Return to maze selection
            </button>
          </>
        )}
        <button className="maze-secondary" onClick={reset}>
          Reset and clear saved progress
        </button>
      </div>
    </section>
  );
}
