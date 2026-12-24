const AcronymMeaning = ({ entry }) => {
  if (!entry || !entry.plainLanguageExplanation) return null;

  const examples = Array.isArray(entry.examples)
    ? entry.examples.filter((example) => typeof example === 'string' && example.trim())
    : [];
  const relatedTerms = Array.isArray(entry.relatedTerms)
    ? entry.relatedTerms.filter((term) => typeof term === 'string' && term.trim())
    : [];

  return (
    <div className="acronym-meaning" style={{ display: 'grid', gap: '0.45rem', maxWidth: '72ch' }}>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.7 }}>
        <strong style={{ color: 'var(--text-primary)' }}>In everyday language:</strong>{' '}
        {entry.plainLanguageExplanation}
      </p>
      {examples.length > 0 && (
        <div>
          <h4 style={{ margin: '0 0 0.2rem', fontSize: '0.78rem', color: 'var(--text-primary)' }}>Example</h4>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {examples.map((example) => <li key={example}>{example}</li>)}
          </ul>
        </div>
      )}
      {relatedTerms.length > 0 && (
        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          <strong>Related terms:</strong> {relatedTerms.join(', ')}
        </p>
      )}
    </div>
  );
};

export default AcronymMeaning;
