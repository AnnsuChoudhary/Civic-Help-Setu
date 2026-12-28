import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, History, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  CORRECTION_RESOLUTIONS,
  CORRECTION_RESOLUTION_LABELS,
  REQUEST_TYPE_LABELS,
  REVIEW_ACTIONS,
  REVIEW_ACTION_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/toiletAuditNetwork';
import {
  fetchMaintainerAuditTrail,
  fetchMaintainerReviewQueue,
  submitMaintainerCorrectionDecision,
  submitMaintainerReviewAction,
} from '../../services/toiletAuditNetworkClient';

function formatFieldChanges(entry) {
  if (Array.isArray(entry?.changes) && entry.changes.length > 0) {
    return entry.changes
      .map((chg) => `${chg.field}: ${chg.from ?? 'none'} → ${chg.to ?? 'none'}`)
      .join('; ');
  }
  return `status: ${entry?.previousStatus || '-'} → ${entry?.nextStatus || '-'}`;
}

export default function ToiletAuditReviewQueue({ auth, onCatalogUpdated }) {
  // Never infer privilege from email or display name — rely strictly on Clerk-resolved role.
  const isUiAdmin = auth?.user?.role === 'admin';
  const getSessionToken = auth?.getSessionToken;

  const [loading, setLoading] = useState(false);
  const [queueError, setQueueError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [records, setRecords] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [reviewerRef, setReviewerRef] = useState('');
  const [jurisdiction, setJurisdiction] = useState('');

  const [selectedId, setSelectedId] = useState('');
  const [action, setAction] = useState(REVIEW_ACTIONS.APPROVE);
  const [lastVerifiedDate, setLastVerifiedDate] = useState('');
  const [correctedUrl, setCorrectedUrl] = useState('');
  const [correctedProcedure, setCorrectedProcedure] = useState('');
  const [correctedFees, setCorrectedFees] = useState('');
  const [correctedDeadlines, setCorrectedDeadlines] = useState('');
  const [linkedReceiptCode, setLinkedReceiptCode] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedReceipt, setSelectedReceipt] = useState('');
  const [resolution, setResolution] = useState(CORRECTION_RESOLUTIONS[0]);
  const [resolutionReason, setResolutionReason] = useState('');
  const [resolvingCorrection, setResolvingCorrection] = useState(false);

  const applyQueuePayloads = useCallback((queueRes, auditRes) => {
    const loadedRecords = queueRes.data?.records || [];
    const loadedCorrections = queueRes.data?.pendingCorrections || [];
    setRecords(loadedRecords);
    setPendingCorrections(loadedCorrections);
    setReviewerRef(queueRes.data?.reviewerRef || '');
    setJurisdiction(queueRes.data?.jurisdiction || '*');
    if (loadedRecords[0]?.id) {
      setSelectedId((prev) => prev || loadedRecords[0].id);
    }
    if (loadedCorrections[0]?.receiptCode) {
      setSelectedReceipt((prev) => prev || loadedCorrections[0].receiptCode);
    }
    if (auditRes.ok) {
      setAuditEntries(auditRes.data?.entries || []);
    }
  }, []);

  const loadQueue = useCallback(async () => {
    if (!isUiAdmin || typeof getSessionToken !== 'function') return;
    setLoading(true);
    setQueueError('');
    try {
      const token = await getSessionToken();
      if (!token) {
        setQueueError('Sign in with a verified maintainer session token to load the review queue.');
        return;
      }
      const [queueRes, auditRes] = await Promise.all([
        fetchMaintainerReviewQueue(token),
        fetchMaintainerAuditTrail(token),
      ]);
      if (!queueRes.ok) {
        setQueueError(queueRes.error || 'Server refused access to the maintainer review queue.');
        return;
      }
      applyQueuePayloads(queueRes, auditRes);
    } catch {
      setQueueError('Unable to reach the maintainer review endpoint.');
    } finally {
      setLoading(false);
    }
  }, [isUiAdmin, getSessionToken, applyQueuePayloads]);

  useEffect(() => {
    if (!isUiAdmin || typeof getSessionToken !== 'function') return undefined;
    let active = true;
    (async () => {
      try {
        const token = await getSessionToken();
        if (!active || !token) return;
        const [queueRes, auditRes] = await Promise.all([
          fetchMaintainerReviewQueue(token),
          fetchMaintainerAuditTrail(token),
        ]);
        if (!active) return;
        if (!queueRes.ok) {
          setQueueError(queueRes.error || 'Server refused access to the maintainer review queue.');
          return;
        }
        applyQueuePayloads(queueRes, auditRes);
      } catch {
        if (active) setQueueError('Unable to reach the maintainer review endpoint.');
      }
    })();
    return () => { active = false; };
  }, [isUiAdmin, getSessionToken, applyQueuePayloads]);

  const selectedRecord = records.find((r) => r.id === selectedId) || null;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setQueueError('');
    setStatusMessage('');

    if (!selectedRecord) {
      setQueueError('Select a source record to review.');
      return;
    }
    if (reason.trim().length < 5) {
      setQueueError('Enter a maintainer review reason (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getSessionToken?.();
      const res = await submitMaintainerReviewAction(token, {
        recordId: selectedRecord.id,
        action,
        reason: reason.trim(),
        expectedRevision: selectedRecord.revision || 1,
        ...(lastVerifiedDate ? { lastVerifiedDate } : {}),
        ...(correctedUrl.trim() ? { correctedUrl: correctedUrl.trim() } : {}),
        ...(correctedProcedure.trim() ? { correctedProcedure: correctedProcedure.trim() } : {}),
        ...(correctedFees.trim() ? { correctedFees: correctedFees.trim() } : {}),
        ...(correctedDeadlines.trim() ? { correctedDeadlines: correctedDeadlines.trim() } : {}),
        ...(linkedReceiptCode.trim() ? { linkedReceiptCode: linkedReceiptCode.trim() } : {}),
      });
      if (!res.ok) {
        setQueueError(res.error || 'Review action could not be saved.');
        return;
      }
      setStatusMessage(
        `Saved ${action} on ${selectedRecord.id} (rev ${res.data?.review?.revision}). Logged who, what changed, when, and why.`,
      );
      setReason('');
      setLastVerifiedDate('');
      setCorrectedUrl('');
      setCorrectedProcedure('');
      setCorrectedFees('');
      setCorrectedDeadlines('');
      setLinkedReceiptCode('');
      await loadQueue();
      onCatalogUpdated?.();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorrectionDecision = async (e) => {
    e.preventDefault();
    setQueueError('');
    setStatusMessage('');
    if (!selectedReceipt) {
      setQueueError('Select a pending correction or appeal receipt first.');
      return;
    }
    if (resolutionReason.trim().length < 5) {
      setQueueError('Enter a resolution reason (at least 5 characters).');
      return;
    }
    setResolvingCorrection(true);
    try {
      const token = await getSessionToken?.();
      const res = await submitMaintainerCorrectionDecision(token, {
        receiptCode: selectedReceipt,
        resolution,
        reason: resolutionReason.trim(),
      });
      if (!res.ok) {
        setQueueError(res.error || 'Could not record correction/appeal resolution.');
        return;
      }
      setStatusMessage(`Marked ${selectedReceipt} as "${resolution}" and recorded an audit entry.`);
      setResolutionReason('');
      await loadQueue();
    } finally {
      setResolvingCorrection(false);
    }
  };

  if (!isUiAdmin) {
    return (
      <section className="tan-panel" aria-labelledby="tan-review-gate-heading">
        <h2 id="tan-review-gate-heading" className="tan-panel-title">
          <Lock size={18} aria-hidden="true" /> Maintainer Review Queue (Restricted)
        </h2>
        <div className="tan-notice tan-notice--warning" role="status">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Server-enforced maintainer access required.</strong> Only accounts with{' '}
            <code>publicMetadata.role = &quot;admin&quot;</code> verified on the server by Clerk may
            approve, correct, flag, retire, or reopen catalog records. Roles are never inferred
            from email addresses or display names.
          </div>
        </div>
        <p className="tan-muted">
          If you noticed an outdated link, wrong hours, conflicting notice, or wrong automated
          classification, use the <strong>3. Summary, Export &amp; Appeals</strong> tab to queue a
          zero-PII correction or appeal.
        </p>
      </section>
    );
  }

  return (
    <section className="tan-panel" aria-labelledby="tan-review-heading">
      <div className="tan-panel-header">
        <h2 id="tan-review-heading" className="tan-panel-title" style={{ margin: 0 }}>
          <ShieldCheck size={18} aria-hidden="true" /> Maintainer Source Review Queue
        </h2>
        <button type="button" className="tan-btn" onClick={loadQueue} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" /> {loading ? 'Refreshing...' : 'Refresh queue'}
        </button>
      </div>
      <p className="tan-muted">
        All decisions enforce server-side Clerk role checks, jurisdiction scoping (
        <code>{jurisdiction || '*'}</code>), optimistic concurrency (<code>409</code> on stale
        revision), and append-only audit logs recording who, what changed, when, and why
        {reviewerRef ? <> (<code>{reviewerRef}</code>)</> : null}.
      </p>

      {queueError && (
        <div className="tan-notice tan-notice--danger" role="alert">
          <AlertTriangle size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{queueError}</span>
        </div>
      )}
      {statusMessage && (
        <div className="tan-notice tan-notice--success" role="status" aria-live="polite">
          <CheckCircle2 size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleReviewSubmit} style={{ marginTop: '1rem' }}>
        <div className="tan-filter-grid">
          <div className="tan-field">
            <label htmlFor="tan-rev-record">Catalog record</label>
            <select
              id="tan-rev-record"
              className="tan-select"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {records.map((rec) => (
                <option key={rec.id} value={rec.id}>
                  {rec.id} — {rec.title} ({VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus}, rev {rec.revision || 1})
                </option>
              ))}
            </select>
          </div>
          <div className="tan-field">
            <label htmlFor="tan-rev-action">Review action</label>
            <select
              id="tan-rev-action"
              className="tan-select"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            >
              {Object.entries(REVIEW_ACTION_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>
          <div className="tan-field">
            <label htmlFor="tan-rev-date">Verified date (optional, YYYY-MM-DD)</label>
            <input
              id="tan-rev-date"
              type="date"
              className="tan-input"
              value={lastVerifiedDate}
              onChange={(e) => setLastVerifiedDate(e.target.value)}
            />
          </div>
        </div>

        {action === REVIEW_ACTIONS.CORRECT && (
          <div className="tan-filter-grid" style={{ marginTop: '0.75rem' }}>
            <div className="tan-field">
              <label htmlFor="tan-rev-url">Corrected official URL (optional)</label>
              <input
                id="tan-rev-url"
                type="url"
                className="tan-input"
                value={correctedUrl}
                onChange={(e) => setCorrectedUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="tan-field">
              <label htmlFor="tan-rev-fees">Corrected fees note (optional)</label>
              <input
                id="tan-rev-fees"
                type="text"
                className="tan-input"
                value={correctedFees}
                onChange={(e) => setCorrectedFees(e.target.value)}
                placeholder="e.g. Free (posted municipal board)"
              />
            </div>
            <div className="tan-field">
              <label htmlFor="tan-rev-deadlines">Corrected deadlines note (optional)</label>
              <input
                id="tan-rev-deadlines"
                type="text"
                className="tan-input"
                value={correctedDeadlines}
                onChange={(e) => setCorrectedDeadlines(e.target.value)}
                placeholder="e.g. Municipal charter SLA"
              />
            </div>
            <div className="tan-field">
              <label htmlFor="tan-rev-receipt">Linked correction receipt (optional)</label>
              <input
                id="tan-rev-receipt"
                type="text"
                className="tan-input"
                value={linkedReceiptCode}
                onChange={(e) => setLinkedReceiptCode(e.target.value)}
                placeholder="PTA-COR-..."
              />
            </div>
            <div className="tan-field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="tan-rev-proc">Corrected official procedure (optional)</label>
              <textarea
                id="tan-rev-proc"
                className="tan-textarea"
                value={correctedProcedure}
                onChange={(e) => setCorrectedProcedure(e.target.value)}
                placeholder="Updated official procedure verified from authoritative portal."
              />
            </div>
          </div>
        )}

        <div className="tan-field" style={{ marginTop: '0.85rem' }}>
          <label htmlFor="tan-rev-reason">Mandatory review reason (no personal data)</label>
          <textarea
            id="tan-rev-reason"
            className="tan-textarea"
            maxLength={400}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Cite the inspected official circular, portal status, or correction basis."
          />
        </div>

        <div className="tan-actions-row">
          <button type="submit" className="tan-btn tan-btn--primary" disabled={submitting || !selectedRecord}>
            {submitting ? 'Saving decision...' : 'Record maintainer decision'}
          </button>
        </div>
      </form>

      <h3 style={{ marginTop: '1.5rem', fontSize: '1rem' }}>
        Pending zero-PII correction &amp; appeal requests ({pendingCorrections.length})
      </h3>
      {pendingCorrections.length === 0 ? (
        <p className="tan-muted">No pending correction or appeal requests in your jurisdiction.</p>
      ) : (
        <>
          <div className="tan-table-wrap" role="region" aria-label="Pending correction requests" tabIndex={0}>
            <table className="tan-table">
              <thead>
                <tr>
                  <th scope="col">Receipt</th>
                  <th scope="col">Type</th>
                  <th scope="col">Record ID</th>
                  <th scope="col">Reason</th>
                  <th scope="col">Summary</th>
                  <th scope="col">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {pendingCorrections.map((item) => (
                  <tr key={item.receiptCode}>
                    <td><code>{item.receiptCode}</code></td>
                    <td>{REQUEST_TYPE_LABELS[item.requestType] || item.requestType || 'Correction'}</td>
                    <td><code>{item.recordId}</code></td>
                    <td>{item.reasonCode}</td>
                    <td>{item.summary}</td>
                    <td>{item.submittedAt ? String(item.submittedAt).slice(0, 10) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleCorrectionDecision} style={{ marginTop: '0.85rem' }}>
            <div className="tan-filter-grid">
              <div className="tan-field">
                <label htmlFor="tan-corr-dec-receipt">Pending receipt to resolve</label>
                <select
                  id="tan-corr-dec-receipt"
                  className="tan-select"
                  value={selectedReceipt}
                  onChange={(e) => setSelectedReceipt(e.target.value)}
                >
                  {pendingCorrections.map((c) => (
                    <option key={c.receiptCode} value={c.receiptCode}>
                      {c.receiptCode} — {c.recordId} ({c.reasonCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="tan-field">
                <label htmlFor="tan-corr-dec-status">Resolution decision</label>
                <select
                  id="tan-corr-dec-status"
                  className="tan-select"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                >
                  {Object.entries(CORRECTION_RESOLUTION_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="tan-field" style={{ marginTop: '0.65rem' }}>
              <label htmlFor="tan-corr-dec-reason">Resolution audit reason (zero PII)</label>
              <input
                id="tan-corr-dec-reason"
                type="text"
                className="tan-input"
                value={resolutionReason}
                onChange={(e) => setResolutionReason(e.target.value)}
                placeholder="Explain why this correction/appeal was resolved, dismissed, or escalated."
              />
            </div>
            <div className="tan-actions-row">
              <button type="submit" className="tan-btn" disabled={resolvingCorrection}>
                {resolvingCorrection ? 'Recording resolution...' : 'Record correction/appeal resolution'}
              </button>
            </div>
          </form>
        </>
      )}

      <h3 style={{ marginTop: '1.5rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <History size={16} aria-hidden="true" /> Append-only review audit trail ({auditEntries.length})
      </h3>
      {auditEntries.length === 0 ? (
        <p className="tan-muted">No maintainer review changes recorded in your jurisdiction yet.</p>
      ) : (
        <div className="tan-table-wrap" role="region" aria-label="Review audit log" tabIndex={0}>
          <table className="tan-table">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Record</th>
                <th scope="col">Action</th>
                <th scope="col">What Changed</th>
                <th scope="col">Who</th>
                <th scope="col">Reason</th>
              </tr>
            </thead>
            <tbody>
              {auditEntries.map((entry) => (
                <tr key={entry.auditId}>
                  <td>{entry.timestamp ? String(entry.timestamp).slice(0, 19).replace('T', ' ') : '-'}</td>
                  <td><code>{entry.recordId}</code> (rev {entry.nextRevision})</td>
                  <td>{entry.action}</td>
                  <td>{formatFieldChanges(entry)}</td>
                  <td><code>{entry.reviewerRef}</code></td>
                  <td>{entry.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
