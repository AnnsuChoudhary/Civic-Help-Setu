const LanguageSelectorHint = () => (
  <p
    className="language-selector-hint"
    role="note"
    style={{
      maxWidth: '19rem',
      margin: '0.4rem 0 0',
      color: 'var(--text-secondary)',
      fontSize: '0.7rem',
      lineHeight: 1.4,
      overflowWrap: 'anywhere',
    }}
  >
    Changes the interface labels only. Service names, requirements, and official
    instructions remain in the language provided by their source.
  </p>
);

export default LanguageSelectorHint;
