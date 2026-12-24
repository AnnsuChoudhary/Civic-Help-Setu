import { Link } from 'react-router-dom';

const CATEGORY_SUGGESTIONS = [
  { label: 'Identity documents', query: 'identity' },
  { label: 'Education', query: 'education' },
  { label: 'Health', query: 'health' },
  { label: 'Pensions and welfare', query: 'pension' },
  { label: 'Utilities', query: 'utility' },
  { label: 'Municipal services', query: 'municipal' },
];

/** A recovery path shown only when the directory has no matching services. */
export default function RelatedCategoryRecovery({ visible, searchQuery = '', onClear }) {
  if (!visible) return null;
  return (
    <section
      aria-labelledby="related-category-recovery-title"
      className="related-category-recovery"
      style={{
        margin: '1rem 0 1.5rem',
        padding: '1.1rem',
        border: '1px solid var(--border-main)',
        borderRadius: '0.85rem',
        background: 'var(--glass-bg-subtle)',
      }}
    >
      <h2 id="related-category-recovery-title" style={{ marginTop: 0, fontSize: '1.05rem' }}>
        Try a related civic category
      </h2>
      <p style={{ color: 'var(--text-secondary)', lineHeight: 1.55 }}>
        No service matched “{searchQuery.trim()}”. These links open broad directory searches;
        they are suggestions, not confirmed matches for your request.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
        {CATEGORY_SUGGESTIONS.map((item) => (
          <Link
            key={item.query}
            to={`/services?q=${encodeURIComponent(item.query)}`}
            className="btn btn-secondary"
            style={{ textDecoration: 'none', fontSize: '0.82rem' }}
          >
            {item.label}
          </Link>
        ))}
      </div>
      <button type="button" className="btn btn-primary" onClick={onClear} style={{ marginTop: '0.85rem' }}>
        Clear search and filters
      </button>
    </section>
  );
}
