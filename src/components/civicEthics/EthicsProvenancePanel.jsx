import { AlertTriangle, CheckCircle2, ExternalLink, HelpCircle } from 'lucide-react';
import { isSourceStale } from '../../services/civicEthicsService';

export default function EthicsProvenancePanel({ sources = [], jurisdiction, effectiveDate }) {
  if (!sources.length) {
    return (
      <section className="ethics-sim__card" aria-label="Source provenance">
        <h3 className="ethics-sim__subhead">Source Provenance</h3>
        <p className="ethics-sim__muted">No external references attached to this scenario yet.</p>
      </section>
    );
  }

  return (
    <section className="ethics-sim__card" aria-label="Source provenance">
      <div className="ethics-sim__header-row">
        <h3 className="ethics-sim__subhead">Jurisdiction &amp; Source Provenance</h3>
        <span className="ethics-sim__meta-pill">
          {jurisdiction} · Effective {effectiveDate}
        </span>
      </div>
      <ul className="ethics-sim__source-list">
        {sources.map((src) => {
          const stale = src.verificationStatus === 'stale' || isSourceStale(src);
          const unverified = src.verificationStatus === 'unverified';
          const badgeClass = unverified
            ? 'ethics-sim__badge--warn'
            : stale
              ? 'ethics-sim__badge--stale'
              : 'ethics-sim__badge--ok';
          const badgeLabel = unverified
            ? 'Unverified draft'
            : stale
              ? 'Stale — needs review'
              : 'Verified summary';

          return (
            <li key={src.id} className="ethics-sim__source-item">
              <div className="ethics-sim__source-head">
                <strong>{src.title}</strong>
                <span className={`ethics-sim__badge ${badgeClass}`}>
                  {unverified ? (
                    <HelpCircle size={14} aria-hidden="true" />
                  ) : stale ? (
                    <AlertTriangle size={14} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={14} aria-hidden="true" />
                  )}
                  {badgeLabel}
                </span>
              </div>
              <p className="ethics-sim__source-meta">
                {src.authority} · {src.jurisdiction} · Effective: {src.effectiveDate}
                {src.lastReviewedDate ? ` · Last reviewed: ${src.lastReviewedDate}` : ''}
              </p>
              {src.note && <p className="ethics-sim__source-note">{src.note}</p>}
              {src.url && (
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ethics-sim__source-link"
                >
                  Official portal reference <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
