import { useEffect, useState } from 'react';
import { contactStatus, noticeStatus, resolveNoticeHistory, sourceNeedsReview } from '../../services/fisherfolkSeasonalSupport.js';

export default function RecordNoticeCatalogue({ notices, contacts, sources, today }) {
  const [state, setState] = useState('all');
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);
  useEffect(() => {
    const update = () => setOffline(navigator.onLine === false);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const { replaced, conflicts } = resolveNoticeHistory(notices);
  const states = [...new Set(notices.map((n) => n.state))].sort();
  const visible = notices.filter((n) => state === 'all' || n.state === state);
  const link = (id) => {
    const source = sources.find((s) => s.id === id);
    return source ? <><a href={source.url}>{source.label}</a> · checked {source.checkedOn}{sourceNeedsReview(source.checkedOn, today) ? ' · review overdue' : ''}</> : 'Source unavailable';
  };
  return (
    <section aria-labelledby="notice-catalogue-title">
      <h2 id="notice-catalogue-title">State notification history</h2>
      <p>These are indexed notices, not permission to fish. Check the full order, area, vessel and gear rules with the state fisheries office. Other states and newer notices may be missing.</p>
      {offline && <p role="status">You are offline. The saved page may be out of date. Confirm notices and contacts when connected.</p>}
      <label htmlFor="notice-state">State with indexed notices </label>
      <select id="notice-state" value={state} onChange={(e) => setState(e.target.value)}>
        <option value="all">All indexed states</option>
        {states.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
      </select>
      <div aria-live="polite">
        {visible.length === 0 ? <p>No indexed notices. Ask the relevant fisheries office.</p> : (
          <ol>
            {visible.slice().sort((a, b) => b.issued.localeCompare(a.issued)).map((n) => (
              <li key={n.id}>
                <h3>{n.reference} · {n.state}</h3>
                <p><strong>{replaced.has(n.id) ? 'Replaced by ' + (notices.find((r) => r.supersedes === n.id && r.state === n.state && r.scope === n.scope && r.issued > n.issued)?.reference || 'a later notice') : conflicts.has(n.id) ? 'Conflicting dates — confirm with the department' : noticeStatus(n, today)}</strong></p>
                <p>{n.scope}. Portal date {n.issued}. Listed period {n.from} to {n.to}, inclusive.</p>
                <p>{n.note}</p>
                <p>{link(n.source)}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
      {contacts?.length > 0 && (
        <section aria-labelledby="notice-contacts-title">
          <h3 id="notice-contacts-title">Urgent maritime support</h3>
          <p>For immediate danger at sea, use current local maritime emergency arrangements. This guide cannot dispatch help.</p>
          <ul>
            {contacts.map((c) => {
              const status = contactStatus(c, today);
              return <li key={c.id}>
                <strong>{c.label}</strong>
                {status === 'expired' ? <p>Contact record expired. Check the authority for a current number.</p> : (
                  <p>{status === 'unconfirmed' ? 'Number in published source, confirm current availability' : 'Recorded number'}: {c.number}. {c.note}</p>
                )}
                <p>{link(c.source)}</p>
              </li>;
            })}
          </ul>
        </section>
      )}
    </section>
  );
}
