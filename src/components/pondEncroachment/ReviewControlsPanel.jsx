import { useState } from 'react';
import { ShieldCheck, FilePlus2 } from 'lucide-react';
import {
  DEFAULT_POND_REFERENCE_DATE,
  JURISDICTION_TIERS,
  RECORD_TYPES,
  detectDuplicateRecords,
  validatePublicRecord,
} from '../../services/communityPondEncroachmentService.js';
import { can } from '../../services/accessControl.js';

export default function ReviewControlsPanel({
  records,
  auditEntries,
  onSubmitDraft,
  onAdminReview,
}) {
  const [title, setTitle] = useState('');
  const [issuingAuthority, setIssuingAuthority] = useState('');
  const [jurisdictionTier, setJurisdictionTier] = useState('municipal');
  const [jurisdictionLabel, setJurisdictionLabel] = useState('');
  const [recordType, setRecordType] = useState('notice');
  const [referenceCode, setReferenceCode] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [lastVerifiedAt, setLastVerifiedAt] = useState('');
  const [summary, setSummary] = useState('');
  const [errors, setErrors] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [message, setMessage] = useState('');
  const [reviewNotes, setReviewNotes] = useState({});

  const isAdminReviewer = can('pondEncroachment.review');
  const canViewAudit = can('pondEncroachment.audit');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrors([]);
    setWarnings([]);
    setDuplicates([]);
    setMessage('');

    const payload = {
      title,
      issuingAuthority,
      jurisdictionTier,
      jurisdictionLabel,
      recordType,
      referenceCode,
      sourceUrl,
      effectiveDate,
      lastVerifiedAt,
      summary,
    };

    const validation = validatePublicRecord(payload, DEFAULT_POND_REFERENCE_DATE);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    const dupCheck = detectDuplicateRecords(records, validation.sanitized);
    if (dupCheck.hasDuplicates) {
      setDuplicates(dupCheck.duplicates);
      setErrors(['Possible duplicate record detected — review existing entries below.']);
      return;
    }
    setWarnings(validation.warnings);

    const res = onSubmitDraft(payload);
    if (res?.ok) {
      setTitle('');
      setIssuingAuthority('');
      setJurisdictionLabel('');
      setReferenceCode('');
      setSourceUrl('');
      setEffectiveDate('');
      setLastVerifiedAt('');
      setSummary('');
      setMessage('Record draft queued as pending review. It is not verified until reviewed.');
    } else if (res?.reason === 'FORBIDDEN') {
      setErrors(['Sign in with an authorised account to submit public record drafts for review.']);
    } else if (res?.errors?.length) {
      setErrors(res.errors);
    }
  };

  return (
    <section aria-labelledby="pond-review-heading" className="chs-pond-section">
      <div className="chs-pond-section-head">
        <h2 id="pond-review-heading">Record Review Controls &amp; Amendment History</h2>
        <p>
          New public record submissions are validated for provenance, PII safety, and duplicates. Only authorised reviewers can approve or alter verification status, and every change is appended to the version history and audit log.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="chs-pond-card chs-pond-form" noValidate>
        <h3>
          <FilePlus2 size={16} aria-hidden="true" /> Propose a Public Record Reference (Draft)
        </h3>

        {errors.length > 0 && (
          <div className="chs-pond-banner chs-pond-banner-danger" role="alert">
            <ul>
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {duplicates.length > 0 && (
          <div className="chs-pond-banner chs-pond-banner-warning" role="status">
            <strong>Duplicate match hints:</strong>
            <ul>
              {duplicates.map((d) => (
                <li key={d.recordId}>
                  {d.title} ({d.reason}, similarity score {d.score})
                </li>
              ))}
            </ul>
          </div>
        )}

        {warnings.length > 0 && (
          <div className="chs-pond-banner chs-pond-banner-warning" role="status">
            {warnings.join(' ')}
          </div>
        )}

        {message && (
          <div className="chs-pond-banner chs-pond-banner-success" role="status" aria-live="polite">
            {message}
          </div>
        )}

        <div className="chs-pond-form-grid">
          <div>
            <label htmlFor="rec-title">Record title</label>
            <input id="rec-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="rec-authority">Issuing authority</label>
            <input id="rec-authority" type="text" value={issuingAuthority} onChange={(e) => setIssuingAuthority(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="rec-tier">Jurisdiction tier</label>
            <select id="rec-tier" value={jurisdictionTier} onChange={(e) => setJurisdictionTier(e.target.value)}>
              {JURISDICTION_TIERS.map((tier) => (
                <option key={tier.id} value={tier.id}>
                  {tier.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rec-label">Specific boundary label</label>
            <input id="rec-label" type="text" value={jurisdictionLabel} onChange={(e) => setJurisdictionLabel(e.target.value)} placeholder="e.g., Ward 14 or District Name" required />
          </div>
          <div>
            <label htmlFor="rec-type">Record type</label>
            <select id="rec-type" value={recordType} onChange={(e) => setRecordType(e.target.value)}>
              {RECORD_TYPES.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rec-code">Public reference code (optional)</label>
            <input id="rec-code" type="text" value={referenceCode} onChange={(e) => setReferenceCode(e.target.value)} placeholder="e.g., MUN-NOTICE-2026-01" />
          </div>
          <div>
            <label htmlFor="rec-url">Official source URL (https://)</label>
            <input id="rec-url" type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://example.gov.in/" required />
          </div>
          <div>
            <label htmlFor="rec-eff">Published / effective date</label>
            <input id="rec-eff" type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="rec-ver">Last verified date (optional)</label>
            <input id="rec-ver" type="date" value={lastVerifiedAt} max={DEFAULT_POND_REFERENCE_DATE} onChange={(e) => setLastVerifiedAt(e.target.value)} />
          </div>
        </div>

        <div className="chs-pond-field">
          <label htmlFor="rec-summary">Plain-language summary (no PII or legal verdicts)</label>
          <textarea id="rec-summary" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </div>

        <button type="submit" className="chs-pond-btn chs-pond-btn-primary">
          Validate &amp; submit draft
        </button>
      </form>

      <div className="chs-pond-card">
        <h3>
          <ShieldCheck size={16} aria-hidden="true" /> Reviewer Queue &amp; Permissions
        </h3>
        {!isAdminReviewer ? (
          <p className="chs-pond-hint">
            Reviewer actions (approve, mark stale/conflicting/superseded, inspect audit log) are restricted to authorised <code>admin</code> reviewers via role-based access control.
          </p>
        ) : (
          <div className="chs-pond-review-list">
            {records
              .filter((r) => r.reviewStatus !== 'approved' || r.flaggedForReview)
              .map((rec) => (
                <div key={rec.recordId} className="chs-pond-review-item">
                  <p>
                    <strong>{rec.title}</strong> ({rec.jurisdictionTier} • {rec.verificationStatus})
                  </p>
                  <input
                    type="text"
                    aria-label={`Reviewer note for ${rec.title}`}
                    value={reviewNotes[rec.recordId] || ''}
                    onChange={(e) =>
                      setReviewNotes((prev) => ({ ...prev, [rec.recordId]: e.target.value }))
                    }
                    placeholder="Reviewer note (min 8 chars)..."
                  />
                  <div className="chs-pond-card-actions">
                    <button
                      type="button"
                      className="chs-pond-btn chs-pond-btn-primary chs-pond-btn-sm"
                      onClick={() =>
                        onAdminReview(rec.recordId, {
                          action: 'approve',
                          reviewerNote: reviewNotes[rec.recordId] || '',
                        })
                      }
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="chs-pond-btn chs-pond-btn-secondary chs-pond-btn-sm"
                      onClick={() =>
                        onAdminReview(rec.recordId, {
                          action: 'mark_stale',
                          reviewerNote: reviewNotes[rec.recordId] || '',
                        })
                      }
                    >
                      Mark stale
                    </button>
                    <button
                      type="button"
                      className="chs-pond-btn chs-pond-btn-secondary chs-pond-btn-sm"
                      onClick={() =>
                        onAdminReview(rec.recordId, {
                          action: 'mark_conflicting',
                          reviewerNote: reviewNotes[rec.recordId] || '',
                        })
                      }
                    >
                      Mark conflicting
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {canViewAudit && auditEntries.length > 0 && (
          <div className="chs-pond-history-box">
            <h4>Auditable Change History ({auditEntries.length})</h4>
            <ol>
              {auditEntries.map((entry) => (
                <li key={entry.auditId}>
                  #{entry.sequence} <strong>{entry.action}</strong> on <code>{entry.recordId}</code> by {entry.actor}: {entry.summary}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
