import { useMemo, useState } from 'react';
import './SessionDocumentReadinessChecklist.css';
import { CheckCircle2, Circle, RotateCcw } from 'lucide-react';
import { getDocumentRequirements, REQUIREMENT_LABELS } from '../../services/requirementTypes';

/**
 * Session-only preparation checklist. It deliberately does not write to
 * localStorage or submit any application data.
 */
export default function SessionDocumentReadinessChecklist({ service }) {
  const documents = Array.isArray(service?.documents) ? service.documents : [];
  const requirements = useMemo(() => getDocumentRequirements(service), [service]);
  const [prepared, setPrepared] = useState(() => new Set());

  const toggle = (index) => {
    setPrepared((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const reset = () => setPrepared(new Set());
  if (!documents.length) return null;

  const requiredCount = requirements.filter((item) => item.type === 'required').length;
  const requiredPrepared = requirements.filter((item, index) => item.type === 'required' && prepared.has(index)).length;
  const progress = requiredCount ? Math.round((requiredPrepared / requiredCount) * 100) : 0;

  return (
    <section className="session-document-readiness" aria-labelledby="session-document-readiness-title">
      <header className="session-document-readiness__header">
        <div>
          <h3 id="session-document-readiness-title">Document readiness checklist</h3>
          <p>Tick documents as you prepare them. Your selections stay only in this page session.</p>
        </div>
        <button type="button" onClick={reset} className="session-document-readiness__reset" disabled={prepared.size === 0}>
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
      </header>

      <div className="session-document-readiness__progress" aria-live="polite">
        <div className="session-document-readiness__progress-copy">
          <strong>{prepared.size} of {documents.length} prepared</strong>
          <span>{requiredCount ? `${requiredPrepared} of ${requiredCount} recorded required items` : 'No items are marked as mandatory in this record'}</span>
        </div>
        <div
          className="session-document-readiness__track"
          role="progressbar"
          aria-label="Recorded required document preparation progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <ul className="session-document-readiness__list">
        {documents.map((document, index) => {
          const requirement = requirements[index];
          const checked = prepared.has(index);
          return (
            <li key={`${document}-${index}`} className={checked ? 'is-prepared' : ''}>
              <label>
                <input type="checkbox" checked={checked} onChange={() => toggle(index)} />
                {checked ? <CheckCircle2 size={17} aria-hidden="true" /> : <Circle size={17} aria-hidden="true" />}
                <span className="session-document-readiness__document">{document}</span>
              </label>
              <span className={`session-document-readiness__type session-document-readiness__type--${requirement.type}`}>
                {REQUIREMENT_LABELS[requirement.type]}
              </span>
              {requirement.type === 'conditional' && requirement.condition ? (
                <p className="session-document-readiness__condition">Only when: {requirement.condition}</p>
              ) : null}
              {requirement.type === 'unverified' ? (
                <p className="session-document-readiness__condition">Check whether this item applies with the official authority.</p>
              ) : null}
              {requirement.type === 'optional' ? (
                <p className="session-document-readiness__condition">Preparation suggestion; not a mandatory requirement.</p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="session-document-readiness__disclaimer">
        This is a personal preparation aid, not an official submission or an eligibility decision.
      </p>
    </section>
  );
}
