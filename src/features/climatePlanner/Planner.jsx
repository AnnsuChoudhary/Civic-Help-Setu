import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useNetwork } from '../../context/NetworkContext';
import { loadWards, projects, VERSION, evaluate, restore, affordable } from './model';
import './planner.css';

const storageKey = 'chs.climatePlanner';
const fresh = (id, practice) => ({ version: VERSION, id, practice, moves: [], review: false });

function Reason({ entry, practice }) {
  const { key, level, points, gap } = entry;
  const preferred = projects[level.needs[0]];
  return (
    <article>
      <h3>
        {level.name} · {projects[key].name} {!practice && <span>+{points}/2</span>}
      </h3>
      <p lang={level.lang}>{level.evidence}</p>
      <p>
        <strong>
          {['Neither need covered', 'Secondary need covered', 'Priority covered'][points]}.
        </strong>{' '}
        {projects[key].effect} The first priority is {preferred.name.toLowerCase()}.{' '}
        {key !== level.needs[0] && preferred.effect}
      </p>
      <p>
        Spent {projects[key].cost} · {entry.remaining} left. Still needed: {projects[gap].name}
        {points === 0 && ' and ' + projects[level.needs[1]].name.toLowerCase()}.
      </p>
    </article>
  );
}

function Site({ ward, plan, place }) {
  const index = plan.log.length;
  const level = ward.levels[index];
  return (
    <>
      <p lang={level.lang}>{level.evidence}</p>
      <details>
        <summary>Show planning hint</summary>
        {projects[level.needs[0]].effect} Reserve enough for later sites.
      </details>
      <p>Choose one project here. Keep at least one credit for each remaining site.</p>
      <div className="ward-grid">
        {Object.entries(projects).map(([key, p]) => {
          const fits = affordable(ward, index, plan.remaining, key);
          return (
            <button key={key} disabled={!fits} onClick={() => place(key)}>
              <strong>
                {p.name} · {p.cost} {p.cost === 1 ? 'credit' : 'credits'}
              </strong>
              <br />
              {p.effect}
              {!fits && (
                <>
                  <br />
                  Over budget
                </>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

export default function Planner({ loader = loadWards }) {
  const { language } = useLanguage();
  const { isOnline } = useNetwork();
  const [wards, setWards] = useState(null);
  const [attempt, retry] = useState(0);
  const [game, setGame] = useState(null);
  const [saved, setSaved] = useState(null);
  const [notice, setNotice] = useState('');
  const [consent, setConsent] = useState(false);
  const [practice, setPractice] = useState(false);
  const heading = useRef(null);
  useEffect(() => {
    let active = true;
    loader(language)
      .then((data) => {
        if (!active) return;
        setWards(data);
        try {
          const raw = localStorage.getItem(storageKey);
          setSaved(raw === null ? null : restore(data, raw));
        } catch {
          setSaved(null);
          setNotice('Saved progress is unavailable or outdated. Clear it or play without saving.');
        }
      })
      .catch(() => {
        if (active) setWards(false);
      });
    return () => {
      active = false;
    };
  }, [loader, language, attempt]);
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
      setNotice('Could not save. Continue in this tab.');
    }
  }
  function reset() {
    setGame(null);
    setConsent(false);
    setSaved(null);
    setPractice(false);
    try {
      localStorage.removeItem(storageKey);
      setNotice('Progress cleared.');
    } catch {
      setNotice('Browser storage unavailable. Saved progress could not be cleared.');
    }
  }
  const ward = wards && wards.find((w) => w.id === game?.id);
  const plan = ward && evaluate(ward, game.moves);
  const done = plan?.complete && !game.review;
  const index = plan && plan.log.length - Number(game.review);
  return (
    <section lang="en" aria-labelledby="ward-title" className="section climate-ward">
      <div className="container">
        <Link to="/learn">← Learn</Link>
        <h1 id="ward-title">Climate Adaptation Town Planner</h1>
        <p>Fictional wards and costs. No personal details needed. Results are for learning only.</p>
        {!isOnline && <p role="status">Offline · Loaded wards work in this tab.</p>}
        {notice && <p role="status">{notice}</p>}
        {wards === null ? (
          <p role="status">Loading wards…</p>
        ) : wards === false ? (
          <p role="alert">
            Could not load ward data.{' '}
            <button
              onClick={() => {
                setWards(null);
                retry(attempt + 1);
              }}
            >
              Retry
            </button>
          </p>
        ) : !wards.length ? (
          <p role="status">No wards available.</p>
        ) : !game ? (
          <>
            <h2 ref={heading} tabIndex={-1}>
              Choose a ward
            </h2>
            <p>
              Build one project per site. Read the observations in order. The first need earns 2
              points, the second earns 1 and other projects earn 0. Aim to cover every first need
              within budget. Both modes are untimed.
            </p>
            {saved && (
              <button
                onClick={() => {
                  setConsent(true);
                  setGame(saved);
                }}
              >
                Resume {wards.find((w) => w.id === saved.id)?.name} and keep saving locally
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
              Save on this device and replace any previous plan when starting
            </label>
            <div className="ward-grid">
              {wards.map((w) => (
                <article key={w.id}>
                  <strong>{w.climate}</strong>
                  <h3>{w.name}</h3>
                  <p>
                    {w.budget} credits · {w.levels.length} sites
                  </p>
                  <p>{w.levels.map((l) => l.name).join(' → ')}</p>
                  <button onClick={() => update(fresh(w.id, practice))}>Plan {w.name}</button>
                </article>
              ))}
            </div>
          </>
        ) : !ward ? (
          <p role="alert">This ward is unavailable.</p>
        ) : (
          <>
            <p>
              {ward.name} · {ward.climate} · {game.practice ? 'Practice' : 'Challenge'} ·{' '}
              {consent ? 'Local saving on' : 'Session only'}
            </p>
            <h2 tabIndex={-1} ref={heading}>
              {done
                ? 'Ward debrief'
                : game.review
                  ? 'Placement review'
                  : 'Site ' +
                    (index + 1) +
                    ' of ' +
                    ward.levels.length +
                    ' · ' +
                    ward.levels[index].name}{' '}
              · {plan.remaining} credits left
            </h2>
            <ol className="ward-grid" aria-label="Ward plan">
              {ward.levels.map((level, i) => (
                <li key={level.name} aria-current={i === index ? 'step' : undefined}>
                  {level.name}
                  <br />
                  <strong>{plan.log[i] ? projects[plan.log[i].key].name : 'Open site'}</strong>
                </li>
              ))}
            </ol>
            {done ? (
              <>
                <h3>
                  {game.practice
                    ? 'Practice complete'
                    : `Plan score: ${plan.score}/${ward.levels.length * 2}`}
                </h3>
                <p>
                  {plan.log.every((l) => l.points === 2)
                    ? 'All priorities covered. Consider the remaining needs for a second round of funding.'
                    : 'Try again with the first need at each site in mind. Compare costs before spending.'}
                </p>
                {plan.log.map((entry) => (
                  <Reason key={entry.level.name} entry={entry} practice={game.practice} />
                ))}
              </>
            ) : game.review ? (
              <>
                <Reason entry={plan.log[index]} practice={game.practice} />
                <button onClick={() => update({ ...game, review: false })}>
                  {plan.complete ? 'View debrief' : 'Next site'}
                </button>
                <button
                  onClick={() => update({ ...game, review: false, moves: game.moves.slice(0, -1) })}
                >
                  Change placement
                </button>
              </>
            ) : (
              <Site
                key={index}
                ward={ward}
                plan={plan}
                place={(key) => update({ ...game, moves: [...game.moves, key], review: true })}
              />
            )}
            <button onClick={() => update(fresh(game.id, game.practice))}>
              {done ? 'Replay' : 'Restart'} ward
            </button>
          </>
        )}
        {game && (
          <button
            onClick={() => {
              setGame(null);
              setConsent(false);
            }}
          >
            Choose another ward
          </button>
        )}
        <button onClick={reset}>Reset and clear saved progress</button>
      </div>
    </section>
  );
}
