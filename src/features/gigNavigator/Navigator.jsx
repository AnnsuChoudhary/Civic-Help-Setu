import { useContext, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  areas,
  records,
  topics,
  indexRecords,
  reasons,
  actions,
  search,
  status,
  citation,
} from './catalog';
import Plan from './Plan';
import './navigator.css';

const url = '/api/gig-worker-welfare';
const rows = indexRecords(records);
function Review({ row, entry, auth, reload }) {
  const admin = auth?.user?.role === 'admin' && auth.getSessionToken;
  const [message, say] = useState('');
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const action = form.get('action') || 'report';
    const headers = { 'Content-Type': 'application/json' };
    say('Sending review request…');
    try {
      if (action !== 'report') headers.Authorization = 'Bearer ' + (await auth.getSessionToken());
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: row.id,
          revision: entry.revision,
          action,
          reason: form.get('reason'),
        }),
      });
      if (
        !response.ok ||
        !(response.headers.get('content-type') || '').includes('application/json')
      ) {
        say(
          response.status === 429
            ? 'Too many requests. Try later.'
            : 'Review not confirmed. Refresh and try again.',
        );
        return;
      }
      say('Source review recorded. No grievance filed.');
      reload();
    } catch {
      say('Network unavailable. Review not confirmed.');
    }
  }
  return (
    <details>
      <summary>Report a source error{admin ? ' or review' : ''}</summary>
      <p>
        Only the resource, issue type and revision go to maintainers. No personal case details.
        Corrections are retained in the review history.
      </p>
      {!entry ? (
        <p>Review service unavailable. Check directly with the authority.</p>
      ) : (
        <>
          {entry.reason && <p>Unverified report · {entry.reason}</p>}
          {entry.state !== 'retired' && (
            <form onSubmit={submit}>
              {admin ? (
                <>
                  <label>
                    Review decision
                    <select name="action">
                      {Object.keys(actions).map((a) => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Reason for audit log
                    <input name="reason" required maxLength={240} />
                  </label>
                </>
              ) : (
                <label>
                  Source issue
                  <select name="reason">
                    {reasons.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              )}
              <button disabled={!admin && ['pending', 'revise'].includes(entry.state)}>
                {admin ? 'Record decision' : 'Request correction'}
              </button>
            </form>
          )}
        </>
      )}
      <span role="status">{message}</span>
    </details>
  );
}
export default function Navigator() {
  const auth = useOptionalAuth();
  return <Workspace key={auth?.user?.id || 'guest'} auth={auth} />;
}

function Workspace({ auth }) {
  const t = useContext(LanguageContext)?.t || ((_, fallback) => fallback);
  const [params] = useSearchParams();
  const [area, place] = useState(
    () => Object.keys(areas).find((code) => areas[code] === params.get('state')) || 'IN',
  );
  const [topic, pick] = useState('');
  const [q, query] = useState('');
  const [plan, open] = useState('');
  const [reviews, set] = useState({});
  const [info, notify] = useState('Checking source reviews…');
  const [tick, refresh] = useState(0);
  const [queue, filterQueue] = useState(false);
  const reload = () => refresh((n) => n + 1);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let active = true;
    async function load() {
      try {
        const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!active) return;
        const valid = Object.fromEntries(
          rows
            .filter(
              (r) =>
                Number.isSafeInteger(data?.[r.id]?.revision) &&
                data[r.id].revision >= 0 &&
                ['approved', 'pending', 'revise', 'rejected', 'retired'].includes(data[r.id].state),
            )
            .map((r) => [r.id, data[r.id]]),
        );
        set(valid);
        notify(
          Object.keys(valid).length === rows.length
            ? 'Review status loaded.'
            : 'Partial review data. Confirm missing details with the authority.',
        );
      } catch {
        if (active) {
          set((previous) =>
            Object.fromEntries(
              Object.entries(previous).filter(([, value]) =>
                ['retired', 'pending', 'revise'].includes(value.state),
              ),
            ),
          );
          notify(
            navigator.onLine
              ? 'Review service unavailable. Saved references only.'
              : 'Offline. Saved references only.',
          );
        }
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [tick]);
  const results = search(rows, area, topic, q).filter(
    (r) => !queue || ['pending', 'revise'].includes(reviews[r.id]?.state),
  );
  const selected = rows.find((r) => r.id === plan);
  return (
    <section className="section gwn-support">
      <div className="container">
        <Link to="/learn">{t('gigNavigator.back', 'All learning tools')}</Link>
        <h1>{t('gigNavigator.title', 'Gig worker welfare and social security')}</h1>
        <p>
          Choose where you work, then compare registration, welfare and grievance routes. Platform
          perks and government benefits have different rules. Nothing here submits an application.
        </p>
        <p>
          <Link to="/gig-worker-registration-journey">
            Open the registration journey and timeline
          </Link>
        </p>
        <p>
          These are explanatory summaries. Translations are unofficial. Check current terms and
          deadlines with the issuer before acting.
        </p>
        <div className="gwn-filters">
          <label>
            {t('gigNavigator.place', 'Place of work')}
            <select value={area} onChange={(e) => place(e.target.value)}>
              <option value="IN">Other or unsure · India</option>
              <option value="BR">Bihar</option>
              <option value="TN">Tamil Nadu</option>
            </select>
          </label>
          <label>
            {t('gigNavigator.topic', 'Support needed')}
            <select value={topic} onChange={(e) => pick(e.target.value)}>
              <option value="">All topics</option>
              {topics.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            {t('common.search', 'Search resources')}
            <input
              type="search"
              maxLength={100}
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
        </div>
        <p>
          All words must match the title, guidance, authority, place, topic, common phrases or ID.
          National resources are included. Results follow ID order. A match does not decide
          eligibility.
        </p>
        <button
          onClick={() => {
            place('IN');
            pick('');
            query('');
            filterQueue(false);
          }}
        >
          {t('gigNavigator.reset', 'Reset filters')}
        </button>
        {auth?.user?.role === 'admin' && (
          <label>
            <input
              type="checkbox"
              checked={queue}
              onChange={(e) => filterQueue(e.target.checked)}
            />
            Review queue for this selection
          </label>
        )}
        <p role="status">
          {results.length} {results.length === 1 ? 'result' : 'results'} · {areas[area]} ·{' '}
          {topic || 'All topics'} · {info}
        </p>
        <button onClick={reload}>Refresh reviews</button>
        {area !== 'IN' && topic && !rows.some((r) => r.area === area && r.topic === topic) && (
          <p>
            State details for this topic are unverified. National contacts may have a different
            scope.
          </p>
        )}
        {area === 'IN' && (
          <p>
            Only national sources are shown. State coverage is limited to Bihar and Tamil Nadu. For
            other states, confirm local arrangements with the labour department.
          </p>
        )}
        {!results.length && <p>No matches. Try fewer words or reset filters.</p>}
        {results.map((row) => {
          const entry = reviews[row.id];
          const state = status(row, entry?.state);
          const next = rows.find((item) => item.id === row.next);
          const linked = next && reviews[next.id]?.state !== 'retired' ? next : null;
          return (
            <article key={row.id}>
              <h2>
                {row.topic} · {areas[row.area]}
              </h2>
              <strong>{row.title}</strong>
              <p className="gwn-status">{state}</p>
              <p className="gwn-cite">
                {row.authority} · {row.id} ·{' '}
                {row.published ? 'Published ' + row.published : 'Publication date unavailable'} ·
                Checked {row.checked}
              </p>
              <p className="gwn-print">{citation(row, state)}</p>
              {entry?.state !== 'retired' && (
                <>
                  <p>
                    <strong>Published information · </strong>
                    {row.fact}
                  </p>
                  <a href={row.url} target="_blank" rel="noopener noreferrer">
                    Official source · {row.title} (leaves Civic Help Setu)
                  </a>
                  <p>
                    <strong>Planning tip · </strong>
                    {row.tip}
                  </p>
                  {linked && (
                    <p>
                      Next step ·{' '}
                      <a href={linked.url} target="_blank" rel="noopener noreferrer">
                        {linked.title} (external)
                      </a>{' '}
                      · {status(linked, reviews[linked.id]?.state)}
                    </p>
                  )}
                  <button id={row.id} disabled={Boolean(plan)} onClick={() => open(row.id)}>
                    Prepare plan · {row.id}
                  </button>
                </>
              )}
              <Review row={row} entry={entry} auth={auth} reload={reload} />
            </article>
          );
        })}
        {plan && (
          <Plan
            key={plan}
            row={selected}
            state={status(selected, reviews[plan]?.state)}
            next={rows.find((r) => r.id === selected.next && reviews[r.id]?.state !== 'retired')}
            nextState={reviews[selected.next]?.state}
            close={() => {
              open('');
              requestAnimationFrame(() =>
                (
                  document.getElementById(plan) || document.querySelector('.gwn-filters select')
                )?.focus(),
              );
            }}
          />
        )}
      </div>
    </section>
  );
}
