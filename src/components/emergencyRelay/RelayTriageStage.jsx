import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  TRIAGE_CLASSIFICATIONS,
  evaluateSourceFreshness,
  selectPlainOrStandard,
} from '../../services/emergencyRelayGameService.js';

export default function RelayTriageStage({
  scenario,
  triageAnswers,
  onSelectClassification,
  showFeedback,
  onToggleFeedback,
  triageEval,
  referenceDate,
  isPlainLanguage = false,
}) {
  const items = scenario?.triageItems || [];
  const rulesById = Object.fromEntries((scenario?.ruleSources || []).map((r) => [r.id, r]));

  return (
    <section className="erg-card" aria-labelledby="erg-triage-heading">
      <h2 id="erg-triage-heading" className="erg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 1: Check Which Alerts Are True, Fake, or Outdated'
          : 'Stage 1: Triage Incoming Messages, Rumors & Bulletins'}
      </h2>
      <p className="erg-muted">
        {isPlainLanguage
          ? 'Before sending any emergency message, inspect each incoming note and decide if it is verified, a fake rumor/scam, or outdated.'
          : 'Before activating public channels, inspect each incoming message against the scenario rule sources to block unverified rumors and outdated circulars.'}
      </p>

      <ol className="erg-list-plain">
        {items.map((item, idx) => {
          const selected = triageAnswers[item.id] || '';
          const ruleSource = rulesById[item.ruleSourceId] || null;
          const freshness = evaluateSourceFreshness(ruleSource, referenceDate);
          const result = triageEval?.itemResults?.find((r) => r.itemId === item.id);

          return (
            <li key={item.id} className="erg-subcard">
              <div className="erg-meta-row" style={{ marginBottom: '0.4rem' }}>
                <span className="erg-badge">Message {idx + 1}</span>
                <span><strong>Source label:</strong> {item.senderLabel}</span>
                <span><strong>Channel:</strong> {item.channelHint}</span>
                {freshness.isUnverified && (
                  <span className="erg-badge erg-badge--unverified">
                    <ShieldAlert size={13} aria-hidden="true" />
                    Unverified Source Flag
                  </span>
                )}
                {freshness.isStale && (
                  <span className="erg-badge erg-badge--stale">
                    <AlertTriangle size={13} aria-hidden="true" />
                    Stale Source (&gt;180 days)
                  </span>
                )}
              </div>

              <blockquote className="erg-quote">
                {selectPlainOrStandard(item.messageText, item.plainText, isPlainLanguage)}
              </blockquote>

              <fieldset className="erg-fieldset">
                <legend className="erg-legend">
                  Classify Message {idx + 1} ({item.senderLabel})
                </legend>
                {TRIAGE_CLASSIFICATIONS.map((option) => {
                  const inputId = `triage-${item.id}-${option.id}`;
                  return (
                    <label key={option.id} htmlFor={inputId} className="erg-option-label">
                      <input
                        id={inputId}
                        type="radio"
                        name={`triage-${item.id}`}
                        value={option.id}
                        checked={selected === option.id}
                        onChange={() => onSelectClassification(item.id, option.id)}
                      />
                      <span>
                        {selectPlainOrStandard(option.label, option.plainLabel, isPlainLanguage)}
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              {showFeedback && selected && result && (
                <div
                  className={`erg-feedback ${result.isCorrect ? 'erg-feedback--ok' : 'erg-feedback--warn'}`}
                  role="status"
                >
                  {result.isCorrect ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={16} aria-hidden="true" />
                  )}
                  <div>
                    <p style={{ margin: 0 }}>
                      <strong>{result.isCorrect ? 'Aligned:' : 'Review:'}</strong>{' '}
                      {selectPlainOrStandard(
                        result.explanation,
                        result.plainExplanation,
                        isPlainLanguage
                      )}
                    </p>
                    {ruleSource && (
                      <p className="erg-citation" style={{ margin: '0.3rem 0 0' }}>
                        Source: {selectPlainOrStandard(ruleSource.title, ruleSource.plainTitle, isPlainLanguage)} ({ruleSource.jurisdiction} · <code>{ruleSource.sourceVersion}</code> · Effective {ruleSource.effectiveDate})
                      </p>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="erg-actions">
        <button
          type="button"
          className="btn btn-secondary erg-btn"
          onClick={onToggleFeedback}
          disabled={triageEval?.answeredCount === 0}
        >
          {showFeedback ? 'Hide triage explanations' : 'Check triage explanations'}
        </button>
      </div>
    </section>
  );
}
