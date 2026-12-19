import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { PROCUREMENT_GLOSSARY } from '../../data/procurementMonitorFixtures.js';

export default function GlossaryPanel({
  contextualTerms = PROCUREMENT_GLOSSARY,
  isPlainLanguage = false,
  isOpen = false,
  onToggle,
}) {
  const [filterText, setFilterText] = useState('');
  const [showAll, setShowAll] = useState(false);

  const sourceList = showAll ? PROCUREMENT_GLOSSARY : contextualTerms;
  const q = filterText.trim().toLowerCase();
  const visibleTerms = q
    ? sourceList.filter(
        (item) =>
          item.term.toLowerCase().includes(q) ||
          item.plainTerm.toLowerCase().includes(q) ||
          item.plainDefinition.toLowerCase().includes(q)
      )
    : sourceList;

  return (
    <aside className="pm-glossary" aria-label="Contextual procurement glossary">
      <div className="pm-glossary__header">
        <button
          type="button"
          className="pm-btn pm-btn--secondary"
          aria-expanded={isOpen}
          aria-controls="pm-glossary-body"
          onClick={onToggle}
        >
          <BookOpen size={16} aria-hidden="true" />
          <span>Contextual Glossary ({contextualTerms.length})</span>
          {isOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>
      </div>

      {isOpen && (
        <div id="pm-glossary-body" className="pm-glossary__body">
          <div className="pm-glossary__controls">
            <label htmlFor="pm-glossary-search" className="pm-label">
              Search procurement terms
            </label>
            <input
              id="pm-glossary-search"
              type="search"
              className="pm-input"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="e.g. EMD, Turnover, UDYAM, DSC..."
            />
            <button
              type="button"
              className="pm-btn pm-btn--ghost"
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll ? 'Show notice-relevant terms only' : `Show all ${PROCUREMENT_GLOSSARY.length} glossary terms`}
            </button>
          </div>

          <dl className="pm-glossary__list">
            {visibleTerms.map((item) => (
              <div key={item.id} className="pm-glossary__item">
                <dt className="pm-glossary__term">
                  {isPlainLanguage ? item.plainTerm : item.term}
                  {isPlainLanguage && <span className="pm-glossary__subterm"> ({item.term})</span>}
                </dt>
                <dd className="pm-glossary__def">
                  <p>{item.plainDefinition}</p>
                  <p className="pm-glossary__anchor">
                    <strong>Reference:</strong> {item.statutoryAnchor}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </aside>
  );
}
