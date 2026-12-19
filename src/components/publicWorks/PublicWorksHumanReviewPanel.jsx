import { useState } from 'react';
import { ShieldCheck, AlertTriangle, History, ExternalLink } from 'lucide-react';
import { REVIEW_DECISIONS, REVIEW_TYPES } from '../../data/publicWorksTrackerData.js';
import { ALLOWED_HUMAN_REVIEWERS } from '../../services/publicWorksTrackerService.js';
import { safeHttpUrl } from '../../utils/safeContent.js';

export default function PublicWorksHumanReviewPanel({
  projectId,
  reviewItems = [],
  auditHistory = [],
  heading = 'Human Review Queue & Audit History',
  onSubmitReviewRequest,
  onResolveReviewItem,
}) {
  const [reviewType, setReviewType] = useState(REVIEW_TYPES.CORRECTION);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [reviewerRole, setReviewerRole] = useState('civic_reviewer');
  const [rationaleById, setRationaleById] = useState({});
  const [redactedById, setRedactedById] = useState({});
  const [feedback, setFeedback] = useState(null);

  const projectReviews = reviewItems.filter((item) => item.projectId === projectId);
  const projectAudits = auditHistory.filter((entry) => entry.projectId === projectId);

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      onSubmitReviewRequest({
        projectId,
        reviewType,
        title,
        summary,
        proposedSourceUrl: sourceUrl,
      });
      setTitle('');
      setSummary('');
      setSourceUrl('');
      setFeedback({
        type: 'success',
        text: 'Queued for human verification. Official records remain unchanged until verified.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to queue review item.' });
    }
  };

  const handleDecision = (item, decision) => {
    setFeedback(null);
    try {
      onResolveReviewItem({
        reviewId: item.reviewId,
        decision,
        reviewerRole,
        rationale: rationaleById[item.reviewId] || '',
        redactedNote: redactedById[item.reviewId] || '',
      });
      setFeedback({
        type: 'success',
        text: `Recorded human review decision (${decision}) and appended immutable audit entry.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Review decision failed validation.' });
    }
  };

  return (
    <section className="pwt-panel" aria-labelledby="pwt-review-heading">
      <div className="pwt-panel-header">
        <h2 id="pwt-review-heading" className="pwt-section-title">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>{heading}</span>
        </h2>
        <div className="pwt-inline-field">
          <label htmlFor="pwt-reviewer-role" className="pwt-label-inline">
            Reviewer role
          </label>
          <select
            id="pwt-reviewer-role"
            value={reviewerRole}
            onChange={(e) => setReviewerRole(e.target.value)}
            className="pwt-input"
          >
            {ALLOWED_HUMAN_REVIEWERS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
            <option value="citizen">citizen (read-only / cannot approve)</option>
          </select>
        </div>
      </div>

      <p className="pwt-muted" style={{ marginTop: 0 }}>
        Corrections, source conflicts, extracted contract clauses, and sensitive submissions must
        pass explicit human verification before modifying display status.
      </p>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`pwt-banner ${feedback.type === 'error' ? 'pwt-banner-danger' : 'pwt-banner-success'}`}
        >
          {feedback.text}
        </div>
      )}

      {/* Pending & Resolved Review Items */}
      <div className="pwt-stack" style={{ marginBottom: '1.25rem' }}>
        <h3 className="pwt-subsection-title">Review Queue for {projectId}</h3>
        {projectReviews.length === 0 ? (
          <p className="pwt-muted">No review items queued for this project yet.</p>
        ) : (
          projectReviews.map((item) => {
            const safeUrl = safeHttpUrl(item.proposedSourceUrl);
            const isPending = item.decision === REVIEW_DECISIONS.PENDING;
            return (
              <article key={item.reviewId} className="pwt-card pwt-review-card">
                <div className="pwt-card-top">
                  <strong>{item.title}</strong>
                  <span className={`pwt-pill ${isPending ? 'pwt-pill-warn' : 'pwt-pill-neutral'}`}>
                    {item.reviewType.replace(/_/g, ' ')} · {item.decision}
                  </span>
                </div>
                <p style={{ margin: '0.35rem 0' }}>{item.summary}</p>
                {safeUrl && (
                  <p className="pwt-meta-inline" style={{ margin: '0.2rem 0' }}>
                    Proposed source:{' '}
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                      {safeUrl} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </p>
                )}

                {isPending ? (
                  <div className="pwt-review-actions">
                    <div>
                      <label htmlFor={`rationale-${item.reviewId}`} className="pwt-label">
                        Reviewer rationale (required, min 8 chars, no PII)
                      </label>
                      <input
                        id={`rationale-${item.reviewId}`}
                        type="text"
                        className="pwt-input"
                        value={rationaleById[item.reviewId] || ''}
                        onChange={(e) =>
                          setRationaleById((prev) => ({ ...prev, [item.reviewId]: e.target.value }))
                        }
                        placeholder="Cite verified document number or conflict resolution reason..."
                      />
                    </div>
                    {item.reviewType === REVIEW_TYPES.SENSITIVE_SUBMISSION && (
                      <div>
                        <label htmlFor={`redacted-${item.reviewId}`} className="pwt-label">
                          Redacted public-safe wording (required to publish redacted observation)
                        </label>
                        <input
                          id={`redacted-${item.reviewId}`}
                          type="text"
                          className="pwt-input"
                          value={redactedById[item.reviewId] || ''}
                          onChange={(e) =>
                            setRedactedById((prev) => ({ ...prev, [item.reviewId]: e.target.value }))
                          }
                          placeholder="Public-safe corridor summary without names/addresses..."
                        />
                      </div>
                    )}
                    <div className="pwt-btn-row">
                      <button
                        type="button"
                        className="pwt-btn pwt-btn-primary"
                        onClick={() => handleDecision(item, REVIEW_DECISIONS.APPROVED)}
                      >
                        Approve Verified
                      </button>
                      {item.reviewType === REVIEW_TYPES.SENSITIVE_SUBMISSION && (
                        <button
                          type="button"
                          className="pwt-btn pwt-btn-secondary"
                          onClick={() =>
                            handleDecision(item, REVIEW_DECISIONS.REDACTED_AND_APPROVED)
                          }
                        >
                          Approve Redacted Text
                        </button>
                      )}
                      {item.reviewType === REVIEW_TYPES.CONFLICT && (
                        <button
                          type="button"
                          className="pwt-btn pwt-btn-secondary"
                          onClick={() => handleDecision(item, REVIEW_DECISIONS.CONFLICT_UNRESOLVED)}
                        >
                          Keep Flagged Unresolved
                        </button>
                      )}
                      <button
                        type="button"
                        className="pwt-btn pwt-btn-danger"
                        onClick={() => handleDecision(item, REVIEW_DECISIONS.REJECTED)}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="pwt-meta-inline" style={{ margin: '0.25rem 0 0 0' }}>
                    Reviewed by <strong>{item.reviewedByRole}</strong>: {item.rationale}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Submit new correction / conflict / clause check */}
      <form onSubmit={handleRequestSubmit} className="pwt-form-box" aria-label="Flag correction or conflict for review">
        <h3 className="pwt-subsection-title">
          <AlertTriangle size={15} aria-hidden="true" /> Flag Correction, Conflict, or Clause for Human Review
        </h3>
        <div className="pwt-grid-2">
          <div>
            <label htmlFor="pwt-rev-type" className="pwt-label">
              Review category
            </label>
            <select
              id="pwt-rev-type"
              className="pwt-input"
              value={reviewType}
              onChange={(e) => setReviewType(e.target.value)}
            >
              <option value={REVIEW_TYPES.CORRECTION}>Source Correction (with official URL)</option>
              <option value={REVIEW_TYPES.CONFLICT}>Official Record Conflict</option>
              <option value={REVIEW_TYPES.EXTRACTED_CLAUSE}>Extracted Clause Verification</option>
            </select>
          </div>
          <div>
            <label htmlFor="pwt-rev-url" className="pwt-label">
              Dated official source URL {reviewType === REVIEW_TYPES.CORRECTION ? '(required)' : '(optional)'}
            </label>
            <input
              id="pwt-rev-url"
              type="url"
              className="pwt-input"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://eproc.karnataka.gov.in/..."
              required={reviewType === REVIEW_TYPES.CORRECTION}
            />
          </div>
        </div>
        <div>
          <label htmlFor="pwt-rev-title" className="pwt-label">
            Summary title
          </label>
          <input
            id="pwt-rev-title"
            type="text"
            className="pwt-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Corrigendum-2 updates work-order completion target"
            required
          />
        </div>
        <div>
          <label htmlFor="pwt-rev-summary" className="pwt-label">
            Factual details (no credentials or personal data)
          </label>
          <textarea
            id="pwt-rev-summary"
            rows={2}
            className="pwt-input"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe the discrepancy or clause citation clearly..."
            required
          />
        </div>
        <div>
          <button type="submit" className="pwt-btn pwt-btn-secondary">
            Submit to Human Review Queue
          </button>
        </div>
      </form>

      {/* Immutable Audit History */}
      <div style={{ marginTop: '1.25rem' }}>
        <h3 className="pwt-subsection-title">
          <History size={15} aria-hidden="true" /> Audit History ({projectAudits.length})
        </h3>
        {projectAudits.length === 0 ? (
          <p className="pwt-muted">No audit events recorded for this work yet.</p>
        ) : (
          <ul className="pwt-audit-list">
            {projectAudits.map((entry) => (
              <li key={entry.auditId} className="pwt-audit-item">
                <span className="pwt-meta-inline">
                  <strong>{entry.actionType}</strong> · {entry.actorRole} · {entry.timestamp.slice(0, 10)}
                </span>
                <div>{entry.summary}</div>
                <code className="pwt-hash">hash: {entry.entryHash?.slice(0, 16)}…</code>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
