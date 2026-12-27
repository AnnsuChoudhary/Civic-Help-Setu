import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CORRECTION_RESOLUTION_LABELS,
  CORRECTION_RESOLUTIONS,
  REVIEW_ACTIONS,
  REVIEW_ACTION_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/pdsEposCase';
import {
  fetchPdsEposAuditTrail,
  fetchPdsEposReviewQueue,
  submitPdsEposCorrectionDecision,
  submitPdsEposReviewDecision,
} from '../../services/pdsEposCaseClient';
import { useOptionalAuth } from '../../context/AuthContext';

export default function PdsEposSourceReviewQueue({ onCatalogUpdated }) {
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
  const [correctedUrl, setCorrectedUrl] = useState('');
  const [correctedNote, setCorrectedNote] = useState('');
  const [linkedReceipt, setLinkedReceipt] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [resolvingCode, setResolvingCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
        fetchPdsEposReviewQueue(token),
        fetchPdsEposAuditTrail(token),
      ]);
      const nextRecords = queueRes?.records || [];
      setRecords(nextRecords);
      setCorrections(queueRes?.pendingCorrections || []);
      setAuditEntries(auditRes?.entries || []);
      if (nextRecords.length > 0 && !selectedId) {
        setSelectedId(nextRecords[0].id);
      }
      setStatusMsg(`Loaded ${nextRecords.length} reviewable source record(s).`);
    } catch (err) {
      setError(err?.message || 'Unable to load maintainer review queue.');
    } finally {
      setLoading(false);
    }
  }, [getSessionToken, selectedId]);

  useEffect(() => {
    if (!isUiAdmin || !getSessionToken) return undefined;
    let active = true;
    async function initLoad() {
      try {
        const token = await getSessionToken();
        if (!active) return;
        if (!token) {
          setError('A verified session token is required. Maintainer permissions are enforced server-side.');
          return;
        }
        const [queueRes, auditRes] = await Promise.all([
          fetchPdsEposReviewQueue(token),
          fetchPdsEposAuditTrail(token),
        ]);
        if (!active) return;
        const nextRecords = queueRes?.records || [];
        setRecords(nextRecords);
        setCorrections(queueRes?.pendingCorrections || []);
        setAuditEntries(auditRes?.entries || []);
        setSelectedId((prev) => prev || nextRecords[0]?.id || '');
        setStatusMsg(`Loaded ${nextRecords.length} reviewable source record(s).`);
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load maintainer review queue.');
      }
    }
    initLoad();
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
      if (correctedNote.trim()) correctedFields.maintainerNote = correctedNote.trim();

      await submitPdsEposReviewDecision(token, {
        recordId: selectedRecord.id,
        action,
        reason,
        expectedRevision: selectedRecord.reviewMeta?.revision ?? 0,
        correctionReceiptCode: linkedReceipt || undefined,
        correctedFields: Object.keys(correctedFields).length > 0 ? correctedFields : undefined,
      });
      setReason('');
      setCorrectedUrl('');
      setCorrectedNote('');
      setLinkedReceipt('');
      setStatusMsg(`Review decision "${action}" recorded for ${selectedRecord.id}.`);
      await loadQueue();
      if (typeof onCatalogUpdated === 'function') onCatalogUpdated();
    } catch (err) {
      setError(err?.message || 'Review decision rejected by server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorrectionDecision = async (corr, resolution) => {
    setResolvingCode(corr.receiptCode);
    setError('');
    setStatusMsg('');
    try {
      const token = getSessionToken ? await getSessionToken() : null;
      if (!token) throw new Error('Verified maintainer token required.');
      const resReason = (resolutionNotes[corr.receiptCode] || '').trim() || `Maintainer marked ${resolution}.`;
      await submitPdsEposCorrectionDecision(token, {
        receiptCode: corr.receiptCode,
        resolution,
        reason: resReason,
      });
      setStatusMsg(`Submission ${corr.receiptCode} marked as ${resolution}.`);
      await loadQueue();
    } catch (err) {
      setError(err?.message || 'Unable to record correction decision.');
    } finally {
      setResolvingCode('');
    }
  };

  if (!isUiAdmin) {
    return (
      <section className="pds-epos-card" aria-labelledby="pds-review-denied-heading">
        <div className="pds-epos-banner pds-epos-banner--warn" role="status">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <h2 id="pds-review-denied-heading">Maintainer Review Restricted</h2>
            <p className="pds-epos-muted">
              Only authenticated accounts carrying the server-verified <code>admin</code> role in
              Clerk metadata can approve, correct, retire, or reopen official source records. Roles
              are never inferred from email address or display name, and permissions are enforced
              server-side on <code>/api/pds-epos-case-builder/reviews</code> and <code>/review</code>.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="pds-epos-card" aria-labelledby="pds-review-heading">
      <div className="pds-epos-actions" style={{ justifyContent: 'space-between' }}>
        <h2 id="pds-review-heading" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
          <ShieldCheck size={18} aria-hidden="true" />
          Maintainer Source Review Queue
        </h2>
        <button type="button" className="pds-epos-btn" onClick={loadQueue} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" />
          {loading ? 'Refreshing...' : 'Refresh queue'}
        </button>
      </div>

      {statusMsg && (
        <div className="pds-epos-banner pds-epos-banner--ok" role="status" aria-live="polite">
          <span>{statusMsg}</span>
        </div>
      )}
      {error && (
        <div className="pds-epos-banner pds-epos-banner--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="pds-epos-grid pds-epos-grid--2">
        <div className="pds-epos-field">
          <label htmlFor="pds-review-record">Source record</label>
          <select
            id="pds-review-record"
            className="pds-epos-select"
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

        <div className="pds-epos-field">
          <label htmlFor="pds-review-action">Review action</label>
          <select
            id="pds-review-action"
            className="pds-epos-select"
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

        <div className="pds-epos-field">
          <label htmlFor="pds-review-receipt">Linked pending correction receipt (optional)</label>
          <input
            id="pds-review-receipt"
            type="text"
            className="pds-epos-input"
            value={linkedReceipt}
            onChange={(e) => setLinkedReceipt(e.target.value)}
            placeholder="e.g., PDS-COR-1A2B-3C4D"
          />
        </div>

        <div className="pds-epos-field">
          <label htmlFor="pds-review-reason">Mandatory audit reason (no personal data)</label>
          <input
            id="pds-review-reason"
            type="text"
            required
            minLength={5}
            maxLength={400}
            className="pds-epos-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain source check or change reason..."
          />
        </div>

        <div className="pds-epos-field">
          <label htmlFor="pds-review-url">Updated official HTTPS URL (optional, for corrections)</label>
          <input
            id="pds-review-url"
            type="url"
            className="pds-epos-input"
            value={correctedUrl}
            onChange={(e) => setCorrectedUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="pds-epos-field">
          <label htmlFor="pds-review-note">Updated maintainer note (optional)</label>
          <input
            id="pds-review-note"
            type="text"
            maxLength={400}
            className="pds-epos-input"
            value={correctedNote}
            onChange={(e) => setCorrectedNote(e.target.value)}
            placeholder="Updated verification note..."
          />
        </div>

        <div className="pds-epos-actions">
          <button
            type="submit"
            className="pds-epos-btn pds-epos-btn--primary"
            disabled={submitting || !selectedRecord || reason.trim().length < 5}
          >
            {submitting ? 'Recording...' : 'Record review decision'}
          </button>
        </div>
      </form>

      <div>
        <h3>Pending corrections &amp; classification appeals ({corrections.length})</h3>
        {corrections.length === 0 ? (
          <p className="pds-epos-muted">No pending correction requests or appeals in your jurisdiction scope.</p>
        ) : (
          <ul className="pds-epos-grid" style={{ listStyle: 'none', padding: 0 }}>
            {corrections.map((c) => (
              <li key={c.receiptCode} className="pds-epos-evidence-item">
                <div>
                  <strong>{c.receiptCode}</strong> · {c.submissionKind || 'source_correction'} · {c.recordId} · {c.reason}
                  {c.appealTarget && <p className="pds-epos-muted">Appeal target: {c.appealTarget}</p>}
                  <p className="pds-epos-muted">{c.note}</p>
                  <div className="pds-epos-field" style={{ marginTop: '0.4rem' }}>
                    <label htmlFor={`pds-res-${c.receiptCode}`}>Resolution note (min 5 chars)</label>
                    <input
                      id={`pds-res-${c.receiptCode}`}
                      type="text"
                      className="pds-epos-input"
                      value={resolutionNotes[c.receiptCode] || ''}
                      onChange={(e) =>
                        setResolutionNotes((prev) => ({ ...prev, [c.receiptCode]: e.target.value }))
                      }
                      placeholder="Explain decision..."
                    />
                  </div>
                </div>
                <div className="pds-epos-actions">
                  {CORRECTION_RESOLUTIONS.map((resKey) => (
                    <button
                      key={resKey}
                      type="button"
                      className="pds-epos-btn"
                      disabled={resolvingCode === c.receiptCode}
                      onClick={() => handleCorrectionDecision(c, resKey)}
                    >
                      {CORRECTION_RESOLUTION_LABELS[resKey]}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3>Recent audit entries ({auditEntries.length})</h3>
        {auditEntries.length === 0 ? (
          <p className="pds-epos-muted">No audit history entries loaded yet.</p>
        ) : (
          <ul>
            {auditEntries.slice(0, 12).map((entry) => (
              <li key={entry.id}>
                <strong>{entry.recordId}</strong> rev {entry.revision}: {entry.action} ({entry.previousStatus} → {entry.nextStatus}) by {entry.reviewer} on {entry.at} — {entry.reason}
                {Array.isArray(entry.changes) && entry.changes.length > 0 && (
                  <span>
                    {' '}
                    [Changes: {entry.changes.map((ch) => `${ch.field}: ${ch.before ?? 'null'} -> ${ch.after ?? 'null'}`).join('; ')}]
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
