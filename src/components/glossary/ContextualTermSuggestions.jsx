import { useMemo } from 'react';
import { CIVIC_ACRONYMS } from '../../data/civicAcronyms.js';

/**
 * Suggest terms that appear in the current dictionary search context.
 * Suggestions link to the existing dictionary entries; they do not rewrite
 * official forms or replace the wording used by the issuing authority.
 */
export default function ContextualTermSuggestions({ query = '' }) {
  const suggestions = useMemo(() => {
    const words = String(query).toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2);
    if (!words.length) return [];
    return CIVIC_ACRONYMS
      .map((entry) => {
        const searchable = [entry.acronym, entry.expandedForm, entry.plainLanguageExplanation]
          .filter(Boolean).join(' ').toLowerCase();
        const score = words.reduce((total, word) => total + (searchable.includes(word) ? 1 : 0), 0);
        return { entry, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || String(a.entry.acronym).localeCompare(String(b.entry.acronym)))
      .slice(0, 5);
  }, [query]);

  if (!suggestions.length) return null;
  return (
    <aside aria-labelledby="contextual-terms-heading" style={{ margin: '0.75rem 0 1.25rem', padding: '0.9rem 1rem', border: '1px solid var(--border-light)', borderRadius: '0.75rem' }}>
      <h2 id="contextual-terms-heading" style={{ margin: '0 0 0.5rem', fontSize: '0.95rem' }}>Related terms in this context</h2>
      <p style={{ margin: '0 0 0.6rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        These entries share words with your search. Check the full definition and cited source before relying on a term.
      </p>
      <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0 }}>
        {suggestions.map(({ entry }) => (
          <li key={entry.id}>
            <a href={`#acronym-${entry.id}`} style={{ display: 'inline-flex', gap: '0.35rem', padding: '0.35rem 0.55rem', borderRadius: '0.5rem', border: '1px solid var(--border-light)', color: 'var(--accent-main)' }}>
              <strong>{entry.acronym}</strong><span>{entry.expandedForm || entry.plainLanguageExplanation}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
