import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNetwork } from '../../context/NetworkContext';
import { keys, resources, loadCases, replay, restore, storageKey, VERSION } from './engine';
import './commander.css';

const names = (list) => list.map((k) => resources[k]).join(', ');
const counts = (values) =>
  keys
    .filter((k) => values[k])
    .map((k) => resources[k] + ' × ' + values[k])
    .join(', ') || 'None';

function Dispatch({ board, commit }) {
  const [sent, setSent] = useState([]);
  const { round, stock, pending, available, changed } = board;
  const free = round.slots - sent.length;
  return (
    <>
      <article>
        <h3>{changed ? 'Revised field report' : 'Field report'}</h3>
        <p>{round.evidence}</p>
        <p>New requests · {names(keys.filter((k) => round.requests.includes(k)))}</p>
        <details>
          <summary>Show hint</summary>
          <p>{round.hint}</p>
        </details>
      </article>
      <fieldset>
        <legend>Choose up to {round.slots} resource types</legend>
        <p>
          Each selection spends one stock unit and fills one request. Unfilled requests stay open.
          Stock carries over, unused dispatch slots expire.
        </p>
        <div className="relief-grid">
          {keys.map((k) => {
            const selected = sent.includes(k);
            const blocked = !available.includes(k) || (!selected && !free);
            return (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={blocked}
                  onChange={() => setSent(selected ? sent.filter((x) => x !== k) : [...sent, k])}
                />
                <strong>{resources[k]}</strong>
                <span>
                  {stock[k]} in stock · {pending[k]} open
                </span>
                {blocked && (
                  <span>
                    {!stock[k] ? 'Out of stock' : !pending[k] ? 'No request' : 'All slots filled'}
                  </span>
                )}
              </label>
            );
          })}
        </div>
        <p role="status">
          {free} of {round.slots} dispatch slots left
        </p>
      </fieldset>
      <button onClick={() => commit(sent)}>
        {sent.length ? 'Confirm dispatch' : 'Hold all resources this round'}
      </button>
    </>
  );
}

function Review({ entry, practice }) {
  const { round, priority, covered, sent, points, available, remaining } = entry;
  const missed = available.filter((k) => !sent.includes(k));
  return (
    <article>
      <h3>
        {round.title} · {covered ? 'Priority covered' : 'Priority missed'}
        {!practice && ' · ' + points + '/' + (round.slots + 1)}
      </h3>
      <p>{round.evidence}</p>
      <p>
        <strong>Priority · {resources[priority]}</strong>{' '}
        {!available.includes(priority)
          ? 'Stock ran out earlier. Try reserving a unit on replay.'
          : covered
            ? 'Your allocation met the current deadline.'
            : 'Including this unit would meet the current deadline.'}
      </p>
      <p>Sent · {names(sent) || 'Nothing'}</p>
      {missed.length > 0 && (
        <p>
          {sent.length < round.slots
            ? 'Unused capacity could have covered another request.'
            : 'Covering another type would require swapping a selected unit.'}{' '}
          Unselected resources · {names(missed)}.
        </p>
      )}
      <p>Still open · {counts(remaining)}</p>
    </article>
  );
}

function Journey({ item, game, update, heading }) {
  const { answers, practice, review } = game;
  const { board, log, score, stock, pending } = replay(item, answers);
  const done = !board && !review;
  const maximum = item.levels.reduce((sum, l) => sum + l.slots + 1, 0);
  const last = log.at(-1);
  return (
    <>
      <p>
        {item.title} · {item.place} · {practice ? 'Practice' : 'Challenge'} · {answers.length} of{' '}
        {item.levels.length} rounds complete
      </p>
      <progress aria-label="Rounds completed" max={item.levels.length} value={answers.length} />
      <h2 tabIndex={-1} ref={heading}>
        {done
          ? 'Response debrief'
          : review
            ? 'Dispatch review · ' + last.round.title
            : board.round.title}
      </h2>
      {done ? (
        <>
          <p>
            {!practice && (
              <strong>
                Learning score {score}/{maximum}.{' '}
              </strong>
            )}
            {log.filter((e) => e.covered).length} of {log.length} priority requests met on time.
          </p>
          <p>Outstanding requests · {counts(pending)}</p>
          <p>Unused stock · {counts(stock)}</p>
          <p>Replay to compare what happens when you change the first dispatch.</p>
          {log.map((entry, i) => (
            <Review key={i} entry={entry} practice={practice} />
          ))}
        </>
      ) : review ? (
        <>
          <Review entry={last} practice={practice} />
          <button onClick={() => update({ ...game, review: false })}>
            {board ? 'Next round' : 'View debrief'}
          </button>
        </>
      ) : (
        <Dispatch
          key={answers.length}
          board={board}
          commit={(sent) => update({ ...game, answers: [...answers, sent], review: true })}
        />
      )}
      <button
        className="relief-secondary"
        onClick={() => update({ ...game, answers: [], review: false })}
      >
        {done ? 'Replay' : 'Restart'} scenario
      </button>
    </>
  );
}
export default function Commander({ loader = loadCases }) {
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
    <section lang="en" aria-labelledby="relief-title" className="section relief-game">
      <div className="container">
        <Link to="/learn">← Learn</Link>
        <h1 id="relief-title">Disaster Resource Commander</h1>
        <p>
          Fictional exercise only. No personal details needed. In a real emergency, follow official
          local instructions. This game does not provide emergency advice.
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
              Choose a scenario
            </h2>
            <p>
              Meet the most requests within each round’s dispatch limit. Earn one point per filled
              request and one extra for the current priority. Scores describe the exercise only.
              Both modes are untimed.
            </p>
            {saved && (
              <button
                onClick={() => {
                  setConsent(true);
                  setGame(saved);
                }}
              >
                Resume saved scenario and keep saving locally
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
              Save confirmed dispatches on this device until cleared. Starting with this checked
              replaces the previous save.
            </label>
            {cases.map((c) => (
              <article key={c.id}>
                <h3>
                  {c.title} · {c.place}
                </h3>
                <p>{c.objective}</p>
                <button
                  onClick={() =>
                    update({ version: VERSION, id: c.id, practice, answers: [], review: false })
                  }
                >
                  Start {c.title} · {c.levels.length} rounds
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
              <button className="relief-secondary" onClick={stopSaving}>
                Stop saving and erase saved copy
              </button>
            )}
            <p>{consent ? 'Saving on this device' : 'Session only'}</p>
            <button
              className="relief-secondary"
              onClick={() => {
                setGame(null);
                setConsent(false);
              }}
            >
              Return to scenario selection
            </button>
          </>
        )}
        <button className="relief-secondary" onClick={reset}>
          Reset and clear saved progress
        </button>
      </div>
    </section>
  );
}
