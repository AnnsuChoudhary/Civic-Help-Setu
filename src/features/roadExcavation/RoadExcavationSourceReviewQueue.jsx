import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CORRECTION_RESOLUTIONS,
  CORRECTION_RESOLUTION_LABELS,
  REVIEW_ACTIONS,
  REVIEW_ACTION_LABELS,
  SUBMISSION_KIND_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/roadExcavationTracker';
import {
  fetchRoadExcavationAuditTrail,
  fetchRoadExcavationReviewQueue,
  submitRoadExcavationCorrectionDecision,
  submitRoadExcavationReviewDecision,
} from '../../services/roadExcavationClient';
import { useOptionalAuth } from '../../context/AuthContext';

export default function RoadExcavationSourceReviewQueue({ onCatalogUpdated }) {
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
        fetchRoadExcavationReviewQueue(token),
        fetchRoadExcavationAuditTrail(token),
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
          fetchRoadExcavationReviewQueue(token),
          fetchRoadExcavationAuditTrail(token),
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
      const res = await submitRoadExcavationReviewDecision(token, {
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
        `Recorded "${action}" for ${selectedRecord.id} (revision ${res?.review?.revision ?? 'updated'}).`
      );
      setReason('');
      setCorrectedUrl('');
      setCorrectedRequirement('');
      setCorrectedLastVerifiedDate('');
      setLinkedReceiptCode('');
      await loadQueue();
      if (typeof onCatalogUpdated === 'function') onCatalogUpdated();
    } catch (err) {
      setError(err?.message || 'Unable to save maintainer review decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveCorrection = async (e) => {
    e.preventDefault();
    if (!selectedReceipt) return;
    setResolvingAppeal(true);
    setError('');
    setStatusMsg('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer session token missing.');
      await submitRoadExcavationCorrectionDecision(token, {
        receiptCode: selectedReceipt,
        resolution,
        reason: resolutionReason,
      });
      setStatusMsg(`Recorded "${resolution}" for receipt ${selectedReceipt}.`);
      setResolutionReason('');
      await loadQueue();
    } catch (err) {
      setError(err?.message || 'Unable to record correction/appeal decision.');
    } finally {
      setResolvingAppeal(false);
    }
  };

  if (!isUiAdmin) {
    return (
      <section className="rex-trk-card" aria-labelledby="rex-maintainer-gate">
        <h3 id="rex-maintainer-gate">
          <ShieldAlert size={18} aria-hidden="true" /> Maintainer review workflow (admin role only)
        </h3>
        <p className="rex-trk-muted">
          Approving, correcting, retiring, or resolving correction requests and appeals requires a
          verified maintainer account. Authorization is enforced server-side via Clerk JWT and{' '}
          <code>publicMetadata.role</code> — never by email or display name.
        </p>
      </section>
    );
  }

  return (
    <section className="rex-trk-card rex-trk-review-box" aria-labelledby="rex-maintainer-title">
      <div className="rex-trk-row-between">
        <div>
          <h3 id="rex-maintainer-title">
            <ShieldCheck size={18} aria-hidden="true" /> Maintainer source review &amp; audit queue
          </h3>
          <p className="rex-trk-muted">
            Every decision uses optimistic concurrency (<code>expectedRevision</code>) and appends
            actor ID, field-level diff (<code>from → to</code>), timestamp, and reason to the
            server-side audit log.
          </p>
        </div>
        <button
          type="button"
          className="rex-trk-btn rex-trk-btn-secondary"
          onClick={loadQueue}
          disabled={loading}
        >
          <RefreshCw size={15} aria-hidden="true" /> {loading ? 'Refreshing…' : 'Refresh queue'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rex-trk-banner rex-trk-banner-danger">
          {error}
        </div>
      )}
      {statusMsg && (
        <p role="status" aria-live="polite" className="rex-trk-banner rex-trk-banner-success">
          {statusMsg}
        </p>
      )}

      {records.length > 0 && (
        <form onSubmit={handleReviewSubmit} className="rex-trk-form-stack">
          <div className="rex-trk-grid-2">
            <div>
              <label htmlFor="rex-rev-record">Source record</label>
              <select
                id="rex-rev-record"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {records.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.id} · {VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus} (rev {rec.reviewMeta?.revision ?? 0})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rex-rev-action">Review action</label>
              <select
                id="rex-rev-action"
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

          <div className="rex-trk-grid-2">
            <div>
              <label htmlFor="rex-rev-url">Corrected HTTPS URL (optional)</label>
              <input
                id="rex-rev-url"
                type="url"
                value={correctedUrl}
                onChange={(e) => setCorrectedUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div>
              <label htmlFor="rex-rev-verified-date">New last-verified date (optional)</label>
              <input
                id="rex-rev-verified-date"
                type="date"
                value={correctedLastVerifiedDate}
                onChange={(e) => setCorrectedLastVerifiedDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="rex-rev-req">Corrected official requirement summary (optional)</label>
            <textarea
              id="rex-rev-req"
              rows={2}
              maxLength={500}
              value={correctedRequirement}
              onChange={(e) => setCorrectedRequirement(e.target.value)}
              placeholder="Quote only verified facts from the official document."
            />
          </div>

          <div className="rex-trk-grid-2">
            <div>
              <label htmlFor="rex-rev-receipt">Resolve linked correction receipt (optional)</label>
              <input
                id="rex-rev-receipt"
                type="text"
                maxLength={32}
                value={linkedReceiptCode}
                onChange={(e) => setLinkedReceiptCode(e.target.value)}
                placeholder="REX-COR-XXXX-XXXX"
              />
            </div>
            <div>
              <label htmlFor="rex-rev-reason">Audit reason (required, zero PII)</label>
              <input
                id="rex-rev-reason"
                type="text"
                required
                minLength={4}
                maxLength={240}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Verified against BMC circular PDF page 59"
              />
            </div>
          </div>

          <button type="submit" className="rex-trk-btn rex-trk-btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Record maintainer decision'}
          </button>
        </form>
      )}

      {corrections.length > 0 && (
        <div className="rex-trk-subsection">
          <h4>Pending resident correction &amp; appeal queue ({corrections.length})</h4>
          <ul className="rex-trk-plain-list">
            {corrections.map((item) => (
              <li key={item.receiptCode} className="rex-trk-mini-card">
                <strong>{item.receiptCode}</strong> ·{' '}
                {SUBMISSION_KIND_LABELS[item.submissionKind] || item.submissionKind} · Target:{' '}
                <code>{item.recordId}</code>
                <p>{item.note}</p>
              </li>
            ))}
          </ul>

          <form onSubmit={handleResolveCorrection} className="rex-trk-form-stack">
            <div className="rex-trk-grid-2">
              <div>
                <label htmlFor="rex-cor-receipt-pick">Select receipt</label>
                <select
                  id="rex-cor-receipt-pick"
                  value={selectedReceipt}
                  onChange={(e) => setSelectedReceipt(e.target.value)}
                >
                  {corrections.map((c) => (
                    <option key={c.receiptCode} value={c.receiptCode}>
                      {c.receiptCode} ({c.recordId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rex-cor-resolution">Resolution</label>
                <select
                  id="rex-cor-resolution"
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
            <div>
              <label htmlFor="rex-cor-reason">Resolution audit reason (required)</label>
              <input
                id="rex-cor-reason"
                type="text"
                required
                minLength={4}
                maxLength={240}
                value={resolutionReason}
                onChange={(e) => setResolutionReason(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="rex-trk-btn rex-trk-btn-secondary"
              disabled={resolvingAppeal}
            >
              {resolvingAppeal ? 'Recording…' : 'Resolve correction / appeal'}
            </button>
          </form>
        </div>
      )}

      {auditEntries.length > 0 && (
        <div className="rex-trk-subsection">
          <h4>Recent server-side audit log ({auditEntries.length})</h4>
          <ul className="rex-trk-plain-list">
            {auditEntries.slice(0, 8).map((entry) => (
              <li key={entry.id} className="rex-trk-mini-card">
                <strong>{entry.recordId}</strong> · {entry.action} ({entry.previousStatus} →{' '}
                {entry.nextStatus}) · {entry.at?.slice(0, 19)} · Actor:{' '}
                <code>{entry.reviewer}</code>
                <p>Reason: {entry.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
