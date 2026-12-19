import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle } from 'lucide-react';
import {
  FAILURE_CATEGORIES,
  FAILURE_CATEGORY_IDS,
} from '../../services/serviceReliabilitySchemas.js';
import {
  evaluateDiagnosis,
  selectPlainOrStandard,
} from '../../services/serviceReliabilityQuestService.js';

export default function QuestDiagnosisStage({
  scenario,
  runState,
  isPlainLanguage = false,
  onSelectCategory,
  onToggleEvidence,
  onCheckDiagnosis,
  onPrevStage,
  onNextStage,
}) {
  const clues = Array.isArray(scenario?.evidenceClues) ? scenario.evidenceClues : [];
  const citedSet = new Set(runState.citedEvidenceIds || []);
  const diagnosisEval = runState.diagnosisChecked
    ? evaluateDiagnosis(scenario, runState.selectedCategory, runState.citedEvidenceIds)
    : null;

  return (
    <div className="srq-stage-body">
      <fieldset className="srq-fieldset">
        <legend className="srq-legend">
          {isPlainLanguage
            ? 'Which layer caused the problem?'
            : 'Identify the primary root-cause category (40 learning points)'}
        </legend>
        <div className="srq-option-grid">
          {FAILURE_CATEGORY_IDS.map((catId) => {
            const meta = FAILURE_CATEGORIES[catId];
            const selected = runState.selectedCategory === catId;
            return (
              <label
                key={catId}
                htmlFor={`srq-cat-${catId}`}
                className={`srq-option-card${selected ? ' srq-option-card--selected' : ''}`}
              >
                <input
                  id={`srq-cat-${catId}`}
                  type="radio"
                  name="srq-root-cause"
                  value={catId}
                  checked={selected}
                  onChange={() => onSelectCategory(catId)}
                />
                <span className="srq-option-content">
                  <strong>
                    {selectPlainOrStandard(meta.label, meta.plainLabel, isPlainLanguage)}
                  </strong>
                  <span className="srq-muted">
                    {selectPlainOrStandard(
                      meta.shortDescription,
                      meta.plainDescription,
                      isPlainLanguage
                    )}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="srq-fieldset">
        <legend className="srq-legend">
          {isPlainLanguage
            ? `Tick the clue(s) that prove your answer (aim for at least ${scenario.diagnosis.minEvidenceRequired})`
            : `Cite supporting evidence clues (${scenario.diagnosis.minEvidenceRequired} needed for full 20 evidence points)`}
        </legend>
        <div className="srq-checkbox-grid">
          {clues.map((clue) => {
            const checked = citedSet.has(clue.id);
            return (
              <label
                key={clue.id}
                htmlFor={`srq-cite-${clue.id}`}
                className={`srq-checkbox-card${checked ? ' srq-checkbox-card--selected' : ''}`}
              >
                <input
                  id={`srq-cite-${clue.id}`}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleEvidence(clue.id)}
                />
                <span>
                  <strong>{clue.id}</strong> —{' '}
                  {selectPlainOrStandard(clue.title, clue.plainTitle, isPlainLanguage)}
                  <span className="srq-muted srq-block">{clue.channelLabel}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="srq-actions-row">
        <button
          type="button"
          className="srq-btn srq-btn--secondary"
          onClick={onCheckDiagnosis}
          disabled={!runState.selectedCategory}
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>Check Diagnosis &amp; Evidence</span>
        </button>
      </div>

      {diagnosisEval && (
        <div
          className={`srq-feedback-panel ${diagnosisEval.isCorrect ? 'srq-feedback-panel--good' : 'srq-feedback-panel--learn'}`}
          role="status"
          aria-live="polite"
        >
          <div className="srq-row-between">
            <h3 className="srq-feedback-title">
              {diagnosisEval.isCorrect ? (
                <CheckCircle2 size={18} aria-hidden="true" />
              ) : (
                <HelpCircle size={18} aria-hidden="true" />
              )}
              <span>
                {diagnosisEval.isCorrect
                  ? 'Root cause matches the evidence'
                  : 'Good hypothesis — let’s compare the clues closely'}
              </span>
            </h3>
            <span className="srq-pill srq-pill--neutral">
              {diagnosisEval.totalPoints} / {diagnosisEval.maxTotalPoints} learning pts
            </span>
          </div>

          <p className="srq-feedback-text">
            {selectPlainOrStandard(
              diagnosisEval.reasoning,
              diagnosisEval.plainReasoning,
              isPlainLanguage
            )}
          </p>

          <p className="srq-muted">
            <strong>Diagnosis score:</strong> {diagnosisEval.diagnosisPoints}/{diagnosisEval.maxDiagnosisPoints} •{' '}
            <strong>Evidence citation score:</strong> {diagnosisEval.evidencePoints}/{diagnosisEval.maxEvidencePoints} •{' '}
            <strong>Clues referenced:</strong> {diagnosisEval.evidenceRefs.join(', ') || 'none'}
          </p>

          {diagnosisEval.missingEvidenceIds.length > 0 && (
            <p className="srq-muted">
              <strong>Also worth citing:</strong> {diagnosisEval.missingEvidenceIds.join(', ')}
            </p>
          )}
          {diagnosisEval.irrelevantEvidenceIds.length > 0 && (
            <p className="srq-muted">
              <strong>Clues that are neutral or distractions:</strong>{' '}
              {diagnosisEval.irrelevantEvidenceIds.join(', ')}
            </p>
          )}
        </div>
      )}

      <div className="srq-actions-row srq-actions-split">
        <button type="button" className="srq-btn srq-btn--ghost" onClick={onPrevStage}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Clues</span>
        </button>
        <button
          type="button"
          className="srq-btn srq-btn--primary"
          onClick={onNextStage}
          disabled={!runState.selectedCategory}
        >
          <span>Continue to Safe Next Step</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
