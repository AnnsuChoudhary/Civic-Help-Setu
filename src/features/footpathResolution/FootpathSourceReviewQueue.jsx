import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CORRECTION_RESOLUTIONS,
  CORRECTION_RESOLUTION_LABELS,
  REVIEW_ACTIONS,
  REVIEW_ACTION_LABELS,
  SUBMISSION_KIND_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/footpathResolution';
import {
  fetchFootpathAuditTrail,
  fetchFootpathReviewQueue,
  submitFootpathCorrectionDecision,
  submitFootpathReviewDecision,
} from '../../services/footpathResolutionClient';
import { useOptionalAuth } from '../../context/AuthContext';

export default function FootpathSourceReviewQueue({ onCatalogUpdated }) {
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const getSessionToken = auth?.getSessionToken || null;
  const isUiAdmin = user?.role === 'admin';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [records, setRecords] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [action, setAction] = useState('approve');
  const [reason, setReason] = useState('');
  const [linkedReceiptCode, setLinkedReceiptCode] = useState('');
  const [correctedUrl, setCorrectedUrl] = useState('');
  const [correctedRequirement, setCorrectedRequirement] = useState('');
  const [correctedLastVerifiedDate, setCorrectedLastVerifiedDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedReceipt, setSelectedReceipt] = useState('');
  const [resolution, setResolution] = useState('resolved');
  const [resolutionReason, setResolutionReason] = useState('');
  const [resolvingAppeal, setResolvingAppeal] = useState(false);

  const applyQueueData = useCallback((queueRes, auditRes) => {
    const nextRecords = queueRes?.records || [];
    const nextCorrections = queueRes?.pendingCorrections || [];
    setRecords(nextRecords);
    setCorrections(nextCorrections);
    setAuditEntries(auditRes?.entries || []);
    setSelectedId((prev) => prev || nextRecords[0]?.id || '');
    setSelectedReceipt((prev) => prev || nextCorrections[0]?.receiptCode || '');
    setStatusMsg(
      `Loaded ${nextRecords.length} source record(s) and ${nextCorrections.length} pending correction/appeal item(s).`
    );
  }, []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) {
        setError('A verified session token is required. Maintainer permissions are enforced server-side.');
        setLoading(false);
        return;
      }
      const [queueRes, auditRes] = await Promise.all([
        fetchFootpathReviewQueue(token),
        fetchFootpathAuditTrail(token),
      ]);
      applyQueueData(queueRes, auditRes);
    } catch (err) {
      setError(err?.message || 'Unable to load maintainer review queue.');
    } finally {
      setLoading(false);
    }
  }, [getSessionToken, applyQueueData]);

  useEffect(() => {
    if (!isUiAdmin || !getSessionToken) return undefined;
    let active = true;
    (async () => {
      try {
        const token = await getSessionToken();
        if (!active || !token) return;
        const [queueRes, auditRes] = await Promise.all([
          fetchFootpathReviewQueue(token),
          fetchFootpathAuditTrail(token),
        ]);
        if (active) applyQueueData(queueRes, auditRes);
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load maintainer review queue.');
      }
    })();
    return () => {
      active = false;
    };
  }, [isUiAdmin, getSessionToken, applyQueueData]);

  const selectedRecord = records.find((r) => r.id === selectedId) || null;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setSubmitting(true);
    setError('');
    setStatusMsg('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer session token missing.');
      const res = await submitFootpathReviewDecision(token, {
        recordId: selectedRecord.id,
        action,
        reason,
        expectedRevision: selectedRecord.reviewMeta?.revision ?? 0,
        linkedReceiptCode: linkedReceiptCode || undefined,
        correctedUrl: correctedUrl || undefined,
        correctedRequirement: correctedRequirement || undefined,
        correctedLastVerifiedDate: correctedLastVerifiedDate || undefined,
      });
      setStatusMsg(
        `Recorded "${action}" on ${selectedRecord.id} (rev ${res.review?.revision ?? ''}, ${res.changes?.length || 0} field change(s)).`
      );
      setReason('');
      setLinkedReceiptCode('');
      setCorrectedUrl('');
      setCorrectedRequirement('');
      setCorrectedLastVerifiedDate('');
      await loadQueue();
      if (onCatalogUpdated) onCatalogUpdated();
    } catch (err) {
      setError(err?.message || 'Unable to record maintainer review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveAppeal = async (e) => {
    e.preventDefault();
    if (!selectedReceipt) return;
    setResolvingAppeal(true);
    setError('');
    setStatusMsg('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer session token missing.');
      await submitFootpathCorrectionDecision(token, {
        receiptCode: selectedReceipt,
        resolution,
        resolutionReason,
      });
      setStatusMsg(`Updated request ${selectedReceipt} to "${resolution}".`);
      setResolutionReason('');
      await loadQueue();
    } catch (err) {
      setError(err?.message || 'Unable to update correction or appeal status.');
    } finally {
      setResolvingAppeal(false);
    }
  };

  return (
    <section className="fpr-card fpr-stack" aria-labelledby="fpr-maintainer-heading">
      <div className="fpr-row-between">
        <div>
          <h3 id="fpr-maintainer-heading">
            <ShieldCheck size={18} aria-hidden="true" /> Maintainer Source Review &amp; Audit Queue
          </h3>
          <p className="fpr-muted">
            Authorised strictly server-side using Clerk JWT verification and role/jurisdiction
            metadata. Records who changed a record, what changed, when, and why.
          </p>
        </div>
        {isUiAdmin && (
          <button type="button" className="fpr-btn fpr-btn-secondary" onClick={loadQueue} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" /> {loading ? 'Refreshing…' : 'Refresh queue'}
          </button>
        )}
      </div>

      {!isUiAdmin && (
        <div className="fpr-banner fpr-banner-info" role="note">
          <ShieldAlert size={16} aria-hidden="true" /> Sign in with an authorised maintainer
          account (verified server-side via Clerk role metadata, never by email or display name) to
          review, approve, correct, or retire source records.
        </div>
      )}

      {error && (
        <p role="alert" className="fpr-banner fpr-banner-danger">
          {error}
        </p>
      )}
      {statusMsg && (
        <p role="status" aria-live="polite" className="fpr-banner fpr-banner-success">
          {statusMsg}
        </p>
      )}

      {isUiAdmin && records.length > 0 && (
        <div className="fpr-stack">
          <form onSubmit={handleReviewSubmit} className="fpr-subcard fpr-stack">
            <h4>Review, correct, or retire catalog record</h4>
            <div className="fpr-grid-2">
              <div>
                <label htmlFor="fpr-rev-record">Source record</label>
                <select
                  id="fpr-rev-record"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  {records.map((rec) => (
                    <option key={rec.id} value={rec.id}>
                      {rec.id} — {rec.title} ({VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fpr-rev-action">Maintainer decision</label>
                <select
                  id="fpr-rev-action"
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                >
                  {REVIEW_ACTIONS.map((act) => (
                    <option key={act} value={act}>
                      {REVIEW_ACTION_LABELS[act]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {action === 'correct' && (
              <div className="fpr-stack">
                <div className="fpr-grid-2">
                  <div>
                    <label htmlFor="fpr-rev-url">Updated HTTPS official URL (optional)</label>
                    <input
                      id="fpr-rev-url"
                      type="url"
                      value={correctedUrl}
                      onChange={(e) => setCorrectedUrl(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label htmlFor="fpr-rev-vdate">Updated last-verified date (YYYY-MM-DD)</label>
                    <input
                      id="fpr-rev-vdate"
                      type="date"
                      value={correctedLastVerifiedDate}
                      onChange={(e) => setCorrectedLastVerifiedDate(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="fpr-rev-req">Corrected official requirement summary (optional)</label>
                  <textarea
                    id="fpr-rev-req"
                    rows={2}
                    maxLength={800}
                    value={correctedRequirement}
                    onChange={(e) => setCorrectedRequirement(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="fpr-grid-2">
              <div>
                <label htmlFor="fpr-rev-reason">Audit log reason (required, zero PII)</label>
                <input
                  id="fpr-rev-reason"
                  type="text"
                  required
                  minLength={4}
                  maxLength={240}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Confirmed updated municipal URL and verified date"
                />
              </div>
              <div>
                <label htmlFor="fpr-rev-receipt">Linked correction receipt (optional)</label>
                <input
                  id="fpr-rev-receipt"
                  type="text"
                  value={linkedReceiptCode}
                  onChange={(e) => setLinkedReceiptCode(e.target.value)}
                  placeholder="e.g. FPR-COR-12AB-34CD"
                />
              </div>
            </div>

            <button type="submit" className="fpr-btn fpr-btn-primary" disabled={submitting}>
              {submitting ? 'Recording decision…' : 'Record maintainer decision'}
            </button>
          </form>

          {corrections.length > 0 && (
            <form onSubmit={handleResolveAppeal} className="fpr-subcard fpr-stack">
              <h4>Pending public corrections &amp; appeals ({corrections.length})</h4>
              <div className="fpr-grid-2">
                <div>
                  <label htmlFor="fpr-corr-receipt">Pending request</label>
                  <select
                    id="fpr-corr-receipt"
                    value={selectedReceipt}
                    onChange={(e) => setSelectedReceipt(e.target.value)}
                  >
                    {corrections.map((item) => (
                      <option key={item.receiptCode} value={item.receiptCode}>
                        {item.receiptCode} · {SUBMISSION_KIND_LABELS[item.submissionKind] || item.submissionKind} · {item.recordId}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="fpr-corr-resolution">Resolution status</label>
                  <select
                    id="fpr-corr-resolution"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                  >
                    {CORRECTION_RESOLUTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {CORRECTION_RESOLUTION_LABELS[opt]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="fpr-corr-reason">Resolution audit reason (zero PII)</label>
                <input
                  id="fpr-corr-reason"
                  type="text"
                  required
                  minLength={4}
                  maxLength={240}
                  value={resolutionReason}
                  onChange={(e) => setResolutionReason(e.target.value)}
                />
              </div>
              <button type="submit" className="fpr-btn fpr-btn-secondary" disabled={resolvingAppeal}>
                {resolvingAppeal ? 'Saving resolution…' : 'Save correction resolution'}
              </button>
            </form>
          )}

          {auditEntries.length > 0 && (
            <div className="fpr-subcard fpr-stack">
              <h4>Recent append-only audit log ({auditEntries.length})</h4>
              <ul className="fpr-audit-list">
                {auditEntries.slice(0, 8).map((entry) => (
                  <li key={entry.id}>
                    <strong>{entry.recordId}</strong> · {entry.action} ({entry.previousStatus} →{' '}
                    {entry.nextStatus}) · {entry.at} · Actor: {entry.reviewer} · Reason:{' '}
                    {entry.reason}
                    {Array.isArray(entry.changes) && entry.changes.length > 0 && (
                      <span>
                        {' '}
                        · Changed: {entry.changes.map((c) => c.field).join(', ')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
