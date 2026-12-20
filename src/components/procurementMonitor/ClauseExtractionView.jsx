import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Flag, HelpCircle, SearchCheck } from 'lucide-react';
import { safeHttpUrl } from '../../utils/safeContent.js';
import { extractTenderClausesFromText } from '../../services/procurementMonitorService.js';

const CLAUSE_LABELS = {
  emd: 'EMD / Bid Security',
  turnover: 'Annual Turnover',
  experience: 'Prior Experience',
  accessibility: 'Accessibility & Portal Support',
  msme_preference: 'MSE / Local Preference',
  submission_mode: 'Submission Mode',
  other: 'Other Clause',
};

function statusBadgeMeta(status) {
  switch (status) {
    case 'verified_from_source':
      return { label: 'Verified from Dated Source', tone: 'verified', Icon: CheckCircle2 };
    case 'conflicting':
      return { label: 'Conflicting Official Terms', tone: 'conflict', Icon: AlertTriangle };
    case 'missing_in_notice':
      return { label: 'Missing in Notice — Do Not Infer', tone: 'missing', Icon: HelpCircle };
    default:
      return { label: 'Needs Human Review', tone: 'review', Icon: AlertTriangle };
  }
}

export default function ClauseExtractionView({
  notice,
  isPlainLanguage = false,
  onFlagClauseForReview,
}) {
  const [rawExcerpt, setRawExcerpt] = useState('');
  const [excerptUrl, setExcerptUrl] = useState(notice?.source?.sourceUrl || '');
  const [excerptPubDate, setExcerptPubDate] = useState(notice?.effectiveDates?.publicationDate || '');
  const [excerptVerDate, setExcerptVerDate] = useState(notice?.effectiveDates?.verificationDate || '');
  const [extractionResult, setExtractionResult] = useState(null);

  if (!notice) return null;

  const handleRunExtraction = (e) => {
    e.preventDefault();
    const res = extractTenderClausesFromText({
      rawText: rawExcerpt,
      sourceUrl: excerptUrl,
      publicationDate: excerptPubDate,
      verificationDate: excerptVerDate,
    });
    setExtractionResult(res);
  };

  return (
    <section aria-labelledby="pm-clauses-heading" className="pm-section">
      <div className="pm-section__header">
        <h2 id="pm-clauses-heading" className="pm-h2">
          Extracted Official Clauses: EMD, Turnover, Experience &amp; Accessibility
        </h2>
        <p className="pm-muted">
          Every clause below cites its dated official source. Missing or ambiguous terms are explicitly labeled so no fee, waiver, or deadline is guessed.
        </p>
      </div>

      <div className="pm-clause-grid">
        {(notice.extractedClauses || []).map((clause) => {
          const meta = statusBadgeMeta(clause.extractionStatus);
          const StatusIcon = meta.Icon;
          const safeUrl = clause.sourceCitation?.sourceUrl
            ? safeHttpUrl(clause.sourceCitation.sourceUrl)
            : '';

          return (
            <article key={clause.clauseId} className={`pm-card pm-clause-card pm-clause-card--${meta.tone}`}>
              <div className="pm-clause-card__top">
                <div>
                  <span className="pm-pill">{CLAUSE_LABELS[clause.clauseType] || clause.clauseType}</span>
                  <h3 className="pm-h3">{clause.sectionRef}</h3>
                </div>
                <span className={`pm-status-badge pm-status-badge--${meta.tone}`}>
                  <StatusIcon size={14} aria-hidden="true" />
                  <span>{meta.label}</span>
                </span>
              </div>

              <p className="pm-clause-card__summary">
                {clause.plainSummary}
              </p>

              {!isPlainLanguage && clause.verbatimText && (
                <blockquote className="pm-quote">
                  <strong>Official text:</strong> {clause.verbatimText}
                </blockquote>
              )}

              {clause.uncertaintyNote && (
                <div className="pm-uncertainty-box" role="note">
                  <strong>Uncertainty / Caution:</strong> {clause.uncertaintyNote}
                </div>
              )}

              <div className="pm-clause-card__footer">
                {safeUrl ? (
                  <div className="pm-provenance-meta">
                    <span>Published: {clause.sourceCitation.publicationDate}</span>
                    <span>Verified: {clause.sourceCitation.verificationDate}</span>
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="pm-link">
                      Official Source <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <span className="pm-provenance-meta pm-provenance-meta--missing">
                    No official clause citation — verify directly on {notice.authority?.portalName || 'official portal'}.
                  </span>
                )}

                <button
                  type="button"
                  className="pm-btn pm-btn--secondary pm-btn--sm"
                  onClick={() =>
                    onFlagClauseForReview?.({
                      noticeId: notice.id,
                      tenderRefNumber: notice.tenderRefNumber,
                      reviewType: clause.extractionStatus === 'conflicting' ? 'conflict' : 'extracted_clause',
                      summary: `Review requested on ${clause.sectionRef} (${clause.clauseType}): ${clause.plainSummary}`,
                      officialSourceUrl: clause.sourceCitation?.sourceUrl || notice.source?.sourceUrl || '',
                    })
                  }
                >
                  <Flag size={13} aria-hidden="true" />
                  <span>Flag for Human Review</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Deterministic official excerpt extractor */}
      <details className="pm-details">
        <summary className="pm-details__summary">
          <SearchCheck size={16} aria-hidden="true" />
          <span>Extract Clauses from Official Notice Excerpt (No Inference)</span>
        </summary>
        <form onSubmit={handleRunExtraction} className="pm-form">
          <p className="pm-muted">
            Paste official tender clauses alongside their dated portal URL. Unmentioned terms remain marked as <em>Missing in Notice</em>.
          </p>
          <div className="pm-form-grid">
            <div>
              <label htmlFor="pm-ext-url" className="pm-label">Official HTTPS Source URL</label>
              <input
                id="pm-ext-url"
                type="url"
                className="pm-input"
                value={excerptUrl}
                onChange={(e) => setExcerptUrl(e.target.value)}
                placeholder="https://gem.gov.in/..."
                required
              />
            </div>
            <div>
              <label htmlFor="pm-ext-pub" className="pm-label">Publication Date (YYYY-MM-DD)</label>
              <input
                id="pm-ext-pub"
                type="text"
                className="pm-input"
                value={excerptPubDate}
                onChange={(e) => setExcerptPubDate(e.target.value)}
                placeholder="2026-12-01"
                required
              />
            </div>
            <div>
              <label htmlFor="pm-ext-ver" className="pm-label">Verification Date (YYYY-MM-DD)</label>
              <input
                id="pm-ext-ver"
                type="text"
                className="pm-input"
                value={excerptVerDate}
                onChange={(e) => setExcerptVerDate(e.target.value)}
                placeholder="2026-12-15"
                required
              />
            </div>
          </div>

          <label htmlFor="pm-ext-text" className="pm-label">Official Notice Excerpt</label>
          <textarea
            id="pm-ext-text"
            rows={3}
            className="pm-textarea"
            value={rawExcerpt}
            onChange={(e) => setRawExcerpt(e.target.value)}
            placeholder="e.g. EMD ₹50,000 waived for UDYAM MSEs under GFR 170. Screen-reader PDF annexures available."
          />

          <button type="submit" className="pm-btn pm-btn--primary">
            Extract Verified Clauses
          </button>

          {extractionResult && !extractionResult.ok && (
            <div className="pm-alert pm-alert--error" role="alert">
              {extractionResult.errors.join(' ')}
            </div>
          )}

          {extractionResult && extractionResult.ok && (
            <div className="pm-extraction-output" aria-live="polite">
              <h4 className="pm-h4">Extraction Output ({extractionResult.clauses.length} categories checked)</h4>
              <ul className="pm-list">
                {extractionResult.clauses.map((c) => (
                  <li key={c.clauseId}>
                    <strong>{CLAUSE_LABELS[c.clauseType]}:</strong> [{c.extractionStatus}] {c.plainSummary}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      </details>
    </section>
  );
}
