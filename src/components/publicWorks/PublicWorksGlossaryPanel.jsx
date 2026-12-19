import { useState } from 'react';
import { BookOpen, ExternalLink } from 'lucide-react';
import { getContextualGlossary } from '../../services/publicWorksTrackerService.js';
import { safeHttpUrl } from '../../utils/safeContent.js';

export default function PublicWorksGlossaryPanel({
  activeStepId = 'step1',
  heading = 'Contextual Plain-Language Glossary',
  lowBandwidth = false,
}) {
  const [showAllTerms, setShowAllTerms] = useState(false);
  const terms = getContextualGlossary(showAllTerms ? 'all' : activeStepId);

  return (
    <section
      className="pwt-panel"
      aria-labelledby="pwt-glossary-heading"
    >
      <div className="pwt-panel-header">
        <h2 id="pwt-glossary-heading" className="pwt-section-title">
          <BookOpen size={18} aria-hidden="true" />
          <span>{heading}</span>
        </h2>
        <button
          type="button"
          className="pwt-btn pwt-btn-secondary"
          onClick={() => setShowAllTerms((prev) => !prev)}
          aria-pressed={showAllTerms}
        >
          {showAllTerms ? 'Show Step-Relevant Terms' : 'Show All Glossary Terms'}
        </button>
      </div>

      <p className="pwt-muted" style={{ marginTop: 0 }}>
        {showAllTerms
          ? 'Showing all procurement & milestone terms with dated reference links.'
          : `Highlighting terms relevant to your current step (${activeStepId.toUpperCase()}).`}
      </p>

      <dl className={lowBandwidth ? 'pwt-glossary-list pwt-compact' : 'pwt-glossary-list'}>
        {terms.map((item) => {
          const safeUrl = safeHttpUrl(item.sourceUrl);
          return (
            <div key={item.termId} className="pwt-glossary-item">
              <dt className="pwt-glossary-term">{item.term}</dt>
              <dd className="pwt-glossary-def">
                <p style={{ margin: '0 0 0.25rem 0' }}>{item.plainMeaning}</p>
                {!lowBandwidth && (
                  <p className="pwt-muted" style={{ margin: '0 0 0.25rem 0', fontSize: '0.84rem' }}>
                    <strong>Why it matters:</strong> {item.whyItMatters}
                  </p>
                )}
                {safeUrl && (
                  <span className="pwt-meta-inline">
                    Ref published: {item.publicationDate} ·{' '}
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                      Official manual <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
