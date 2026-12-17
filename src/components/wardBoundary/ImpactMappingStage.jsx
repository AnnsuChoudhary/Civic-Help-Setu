import { CheckCircle2, HelpCircle, Info, ArrowRight } from 'lucide-react';
import {
  GAME_MODES,
  SERVICE_DOMAINS,
  getAvailableHintsForStage,
} from '../../services/wardBoundarySimulatorService';

export default function ImpactMappingStage({
  stage,
  scenario,
  session,
  isPlainLanguage = false,
  onSelectTarget,
  onSubmit,
  onRevealHint,
  onAdvance,
}) {
  const answers = session.impactMappings?.[stage.id] || {};
  const submitted = session.impactResults?.[stage.id] || null;
  const hints = getAvailableHintsForStage(scenario, stage.id);
  const allAssigned = (stage.items || []).every((item) => Boolean(answers[item.id]));
  const domainMap = Object.fromEntries(SERVICE_DOMAINS.map((d) => [d.id, d]));

  return (
    <section className="wb-card wb-stage-card" aria-labelledby={`wb-stage-${stage.id}`}>
      <div className="wb-stage-header">
        <h2 id={`wb-stage-${stage.id}`} className="wb-section-heading">
          {isPlainLanguage ? stage.plainTitle || stage.title : stage.title}
        </h2>
        <p className="wb-stage-prompt">
          {isPlainLanguage ? stage.plainPrompt || stage.prompt : stage.prompt}
        </p>
      </div>

      {session.mode === GAME_MODES.GUIDED && hints.length > 0 && (
        <div className="wb-guided-tip" role="note">
          <Info size={16} aria-hidden="true" />
          <span>Guided Practice Tip: Use the Before/After map above, or open a hint anytime without penalty.</span>
        </div>
      )}

      {hints.length > 0 && (
        <div className="wb-hint-box">
          {hints.map((hint) => {
            const isOpen = session.revealedHintIds.includes(hint.id);
            return (
              <div key={hint.id}>
                {!isOpen ? (
                  <button
                    type="button"
                    className="wb-btn-secondary"
                    onClick={() => onRevealHint(hint.id)}
                  >
                    <HelpCircle size={15} aria-hidden="true" />
                    Reveal Practice Hint ({hint.ruleRef})
                  </button>
                ) : (
                  <div className="wb-hint-revealed" role="status">
                    <strong>Hint ({hint.ruleRef}):</strong>{' '}
                    {isPlainLanguage ? hint.plainText || hint.text : hint.text}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="wb-mapping-list">
        {(stage.items || []).map((item) => {
          const dom = domainMap[item.domain];
          const selectId = `wb-map-${stage.id}-${item.id}`;
          return (
            <div key={item.id} className="wb-mapping-row">
              <div className="wb-mapping-meta">
                <span className="wb-domain-pill">
                  {isPlainLanguage ? dom?.plainLabel || item.domain : dom?.label || item.domain}
                </span>
                <label htmlFor={selectId} className="wb-mapping-label">
                  {isPlainLanguage ? item.plainLabel || item.label : item.label}
                </label>
              </div>
              <select
                id={selectId}
                className="wb-select"
                value={answers[item.id] || ''}
                disabled={Boolean(submitted)}
                onChange={(e) => onSelectTarget(stage.id, item.id, e.target.value)}
              >
                <option value="">Choose post-reorganisation assignment…</option>
                {(stage.targets || []).map((tgt) => (
                  <option key={tgt.id} value={tgt.id}>
                    {tgt.label}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>

      {!submitted ? (
        <div className="wb-stage-actions">
          <button
            type="button"
            className="wb-btn-primary"
            disabled={!allAssigned}
            onClick={() => onSubmit(stage.id)}
          >
            Check Service Mapping
          </button>
          {!allAssigned && (
            <span className="wb-muted-sm">Assign all {stage.items.length} items to check your mapping.</span>
          )}
        </div>
      ) : (
        <div className="wb-outcome-panel" role="status" aria-live="polite">
          <div className="wb-outcome-head">
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>
              Mapping Check: {submitted.correctCount} of {submitted.totalCount} matched ({submitted.pointsEarned}/
              {submitted.maxPoints} alignment points)
            </strong>
          </div>
          <ul className="wb-outcome-list">
            {submitted.itemResults.map((res) => (
              <li
                key={res.itemId}
                className={`wb-outcome-item ${res.isCorrect ? 'is-ok' : 'is-review'}`}
              >
                <div className="wb-outcome-item-top">
                  <strong>{isPlainLanguage ? res.plainLabel : res.label}</strong>
                  <span className={`wb-status-tag ${res.isCorrect ? 'tag-verified' : 'tag-changed'}`}>
                    {res.isCorrect ? 'Matched' : 'Needs Review'}
                  </span>
                </div>
                <p>
                  {isPlainLanguage ? res.plainExplanation : res.explanation}
                  {!res.isCorrect && (
                    <span>
                      {' '}
                      Expected: <strong>{res.correctTargetLabel}</strong>.
                    </span>
                  )}
                </p>
                {res.source && (
                  <p className="wb-citation">
                    Rule Source: [{res.source.referenceCode || res.source.id}] {res.source.title} (
                    {res.source.sourceVersion}, effective {res.source.effectiveDate})
                  </p>
                )}
              </li>
            ))}
          </ul>
          <div className="wb-stage-actions">
            <button type="button" className="wb-btn-primary" onClick={onAdvance}>
              Continue to Next Step <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
