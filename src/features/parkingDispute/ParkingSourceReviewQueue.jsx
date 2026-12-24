import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, AlertTriangle } from 'lucide-react';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  fetchMaintainerAuditLog,
  fetchMaintainerReviewQueue,
  submitMaintainerReviewAction,
} from '../../services/parkingDisputeClient';
import { REVIEW_ACTIONS } from '../../constants/parkingDispute';

const ACTION_LABELS = {
  approve: 'Approve',
  correct: 'Mark needs correction',
  retire: 'Retire record',
  reopen: 'Reopen record',
};

/**
 * Maintainer review console for approving, correcting, retiring, and reopening
 * parking source records.
 *
 * Security invariant: UI gating uses only the resolved Clerk role (`user?.role === 'admin'`),
 * never email or display name. Even if invoked directly, every API endpoint independently
 * verifies the bearer JWT, `publicMetadata.role`, and jurisdiction server-side.
 */
export default function ParkingSourceReviewQueue({ onAnnounce, onReviewUpdated }) {
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const getSessionToken = auth?.getSessionToken || null;

  const isMaintainerRole = user?.role === 'admin';

  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [items, setItems] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [reasons, setReasons] = useState({});
  const [busyRecordId, setBusyRecordId] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadQueue = useCallback(async () => {
    setStatus('loading');
    setErrorMsg('');
    const token = getSessionToken ? await getSessionToken().catch(() => null) : null;

    const [queueRes, auditRes] = await Promise.all([
      fetchMaintainerReviewQueue({ token }),
      fetchMaintainerAuditLog({ token }),
    ]);

    if (!queueRes.ok) {
      setStatus('error');
      setErrorMsg(queueRes.message || 'Unable to load maintainer review queue.');
      onAnnounce?.(queueRes.message || 'Unable to load maintainer review queue.');
      return;
    }

    setItems(queueRes.data?.items || []);
    setPendingCorrections(queueRes.data?.pendingCorrections || []);
    setAuditEntries(auditRes.ok ? auditRes.data?.entries || [] : []);
    setStatus('ready');
    onAnnounce?.(`Loaded ${(queueRes.data?.items || []).length} source records for review.`);
  }, [getSessionToken, onAnnounce]);

  useEffect(() => {
    if (isMaintainerRole) {
      loadQueue();
    }
  }, [isMaintainerRole, loadQueue]);

  const handleAction = async (item, action) => {
    const reason = (reasons[item.recordId] || '').trim();
    if (reason.length < 5) {
      const msg = 'Enter a maintainer reason (at least 5 characters) before recording this decision.';
      setFeedback(msg);
      onAnnounce?.(msg);
      return;
    }

    setBusyRecordId(item.recordId);
    setFeedback('');
    const token = getSessionToken ? await getSessionToken().catch(() => null) : null;
    const res = await submitMaintainerReviewAction(
      {
        recordId: item.recordId,
        action,
        revision: item.revision,
        reason,
      },
      { token }
    );
    setBusyRecordId('');

    if (!res.ok) {
      setFeedback(res.message || 'Review decision was refused by the server.');
      onAnnounce?.(res.message || 'Review decision failed.');
      return;
    }

    const doneMsg = `Recorded "${ACTION_LABELS[action]}" for ${item.recordId} (revision ${res.data?.review?.revision}).`;
    setFeedback(doneMsg);
    setReasons((prev) => ({ ...prev, [item.recordId]: '' }));
    onAnnounce?.(doneMsg);
    onReviewUpdated?.();
    await loadQueue();
  };

  if (!isMaintainerRole) {
    return (
      <section className="parking-panel" aria-labelledby="parking-review-heading">
        <h2 id="parking-review-heading">Maintainer Source Review</h2>
        <div className="parking-banner" role="note">
          <ShieldCheck size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Server-enforced maintainer access required.</strong> Sign in with an account
            holding the verified <code>admin</code> role in identity-provider metadata. Access is
            never inferred from email addresses or display names, and the API rejects unauthorized
            requests with HTTP 401/403.
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="parking-panel" aria-labelledby="parking-review-heading">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '0.75rem',
        }}
      >
        <div>
          <h2 id="parking-review-heading">Maintainer Source Review Queue</h2>
          <p className="parking-muted">
            Approve, mark for correction, retire, or reopen parking source records. Every transition
            requires a reason, checks revision concurrency, and writes an append-only audit entry.
          </p>
        </div>
        <button
          type="button"
          className="parking-btn"
          onClick={loadQueue}
          disabled={status === 'loading'}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh queue
        </button>
      </div>

      {feedback && (
        <div className="parking-banner" role="status">
          <span>{feedback}</span>
        </div>
      )}

      {status === 'loading' && (
        <div role="status" aria-live="polite" className="parking-skeleton" aria-label="Loading review queue" />
      )}

      {status === 'error' && (
        <div className="parking-banner parking-banner--error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Unable to load review queue:</strong> {errorMsg}
          </div>
        </div>
      )}

      {status === 'ready' && (
        <>
          <h3>Pending Citizen Correction Requests ({pendingCorrections.length})</h3>
          {pendingCorrections.length === 0 ? (
            <p className="parking-muted" style={{ marginBottom: '1rem' }}>
              No pending correction reports for your jurisdiction.
            </p>
          ) : (
            <ul className="parking-list" style={{ marginBottom: '1.25rem' }}>
              {pendingCorrections.map((corr) => (
                <li key={corr.receiptCode}>
                  <strong>{corr.receiptCode}</strong> · <code>{corr.recordId}</code> ·{' '}
                  {String(corr.reason || '').replace(/_/g, ' ')} — {corr.details}
                </li>
              ))}
            </ul>
          )}

          <h3>Source Records ({items.length})</h3>
          <div className="parking-grid-cards" style={{ marginTop: '0.6rem' }}>
            {items.map((item) => (
              <article key={item.recordId} className="parking-card">
                <div className="parking-card-meta">
                  <span className="parking-badge">{item.recordId}</span>
                  <span className="parking-badge">rev {item.revision}</span>
                  <span
                    className={`parking-badge ${
                      item.state === 'approved'
                        ? 'parking-badge--verified'
                        : item.state === 'retired'
                          ? 'parking-badge--danger'
                          : 'parking-badge--warning'
                    }`}
                  >
                    {item.state.replace(/_/g, ' ')}
                  </span>
                </div>
                <strong>{item.title}</strong>
                <p className="parking-muted">
                  {item.issuingAuthority} · Last verified: {item.lastVerifiedDate || 'missing'}
                </p>
                {item.lastReviewedAt && (
                  <p className="parking-muted">
                    Last decision by <code>{item.lastReviewedBy || 'unknown'}</code> on{' '}
                    {item.lastReviewedAt.slice(0, 10)}: {item.lastReason}
                  </p>
                )}

                <div className="parking-field">
                  <label className="parking-label" htmlFor={`reason-${item.recordId}`}>
                    Reason for decision ({item.recordId})
                  </label>
                  <input
                    id={`reason-${item.recordId}`}
                    className="parking-input"
                    type="text"
                    maxLength={400}
                    value={reasons[item.recordId] || ''}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [item.recordId]: e.target.value }))
                    }
                    placeholder="Cite verified circular date or correction reason"
                  />
                </div>

                <div className="parking-btn-row">
                  {Object.keys(REVIEW_ACTIONS).map((actionKey) => {
                    const isRetired = item.state === 'retired';
                    if (isRetired && actionKey !== 'reopen') return null;
                    if (!isRetired && actionKey === 'reopen') return null;
                    return (
                      <button
                        key={actionKey}
                        type="button"
                        className={`parking-btn ${
                          actionKey === 'retire' ? 'parking-btn--danger' : ''
                        }`}
                        disabled={busyRecordId === item.recordId}
                        onClick={() => handleAction(item, actionKey)}
                      >
                        {ACTION_LABELS[actionKey]}
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <h3>Recent Audit Trail ({auditEntries.length})</h3>
            {auditEntries.length === 0 ? (
              <p className="parking-muted">No recorded maintainer transitions yet.</p>
            ) : (
              <div className="parking-table-wrap">
                <table className="parking-table">
                  <thead>
                    <tr>
                      <th scope="col">Timestamp</th>
                      <th scope="col">Record ID</th>
                      <th scope="col">Action</th>
                      <th scope="col">Transition</th>
                      <th scope="col">Reviewer</th>
                      <th scope="col">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditEntries.map((entry) => (
                      <tr key={entry.auditId}>
                        <td>{String(entry.at || '').slice(0, 19).replace('T', ' ')}</td>
                        <td>
                          <code>{entry.recordId}</code>
                        </td>
                        <td>{entry.action}</td>
                        <td>
                          {entry.previousState} → {entry.nextState} (r{entry.revision})
                        </td>
                        <td>
                          <code>{entry.actorId}</code>
                        </td>
                        <td>{entry.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
