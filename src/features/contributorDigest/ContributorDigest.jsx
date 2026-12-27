import { useState, useEffect } from 'react';
import {
  categories,
  defaults,
  valid,
  previous,
  monthAt,
  claimReminder,
  rules,
} from './digest';
import { loadDigest } from './github';
import './digest.css';

const key = 'contributorDigest:v1';
function restore() {
  try {
    const p = JSON.parse(localStorage.getItem(key));
    if (valid(p) && p.frequency !== 'off') return p;
  } catch {
    /* Manual summaries work without browser storage. */
  }
  return null;
}
function Summary({ settings, month, zone, notify, load }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const digest = await load(settings, month, zone, controller.signal);
        if (controller.signal.aborted) return;
        let alert = false,
          blocked = false;
        if (notify) {
          try {
            const claim = () => {
              if (controller.signal.aborted) return false;
              const saved = restore();
              if (JSON.stringify(saved) === JSON.stringify(settings))
                return claimReminder(
                  localStorage,
                  settings,
                  month,
                  digest.rows,
                );
              return false;
            };
            alert = navigator.locks?.request
              ? await navigator.locks.request(key, claim)
              : claim();
          } catch {
            blocked = true;
          }
        }
        setResult({ ...digest, alert, blocked });
      } catch {
        if (!controller.signal.aborted) setResult({ error: true });
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [settings, month, zone, notify, load]);
  if (!result) return <p role="status">Checking public project records…</p>;
  if (result.error)
    return (
      <p role="alert">
        GitHub data unavailable. Try View digest again later. No reminder was
        recorded.
      </p>
    );
  return (
    <article>
      <h3>
        {month} · {zone}
      </h3>
      <p role="status">
        {result.alert
          ? 'Your monthly highlights are ready. Thank you for contributing!'
          : 'Digest loaded.'}
      </p>
      {result.blocked && (
        <p>Reminder storage unavailable. You can still view your digest.</p>
      )}
      {result.warnings.length > 0 && (
        <p role="alert">
          Partial history. Some records were missing or capped for{' '}
          {result.warnings.map((k) => categories[k]).join(', ')}. Counts are
          minimums.
        </p>
      )}
      {!result.rows.length && (
        <p>No matching activity found in the available records.</p>
      )}
      {settings.selected.map((kind) => {
        const items = result.rows.filter((row) => row.kind === kind);
        if (!items.length) return null;
        return (
          <section key={kind}>
            <h4>
              {categories[kind]} · {items.length}
            </h4>
            <ul>
              {items.map((row) => (
                <li key={row.id}>
                  {row.evidence ? (
                    <details id={'digest-' + row.id}>
                      <summary>{row.label} · view recognition evidence</summary>
                      <p>Public records supporting this milestone</p>
                      <ul>
                        {row.evidence.map((proof) => (
                          <li key={proof.label}>
                            <a href={proof.href}>{proof.label}</a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <a href={row.href}>{row.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {result.progress && (
        <p>
          {result.progress} <a href={rules}>Published badge criteria</a>. These
          are evidence-based milestones. The project has no connected award
          history here.
        </p>
      )}
    </article>
  );
}
export default function ContributorDigest({ load = loadDigest }) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const [saved, save] = useState(restore);
  const [form, edit] = useState(saved || defaults);
  const [month, choose] = useState(() => previous(monthAt(Date.now(), zone)));
  const [message, say] = useState('');
  const [sequence, bump] = useState(0);
  const [run, start] = useState(() =>
    saved ? { settings: saved, month, notify: true } : null,
  );
  useEffect(() => {
    function sync(event) {
      if (event.key !== key && event.key !== null) return;
      const next = restore();
      save(next);
      edit(next || defaults);
      start(null);
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function change(patch) {
    edit({ ...form, ...patch });
    say('Unsaved preferences.');
    start(null);
  }
  function apply(e) {
    e.preventDefault();
    bump((n) => n + 1);
    const settings = { ...form, handle: form.handle.trim().toLowerCase() };
    if (!valid(settings))
      return say(
        'Enter a public GitHub username and select at least one category.',
      );
    if (e.nativeEvent.submitter?.value === 'save') {
      try {
        if (settings.frequency === 'off') {
          stop();
          return;
        }
        localStorage.setItem(key, JSON.stringify(settings));
        save(settings);
        say('Preferences saved on this browser.');
        const last = previous(monthAt(Date.now(), zone));
        choose(last);
        start({ settings, month: last, notify: true });
      } catch {
        say('Could not save. Use View digest without saving.');
      }
    } else {
      start({ settings, month, notify: false });
      say('One-time view. Saved preferences are unchanged.');
    }
  }
  function stop() {
    start(null);
    try {
      localStorage.removeItem(key);
      save(null);
      edit(defaults);
      say('Reminders off. Saved preferences removed.');
    } catch {
      say(
        'Could not remove saved preferences. Clear this site’s browser storage.',
      );
    }
  }
  return (
    <section className="contributor-digest" aria-labelledby="digest-heading">
      <h2 id="digest-heading">Your monthly contributor digest</h2>
      <p>
        Review public Civic Help Setu activity. Only your public handle goes to
        GitHub for lookup. No email is sent. Saved preferences apply to this
        browser, including shared sessions.
      </p>
      <p>
        Saved reminders · {saved?.frequency || 'off'}. On visits, monthly checks
        cover the last completed month. Quarterly reminders cover March, June,
        September and December on visits the following month.
      </p>
      <form onSubmit={apply}>
        <label>
          Public GitHub username
          <input
            required
            maxLength={39}
            autoComplete="off"
            value={form.handle}
            onChange={(e) => change({ handle: e.target.value })}
          />
        </label>
        <fieldset>
          <legend>Include in my digest</legend>
          {Object.entries(categories).map(([id, label]) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={form.selected.includes(id)}
                onChange={(e) =>
                  change({
                    selected: e.target.checked
                      ? [...form.selected, id]
                      : form.selected.filter((x) => x !== id),
                  })
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label>
          In-app reminder frequency
          <select
            value={form.frequency}
            onChange={(e) => change({ frequency: e.target.value })}
          >
            <option value="off">Off</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
          </select>
        </label>
        <label>
          Month for one-time view
          <input
            type="month"
            required
            max={monthAt(Date.now(), zone)}
            value={month}
            onChange={(e) => {
              choose(e.target.value);
              start(null);
            }}
          />
        </label>
        <button value="view">View digest</button>
        <button value="save">Save preferences</button>
        {saved && (
          <button type="button" onClick={stop}>
            Turn off and forget preferences
          </button>
        )}
      </form>
      <p role="status">{message}</p>
      {run && (
        <Summary key={run.month + sequence} {...run} zone={zone} load={load} />
      )}
      <details>
        <summary>How the figures are counted</summary>
        <p>
          One entry per merged PR, opened issue or PR reviewed with approval or
          changes requested. Documentation counts changed Markdown or docs text
          files with additions per merged PR. Badges check the first merge and
          three distinct documentation paths through the selected month. Badge
          checks also read merge and file records.
        </p>
        <p>
          GitHub search may lag. Up to 100 search matches per category, eight
          PRs for each detail lookup type and 100 files or reviews per PR are
          checked. Missing records can reduce totals. A quiet month or issues
          alone do not trigger reminders.
        </p>
      </details>
    </section>
  );
}
