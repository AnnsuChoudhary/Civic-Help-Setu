/** Explains the provenance and limits of the selected eligibility result set. */
export default function EligibilitySourceTrailSummary({ results = [] }) {
  const rows = results.flatMap((result) => {
    const criteria = Array.isArray(result.criteria) ? result.criteria : [];
    return criteria.map((criterion, index) => ({
      id: `${result.schemeId || result.schemeName}-${index}`,
      scheme: result.schemeName || result.name || 'Scheme',
      label: criterion.label || criterion.name || criterion.key || 'Eligibility criterion',
      state: criterion.state || criterion.status || 'Not stated',
      source: criterion.sourceUrl || criterion.source || result.sourceUrl || result.officialUrl || '',
      reviewed: criterion.lastVerifiedOn || result.lastVerifiedOn || '',
    }));
  });
  const unique = rows.filter((row, index, all) => all.findIndex((other) => other.id === row.id) === index);
  return (
    <section aria-labelledby="eligibility-source-trail-title" style={{ margin: '1rem 0', padding: '1rem', border: '1px solid var(--border-main)', borderRadius: '0.75rem' }}>
      <h2 id="eligibility-source-trail-title">How to read this result and its source trail</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', lineHeight: 1.55 }}>
        Each result is indicative. The explanation records which criteria were evaluated by this checker; it does not establish that an authority has accepted an application or verified supporting documents.
      </p>
      {unique.length === 0 ? (
        <p>No criterion-level source metadata is available in this saved record. Check the administering department’s current scheme page.</p>
      ) : (
        <div style={{ display: 'grid', gap: '0.55rem' }}>
          {unique.map((row) => (
            <article key={row.id} style={{ padding: '0.65rem', border: '1px solid var(--border-light)', borderRadius: '0.55rem' }}>
              <strong>{row.scheme}</strong><p style={{ margin: '0.25rem 0' }}>{row.label} · <span>{String(row.state)}</span></p>
              {row.source ? <a href={row.source} target="_blank" rel="noopener noreferrer">Open supporting source</a> : <span>Source link not recorded for this criterion.</span>}
              {row.reviewed && <p style={{ margin: '0.25rem 0', fontSize: '0.76rem' }}>Source review date recorded: {row.reviewed}</p>}
            </article>
          ))}
        </div>
      )}
      <p style={{ marginBottom: 0, fontSize: '0.8rem' }}>If the official rule, location or applicant circumstances differ, ask the responsible authority for confirmation. Missing source metadata is shown as missing, not inferred.</p>
    </section>
  );
}
