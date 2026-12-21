import { ExternalLink, Info, ShieldCheck, HelpCircle } from 'lucide-react';
import './SchemeEligibilityExplanationPanel.css';
import { safeHttpUrl } from '../../utils/safeContent';

const TYPES = {
  mandatory: { label: 'Recorded condition', icon: ShieldCheck },
  conditional: { label: 'Conditional', icon: HelpCircle },
  informational: { label: 'Information', icon: Info },
};

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

const normalizeCriteria = (service) => {
  const raw = Array.isArray(service?.eligibility) ? service.eligibility : [];
  const metadata = service?.eligibilityRequirements && typeof service.eligibilityRequirements === 'object'
    ? service.eligibilityRequirements
    : {};

  return raw
    .filter((item) => typeof item === 'string' && item.trim())
    .map((item) => {
      const label = item.trim();
      const entry = metadata[label] && typeof metadata[label] === 'object' ? metadata[label] : {};
      const requestedType = entry.type;
      const type = Object.prototype.hasOwnProperty.call(TYPES, requestedType)
        ? requestedType
        : 'informational';
      return {
        label,
        type,
        condition: type === 'conditional' ? clean(entry.condition) : '',
        sourceName: clean(entry.source?.name),
        sourceUrl: safeHttpUrl(entry.source?.url),
      };
    });
};

/**
 * Reusable, source-aware explanation panel. Criteria without explicit metadata
 * are informational, never promoted to mandatory eligibility rules.
 */
export default function SchemeEligibilityExplanationPanel({ service }) {
  if (!service) return null;
  const criteria = normalizeCriteria(service);
  if (!criteria.length) {
    return (
      <section className="scheme-eligibility-panel" aria-labelledby="scheme-eligibility-title">
        <h3 id="scheme-eligibility-title">Eligibility information</h3>
        <p role="status">Eligibility details are not recorded for this service. Check the official source before applying.</p>
      </section>
    );
  }

  return (
    <section className="scheme-eligibility-panel" aria-labelledby="scheme-eligibility-title">
      <header className="scheme-eligibility-panel__header">
        <div>
          <h3 id="scheme-eligibility-title">Eligibility information</h3>
          <p>Review the recorded conditions. This panel does not decide whether you qualify.</p>
        </div>
      </header>
      <ul className="scheme-eligibility-panel__list">
        {criteria.map((criterion, index) => {
          const config = TYPES[criterion.type];
          const Icon = config.icon;
          return (
            <li key={`${criterion.label}-${index}`} className={`scheme-eligibility-panel__item scheme-eligibility-panel__item--${criterion.type}`}>
              <div className="scheme-eligibility-panel__item-heading">
                <Icon size={16} aria-hidden="true" />
                <span>{criterion.label}</span>
                <span className="scheme-eligibility-panel__type">{config.label}</span>
              </div>
              {criterion.type === 'conditional' && (
                <p className="scheme-eligibility-panel__condition">
                  {criterion.condition || 'The condition is not described in this record. Verify with the official authority.'}
                </p>
              )}
              {criterion.sourceUrl ? (
                <a href={criterion.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {criterion.sourceName || 'View source'} <ExternalLink size={12} aria-hidden="true" />
                </a>
              ) : criterion.sourceName ? (
                <span className="scheme-eligibility-panel__source-name">{criterion.sourceName}</span>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="scheme-eligibility-panel__disclaimer">
        Missing or unclassified information is not treated as proof that a condition does or does not apply.
      </p>
    </section>
  );
}

export { normalizeCriteria as normalizeEligibilityCriteria };
