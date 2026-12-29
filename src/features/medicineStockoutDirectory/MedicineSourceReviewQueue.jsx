import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CORRECTION_RESOLUTIONS,
  CORRECTION_RESOLUTION_LABELS,
  REVIEW_ACTIONS,
  REVIEW_ACTION_LABELS,
  SUBMISSION_KIND_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/medicineStockoutDirectory';
import {
  fetchStockoutAuditTrail,
  fetchStockoutReviewQueue,
  submitStockoutCorrectionDecision,
  submitStockoutReviewDecision,
} from '../../services/medicineStockoutDirectoryClient';
import { useOptionalAuth } from '../../context/AuthContext';

export default function MedicineSourceReviewQueue({ onCatalogUpdated }) {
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

  const applyQueueData = useCallback((queueRes, auditRes, { quiet = false } = {}) => {
    const nextRecords = queueRes?.records || [];
    const nextCorrections = queueRes?.pendingCorrections || [];
    setRecords(nextRecords);
    setCorrections(nextCorrections);
    setAuditEntries(auditRes?.entries || []);
    setSelectedId((prev) => prev || nextRecords[0]?.id || '');
    setSelectedReceipt((prev) => prev || nextCorrections[0]?.receiptCode || '');
    if (!quiet) {
      setStatusMsg(
        `Loaded ${nextRecords.length} source record(s) and ${nextCorrections.length} pending correction/appeal item(s).`
      );
    }
  }, []);

  const loadQueue = useCallback(async ({ quiet = false } = {}) => {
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
        fetchStockoutReviewQueue(token),
        fetchStockoutAuditTrail(token),
      ]);
      applyQueueData(queueRes, auditRes, { quiet });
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
          fetchStockoutReviewQueue(token),
          fetchStockoutAuditTrail(token),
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
      const res = await submitStockoutReviewDecision(token, {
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
      await loadQueue({ quiet: true });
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
      await submitStockoutCorrectionDecision(token, {
        receiptCode: selectedReceipt,
        resolution,
        resolutionReason,
      });
      setStatusMsg(`Updated request ${selectedReceipt} to "${resolution}".`);
      setResolutionReason('');
      await loadQueue({ quiet: true });
    } catch (err) {
      setError(err?.message || 'Unable to update correction or appeal status.');
    } finally {
      setResolvingAppeal(false);
    }
  };

  return (
    <section className="hms-card hms-stack" aria-labelledby="hms-maintainer-heading">
      <div className="hms-row-between">
        <div>
          <h3 id="hms-maintainer-heading">
            <ShieldCheck size={18} aria-hidden="true" /> Maintainer Source Review &amp; Audit Queue
          </h3>
          <p className="hms-muted">
            Authorised strictly server-side using Clerk JWT verification and role/jurisdiction
            metadata. Records who changed a source, what changed, when, and why.
          </p>
        </div>
        {isUiAdmin && (
          <button
            type="button"
            className="hms-btn hms-btn-secondary"
            onClick={() => loadQueue()}
            disabled={loading}
          >
            <RefreshCw size={15} aria-hidden="true" /> {loading ? 'Refreshing…' : 'Refresh queue'}
          </button>
        )}
      </div>

      {!isUiAdmin ? (
        <div className="hms-banner hms-banner-caution" role="note">
          <ShieldAlert size={16} aria-hidden="true" />
          <div>
            <strong>Maintainer authorization required:</strong> Sign in with a server-verified Clerk
            maintainer role (`publicMetadata.role === &quot;admin&quot;`) to review, approve,
            correct, or retire catalog entries. Email and display name are never used for access.
          </div>
        </div>
      ) : (
        <div className="hms-stack">
          {error && (
            <p role="alert" className="hms-banner hms-banner-danger">
              {error}
            </p>
          )}
          {statusMsg && (
            <p role="status" aria-live="polite" className="hms-banner hms-banner-info">
              {statusMsg}
            </p>
          )}

          <form onSubmit={handleReviewSubmit} className="hms-subcard hms-stack">
            <h4>Review, correct, or retire source record</h4>
            <div className="hms-grid-2">
              <div>
                <label htmlFor="hms-rev-record">Source record</label>
                <select
                  id="hms-rev-record"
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
                <label htmlFor="hms-rev-action">Maintainer action</label>
                <select
                  id="hms-rev-action"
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
              <div className="hms-stack">
                <div className="hms-grid-2">
                  <div>
                    <label htmlFor="hms-rev-url">Updated HTTPS official URL (optional)</label>
                    <input
                      id="hms-rev-url"
                      type="url"
                      value={correctedUrl}
                      onChange={(e) => setCorrectedUrl(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label htmlFor="hms-rev-verified-date">Updated verified date (YYYY-MM-DD)</label>
                    <input
                      id="hms-rev-verified-date"
                      type="date"
                      value={correctedLastVerifiedDate}
                      onChange={(e) => setCorrectedLastVerifiedDate(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="hms-rev-req">Updated official requirement / scope (optional)</label>
                  <textarea
                    id="hms-rev-req"
                    rows={2}
                    value={correctedRequirement}
                    onChange={(e) => setCorrectedRequirement(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="hms-grid-2">
              <div>
                <label htmlFor="hms-rev-reason">Audit reason (required)</label>
                <input
                  id="hms-rev-reason"
                  type="text"
                  required
                  minLength={5}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe why this source was verified, updated, or retired."
                />
              </div>
              <div>
                <label htmlFor="hms-rev-receipt">Linked correction receipt (optional)</label>
                <input
                  id="hms-rev-receipt"
                  type="text"
                  value={linkedReceiptCode}
                  onChange={(e) => setLinkedReceiptCode(e.target.value)}
                  placeholder="HMS-COR-XXXX-XXXX"
                />
              </div>
            </div>

            <button
              type="submit"
              className="hms-btn hms-btn-primary"
              disabled={submitting || !selectedRecord}
            >
              {submitting ? 'Saving audit decision…' : 'Record review decision'}
            </button>
          </form>

          <form onSubmit={handleResolveAppeal} className="hms-subcard hms-stack">
            <h4>Pending public source corrections &amp; classification appeals ({corrections.length})</h4>
            {corrections.length === 0 ? (
              <p className="hms-muted">No pending correction or appeal submissions.</p>
            ) : (
              <>
                <div className="hms-grid-2">
                  <div>
                    <label htmlFor="hms-appeal-receipt">Pending request</label>
                    <select
                      id="hms-appeal-receipt"
                      value={selectedReceipt}
                      onChange={(e) => setSelectedReceipt(e.target.value)}
                    >
                      {corrections.map((c) => (
                        <option key={c.receiptCode} value={c.receiptCode}>
                          {c.receiptCode} — {SUBMISSION_KIND_LABELS[c.submissionKind] || c.submissionKind} ({c.reason})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="hms-appeal-res">Resolution</label>
                    <select
                      id="hms-appeal-res"
                      value={resolution}
                      onChange={(e) => setResolution(e.target.value)}
                    >
                      {CORRECTION_RESOLUTIONS.map((resKey) => (
                        <option key={resKey} value={resKey}>
                          {CORRECTION_RESOLUTION_LABELS[resKey]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="hms-appeal-reason">Resolution reason (required)</label>
                  <input
                    id="hms-appeal-reason"
                    type="text"
                    required
                    minLength={5}
                    value={resolutionReason}
                    onChange={(e) => setResolutionReason(e.target.value)}
                    placeholder="Document verification decision without patient identifiers."
                  />
                </div>
                <button
                  type="submit"
                  className="hms-btn hms-btn-secondary"
                  disabled={resolvingAppeal}
                >
                  {resolvingAppeal ? 'Updating…' : 'Resolve appeal / correction'}
                </button>
              </>
            )}
          </form>

          <div className="hms-subcard hms-stack">
            <h4>Recent source audit log ({auditEntries.length})</h4>
            {auditEntries.length === 0 ? (
              <p className="hms-muted">No maintainer audit transitions recorded yet.</p>
            ) : (
              <ul className="hms-audit-list">
                {auditEntries.slice(0, 12).map((entry) => (
                  <li key={entry.auditId} className="hms-evidence-item">
                    <strong>{entry.recordId}</strong> · {entry.action} · by{' '}
                    <code>{entry.reviewer}</code> at {entry.at}
                    <br />
                    <span className="hms-muted">Reason: {entry.reason}</span>
                    {Array.isArray(entry.changes) && entry.changes.length > 0 && (
                      <div className="hms-muted">
                        Changes:{' '}
                        {entry.changes
                          .map((c) => `${c.field}: "${c.from ?? 'null'}" -> "${c.to ?? 'null'}"`)
                          .join('; ')}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
