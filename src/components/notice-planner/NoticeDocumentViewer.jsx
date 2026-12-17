import { FileText } from 'lucide-react';

/**
 * Displays the fictional government notice with clause highlighting and
 * plain-language mode support.
 */
export default function NoticeDocumentViewer({
  notice,
  highlightedClauseId = null,
  plainLanguage = false,
  fictionalDisclaimer,
}) {
  if (!notice) return null;

  return (
    <section className="ndp-card" aria-labelledby="ndp-notice-heading">
      <div className="ndp-title-row">
        <h2 id="ndp-notice-heading" style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <FileText size={18} aria-hidden="true" />
          {notice.title}
        </h2>
        <span className="ndp-badge">Synthetic Notice</span>
      </div>

      <p style={{ margin: '0.45rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
        {fictionalDisclaimer}
      </p>

      <dl className="ndp-grid-2" style={{ margin: '0.75rem 0', fontSize: '0.92rem' }}>
        <div>
          <dt style={{ fontWeight: 700 }}>Issuing Body (Fictional)</dt>
          <dd style={{ margin: 0 }}>{notice.issuer}</dd>
        </div>
        <div>
          <dt style={{ fontWeight: 700 }}>Reference &amp; Issue Date</dt>
          <dd style={{ margin: 0 }}>
            {notice.referenceNumber} · Issued {notice.issuedDate}
          </dd>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <dt style={{ fontWeight: 700 }}>Service / Delivery Record</dt>
          <dd style={{ margin: 0 }}>{notice.serviceMode}</dd>
        </div>
      </dl>

      {plainLanguage && (
        <div className="ndp-banner ndp-banner--info" role="note">
          <div>
            <strong>Plain-language overview:</strong> {notice.plainLanguageSummary}
          </div>
        </div>
      )}

      <ul className="ndp-clause-list">
        {notice.clauses.map((clause) => {
          const isHighlighted = highlightedClauseId === clause.id;
          return (
            <li
              key={clause.id}
              className={`ndp-clause${isHighlighted ? ' ndp-clause--highlighted' : ''}`}
            >
              <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '0.25rem' }}>
                {clause.label}
                {isHighlighted ? ' (Referenced by current step)' : ''}
              </div>
              <p style={{ margin: 0, fontSize: '0.95rem' }}>
                {plainLanguage ? clause.plainLanguageText : clause.text}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
