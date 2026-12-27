import { useOptionalAuth } from '../../context/AuthContext';
import { safeHttpUrl } from '../../utils/safeContent';
import { useState, useContext } from 'react';
import { LanguageContext } from '../../context/LanguageContext';
import {
  checkSitting,
  paths,
  selectRecords,
  restore,
  review,
  timeline,
} from './model';
import './guide.css';

const loadSources = async () => (await import('./sources')).default;

const blank = (tasks) => ({
  checks: tasks.map(() => false),
  entries: [],
});
function Sources({ records }) {
  return records.map((r) => (
    <article key={r.id}>
      <h4>{r.jurisdiction}</h4>
      {[...r.history].reverse().map((v) => (
        <div key={v.version}>
          {v.revision && (
            <p>
              <strong>
                {v.historical ? 'Historical revision' : 'Dated revision'} ·
                Verify the latest list separately
              </strong>
            </p>
          )}
          <strong>
            {v.status === 'unavailable' ? (
              v.title
            ) : (
              <a href={safeHttpUrl(v.url)}>{v.title}</a>
            )}{' '}
            · v{v.version}
          </strong>
          <p>
            {v.authority} · Published {v.published || 'unknown'} · First
            effective date {v.effective || 'unknown'} · Checked {v.checked}
          </p>
          <p>
            Source check · {v.status}{' '}
            {v.flags.length > 0 && (
              <strong> · Review needed — {v.flags.join(', ')}</strong>
            )}
          </p>
          {v.flags.every(
            (f) => f === 'dates incomplete' || (v.historical && f === 'stale'),
          ) ? (
            <p>{v.summary}</p>
          ) : (
            <p>Summary withheld. Verify with the issuing authority.</p>
          )}
          <p>
            {v.reviewer} · {v.note}
          </p>
        </div>
      ))}
    </article>
  ));
}

function Planner({ records, t, path, userId }) {
  const [date, chooseDate] = useState('');
  const { tasks, title, scopes, actions } = paths[path];
  const storageKey = 'court-lists:v1:' + JSON.stringify([userId, path]);
  const key =
    'court-lists:v1:' +
    records.map((r) => r.id + '-' + r.latest.version).join(':');
  const [draft, set] = useState(() => blank(tasks)),
    [message, say] = useState('');
  const { checks, entries } = draft;
  const done = checks.slice(0, 3).filter(Boolean).length;
  function edit(patch) {
    set({ ...draft, ...patch });
    say('Unsaved local changes.');
  }
  function add(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    try {
      edit({
        entries: timeline(
          [...entries, { date: data.get('day'), action: data.get('action') }],
          actions,
        ),
      });
      e.currentTarget.reset();
      say('Personal event added. Save to keep changes.');
    } catch {
      say('Check the date and avoid duplicate events. Maximum 30 entries.');
    }
  }
  function store(action) {
    try {
      if (action === 'save') {
        localStorage.setItem(storageKey, JSON.stringify({ ...draft, key }));
        say('Draft saved on this device.');
      }
      if (action === 'resume') {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return say('No draft for these source versions.');
        set(restore(raw, key, paths[path]));
        say('Personal draft restored.');
      }
      if (action === 'clear') {
        localStorage.removeItem(storageKey);
        set(blank(tasks));
        say('This draft cleared.');
      }
    } catch {
      say('Storage unavailable or draft invalid. Use print instead.');
    }
  }
  function print() {
    document.body.classList.add('print-court-lists');
    try {
      window.print();
    } finally {
      document.body.classList.remove('print-court-lists');
    }
  }
  return (
    <>
      <h3>2. {title}</h3>
      <p>
        Official references · follow the links to verify updates. Unknown dates
        mean the source timing needs confirmation.
      </p>
      <div className="court-lists-controls">
        <label>
          Check a sitting date (optional, India time)
          <input
            type="date"
            value={date}
            onChange={(e) => chooseDate(e.target.value)}
          />
        </label>
        <p>
          This lookup stays on screen only. All references for the court are
          shown below.
        </p>
        <p role="status">{date && checkSitting(records, date)}</p>
      </div>
      <Sources records={records} />
      {records.length !== scopes.length && (
        <p role="alert">
          Reference missing. Confirm details directly with the authority.
        </p>
      )}
      <aside>
        <strong>If a listing changes</strong> · A supplement adds entries. A
        corrigendum corrects an entry. Compare both with the original date,
        bench (the judges hearing matters) and item number. If an entry
        disappears or two sources disagree, confirm with the court registry or
        your lawyer before changing plans. Do not assume adjournment.
      </aside>
      <h3>3. Prepare your own record</h3>
      <p>
        First three checks required for this guide only. Keep evidence private.
        Never enter case identifiers, party names or private evidence.
      </p>
      <progress max="3" value={done} aria-label="Review progress" />{' '}
      <span role="status">{done} of 3 checks complete</span>
      {tasks.map((task, i) => (
        <label key={task}>
          <input
            type="checkbox"
            checked={checks[i]}
            onChange={() =>
              edit({ checks: checks.map((v, j) => (i === j ? !v : v)) })
            }
          />
          <span className="paper">{checks[i] ? '[x] ' : '[ ] '}</span>
          {t('courtLists.' + path + '.task' + i, task)}
        </label>
      ))}
      <h4>My timeline · unverified personal entries</h4>
      <form onSubmit={add}>
        <label>
          Review or contact date
          <input name="day" type="date" required />
        </label>
        <label>
          Follow-up action
          <select name="action">
            {actions.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <button className="btn">Add event</button>
      </form>
      <ol>
        {entries.map(({ date, action }, i) => (
          <li key={date + action}>
            {date} · {action}{' '}
            <button
              className="btn"
              onClick={() =>
                edit({ entries: entries.filter((_, j) => i !== j) })
              }
            >
              Remove event {i + 1}
            </button>
          </li>
        ))}
      </ol>
      <div className="court-lists-controls">
        <p>
          Save only on a private device. The selected court and checklist are
          saved and printed. This browser keeps your dates, checks and actions
          until cleared. Print includes your timeline.
        </p>
        <button className="btn" onClick={() => store('save')}>
          Save on device
        </button>
        <button className="btn" onClick={() => store('resume')}>
          Resume draft
        </button>
        <button className="btn" onClick={() => store('clear')}>
          Clear draft
        </button>
        <button className="btn" onClick={print}>
          Print guide
        </button>
        <p role="status">{message}</p>
      </div>
    </>
  );
}
function focusHeading(node) {
  node?.focus();
}

function Directory({ records, t, userId }) {
  const [path, setPath] = useState('supreme');

  return (
    <>
      <h3>1. Choose the issuing court</h3>
      <p>
        A cause list is the court’s schedule of matters. This independent
        archive has selected examples only. Confirm your hearing directly on the
        court site. Save before switching courts.
      </p>
      <label className="court-lists-controls">
        Court jurisdiction
        <select
          ref={focusHeading}
          value={path}
          onChange={(e) => setPath(e.target.value)}
        >
          {Object.entries(paths).map(([id, item]) => (
            <option key={id} value={id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <Planner
        userId={userId}
        key={JSON.stringify([userId, path])}
        path={path}
        records={selectRecords(records, path)}
        t={t}
      />
    </>
  );
}
export default function CourtLists({ load = loadSources, offline = false }) {
  const auth = useOptionalAuth();
  const userId = auth?.user?.id || auth?.user?.uid || null;
  const t = useContext(LanguageContext)?.t || ((_, label) => label);
  const [records, set] = useState(null),
    [pending, busy] = useState(false);
  async function open() {
    busy(true);
    try {
      set(review(await load()));
    } catch {
      set(false);
    } finally {
      busy(false);
    }
  }
  return (
    <section
      lang="en"
      id="court-lists-guide"
      className="card court-lists-guide"
      aria-labelledby="court-lists-title"
    >
      <h2 id="court-lists-title">
        {t(
          'courtLists.title',
          'Court cause lists, changes and hearing preparation',
        )}
      </h2>
      {offline && (
        <p role="status">
          Offline. Use loaded references and reconnect to check updates.
        </p>
      )}
      {records?.length ? (
        <Directory userId={userId} records={records} t={t} />
      ) : (
        <>
          <button className="btn" disabled={pending} onClick={open}>
            {records === null ? 'Open court guide' : 'Retry guide'}
          </button>
          <p role="status">
            {pending
              ? 'Loading references…'
              : records === false
                ? 'Source list unavailable or invalid. Reconnect and retry.'
                : records
                  ? 'No references indexed. Check with the local office.'
                  : ''}
          </p>
        </>
      )}
    </section>
  );
}
