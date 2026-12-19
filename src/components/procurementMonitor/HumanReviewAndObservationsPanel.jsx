import { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, History, ShieldAlert, UserCheck, XCircle } from 'lucide-react';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { HUMAN_REVIEW_CATEGORIES } from '../../data/procurementMonitorModels.js';

const REVIEW_CATEGORY_LABELS = {
  all: 'All Review Types',
  correction: 'Notice Corrections',
  conflict: 'Conflicts & Duplicates',
  extracted_clause: 'Extracted Clause Checks',
  sensitive_submission: 'Sensitive Submission Quarantines',
};

export default function HumanReviewAndObservationsPanel({
  notice,
  observations = [],
  reviewQueue = [],
  auditHistory = [],
  officialBadge = 'Official Dated Record',
  observationBadge = 'Unverified User Observation',
  onSubmitObservation,
  onResolveReviewItem,
}) {
  const [observationType, setObservationType] = useState('accessibility_note');
  const [observationText, setObservationText] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [flagForReview, setFlagForReview] = useState(true);
  const [submitFeedback, setSubmitFeedback] = useState(null);

  const [reviewFilter, setReviewFilter] = useState('all');
  const [actorRole, setActorRole] = useState('procurement_reviewer');
  const [reviewerNote, setReviewerNote] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState(null);

  if (!notice) return null;

  const noticeObservations = observations.filter((o) => o.noticeId === notice.id);
  const filteredQueue = reviewQueue.filter((item) =>
    reviewFilter === 'all' ? true : item.reviewType === reviewFilter
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = onSubmitObservation?.({
      noticeId: notice.id,
      tenderRefNumber: notice.tenderRefNumber,
      observationType,
      observationText,
      sourceUrl,
      flagForHumanReview: flagForReview,
    });
    if (res?.ok) {
      setObservationText('');
      setSourceUrl('');
      setSubmitFeedback({
        type: 'success',
        text: 'Recorded separately under Unverified User Observations (official clauses remain unchanged).',
      });
    } else {
      setSubmitFeedback({
        type: 'error',
        text: res?.error || 'Observation could not be recorded.',
      });
    }
  };

  const handleDecision = (itemId, decision, existingUrl) => {
    const res = onResolveReviewItem?.({
      itemId,
      decision,
      reviewerNote,
      officialSourceUrl: existingUrl || notice.source?.sourceUrl || '',
      actor: { role: actorRole },
    });
    if (res?.ok) {
      setReviewerNote('');
      setReviewFeedback({
        type: 'success',
        text: `Review item ${itemId} marked "${decision}" with audit log entry.`,
      });
    } else {
      setReviewFeedback({
        type: 'error',
        text: res?.error || 'Review action denied.',
      });
    }
  };

  return (
    <section aria-labelledby="pm-review-heading" className="pm-section">
      <div className="pm-section__header">
        <h2 id="pm-review-heading" className="pm-h2">
          Official Records vs User Observations &amp; Human Review Queue
        </h2>
        <p className="pm-muted">
          User observations are visibly separated from official portal notices and never alter official eligibility rules without human verification against a dated source.
        </p>
      </div>

      {/* Separation grid */}
      <div className="pm-two-col">
        <div className="pm-card pm-card--official">
          <div className="pm-badge-row">
            <span className="pm-status-badge pm-status-badge--verified">{officialBadge}</span>
          </div>
          <h3 className="pm-h3">{notice.tenderRefNumber} — Authoritative Notice Snapshot</h3>
          <p>{notice.jurisdictionRulesSummary}</p>
          <p className="pm-muted">
            Published: {notice.effectiveDates?.publicationDate} | Verified: {notice.effectiveDates?.verificationDate}
          </p>
        </div>

        <div className="pm-card pm-card--observation">
          <div className="pm-badge-row">
            <span className="pm-status-badge pm-status-badge--review">{observationBadge}</span>
          </div>
          <h3 className="pm-h3">Supplier &amp; Civic Field Observations ({noticeObservations.length})</h3>
          {noticeObservations.length === 0 ? (
            <p className="pm-muted">No unverified user observations submitted for this notice yet.</p>
          ) : (
            <ul className="pm-list">
              {noticeObservations.map((obs) => (
                <li key={obs.id} className="pm-observation-item">
                  <span className="pm-pill">{obs.uncertaintyLabel}</span>
                  <p>{obs.observationText}</p>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleSubmit} className="pm-form">
            <h4 className="pm-h4">Submit Observation or Correction Flag</h4>
            <label htmlFor="pm-obs-type" className="pm-label">Submission Category</label>
            <select
              id="pm-obs-type"
              className="pm-select"
              value={observationType}
              onChange={(e) => setObservationType(e.target.value)}
            >
              <option value="accessibility_note">Portal / Physical Accessibility Observation</option>
              <option value="correction_report">Notice Correction / Missing Date</option>
              <option value="conflict_report">Conflicting Clause / Duplicate Record</option>
              <option value="clause_ambiguity">Ambiguous Extracted Clause</option>
            </select>

            <label htmlFor="pm-obs-text" className="pm-label">
              Observation Details (no Aadhaar, PAN, phone, email, passwords, or bid prices)
            </label>
            <textarea
              id="pm-obs-text"
              rows={3}
              className="pm-textarea"
              value={observationText}
              onChange={(e) => setObservationText(e.target.value)}
              placeholder="e.g. Pre-bid helpdesk phone line answered promptly, but Annexure PDF lacks alt-text."
            />

            <label htmlFor="pm-obs-url" className="pm-label">Supporting Official HTTPS URL (optional for observations, required for approval)</label>
            <input
              id="pm-obs-url"
              type="url"
              className="pm-input"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
            />

            <label className="pm-checkbox-label">
              <input
                type="checkbox"
                checked={flagForReview}
                onChange={(e) => setFlagForReview(e.target.checked)}
              />
              <span>Also queue for Human Review</span>
            </label>

            <button type="submit" className="pm-btn pm-btn--primary">
              Submit Unverified Observation
            </button>

            {submitFeedback && (
              <div
                role={submitFeedback.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`pm-alert pm-alert--${submitFeedback.type === 'error' ? 'error' : 'success'}`}
              >
                {submitFeedback.text}
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Human Review Queue */}
      <div className="pm-card">
        <div className="pm-review-header">
          <div>
            <h3 className="pm-h3">
              <UserCheck size={18} aria-hidden="true" /> Human Review Queue ({filteredQueue.length})
            </h3>
            <p className="pm-muted">
              Covers corrections, conflicts, extracted clauses, and quarantined sensitive submissions. Role-gated fail-closed review.
            </p>
          </div>
          <div className="pm-review-controls">
            <div>
              <label htmlFor="pm-rev-filter" className="pm-label">Queue Filter</label>
              <select
                id="pm-rev-filter"
                className="pm-select"
                value={reviewFilter}
                onChange={(e) => setReviewFilter(e.target.value)}
              >
                <option value="all">{REVIEW_CATEGORY_LABELS.all}</option>
                {HUMAN_REVIEW_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{REVIEW_CATEGORY_LABELS[cat]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pm-rev-role" className="pm-label">Active Role (Simulation)</label>
              <select
                id="pm-rev-role"
                className="pm-select"
                value={actorRole}
                onChange={(e) => setActorRole(e.target.value)}
              >
                <option value="procurement_reviewer">Procurement Reviewer (Authorized)</option>
                <option value="admin">Admin (Authorized)</option>
                <option value="small_supplier">Small Supplier (Read-Only)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="pm-reviewer-note">
          <label htmlFor="pm-rev-note" className="pm-label">Reviewer Decision Note</label>
          <input
            id="pm-rev-note"
            type="text"
            className="pm-input"
            value={reviewerNote}
            onChange={(e) => setReviewerNote(e.target.value)}
            placeholder="Record verification rationale against official notice..."
          />
        </div>

        {reviewFeedback && (
          <div
            role={reviewFeedback.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`pm-alert pm-alert--${reviewFeedback.type === 'error' ? 'error' : 'success'}`}
          >
            {reviewFeedback.text}
          </div>
        )}

        <ul className="pm-review-list">
          {filteredQueue.map((item) => {
            const safeUrl = safeHttpUrl(item.officialSourceUrl);
            return (
              <li key={item.id} className="pm-review-item">
                <div className="pm-review-item__top">
                  <div className="pm-badge-row">
                    <span className="pm-pill">{item.tenderRefNumber}</span>
                    <span className="pm-pill">{REVIEW_CATEGORY_LABELS[item.reviewType] || item.reviewType}</span>
                    <span className={`pm-status-badge pm-status-badge--${item.status === 'approved' ? 'verified' : item.status === 'rejected' || item.reviewType === 'sensitive_submission' ? 'conflict' : 'review'}`}>
                      {item.status}
                    </span>
                  </div>
                  <span className="pm-muted">{item.submittedAt}</span>
                </div>

                <p className="pm-review-item__summary">{item.summary}</p>

                {item.containsSensitiveRedaction && (
                  <p className="pm-muted">
                    <ShieldAlert size={14} aria-hidden="true" /> Redacted safety quarantine: cannot be promoted to official records.
                  </p>
                )}

                {safeUrl && (
                  <p>
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="pm-link">
                      <Eye size={13} aria-hidden="true" /> Inspect Cited Official URL
                    </a>
                  </p>
                )}

                <div className="pm-btn-row">
                  <button
                    type="button"
                    className="pm-btn pm-btn--secondary pm-btn--sm"
                    onClick={() => handleDecision(item.id, 'approved', item.officialSourceUrl)}
                  >
                    <CheckCircle2 size={14} aria-hidden="true" /> Approve
                  </button>
                  <button
                    type="button"
                    className="pm-btn pm-btn--secondary pm-btn--sm"
                    onClick={() => handleDecision(item.id, 'flagged_conflict', item.officialSourceUrl)}
                  >
                    <AlertCircle size={14} aria-hidden="true" /> Flag Conflict
                  </button>
                  <button
                    type="button"
                    className="pm-btn pm-btn--danger pm-btn--sm"
                    onClick={() => handleDecision(item.id, 'rejected', item.officialSourceUrl)}
                  >
                    <XCircle size={14} aria-hidden="true" /> Reject
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Audit History */}
      <details className="pm-details">
        <summary className="pm-details__summary">
          <History size={16} aria-hidden="true" />
          <span>Audit History ({auditHistory.length} events)</span>
        </summary>
        {auditHistory.length === 0 ? (
          <p className="pm-muted">No review or quarantine events recorded in this session yet.</p>
        ) : (
          <ul className="pm-list">
            {auditHistory.map((entry) => (
              <li key={entry.id}>
                <strong>{entry.action}</strong> ({entry.actorRole}) — {entry.detail} <span className="pm-muted">[{entry.timestamp}]</span>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  );
}
