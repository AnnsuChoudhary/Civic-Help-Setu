import { FileSearch } from 'lucide-react';
import { REVIEW_STATUSES } from '../../data/fareRevisionContract';

export default function ExtractedClausesReviewPanel({ record }) {
  if (!record) return null;
  const clauses = record.extractedClauses || [];

  return (
    <section className="fre-panel" aria-labelledby="fre-clauses-heading">
      <div className="fre-panel-header">
        <h3 id="fre-clauses-heading" className="fre-panel-title-inline">
          <FileSearch size={18} aria-hidden="true" />
          <span>Extracted Notice Clauses &amp; Human Review Status</span>
        </h3>
      </div>
      <p className="fre-panel-desc">
        Clauses extracted from circulars are kept separate from verified fare tables. Any clause marked pending or disputed must not be treated as a binding rule.
      </p>

      {clauses.length === 0 ? (
        <p className="fre-empty-inline">No provisional extracted clauses attached to this notice.</p>
      ) : (
        <div className="fre-clause-list">
          {clauses.map((clause) => {
            const isApproved = clause.reviewStatus === REVIEW_STATUSES.APPROVED;
            return (
              <article key={clause.id} className="fre-clause-card">
                <div className="fre-concession-top">
                  <strong>{clause.clauseRef}</strong>
                  <span className={`fre-pill ${isApproved ? 'fre-pill-verified' : 'fre-pill-conflicting'}`}>
                    {clause.reviewStatus} · {Math.round((clause.extractionConfidence || 0) * 100)}% extraction confidence
                  </span>
                </div>
                <blockquote className="fre-clause-quote">{clause.originalText}</blockquote>
                <p>
                  <strong>Plain-language reading:</strong> {clause.plainSummary}
                </p>
                {clause.uncertaintyNote && (
                  <p className="fre-rule-uncertainty" role="note">
                    <strong>Review / uncertainty note:</strong> {clause.uncertaintyNote}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
