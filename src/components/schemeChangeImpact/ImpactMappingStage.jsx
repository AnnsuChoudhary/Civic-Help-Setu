import { ArrowRight, CheckCircle2, HelpCircle, Lightbulb, XCircle } from 'lucide-react';
import {
  GAME_MODES,
  evaluateImpactMappingStage,
  getAvailableHintsForStage,
} from '../../services/schemeChangeImpactService';

export default function ImpactMappingStage({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  onSelectAnswer,
  onSubmitMapping,
  onRevealHint,
  onAdvance,
}) {
  if (!stage || stage.kind !== 'impact_mapping') return null;

  const answers = session.impactAnswers || {};
  const allAnswered = (stage.items || []).every((item) => Boolean(answers[item.id]));
  const evaluation = session.impactSubmitted
    ? evaluateImpactMappingStage(stage, answers)
    : null;
  const sourceById = new Map((scenario?.sources || []).map((s) => [s.id, s]));
  const visibleHints = getAvailableHintsForStage(scenario, stage.id, session);
  const hasMoreHints =
    session.mode !== GAME_MODES.GUIDED &&
    Array.isArray(stage.hints) &&
    visibleHints.length < stage.hints.length;

  return (
    <section className="sci-card sci-stage-card" aria-labelledby="sci-stage-heading">
      <div className="sci-stage-header">
        <h2 id="sci-stage-heading" tabIndex={-1} className="sci-stage-title">
          {isPlainLanguage ? stage.plainTitle || stage.title : stage.title}
        </h2>
        <p className="sci-stage-prompt">
          {isPlainLanguage ? stage.plainPrompt || stage.prompt : stage.prompt}
        </p>
      </div>

      {(visibleHints.length > 0 || hasMoreHints) && (
        <div className="sci-hints-box">
          <div className="sci-hints-header">
            <span className="sci-hints-title">
              <Lightbulb size={15} aria-hidden="true" />
              {session.mode === GAME_MODES.GUIDED ? 'Guided Rule Hints' : 'Optional Practice Hints'}
            </span>
            {hasMoreHints && (
              <button
                type="button"
                className="sci-btn-secondary sci-btn-sm"
                onClick={() => onRevealHint(stage.id)}
              >
                <HelpCircle size={14} aria-hidden="true" /> Reveal Practice Hint
              </button>
            )}
          </div>
          {visibleHints.length > 0 && (
            <ul className="sci-hint-list">
              {visibleHints.map((h) => (
                <li key={h.id}>{isPlainLanguage ? h.plainText || h.text : h.text}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="sci-mapping-list">
        {(stage.items || []).map((item) => {
          const currentVal = answers[item.id] || '';
          const result = evaluation?.results?.find((r) => r.itemId === item.id);
          const src = item.sourceId ? sourceById.get(item.sourceId) : null;
          const selectId = `sci-map-${item.id}`;

          return (
            <div key={item.id} className="sci-mapping-row">
              <div className="sci-mapping-info">
                <label htmlFor={selectId} className="sci-mapping-label">
                  {isPlainLanguage ? item.plainCaseLabel || item.caseLabel : item.caseLabel}
                </label>
                <p className="sci-muted-sm">{item.detail}</p>
              </div>
              <div className="sci-mapping-control">
                <select
                  id={selectId}
                  className="sci-select"
                  value={currentVal}
                  onChange={(e) => onSelectAnswer(item.id, e.target.value)}
                >
                  <option value="">-- Select Amendment Impact --</option>
                  {(stage.targets || []).map((tgt) => (
                    <option key={tgt.id} value={tgt.id}>
                      {isPlainLanguage ? tgt.plainLabel || tgt.label : tgt.label}
                    </option>
                  ))}
                </select>
              </div>

              {result && (
                <div
                  className={`sci-mapping-feedback ${
                    result.isCorrect ? 'feedback-ok' : 'feedback-review'
                  }`}
                  role="status"
                >
                  {result.isCorrect ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <XCircle size={16} aria-hidden="true" />
                  )}
                  <div>
                    <strong>
                      {result.isCorrect ? 'Matched:' : 'Suggested impact:'}{' '}
                      {
                        stage.targets.find((t) => t.id === result.correctTargetId)?.[
                          isPlainLanguage ? 'plainLabel' : 'label'
                        ]
                      }
                    </strong>
                    <p>{result.explanation}</p>
                    {src && (
                      <p className="sci-cite-line">
                        Cited Rule: {src.referenceCode || src.id} ({src.sourceVersion}, Effective{' '}
                        {src.effectiveDate})
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="sci-stage-actions">
        <button
          type="button"
          className="sci-btn-primary"
          disabled={!allAnswered}
          onClick={() => onSubmitMapping(stage.id)}
        >
          Check Impact Mapping
        </button>

        {session.impactSubmitted && (
          <button type="button" className="sci-btn-secondary" onClick={onAdvance}>
            Continue to Next Step <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {evaluation && (
        <div className="sci-outcome-banner" role="status" aria-live="polite">
          <strong>
            Mapping Summary: {evaluation.correctCount} of {evaluation.totalCount} matched (+
            {evaluation.earnedPoints} alignment points)
          </strong>
          <p className="sci-muted-sm">
            Practice feedback only — never a legal eligibility determination or official assessment.
          </p>
        </div>
      )}
    </section>
  );
}
