import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CORRECTION_RESOLUTIONS,
  CORRECTION_RESOLUTION_LABELS,
  REVIEW_ACTIONS,
  REVIEW_ACTION_LABELS,
  SUBMISSION_KIND_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/streetVendorDispute';
import {
  fetchVendorDisputeAuditTrail,
  fetchVendorDisputeReviewQueue,
  submitVendorDisputeCorrectionDecision,
  submitVendorDisputeReviewDecision,
} from '../../services/streetVendorDisputeClient';
import { useOptionalAuth } from '../../context/AuthContext';

export default function VendorSourceReviewQueue({ onCatalogUpdated }) {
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
  const [resolvingDispute, setResolvingDispute] = useState(false);

  const applyQueueData = useCallback((queueRes, auditRes, { silent = false } = {}) => {
    const nextRecords = queueRes?.records || [];
    const nextCorrections = queueRes?.pendingCorrections || [];
    setRecords(nextRecords);
    setCorrections(nextCorrections);
    setAuditEntries(auditRes?.entries || []);
    setSelectedId((prev) => prev || nextRecords[0]?.id || '');
    setSelectedReceipt((prev) => prev || nextCorrections[0]?.receiptCode || '');
    if (!silent) {
      setStatusMsg(
        `Loaded ${nextRecords.length} source record(s) and ${nextCorrections.length} pending correction/dispute item(s).`
      );
    }
  }, []);

  const loadQueue = useCallback(async ({ silent = false } = {}) => {
    setLoading(true);
    setError('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) {
        setError('A verified session token is required. Maintainer actions are enforced server-side.');
        setLoading(false);
        return;
      }
      const [queueRes, auditRes] = await Promise.all([
        fetchVendorDisputeReviewQueue(token),
        fetchVendorDisputeAuditTrail(token),
      ]);
      applyQueueData(queueRes, auditRes, { silent });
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
          fetchVendorDisputeReviewQueue(token),
          fetchVendorDisputeAuditTrail(token),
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
      const res = await submitVendorDisputeReviewDecision(token, {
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
      await loadQueue({ silent: true });
      if (onCatalogUpdated) onCatalogUpdated();
    } catch (err) {
      setError(err?.message || 'Unable to record maintainer review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveDispute = async (e) => {
    e.preventDefault();
    if (!selectedReceipt) return;
    setResolvingDispute(true);
    setError('');
    setStatusMsg('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer session token missing.');
      await submitVendorDisputeCorrectionDecision(token, {
        receiptCode: selectedReceipt,
        resolution,
        resolutionReason,
      });
      setStatusMsg(`Updated correction/dispute receipt ${selectedReceipt} to "${resolution}".`);
      setResolutionReason('');
      await loadQueue({ silent: true });
    } catch (err) {
      setError(err?.message || 'Unable to resolve correction/dispute receipt.');
    } finally {
      setResolvingDispute(false);
    }
  };

  if (!isUiAdmin) {
    return (
      <div className="svd-card">
        <div className="svd-row-between">
          <h3>
            <ShieldAlert size={18} aria-hidden="true" /> Maintainer Source Moderation &amp; Audit
          </h3>
          <span className="svd-pill svd-badge-neutral">Server-enforced RBAC</span>
        </div>
        <p className="svd-muted">
          Moderation controls (approve, reject, revise, retire, reopen) and audit logs require a
          verified maintainer account (`publicMetadata.role === &quot;admin&quot;`) enforced
          server-side. Ordinary users can submit zero-PII corrections or disputes above.
        </p>
      </div>
    );
  }

  return (
    <div className="svd-card">
      <div className="svd-row-between">
        <h3>
          <ShieldCheck size={18} aria-hidden="true" /> Maintainer Review Queue &amp; Audit Trail
        </h3>
        <button type="button" className="svd-btn" onClick={() => loadQueue()} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" />
          {loading ? 'Loading...' : 'Refresh queue'}
        </button>
      </div>

      {error && (
        <p role="alert" className="svd-banner svd-banner-danger">
          {error}
        </p>
      )}
      {statusMsg && (
        <p role="status" aria-live="polite" className="svd-banner svd-banner-success">
          {statusMsg}
        </p>
      )}

      <form onSubmit={handleReviewSubmit} className="svd-stack">
        <div className="svd-grid-2">
          <div className="svd-field">
            <label htmlFor="svd-rev-record">Catalog record to moderate</label>
            <select
              id="svd-rev-record"
              className="svd-select"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  [{r.id}] {r.title} ({VERIFICATION_STATUS_LABELS[r.verificationStatus] || r.verificationStatus} · rev {r.reviewMeta?.revision ?? 0})
                </option>
              ))}
            </select>
          </div>
          <div className="svd-field">
            <label htmlFor="svd-rev-action">Review state transition</label>
            <select
              id="svd-rev-action"
              className="svd-select"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            >
              {REVIEW_ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {REVIEW_ACTION_LABELS[a]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="svd-grid-3">
          <div className="svd-field">
            <label htmlFor="svd-rev-url">Updated official HTTPS URL (optional)</label>
            <input
              id="svd-rev-url"
              className="svd-input"
              value={correctedUrl}
              onChange={(e) => setCorrectedUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="svd-field">
            <label htmlFor="svd-rev-date">Updated verification date (YYYY-MM-DD)</label>
            <input
              id="svd-rev-date"
              type="date"
              className="svd-input"
              value={correctedLastVerifiedDate}
              onChange={(e) => setCorrectedLastVerifiedDate(e.target.value)}
            />
          </div>
          <div className="svd-field">
            <label htmlFor="svd-rev-receipt">Linked correction receipt (optional)</label>
            <input
              id="svd-rev-receipt"
              className="svd-input"
              value={linkedReceiptCode}
              onChange={(e) => setLinkedReceiptCode(e.target.value)}
              placeholder="SVD-COR-XXXX-XXXX"
            />
          </div>
        </div>

        <div className="svd-field">
          <label htmlFor="svd-rev-req">Revised official requirement text (optional)</label>
          <textarea
            id="svd-rev-req"
            className="svd-textarea"
            value={correctedRequirement}
            onChange={(e) => setCorrectedRequirement(e.target.value)}
            placeholder="Optional updated statutory or municipal requirement text..."
          />
        </div>

        <div className="svd-field">
          <label htmlFor="svd-rev-reason">Auditable change reason (required, 5–400 chars, zero PII)</label>
          <input
            id="svd-rev-reason"
            className="svd-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            minLength={5}
            maxLength={400}
            placeholder="Cite official circular or verification check..."
          />
        </div>

        <button type="submit" className="svd-btn svd-btn-primary" disabled={submitting || !selectedRecord}>
          {submitting ? 'Saving review...' : 'Record maintainer transition'}
        </button>
      </form>

      {corrections.length > 0 && (
        <form onSubmit={handleResolveDispute} className="svd-stack">
          <h4>Pending Public Corrections &amp; Disputes ({corrections.length})</h4>
          <div className="svd-grid-2">
            <div className="svd-field">
              <label htmlFor="svd-disp-receipt">Pending receipt</label>
              <select
                id="svd-disp-receipt"
                className="svd-select"
                value={selectedReceipt}
                onChange={(e) => setSelectedReceipt(e.target.value)}
              >
                {corrections.map((c) => (
                  <option key={c.receiptCode} value={c.receiptCode}>
                    [{c.receiptCode}] {SUBMISSION_KIND_LABELS[c.submissionKind] || c.submissionKind} · {c.recordId}
                  </option>
                ))}
              </select>
            </div>
            <div className="svd-field">
              <label htmlFor="svd-disp-res">Resolution outcome</label>
              <select
                id="svd-disp-res"
                className="svd-select"
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
              >
                {CORRECTION_RESOLUTIONS.map((r) => (
                  <option key={r} value={r}>
                    {CORRECTION_RESOLUTION_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="svd-field">
            <label htmlFor="svd-disp-reason">Resolution reason (required)</label>
            <input
              id="svd-disp-reason"
              className="svd-input"
              value={resolutionReason}
              onChange={(e) => setResolutionReason(e.target.value)}
              required
              minLength={5}
              maxLength={400}
            />
          </div>
          <button type="submit" className="svd-btn" disabled={resolvingDispute}>
            {resolvingDispute ? 'Updating...' : 'Resolve correction / dispute'}
          </button>
        </form>
      )}

      <div>
        <h4>Recent Auditable Change History ({auditEntries.length})</h4>
        {auditEntries.length === 0 ? (
          <p className="svd-muted">No recorded audit entries yet.</p>
        ) : (
          <ul className="svd-evidence-list">
            {auditEntries.slice(0, 10).map((entry) => (
              <li key={entry.id} className="svd-evidence-item">
                <strong>
                  [{entry.recordId}] {entry.action} ({entry.previousStatus} → {entry.nextStatus}, rev {entry.revision})
                </strong>
                <p className="svd-muted">
                  Reviewer: {entry.reviewer} · At: {entry.at} · Reason: {entry.reason}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
