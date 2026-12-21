import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, Info, ChevronDown } from 'lucide-react';
import { getEligibilityTermsForService, glossaryEditorialStatus } from '../../data/eligibilityGlossary';

export default function EligibilityGlossaryLinks({ service }) {
  const [open, setOpen] = useState(false);
  const terms = useMemo(() => getEligibilityTermsForService(service), [service]);
  if (!service || !Array.isArray(service.eligibility) || !service.eligibility.length) return null;

  return (
    <section aria-labelledby="eligibility-glossary-heading" style={{ margin: '1rem 0', border: '1px solid var(--border-main)', borderRadius: '0.75rem', background: 'var(--bg-surface)', overflow: 'hidden' }}>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="eligibility-glossary-content"
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.55rem', padding: '0.9rem 1rem', border: 0, background: 'transparent', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
        <BookMarked size={18} aria-hidden="true" />
        <strong id="eligibility-glossary-heading">Eligibility terms explained</strong>
        <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{terms.length} contextual term(s)</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div id="eligibility-glossary-content" style={{ padding: '0 1rem 1rem', display: 'grid', gap: '0.7rem' }}>
          <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
            Definitions are general reading support. They do not replace the legal or scheme-specific eligibility rules.
          </p>
          {terms.length ? terms.map((entry) => (
            <article key={entry.term} style={{ borderTop: '1px solid var(--border-main)', paddingTop: '0.6rem' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.9rem' }}>{entry.term}</h4>
                <Link
                  to={`/glossary?q=${encodeURIComponent(entry.term)}`}
                  aria-label={`Look up ${entry.term} in the Civic Dictionary`}
                  style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--accent-main)', textUnderlineOffset: '3px' }}
                >
                  Civic Dictionary
                </Link>
              </div>
              <p style={{ margin: '0 0 0.35rem', fontSize: '0.84rem' }}>{entry.definition}</p>
              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{entry.sourceNote}</p>
              {entry.status === 'verify' && <p role="note" style={{ margin: '0.35rem 0 0', display: 'flex', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}><Info size={14} aria-hidden="true" />{glossaryEditorialStatus(entry)}</p>}
            </article>
          )) : (
            <p role="status" style={{ margin: 0, fontSize: '0.84rem' }}>No glossary term is matched to this service's published eligibility text yet. The original criteria remain unchanged.</p>
          )}
        </div>
      )}
    </section>
  );
}
