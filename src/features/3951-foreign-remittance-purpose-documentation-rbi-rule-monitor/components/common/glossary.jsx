/**
 * Glossary component for Foreign Remittance Purpose monitor (#3951)
 *
 * Provides plain-language definitions of key terms used in remittance guidance.
 * Accessible, keyboard-supportive, responsive.
 */

import { useState } from 'react';

const GLOSARY_ENTRIES = [
  {
    term: 'LRS',
    definition: 'Liberalised Remittance Scheme – an RBI scheme allowing resident Indians to remit up to USD 250,000 per financial year for permissible current, capital, and gift purposes.',
  },
  {
    term: 'NRI',
    definition: 'Non-Resident Indian – an Indian citizen who stays abroad for employment, business or education with an intention of an uncertain duration.',
  },
  {
    term: 'FIRA',
    definition: 'Foreign Inward Remittance Advice – a document issued by the receiving bank abroad confirming the receipt of funds in foreign currency.',
  },
  {
    term: 'FCRA',
    definition: 'Foreign Currency Remittance Advice – similar to FIRA, used in specific corridor contexts.',
  },
  {
    term: 'Authorised Dealer',
    definition: 'A bank authorized by the RBI to deal in foreign exchange and facilitate remittances under the LRS and FEMA regulations.',
  },
  {
    term: 'FEMA',
    definition: 'Foreign Exchange Management Act, 1999 – Indian legislation governing foreign exchange, foreign security and foreign currency.',
  },
  {
    term: 'RBI',
    definition: 'Reserve Bank of India – the central bank of India that regulates foreign exchange through FEMA and the LRS.',
  },
  {
    term: 'LRS Limit',
    definition: 'The maximum amount (USD 250,000 per financial year) that a resident Indian can remit under the Liberalised Remittance Scheme.',
  },
  {
    term: 'Purpose Code',
    definition: 'A coded classification used by banks to identify the reason for a remittance (e.g., education, medical, family maintenance, gift).',
  },
  {
    term: 'Pass-Through',
    definition: 'A remittance route where funds move through an intermediary or correspondent bank without the original sender retaining direct control over the final beneficiary.',
  },
  {
    term: 'Stale Rule',
    definition: 'An official regulation or circular that has not been verified within the staleness threshold (180 days) and may need re-verification.',
  },
];

function Glossary({ expandedTerm }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <section className="glossary-section" aria-labelledby="glossary-title">
      <h2 id="glossary-title" className="sr-only">
        Remittance Glossary
      </h2>

      <button
        className="glossary-toggle"
        aria-expanded={isMenuOpen}
        aria-label={isMenuOpen ? 'Close glossary menu' : 'Open glossary menu'}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
      >
        📖 Glossary
      </button>

      {isMenuOpen && (
        <ul className="glossary-list" role="menu" aria-label="Remittance glossary terms">
          {GLOSARY_ENTRIES.map((entry) => {
            const isExpanded = expandedTerm && entry.term === expandedTerm;
            return (
              <li
                key={entry.term}
                role="menuitem"
                tabIndex={0}
                className="glossary-item"
                onClick={() => isMenuOpen && setExpandedTerm(entry.term)}
                style={{
                  display: isExpanded ? 'block' : 'list-item',
                }}
              >
                <button
                  className="glossary-term-button"
                  aria-pressed={isExpanded}
                  aria-expanded={isExpanded}
                >
                  <strong>{entry.term}</strong>
                  {isExpanded && (
                    <span className="glossary-definition-expand">
                      ▼ More details
                    </span>
                  )}
                </button>
                {isExpanded && (
                  <div className="glossary-definition">
                    <p>{entry.definition}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default Glossary;
export { GLOSARY_ENTRIES };
