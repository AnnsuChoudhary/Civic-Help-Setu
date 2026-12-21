import { useMemo, useState } from 'react';
import { FileText, ChevronDown, Info } from 'lucide-react';
import { getDocumentExplainersForService } from '../../services/documentTypeExplainer';

export default function DocumentTypeExplainer({ service }) {
  const [expanded, setExpanded] = useState(false);
  const explainers = useMemo(() => getDocumentExplainersForService(service), [service]);
  if (!service || !explainers.length) return null;

  return (
    <section aria-labelledby="document-explainer-heading" style={{ margin: '1rem 0', border: '1px solid var(--border-main)', borderRadius: '0.75rem', background: 'var(--bg-surface)', overflow: 'hidden' }}>
      <button type="button" aria-expanded={expanded} aria-controls="document-explainer-content"
        onClick={() => setExpanded((value) => !value)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '1rem', border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', textAlign: 'left' }}>
        <FileText size={18} aria-hidden="true" />
        <span id="document-explainer-heading" style={{ fontWeight: 700 }}>Understand the documents in this checklist</span>
        <span style={{ marginLeft: 'auto', color: 'var(--text-secondary)' }}>{explainers.length} item(s)</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {expanded && (
        <div id="document-explainer-content" style={{ padding: '0 1rem 1rem', display: 'grid', gap: '0.75rem' }}>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            These descriptions explain common document families. They do not change the service's published checklist or guarantee acceptance by an authority.
          </p>
          {explainers.map((item) => (
            <article key={`${item.index}-${String(item.requirement)}`} style={{ borderTop: '1px solid var(--border-main)', paddingTop: '0.65rem' }}>
              <h4 style={{ margin: '0 0 0.25rem', fontSize: '0.9rem' }}>{item.requirement}</h4>
              <p style={{ margin: '0 0 0.3rem', fontSize: '0.82rem', fontWeight: 700 }}>{item.label || 'Document type not classified'}</p>
              <p style={{ margin: '0 0 0.35rem', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{item.explanation}</p>
              <p style={{ margin: 0, display: 'flex', gap: '0.35rem', alignItems: 'flex-start', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                <Info size={14} aria-hidden="true" /> {item.caution}
              </p>
              {item.status === 'unclassified' && <span style={{ display: 'inline-block', marginTop: '0.3rem', fontSize: '0.72rem' }}>Needs editorial classification</span>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
