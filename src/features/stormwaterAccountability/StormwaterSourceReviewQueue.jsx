import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  fetchMaintainerAuditLog,
  fetchMaintainerReviewQueue,
  submitCorrectionResolution,
  submitMaintainerReviewAction,
} from '../../services/stormwaterAccountabilityClient';
import {
  CORRECTION_RESOLUTIONS,
  CORRECTION_RESOLUTION_LABELS,
  REVIEW_ACTIONS,
} from '../../constants/stormwaterAccountability';

const ACTION_LABELS = {
  approve: 'Approve & verify',
  correct: 'Mark needs correction',
  retire: 'Retire record',
  reopen: 'Reopen record',
};

/**
 * Maintainer review console for approving, correcting, retiring, and reopening
 * stormwater source records and resolving citizen corrections/appeals (#4286 / #4306).
 *
 * Security invariant: UI gating uses strictly `user?.role === 'admin'` (never email/displayName),
 * and every API endpoint independently verifies the JWT, `publicMetadata.role`, and jurisdiction.
 */
export default function StormwaterSourceReviewQueue({ onAnnounce, onReviewUpdated }) {
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const getSessionToken = auth?.getSessionToken || null;

  const isMaintainerRole = user?.role === 'admin';

  const [status, setStatus] = useState(isMaintainerRole ? 'loading' : 'idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [items, setItems] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [reasons, setReasons] = useState({});
  const [urlOverrides, setUrlOverrides] = useState({});
  const [correctionReasons, setCorrectionReasons] = useState({});
  const [busyRecordId, setBusyRecordId] = useState('');
  const [busyReceiptCode, setBusyReceiptCode] = useState('');
  const [feedback, setFeedback] = useState('');

  const applyQueueData = useCallback(
    (queueRes, auditRes) => {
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
    },
    [onAnnounce]
  );

  const loadQueue = useCallback(async () => {
    setStatus('loading');
    setErrorMsg('');
    const token = getSessionToken ? await getSessionToken().catch(() => null) : null;
    const [queueRes, auditRes] = await Promise.all([
      fetchMaintainerReviewQueue({ token }),
      fetchMaintainerAuditLog({ token }),
    ]);
    applyQueueData(queueRes, auditRes);
  }, [applyQueueData, getSessionToken]);

  useEffect(() => {
    if (!isMaintainerRole) return undefined;
    let cancelled = false;
    (async () => {
      const token = getSessionToken ? await getSessionToken().catch(() => null) : null;
      const [queueRes, auditRes] = await Promise.all([
        fetchMaintainerReviewQueue({ token }),
        fetchMaintainerAuditLog({ token }),
      ]);
      if (!cancelled) applyQueueData(queueRes, auditRes);
    })();
    return () => {
      cancelled = true;
    };
  }, [isMaintainerRole, getSessionToken, applyQueueData]);

  const handleAction = async (item, action) => {
    const reason = (reasons[item.recordId] || '').trim();
    if (reason.length < 5) {
      const msg = 'Enter a maintainer reason (at least 5 characters) before recording this decision.';
      setFeedback(msg);
      onAnnounce?.(msg);
      return;
    }

    const updatedUrl = (urlOverrides[item.recordId] || '').trim();
    const correctedFields = updatedUrl ? { url: updatedUrl } : undefined;

    setBusyRecordId(item.recordId);
    setFeedback('');
    const token = getSessionToken ? await getSessionToken().catch(() => null) : null;
    const res = await submitMaintainerReviewAction(
      {
        recordId: item.recordId,
        action,
        revision: item.revision,
        reason,
        correctedFields,
      },
      { token }
    );
    setBusyRecordId('');

    if (!res.ok) {
      const msg = res.message || 'Review decision was refused by the server.';
      setFeedback(msg);
      onAnnounce?.(msg);
      return;
    }

    const doneMsg = `Recorded "${ACTION_LABELS[action]}" for ${item.recordId} (revision ${res.data?.review?.revision}).`;
    setFeedback(doneMsg);
    setReasons((prev) => ({ ...prev, [item.recordId]: '' }));
    setUrlOverrides((prev) => ({ ...prev, [item.recordId]: '' }));
    onAnnounce?.(doneMsg);
    onReviewUpdated?.();
    await loadQueue();
  };

  const handleCorrectionDecision = async (corr, resolution) => {
    const reason = (correctionReasons[corr.receiptCode] || '').trim();
    if (reason.length < 5) {
      const msg = 'Enter a resolution reason (at least 5 characters) before resolving this request.';
      setFeedback(msg);
      onAnnounce?.(msg);
      return;
    }

    setBusyReceiptCode(corr.receiptCode);
    setFeedback('');
    const token = getSessionToken ? await getSessionToken().catch(() => null) : null;
    const res = await submitCorrectionResolution(
      {
        receiptCode: corr.receiptCode,
        resolution,
        reason,
      },
      { token }
    );
    setBusyReceiptCode('');

    if (!res.ok) {
      const msg = res.message || 'Correction resolution was refused by the server.';
      setFeedback(msg);
      onAnnounce?.(msg);
      return;
    }

    const doneMsg = `Updated ${corr.receiptCode} (${CORRECTION_RESOLUTION_LABELS[resolution]}).`;
    setFeedback(doneMsg);
    setCorrectionReasons((prev) => ({ ...prev, [corr.receiptCode]: '' }));
    onAnnounce?.(doneMsg);
    await loadQueue();
  };

  if (!isMaintainerRole) {
    return (
      <section className="sw-panel" aria-labelledby="sw-review-heading">
        <h2 id="sw-review-heading">Maintainer Source Review</h2>
        <div className="sw-banner sw-banner--info" role="note">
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
    <section className="sw-panel" aria-labelledby="sw-review-heading">
      <div className="sw-hero-top">
        <h2 id="sw-review-heading">Maintainer Source Review Queue</h2>
        <button type="button" className="sw-btn" onClick={loadQueue} disabled={status === 'loading'}>
          <RefreshCw size={15} aria-hidden="true" />
          Refresh queue
        </button>
      </div>
      <p className="sw-muted">
        Every approval, correction flag, retirement, reopen, or appeal resolution writes an
        append-only audit entry with timestamp, reviewer attribution, field diffs, revision number,
        and reason.
      </p>

      {feedback && (
        <div className="sw-banner sw-banner--info" role="status">
          {feedback}
        </div>
      )}

      {status === 'loading' && <p role="status">Loading maintainer review queue…</p>}
      {status === 'error' && (
        <div className="sw-banner sw-banner--danger" role="alert">
          <div>
            {errorMsg}{' '}
            <button type="button" className="sw-btn" onClick={loadQueue}>
              Retry queue load
            </button>
          </div>
        </div>
      )}

      {status === 'ready' && (
        <>
          <h3>Catalog Records ({items.length})</h3>
          {items.length === 0 ? (
            <p className="sw-muted">No records fall within your assigned jurisdiction scope.</p>
          ) : (
            <div className="sw-table-wrap">
              <table className="sw-table">
                <thead>
                  <tr>
                    <th scope="col">ID & Title</th>
                    <th scope="col">Status & Freshness</th>
                    <th scope="col">Last Verified</th>
                    <th scope="col">Rev</th>
                    <th scope="col">Decision Reason, Optional URL & Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.recordId}>
                      <td>
                        <strong>{item.recordId}</strong>
                        <div>{item.title}</div>
                        <div className="sw-muted">{item.state}</div>
                      </td>
                      <td>
                        <span className={item.isStale ? 'sw-badge sw-badge--warn' : 'sw-badge'}>
                          {item.isStale ? `${item.verificationStatus} (stale)` : item.verificationStatus}
                        </span>
                      </td>
                      <td>{item.lastVerifiedDate || 'Unconfirmed'}</td>
                      <td>{item.revision}</td>
                      <td>
                        <div className="sw-field">
                          <label htmlFor={`sw-reason-${item.recordId}`} className="sw-sr-only">
                            Review reason for {item.recordId}
                          </label>
                          <input
                            id={`sw-reason-${item.recordId}`}
                            type="text"
                            placeholder="Reason (min 5 chars)"
                            value={reasons[item.recordId] || ''}
                            onChange={(e) =>
                              setReasons((prev) => ({ ...prev, [item.recordId]: e.target.value }))
                            }
                          />
                        </div>
                        <div className="sw-field" style={{ marginTop: '0.4rem' }}>
                          <label htmlFor={`sw-url-${item.recordId}`} className="sw-sr-only">
                            Optional updated HTTPS URL for {item.recordId}
                          </label>
                          <input
                            id={`sw-url-${item.recordId}`}
                            type="url"
                            placeholder="Optional updated https:// URL"
                            value={urlOverrides[item.recordId] || ''}
                            onChange={(e) =>
                              setUrlOverrides((prev) => ({ ...prev, [item.recordId]: e.target.value }))
                            }
                          />
                        </div>
                        <div className="sw-actions-row">
                          {REVIEW_ACTIONS.map((action) => (
                            <button
                              key={action}
                              type="button"
                              className={action === 'retire' ? 'sw-btn sw-btn--danger' : 'sw-btn'}
                              disabled={busyRecordId === item.recordId}
                              onClick={() => handleAction(item, action)}
                            >
                              {ACTION_LABELS[action]}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3>Pending Corrections & Classification Appeals ({pendingCorrections.length})</h3>
          {pendingCorrections.length === 0 ? (
            <p className="sw-muted">No pending correction requests or appeals.</p>
          ) : (
            <ul className="sw-evidence-list">
              {pendingCorrections.map((corr) => (
                <li key={corr.receiptCode} className="sw-evidence-item">
                  <div style={{ flex: '1 1 280px' }}>
                    <strong>{corr.receiptCode}</strong> · {corr.recordId} ({corr.submissionKind || 'source_correction'} · {corr.issueType})
                    {corr.appealTarget && <div className="sw-muted">Appeal target: {corr.appealTarget}</div>}
                    <div className="sw-muted">{corr.note}</div>
                    <div className="sw-field" style={{ marginTop: '0.45rem' }}>
                      <label htmlFor={`sw-corr-res-${corr.receiptCode}`} className="sw-sr-only">
                        Resolution note for {corr.receiptCode}
                      </label>
                      <input
                        id={`sw-corr-res-${corr.receiptCode}`}
                        type="text"
                        placeholder="Resolution note (min 5 chars)"
                        value={correctionReasons[corr.receiptCode] || ''}
                        onChange={(e) =>
                          setCorrectionReasons((prev) => ({ ...prev, [corr.receiptCode]: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="sw-actions-row">
                    {CORRECTION_RESOLUTIONS.map((resKey) => (
                      <button
                        key={resKey}
                        type="button"
                        className="sw-btn"
                        disabled={busyReceiptCode === corr.receiptCode}
                        onClick={() => handleCorrectionDecision(corr, resKey)}
                      >
                        {CORRECTION_RESOLUTION_LABELS[resKey]}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h3>Audit Trail ({auditEntries.length})</h3>
          {auditEntries.length === 0 ? (
            <p className="sw-muted">No maintainer audit entries recorded yet.</p>
          ) : (
            <ul className="sw-meta-list">
              {auditEntries.slice(0, 20).map((entry) => (
                <li key={entry.auditId}>
                  <strong>{entry.recordId}</strong> — {entry.action} ({entry.previousStatus} →{' '}
                  {entry.nextStatus}, rev {entry.revision}) by {entry.reviewerId} ({entry.reviewerRole})
                  at {entry.timestamp}: {entry.reason}
                  {Array.isArray(entry.changes) && entry.changes.length > 0 && (
                    <span>
                      {' '}
                      [Changes: {entry.changes.map((c) => `${c.field}: ${c.before ?? 'null'} -> ${c.after ?? 'null'}`).join('; ')}]
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
