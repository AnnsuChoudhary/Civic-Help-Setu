import { useState } from 'react';
import { ShieldAlert, CheckCircle2, Lock } from 'lucide-react';
import {
  JURISDICTION_LEVELS,
  RECORD_CATEGORIES,
  VERIFICATION_STATUSES,
} from '../../data/abcCoverageMapData.js';
import {
  validateAbcRecord,
  detectDuplicates,
} from '../../services/abcCoverageMapService.js';
import { can } from '../../services/accessControl.js';

const EMPTY_DRAFT_RECORD = {
  title: '',
  issuingAuthority: '',
  jurisdictionLevel: 'municipal',
  jurisdictionName: '',
  category: 'facility',
  sourceUrl: '',
  publicationDate: '',
  effectiveDate: '',
  lastVerifiedAt: '',
  verificationStatus: 'unverified',
  contentType: 'official_source',
  summary: '',
  plainLanguageNextStep: '',
  reviewerNotes: '',
};

export default function AbcReviewGovernancePanel({
  records,
  engine,
  onRecordsChange,
  onAnnounce,
}) {
  const canReview = can('abcCoverageMap.review');
  const canAudit = can('abcCoverageMap.audit');

  const [candidate, setCandidate] = useState(EMPTY_DRAFT_RECORD);
  const [validationState, setValidationState] = useState(null);
  const [reviewTargetId, setReviewTargetId] = useState(records[0]?.id || '');
  const [reviewStatus, setReviewStatus] = useState('stale');
  const [reviewReason, setReviewReason] = useState('');
  const [reviewMessage, setReviewMessage] = useState(null);

  const liveDuplicates = candidate.title.trim().length >= 5
    ? detectDuplicates(candidate, records)
    : [];

  const auditEntries = canAudit ? engine.getAuditLog() : [];
  const chainStatus = canAudit ? engine.verifyChain() : null;

  const handleValidate = () => {
    const result = validateAbcRecord(candidate, records);
    setValidationState(result);
    if (onAnnounce) {
      onAnnounce(result.valid ? 'Validation passed with no blocking errors.' : `Validation found ${result.errors.length} error(s).`);
    }
  };

  const handleAddRecord = (event) => {
    event.preventDefault();
    if (!canReview) {
      setReviewMessage({ type: 'error', text: 'Admin review permission is required to add public records.' });
      return;
    }
    const result = engine.addRecord(candidate, 'Added via ABC Transparency Review Panel');
    if (!result.ok) {
      setValidationState({ valid: false, errors: result.errors, warnings: result.warnings || [], duplicates: result.duplicates || [] });
      setReviewMessage({ type: 'error', text: result.errors[0] || 'Could not add record.' });
      return;
    }
    setCandidate(EMPTY_DRAFT_RECORD);
    setValidationState(null);
    setReviewMessage({ type: 'success', text: `Added record ${result.record.id} and appended audit entry.` });
    if (onRecordsChange) onRecordsChange(engine.listRecords());
    if (onAnnounce) onAnnounce('Public record added to local review state.');
  };

  const handleFlagReview = (event) => {
    event.preventDefault();
    if (!canReview) {
      setReviewMessage({ type: 'error', text: 'Admin review permission is required to update record status.' });
      return;
    }
    const result = engine.reviewRecord({
      recordId: reviewTargetId,
      nextStatus: reviewStatus,
      reason: reviewReason,
    });
    if (!result.ok) {
      setReviewMessage({ type: 'error', text: result.errors.join(' ') });
      return;
    }
    setReviewReason('');
    setReviewMessage({ type: 'success', text: `Updated ${result.record.id} to ${reviewStatus} (audit seq #${result.audit.seq}).` });
    if (onRecordsChange) onRecordsChange(engine.listRecords());
    if (onAnnounce) onAnnounce(`Record status updated to ${reviewStatus}.`);
  };

  return (
    <div className="chs-abc-stack">
      <section className="chs-abc-card" aria-labelledby="abc-review-heading">
        <div className="chs-abc-map-header">
          <div>
            <h2 id="abc-review-heading">Public Record Review &amp; Change Governance</h2>
            <p className="chs-abc-muted">
              Validates source URLs, checks duplicate entries, blocks sensitive personal data or GPS coordinates, and records a hash-chained change log. Production shared registries require server-side authorization.
            </p>
          </div>
          <span className={`chs-abc-badge ${canReview ? 'chs-abc-badge-verified' : 'chs-abc-badge-unavailable'}`}>
            {canReview ? (
              <>
                <CheckCircle2 size={14} aria-hidden="true" /> Admin reviewer active
              </>
            ) : (
              <>
                <Lock size={14} aria-hidden="true" /> Read-only citizen view
              </>
            )}
          </span>
        </div>

        {reviewMessage ? (
          <div
            role={reviewMessage.type === 'error' ? 'alert' : 'status'}
            className={`chs-abc-banner ${reviewMessage.type === 'error' ? 'chs-abc-banner-error' : 'chs-abc-banner-success'}`}
          >
            {reviewMessage.text}
          </div>
        ) : null}

        <form onSubmit={handleAddRecord} className="chs-abc-form-grid">
          <label className="chs-abc-field">
            <span>Record title</span>
            <input
              type="text"
              value={candidate.title}
              onChange={(e) => setCandidate((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Municipal Zone B ABC Notice"
            />
          </label>
          <label className="chs-abc-field">
            <span>Issuing authority</span>
            <input
              type="text"
              value={candidate.issuingAuthority}
              onChange={(e) => setCandidate((prev) => ({ ...prev, issuingAuthority: e.target.value }))}
              placeholder="Official department or ULB"
            />
          </label>
          <label className="chs-abc-field">
            <span>Jurisdiction level</span>
            <select
              value={candidate.jurisdictionLevel}
              onChange={(e) => setCandidate((prev) => ({ ...prev, jurisdictionLevel: e.target.value }))}
            >
              {JURISDICTION_LEVELS.map((j) => (
                <option key={j.id} value={j.id}>{j.label}</option>
              ))}
            </select>
          </label>
          <label className="chs-abc-field">
            <span>Jurisdiction name</span>
            <input
              type="text"
              value={candidate.jurisdictionName}
              onChange={(e) => setCandidate((prev) => ({ ...prev, jurisdictionName: e.target.value }))}
              placeholder="State / District / Municipality"
            />
          </label>
          <label className="chs-abc-field">
            <span>Category</span>
            <select
              value={candidate.category}
              onChange={(e) => setCandidate((prev) => ({ ...prev, category: e.target.value }))}
            >
              {RECORD_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          <label className="chs-abc-field">
            <span>Official source URL (https://)</span>
            <input
              type="url"
              value={candidate.sourceUrl}
              onChange={(e) => setCandidate((prev) => ({ ...prev, sourceUrl: e.target.value }))}
              placeholder="https://example.gov.in/"
            />
          </label>
          <label className="chs-abc-field">
            <span>Publication date</span>
            <input
              type="date"
              value={candidate.publicationDate}
              onChange={(e) => setCandidate((prev) => ({ ...prev, publicationDate: e.target.value }))}
            />
          </label>
          <label className="chs-abc-field">
            <span>Last-verified date</span>
            <input
              type="date"
              value={candidate.lastVerifiedAt}
              onChange={(e) => setCandidate((prev) => ({ ...prev, lastVerifiedAt: e.target.value }))}
            />
          </label>
          <label className="chs-abc-field chs-abc-span-2">
            <span>Summary (no personal IDs, phones, emails, or GPS coordinates)</span>
            <textarea
              rows={2}
              value={candidate.summary}
              onChange={(e) => setCandidate((prev) => ({ ...prev, summary: e.target.value }))}
              placeholder="Plain-language summary of published programme scope"
            />
          </label>

          <div className="chs-abc-actions chs-abc-span-2">
            <button type="button" className="chs-abc-btn chs-abc-btn-secondary" onClick={handleValidate}>
              Validate &amp; check duplicates
            </button>
            <button type="submit" className="chs-abc-btn chs-abc-btn-primary" disabled={!canReview}>
              Add verified / draft record (Admin)
            </button>
          </div>
        </form>

        {liveDuplicates.length > 0 ? (
          <div className="chs-abc-banner chs-abc-banner-warn" role="status">
            <ShieldAlert size={15} aria-hidden="true" /> Potential duplicate match: {liveDuplicates.map((d) => `${d.title} (${d.reason})`).join('; ')}
          </div>
        ) : null}

        {validationState ? (
          <div className="chs-abc-validation-box" role="status">
            <strong>{validationState.valid ? 'Validation passed' : 'Validation issues found'}</strong>
            {validationState.errors.length > 0 ? (
              <ul>
                {validationState.errors.map((err, i) => <li key={`err-${i}`}>{err}</li>)}
              </ul>
            ) : null}
            {validationState.warnings.length > 0 ? (
              <ul className="chs-abc-muted">
                {validationState.warnings.map((w, i) => <li key={`warn-${i}`}>Warning: {w}</li>)}
              </ul>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="chs-abc-card" aria-labelledby="abc-status-review-heading">
        <h2 id="abc-status-review-heading">Flag or Amend Existing Record</h2>
        <form onSubmit={handleFlagReview} className="chs-abc-form-grid">
          <label className="chs-abc-field">
            <span>Target record</span>
            <select value={reviewTargetId} onChange={(e) => setReviewTargetId(e.target.value)}>
              {records.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          </label>
          <label className="chs-abc-field">
            <span>New status</span>
            <select value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)}>
              {VERIFICATION_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="chs-abc-field chs-abc-span-2">
            <span>Reviewer reason (min 5 chars; preserved in amendment history)</span>
            <input
              type="text"
              value={reviewReason}
              onChange={(e) => setReviewReason(e.target.value)}
              placeholder="e.g., Official link updated or expired past 90-day cycle"
            />
          </label>
          <div className="chs-abc-actions chs-abc-span-2">
            <button type="submit" className="chs-abc-btn chs-abc-btn-primary" disabled={!canReview}>
              Record review decision (Admin)
            </button>
          </div>
        </form>
      </section>

      <section className="chs-abc-card" aria-labelledby="abc-audit-heading">
        <div className="chs-abc-map-header">
          <h2 id="abc-audit-heading">Auditable change history</h2>
          <span className={`chs-abc-badge ${canAudit ? 'chs-abc-badge-verified' : 'chs-abc-badge-unavailable'}`}>
            {canAudit ? 'Authorized' : 'Restricted to admin audit role'}
          </span>
        </div>
        {!canAudit ? (
          <p className="chs-abc-muted">
            Audit chain inspection requires the <code>abcCoverageMap.audit</code> admin permission.
          </p>
        ) : (
          <>
            <p className="chs-abc-muted">
              Chain integrity: <strong>{chainStatus?.valid ? 'Verified' : 'Broken'}</strong> ({auditEntries.length} entry/entries).
            </p>
            {auditEntries.length === 0 ? (
              <p className="chs-abc-muted">No changes recorded in this session yet.</p>
            ) : (
              <ul className="chs-abc-audit-list">
                {auditEntries.map((entry) => (
                  <li key={entry.hash}>
                    <strong>#{entry.seq} {entry.action}</strong> · {entry.recordId} · {entry.previousStatus || 'new'} → {entry.nextStatus} · {entry.reason} <code>{entry.hash}</code>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
