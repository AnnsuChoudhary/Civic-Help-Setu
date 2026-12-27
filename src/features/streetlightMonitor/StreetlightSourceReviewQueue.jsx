import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  CORRECTION_REASON_LABELS,
  MODERATION_STATE_LABELS,
  REVIEW_ACTIONS,
} from '../../constants/streetlightMonitor';
import {
  fetchStreetlightAuditTrail,
  fetchStreetlightReviewQueue,
  submitStreetlightCorrectionResolution,
  submitStreetlightReviewDecision,
} from '../../services/streetlightMonitorClient';

export default function StreetlightSourceReviewQueue({ onCatalogUpdated }) {
  const auth = useOptionalAuth();
  const user = auth?.user || null;
  const getSessionToken = auth?.getSessionToken || null;
  const isUiAdmin = user?.role === 'admin';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [records, setRecords] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);

  const [selectedId, setSelectedId] = useState('');
  const [action, setAction] = useState(REVIEW_ACTIONS[0]);
  const [reason, setReason] = useState('');
  const [correctedUrl, setCorrectedUrl] = useState('');
  const [correctedRequirement, setCorrectedRequirement] = useState('');
  const [linkedReceipt, setLinkedReceipt] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedReceipt, setSelectedReceipt] = useState('');
  const [resolution, setResolution] = useState('resolved');
  const [resolutionReason, setResolutionReason] = useState('');
  const [resolving, setResolving] = useState(false);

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
        fetchStreetlightReviewQueue(token),
        fetchStreetlightAuditTrail(token),
      ]);
      const nextRecords = queueRes?.records || [];
      const nextCorrections = queueRes?.pendingCorrections || [];
      setRecords(nextRecords);
      setPendingCorrections(nextCorrections);
      setAuditEntries(auditRes?.entries || []);
      setSelectedId((prev) => prev || nextRecords[0]?.id || '');
      setSelectedReceipt((prev) => prev || nextCorrections[0]?.receiptCode || '');
      setStatusMessage(
        `Loaded ${nextRecords.length} source record(s), ${nextCorrections.length} pending correction/appeal item(s), and ${(auditRes?.entries || []).length} audit log entry/entries.`,
      );
    } catch (err) {
      setError(err?.message || 'Unable to load maintainer review queue.');
    } finally {
      setLoading(false);
    }
  }, [getSessionToken]);

  useEffect(() => {
    if (!isUiAdmin || !getSessionToken) return undefined;
    let active = true;
    (async () => {
      try {
        const token = await getSessionToken();
        if (!active || !token) return;
        const [queueRes, auditRes] = await Promise.all([
          fetchStreetlightReviewQueue(token),
          fetchStreetlightAuditTrail(token),
        ]);
        if (!active) return;
        const nextRecords = queueRes?.records || [];
        const nextCorrections = queueRes?.pendingCorrections || [];
        setRecords(nextRecords);
        setPendingCorrections(nextCorrections);
        setAuditEntries(auditRes?.entries || []);
        setSelectedId((prev) => prev || nextRecords[0]?.id || '');
        setSelectedReceipt((prev) => prev || nextCorrections[0]?.receiptCode || '');
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load maintainer review queue.');
      }
    })();
    return () => {
      active = false;
    };
  }, [isUiAdmin, getSessionToken]);

  if (!isUiAdmin) {
    return (
      <section className="slm-panel" aria-labelledby="slm-maintainer-restricted">
        <h2 id="slm-maintainer-restricted">Maintainer Review &amp; Audit Queue</h2>
        <p className="slm-muted">
          Maintainer-only operations (approving, correcting, retiring sources, and resolving appeals)
          require an authenticated maintainer account verified server-side. Citizen users can submit
          correction or classification appeals from any source card or timeline status.
        </p>
      </section>
    );
  }

  const selectedRecord = records.find((r) => r.id === selectedId) || null;

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!selectedRecord) return;
    setSubmitting(true);
    setError('');
    setStatusMessage('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer session token required.');
      const correctedFields = {};
      if (correctedUrl.trim()) correctedFields.url = correctedUrl.trim();
      if (correctedRequirement.trim()) {
        correctedFields.officialRequirement = correctedRequirement.trim();
      }
      await submitStreetlightReviewDecision(token, {
        recordId: selectedRecord.id,
        action,
        reason,
        expectedRevision: selectedRecord.reviewMeta?.revision ?? 0,
        correctionReceiptCode: linkedReceipt || undefined,
        ...(Object.keys(correctedFields).length > 0 ? { correctedFields } : {}),
      });
      setReason('');
      setCorrectedUrl('');
      setCorrectedRequirement('');
      setLinkedReceipt('');
      setStatusMessage(`Maintainer decision "${action}" recorded for ${selectedRecord.id}.`);
      await loadQueue();
      if (onCatalogUpdated) onCatalogUpdated();
    } catch (err) {
      setError(err?.message || 'Unable to record maintainer review decision.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResolveCorrection(e) {
    e.preventDefault();
    if (!selectedReceipt) return;
    setResolving(true);
    setError('');
    setStatusMessage('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer session token required.');
      await submitStreetlightCorrectionResolution(token, {
        receiptCode: selectedReceipt,
        resolution,
        reason: resolutionReason,
      });
      setResolutionReason('');
      setStatusMessage(`Appeal / correction ${selectedReceipt} marked "${resolution}".`);
      await loadQueue();
      if (onCatalogUpdated) onCatalogUpdated();
    } catch (err) {
      setError(err?.message || 'Unable to resolve correction request.');
    } finally {
      setResolving(false);
    }
  }

  return (
    <section className="slm-panel" aria-labelledby="slm-maintainer-heading">
      <div className="slm-row-between">
        <h2 id="slm-maintainer-heading" className="slm-heading-icon">
          <ShieldCheck size={20} aria-hidden="true" />
          Maintainer Source Review &amp; Audit Log
        </h2>
        <button type="button" className="slm-btn slm-btn-secondary" onClick={loadQueue} disabled={loading}>
          <RefreshCw size={16} aria-hidden="true" />
          {loading ? 'Refreshing…' : 'Refresh review queue'}
        </button>
      </div>

      <p className="slm-muted">
        All decisions enforce verified Clerk admin credentials and jurisdiction scope on the server,
        with optimistic revision locking and an append-only who/what/when/reason audit trail.
      </p>

      {error && (
        <div role="alert" className="slm-alert slm-alert-error">
          {error}
        </div>
      )}
      {statusMessage && (
        <div role="status" aria-live="polite" className="slm-alert slm-alert-info">
          {statusMessage}
        </div>
      )}

      <div className="slm-grid-two">
        <form onSubmit={handleReviewSubmit} className="slm-subpanel">
          <h3>Review / Correct / Retire Source Record</h3>
          <label className="slm-field">
            <span>Source record</span>
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {records.map((rec) => (
                <option key={rec.id} value={rec.id}>
                  {rec.id} · {rec.reviewMeta?.state || 'approved'} (rev {rec.reviewMeta?.revision ?? 0})
                </option>
              ))}
            </select>
          </label>
          {selectedRecord && (
            <p className="slm-muted">
              Current state: <strong>{MODERATION_STATE_LABELS[selectedRecord.reviewMeta?.state] || selectedRecord.reviewMeta?.state}</strong> ·
              Freshness: <strong>{selectedRecord.freshness?.label}</strong>
            </p>
          )}
          <label className="slm-field">
            <span>Maintainer action</span>
            <select value={action} onChange={(e) => setAction(e.target.value)}>
              {REVIEW_ACTIONS.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </label>
          <label className="slm-field">
            <span>Reason for audit log (required)</span>
            <input
              type="text"
              required
              maxLength={240}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain source check, amendment, or retirement…"
            />
          </label>
          <label className="slm-field">
            <span>Corrected official HTTPS URL (optional)</span>
            <input
              type="url"
              value={correctedUrl}
              onChange={(e) => setCorrectedUrl(e.target.value)}
              placeholder="https://..."
            />
          </label>
          <label className="slm-field">
            <span>Corrected official summary text (optional)</span>
            <textarea
              rows={2}
              maxLength={1200}
              value={correctedRequirement}
              onChange={(e) => setCorrectedRequirement(e.target.value)}
              placeholder="Update only from verified primary government wording…"
            />
          </label>
          <label className="slm-field">
            <span>Link pending receipt code (optional)</span>
            <input
              type="text"
              value={linkedReceipt}
              onChange={(e) => setLinkedReceipt(e.target.value)}
              placeholder="STL-COR-XXXX-XXXX"
            />
          </label>
          <button type="submit" className="slm-btn" disabled={submitting || !selectedRecord}>
            {submitting ? 'Recording…' : 'Record maintainer decision'}
          </button>
        </form>

        <form onSubmit={handleResolveCorrection} className="slm-subpanel">
          <h3>Resolve Pending Correction / Appeal ({pendingCorrections.length})</h3>
          {pendingCorrections.length === 0 ? (
            <p className="slm-muted">No pending public corrections or classification appeals.</p>
          ) : (
            <>
              <label className="slm-field">
                <span>Pending correction / appeal</span>
                <select value={selectedReceipt} onChange={(e) => setSelectedReceipt(e.target.value)}>
                  {pendingCorrections.map((item) => (
                    <option key={item.receiptCode} value={item.receiptCode}>
                      {item.receiptCode} · {item.recordId} · {CORRECTION_REASON_LABELS[item.reason] || item.reason}
                    </option>
                  ))}
                </select>
              </label>
              <label className="slm-field">
                <span>Decision</span>
                <select value={resolution} onChange={(e) => setResolution(e.target.value)}>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                  <option value="escalated">Escalated</option>
                </select>
              </label>
              <label className="slm-field">
                <span>Resolution note for audit trail</span>
                <input
                  type="text"
                  required
                  maxLength={240}
                  value={resolutionReason}
                  onChange={(e) => setResolutionReason(e.target.value)}
                  placeholder="Verification outcome…"
                />
              </label>
              <button type="submit" className="slm-btn" disabled={resolving}>
                {resolving ? 'Saving…' : 'Save appeal resolution'}
              </button>
            </>
          )}
        </form>
      </div>

      <div className="slm-subpanel" style={{ marginTop: '1rem' }}>
        <h3>Recent Audit History (Who, What Changed, When, Reason)</h3>
        {auditEntries.length === 0 ? (
          <p className="slm-muted">No audit events recorded yet in this session.</p>
        ) : (
          <ul className="slm-audit-list">
            {auditEntries.slice(0, 15).map((entry) => (
              <li key={entry.id || `${entry.recordId}-${entry.createdAt}`}>
                <strong>{entry.action}</strong> on <code>{entry.recordId}</code> by{' '}
                <span>{entry.actorId}</span> at <time>{entry.createdAt}</time>
                <div>Reason: {entry.reason}</div>
                {Array.isArray(entry.whatChanged) && entry.whatChanged.length > 0 && (
                  <div className="slm-muted">
                    Changed:{' '}
                    {entry.whatChanged
                      .map((c) => `${c.field}: ${JSON.stringify(c.before)} -> ${JSON.stringify(c.after)}`)
                      .join('; ')}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
