import { useState, useEffect, useCallback } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { withCsrfHeaders } from '../../utils/csrf';
import { outcomes, repo, sustained } from './criteria';
import './mentorship.css';

function Resource({ channel, number }) {
  return (
    <a href={repo + '/' + channel + '/' + number}>
      {channel === 'pull' ? 'Pull request' : 'Discussion'} #{number}
    </a>
  );
}
function Confirmation({ send }) {
  const [kind, choose] = useState('review');
  async function confirm(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    const ok = await send(
      {
        action: 'confirm',
        kind,
        channel: values.get('channel'),
        number: Number(values.get('number')),
        helpers: values
          .get('helpers')
          .split(',')
          .map((x) => x.trim()),
        useful: values.has('useful'),
      },
      'Sent for independent review.',
    );
    if (ok) {
      form.reset();
      choose('review');
    }
  }
  return (
    <form onSubmit={confirm}>
      <h3>Confirm help you received</h3>
      <p>
        Use a public Civic Help Setu example that shows the outcome. Ask every
        helper for their code. Never paste messages or personal details.
      </p>
      <label>
        Support type
        <select value={kind} onChange={(e) => choose(e.target.value)}>
          {Object.entries(outcomes).map(([id, [name]]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Public evidence
        <select name="channel">
          <option value="pull">Pull request</option>
          <option value="discussions">Discussion</option>
        </select>
      </label>
      <label>
        Resource number
        <input name="number" type="number" min="1" required />
      </label>
      <label>
        Mentor codes (one to five, comma separated)
        <input name="helpers" maxLength={100} required autoComplete="off" />
      </label>
      <label>
        <input key={kind} type="checkbox" required name="useful" />{' '}
        {outcomes[kind][1]}
      </label>
      <button>Confirm useful support</button>
    </form>
  );
}
function Board({ getToken }) {
  const [data, set] = useState(null),
    [busy, wait] = useState(true),
    [message, say] = useState('');
  const send = useCallback(
    async (body, success = '', signal) => {
      wait(true);
      say('');
      try {
        const token = await getToken?.();
        if (getToken && !token) throw Error();
        const response = await fetch('/api/mentorship', {
          method: body ? 'POST' : 'GET',
          cache: 'no-store',
          signal,
          headers: withCsrfHeaders({
            'Content-Type': 'application/json',
            ...(token ? { Authorization: 'Bearer ' + token } : {}),
          }),
          body: body ? JSON.stringify(body) : undefined,
        });
        const result = await response.json();
        if (signal?.aborted) return false;
        if (!response.ok) {
          say(result.error || 'Please retry.');
          return false;
        }
        if (!Array.isArray(result.listing)) throw Error();
        set(result);
        say(success);
        return true;
      } catch {
        if (signal?.aborted) return false;
        say(
          'Could not reach recognition services. Check your connection and retry.',
        );
        return false;
      } finally {
        if (!signal?.aborted) wait(false);
      }
    },
    [getToken],
  );
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => send(undefined, '', controller.signal);
    const timer = setTimeout(refresh, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [send]);
  return (
    <>
      <p role="status">{busy ? 'Updating recognition…' : message}</p>
      <button disabled={busy} onClick={() => send()}>
        Refresh recognition
      </button>
      {data && (
        <>
          <h3>Public mentor directory</h3>
          {data.listing.length ? (
            <ul>
              {data.listing.map((m) => (
                <li key={m.alias}>
                  <strong>{m.alias}</strong> · {m.badges.join(' · ')}
                </li>
              ))}
            </ul>
          ) : (
            <p>No mentors are listed yet.</p>
          )}
          {!getToken ? (
            <p>
              Sign in with a contributor account to confirm help or manage your
              listing.
            </p>
          ) : (
            <fieldset disabled={busy}>
              <legend>My recognition</legend>
              {data.profile ? (
                <>
                  <p>
                    {data.profile.alias} · Share your code privately with
                    recipients <code>{data.profile.code}</code>
                  </p>
                  <p>
                    For review, identify your mentor alias on the public
                    contribution. Keep your code and private conversations off
                    public threads.
                  </p>
                  <p>
                    {data.profile.badges.join(' · ') ||
                      'No approved badges yet.'}
                  </p>
                  <label>
                    <input
                      type="checkbox"
                      checked={data.profile.listed}
                      onChange={(e) =>
                        send(
                          { action: 'visibility', listed: e.target.checked },
                          'Listing preference updated.',
                        )
                      }
                    />{' '}
                    List my alias and approved badges publicly
                  </label>
                </>
              ) : (
                <button
                  onClick={() =>
                    send({ action: 'join' }, 'Private mentor code created.')
                  }
                >
                  Create private mentor code
                </button>
              )}
              <Confirmation send={send} />
              {data.queue && (
                <>
                  <h3>Maintainer review</h3>
                  <p>
                    Verify the linked outcome and every mentor’s attribution
                    independently. Reject unverifiable, trivial or coordinated
                    exchanges.
                  </p>
                  {!data.queue.length && <p>No eligible reviews pending.</p>}
                  {data.queue.map((item) => (
                    <article key={item.id}>
                      <h4>
                        {outcomes[item.kind][0]} · <Resource {...item} />
                      </h4>
                      <p>{item.mentors.join(', ')}</p>
                      {['approve', 'reject'].map((action) => (
                        <button
                          key={action}
                          onClick={() =>
                            send({ action, id: item.id }, 'Review recorded.')
                          }
                        >
                          {action === 'approve' ? 'Approve' : 'Reject'} #
                          {item.number}
                        </button>
                      ))}
                    </article>
                  ))}
                </>
              )}
            </fieldset>
          )}
        </>
      )}
    </>
  );
}
export default function Mentorship() {
  const auth = useOptionalAuth();
  return (
    <section className="mentor-hub" aria-labelledby="mentor-heading">
      <h2 id="mentor-heading">Mentorship and knowledge sharing</h2>
      <p>
        Each badge needs a useful outcome confirmed by the recipient and
        approved by an independent maintainer. Each co-mentor gets equal credit.
        Comments alone never count.
      </p>
      <details>
        <summary>How badges are earned</summary>
        <ul>
          {Object.values(outcomes).map(([name, description]) => (
            <li key={name}>
              <strong>{name}</strong> · {description}
            </li>
          ))}
          <li>
            <strong>{sustained}</strong> · Help at least three different
            recipients across 30 days or more.
          </li>
        </ul>
      </details>
      <h3>Knowledge showcase</h3>
      <ul>
        <li>
          <a href={repo + '/blob/main/CONTRIBUTING.md'}>Start contributing</a>
        </li>
        <li>
          <a href={repo + '/blob/main/docs/contributor-badge-rules.md'}>
            Understand contribution badges
          </a>
        </li>
      </ul>
      {auth?.loading ? (
        <p role="status">Checking sign-in…</p>
      ) : (
        <Board
          key={auth?.user?.id || 'guest'}
          getToken={auth?.getSessionToken}
        />
      )}
    </section>
  );
}
