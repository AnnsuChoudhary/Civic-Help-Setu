import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CORRECTION_RESOLUTIONS,
  CORRECTION_RESOLUTION_LABELS,
  REVIEW_ACTIONS,
  REVIEW_ACTION_LABELS,
  SUBMISSION_KIND_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/anganwadiSupply';
import {
  fetchAnganwadiAuditTrail,
  fetchAnganwadiReviewQueue,
  submitAnganwadiCorrectionDecision,
  submitAnganwadiReviewDecision,
} from '../../services/anganwadiSupplyClient';
import { useOptionalAuth } from '../../context/AuthContext';

export default function AnganwadiSourceReviewQueue({ onCatalogUpdated }) {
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
  const [linkedReceipt, setLinkedReceipt] = useState('');
  const [correctedUrl, setCorrectedUrl] = useState('');
  const [correctedRequirement, setCorrectedRequirement] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedReceipt, setSelectedReceipt] = useState('');
  const [resolution, setResolution] = useState('resolved');
  const [resolutionReason, setResolutionReason] = useState('');
  const [resolvingAppeal, setResolvingAppeal] = useState(false);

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
        fetchAnganwadiReviewQueue(token),
        fetchAnganwadiAuditTrail(token),
      ]);
      const nextRecords = queueRes?.records || [];
      const nextCorrections = queueRes?.pendingCorrections || [];
      setRecords(nextRecords);
      setCorrections(nextCorrections);
      setAuditEntries(auditRes?.entries || []);
      if (nextRecords.length > 0 && !selectedId) {
        setSelectedId(nextRecords[0].id);
      }
      if (nextCorrections.length > 0 && !selectedReceipt) {
        setSelectedReceipt(nextCorrections[0].receiptCode);
      }
      setStatusMsg(
        `Loaded ${nextRecords.length} reviewable source record(s) and ${nextCorrections.length} pending correction/appeal item(s).`
      );
    } catch (err) {
      setError(err?.message || 'Unable to load maintainer review queue.');
    } finally {
      setLoading(false);
    }
  }, [getSessionToken, selectedId, selectedReceipt]);

  useEffect(() => {
    if (!isUiAdmin || !getSessionToken) return undefined;
    let active = true;
    (async () => {
      try {
        const token = await getSessionToken();
        if (!active) return;
        if (!token) {
          setError('A verified session token is required. Maintainer permissions are enforced server-side.');
          return;
        }
        const [queueRes, auditRes] = await Promise.all([
          fetchAnganwadiReviewQueue(token),
          fetchAnganwadiAuditTrail(token),
        ]);
        if (!active) return;
        const nextRecords = queueRes?.records || [];
        const nextCorrections = queueRes?.pendingCorrections || [];
        setRecords(nextRecords);
        setCorrections(nextCorrections);
        setAuditEntries(auditRes?.entries || []);
        setSelectedId((prev) => prev || nextRecords[0]?.id || '');
        setSelectedReceipt((prev) => prev || nextCorrections[0]?.receiptCode || '');
        setStatusMsg(
          `Loaded ${nextRecords.length} reviewable source record(s) and ${nextCorrections.length} pending correction/appeal item(s).`
        );
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load maintainer review queue.');
      }
    })();
    return () => {
      active = false;
    };
  }, [isUiAdmin, getSessionToken]);

  const selectedRecord = records.find((r) => r.id === selectedId) || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setSubmitting(true);
    setError('');
    setStatusMsg('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer token required.');

      const correctedFields = {};
      if (correctedUrl.trim()) correctedFields.url = correctedUrl.trim();
      if (correctedRequirement.trim()) correctedFields.officialRequirement = correctedRequirement.trim();

      await submitAnganwadiReviewDecision(token, {
        recordId: selectedRecord.id,
        action,
        reason,
        expectedRevision: selectedRecord.reviewMeta?.revision ?? 0,
        correctionReceiptCode: linkedReceipt || undefined,
        ...(Object.keys(correctedFields).length > 0 ? { correctedFields } : {}),
      });
      setReason('');
      setLinkedReceipt('');
      setCorrectedUrl('');
      setCorrectedRequirement('');
      setStatusMsg(`Review decision "${action}" recorded for ${selectedRecord.id}.`);
      await loadQueue();
      if (typeof onCatalogUpdated === 'function') onCatalogUpdated();
    } catch (err) {
      setError(err?.message || 'Review decision rejected by server.');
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
      if (!token) throw new Error('Verified maintainer token required.');
      await submitAnganwadiCorrectionDecision(token, {
        receiptCode: selectedReceipt,
        resolution,
        reason: resolutionReason,
      });
      setResolutionReason('');
      setStatusMsg(`Correction/appeal ${selectedReceipt} marked "${resolution}".`);
      await loadQueue();
    } catch (err) {
      setError(err?.message || 'Unable to record correction/appeal decision.');
    } finally {
      setResolvingAppeal(false);
    }
  };

  if (!isUiAdmin) {
    return (
      <section className="awc-card" aria-labelledby="awc-review-denied-heading">
        <div className="awc-banner awc-banner--warn" role="status">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <h3 id="awc-review-denied-heading">Maintainer Review Restricted</h3>
            <p className="awc-muted">
              Only authenticated accounts carrying the server-verified <code>admin</code> role in Clerk
              metadata can approve, correct, retire, or reopen official source records or resolve
              classification appeals. Roles are never inferred from email address or display name, and
              permissions are enforced server-side on <code>/api/anganwadi-supply-monitor/reviews</code>{' '}
              and <code>/review</code>.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="awc-card" aria-labelledby="awc-review-heading">
      <div className="awc-actions" style={{ justifyContent: 'space-between' }}>
        <h2 id="awc-review-heading" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
          <ShieldCheck size={18} aria-hidden="true" />
          Maintainer Source Review &amp; Appeal Queue
        </h2>
        <button type="button" className="awc-btn" onClick={loadQueue} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" />
          {loading ? 'Refreshing...' : 'Refresh queue'}
        </button>
      </div>

      {statusMsg && (
        <div className="awc-banner awc-banner--ok" role="status" aria-live="polite">
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="awc-banner awc-banner--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="awc-grid awc-grid--2">
        <div className="awc-field">
          <label htmlFor="awc-review-record">Source record</label>
          <select
            id="awc-review-record"
            className="awc-select"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {records.length === 0 && <option value="">No records loaded</option>}
            {records.map((rec) => (
              <option key={rec.id} value={rec.id}>
                {rec.id} — {rec.title} ({VERIFICATION_STATUS_LABELS[rec.verificationStatus] || rec.verificationStatus}, rev {rec.reviewMeta?.revision ?? 0})
              </option>
            ))}
          </select>
        </div>

        <div className="awc-field">
          <label htmlFor="awc-review-action">Review decision</label>
          <select
            id="awc-review-action"
            className="awc-select"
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

        <div className="awc-field">
          <label htmlFor="awc-review-url">Updated official HTTPS URL (optional diff)</label>
          <input
            id="awc-review-url"
            type="url"
            className="awc-input"
            value={correctedUrl}
            onChange={(e) => setCorrectedUrl(e.target.value)}
            placeholder="https://... (leave empty to keep existing URL)"
          />
        </div>

        <div className="awc-field">
          <label htmlFor="awc-review-receipt">Linked correction receipt (optional)</label>
          <input
            id="awc-review-receipt"
            type="text"
            className="awc-input"
            value={linkedReceipt}
            onChange={(e) => setLinkedReceipt(e.target.value)}
            placeholder="e.g., AWC-COR-1A2B-3C4D"
          />
        </div>

        <div className="awc-field">
          <label htmlFor="awc-review-req">Updated official requirement text (optional diff)</label>
          <input
            id="awc-review-req"
            type="text"
            className="awc-input"
            value={correctedRequirement}
            onChange={(e) => setCorrectedRequirement(e.target.value)}
            placeholder="Optional official text update..."
          />
        </div>

        <div className="awc-field">
          <label htmlFor="awc-review-reason">Mandatory audit reason (min 5 chars, zero PII)</label>
          <input
            id="awc-review-reason"
            type="text"
            required
            minLength={5}
            maxLength={400}
            className="awc-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain source check or field correction..."
          />
        </div>

        <div className="awc-actions">
          <button
            type="submit"
            className="awc-btn awc-btn--primary"
            disabled={submitting || !selectedRecord || reason.trim().length < 5}
          >
            {submitting ? 'Recording...' : 'Record review decision'}
          </button>
        </div>
      </form>

      <div style={{ marginTop: '1.25rem' }}>
        <h3>Pending Correction Requests &amp; Classification Appeals ({corrections.length})</h3>
        {corrections.length === 0 ? (
          <p className="awc-muted">No pending corrections or appeals in your jurisdiction scope.</p>
        ) : (
          <>
            <ul>
              {corrections.map((c) => (
                <li key={c.receiptCode}>
                  <strong>{c.receiptCode}</strong> ·{' '}
                  {SUBMISSION_KIND_LABELS[c.submissionKind] || 'Source correction'} · {c.recordId} ·{' '}
                  {c.reason} — {c.note}
                </li>
              ))}
            </ul>
            <form onSubmit={handleResolveCorrection} className="awc-grid awc-grid--3">
              <div className="awc-field">
                <label htmlFor="awc-cor-decision-receipt">Receipt to resolve</label>
                <select
                  id="awc-cor-decision-receipt"
                  className="awc-select"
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
              <div className="awc-field">
                <label htmlFor="awc-cor-decision-status">Resolution status</label>
                <select
                  id="awc-cor-decision-status"
                  className="awc-select"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                >
                  {CORRECTION_RESOLUTIONS.map((resOpt) => (
                    <option key={resOpt} value={resOpt}>
                      {CORRECTION_RESOLUTION_LABELS[resOpt]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="awc-field">
                <label htmlFor="awc-cor-decision-reason">Resolution audit reason</label>
                <input
                  id="awc-cor-decision-reason"
                  type="text"
                  required
                  minLength={5}
                  maxLength={400}
                  className="awc-input"
                  value={resolutionReason}
                  onChange={(e) => setResolutionReason(e.target.value)}
                  placeholder="Why this correction or appeal was resolved/dismissed..."
                />
              </div>
              <div className="awc-actions">
                <button
                  type="submit"
                  className="awc-btn awc-btn--primary"
                  disabled={resolvingAppeal || resolutionReason.trim().length < 5}
                >
                  {resolvingAppeal ? 'Saving...' : 'Record correction/appeal decision'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      <div style={{ marginTop: '1.25rem' }}>
        <h3>Append-Only Audit Trail ({auditEntries.length})</h3>
        {auditEntries.length === 0 ? (
          <p className="awc-muted">No audit history entries loaded yet.</p>
        ) : (
          <ul>
            {auditEntries.slice(0, 15).map((entry) => (
              <li key={entry.id}>
                <strong>{entry.recordId}</strong> rev {entry.revision}: {entry.action} (
                {entry.previousStatus} → {entry.nextStatus}) by {entry.reviewer} at {entry.at} —{' '}
                {entry.reason}
                {Array.isArray(entry.changes) && entry.changes.length > 0 && (
                  <span>
                    {' '}
                    [Changed: {entry.changes.map((c) => c.field).join(', ')}]
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
