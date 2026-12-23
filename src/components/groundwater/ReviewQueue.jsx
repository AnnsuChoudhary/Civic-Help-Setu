import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { GROUNDWATER_RECORDS } from './catalog.js';

const ENDPOINT = '/api/groundwater-reviews';
const DECISIONS = ['needs-correction', 'unresolved', 'dismissed'];

export default function ReviewQueue({ auth: providedAuth }) {
  const ctxAuth = useOptionalAuth();
  const auth = providedAuth || ctxAuth;
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (!auth?.user?.isClerk || auth.user.role !== 'admin') return null;

  async function run(id, decision) {
    setBusy(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch(ENDPOINT, {
        method: id ? 'PATCH' : 'GET',
        credentials: 'omit',
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: id ? JSON.stringify({ id, decision }) : undefined,
      });
      if (!id && res.ok) {
        const data = await res.json();
        if (!Array.isArray(data.items)) throw new Error('Invalid response');
        setItems(data.items);
        setMessage(`${data.items.length} pending groundwater source review(s) loaded.`);
      } else if (id && res.status === 204) {
        setItems((old) => old.filter((item) => item.id !== id));
        setMessage('Review decision recorded. Public groundwater rules remain unchanged.');
      } else {
        throw new Error('Review request rejected');
      }
    } catch {
      setMessage('Review queue unavailable or item already decided. Refresh before retrying.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="gw-panel" open={items.length > 0}>
      <summary>Administrator groundwater source review</summary>
      <p className="gw-muted">
        Compare reported location ambiguities, corrections, or conflicting notices against the official authority portal. Decisions do not mutate published guidance automatically.
      </p>
      <button type="button" disabled={busy} onClick={() => run()}>
        Load pending groundwater checks
      </button>
      <p role="status">{message}</p>
      {items.map((item) => {
        const record = GROUNDWATER_RECORDS.find((entry) => entry.id === item.recordId);
        return (
          <fieldset key={item.id} disabled={busy}>
            <legend>
              {record?.name || item.recordId} · {item.category} · {item.reason} · rev {item.revision}
            </legend>
            {record?.revision === item.revision ? (
              <p>
                Verify against{' '}
                <a href={record.portalUrl} target="_blank" rel="noreferrer">
                  official portal
                </a>{' '}
                and{' '}
                <a href={record.noticeUrl} target="_blank" rel="noreferrer">
                  official notice
                </a>
                .
              </p>
            ) : (
              <p>Source revision changed since this report. Check the archived source before deciding.</p>
            )}
            <div className="gw-actions">
              {DECISIONS.map((decision) => (
                <button key={decision} type="button" onClick={() => run(item.id, decision)}>
                  {decision}
                </button>
              ))}
            </div>
          </fieldset>
        );
      })}
    </details>
  );
}
