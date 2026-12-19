import { CheckCircle2, Eye, ShieldAlert, ArrowRight } from 'lucide-react';
import {
  detectSensitiveInput,
  evaluateEvidenceInspection,
  selectPlainOrStandard,
} from '../../services/serviceReliabilityQuestService.js';

export default function QuestEvidenceStage({
  scenario,
  runState,
  isPlainLanguage = false,
  onToggleInspect,
  onInspectAll,
  onNoteChange,
  onNextStage,
}) {
  const clues = Array.isArray(scenario?.evidenceClues) ? scenario.evidenceClues : [];
  const inspectedSet = new Set(runState.inspectedClueIds || []);
  const inspection = evaluateEvidenceInspection(scenario, runState.inspectedClueIds);
  const noteCheck = detectSensitiveInput(runState.learnerNote || '');

  return (
    <div className="srq-stage-body">
      <div className="srq-symptom-box">
        <p className="srq-symptom-eyebrow">Observed Service Journey</p>
        <p className="srq-symptom-text">
          {selectPlainOrStandard(
            scenario.journeySummary,
            scenario.plainJourneySummary,
            isPlainLanguage
          )}
        </p>
        <p className="srq-symptom-banner">
          {selectPlainOrStandard(
            scenario.symptomBanner,
            scenario.plainSymptomBanner,
            isPlainLanguage
          )}
        </p>
      </div>

      <div className="srq-row-between">
        <p className="srq-muted">
          Inspect each diagnostic channel below. Marked inspected:{' '}
          <strong>
            {inspection.inspectedCount} of {inspection.totalClues}
          </strong>
        </p>
        <button
          type="button"
          className="srq-btn srq-btn--secondary srq-btn--sm"
          onClick={() => {
            if (typeof onInspectAll === 'function') {
              onInspectAll();
            }
          }}
        >
          <Eye size={15} aria-hidden="true" />
          <span>Mark all inspected</span>
        </button>
      </div>

      <div className="srq-clue-grid">
        {clues.map((clue) => {
          const isInspected = inspectedSet.has(clue.id);
          return (
            <article
              key={clue.id}
              className={`srq-clue-card${isInspected ? ' srq-clue-card--inspected' : ''}`}
            >
              <div className="srq-clue-header">
                <span className="srq-pill srq-pill--channel">{clue.channelLabel}</span>
                <span className="srq-clue-id">{clue.id}</span>
              </div>

              <h3 className="srq-clue-title">
                {selectPlainOrStandard(clue.title, clue.plainTitle, isPlainLanguage)}
              </h3>

              <p className="srq-clue-observed">
                <strong>Observation:</strong> {clue.observedValue}
              </p>

              {isInspected ? (
                <div className="srq-clue-details">
                  <p className="srq-clue-summary">
                    {selectPlainOrStandard(
                      clue.technicalDetail || clue.plainSummary,
                      clue.plainSummary,
                      isPlainLanguage
                    )}
                  </p>
                  {isPlainLanguage && clue.technicalDetail && (
                    <p className="srq-clue-tech srq-muted">
                      <em>Extra detail: {clue.technicalDetail}</em>
                    </p>
                  )}
                </div>
              ) : (
                <p className="srq-muted">Select &ldquo;Inspect clue&rdquo; to read the full diagnostic explanation.</p>
              )}

              <div className="srq-clue-footer">
                <button
                  type="button"
                  className={`srq-btn srq-btn--sm ${isInspected ? 'srq-btn--ghost' : 'srq-btn--secondary'}`}
                  aria-pressed={isInspected}
                  onClick={() => onToggleInspect(clue.id)}
                >
                  {isInspected ? (
                    <>
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>Inspected</span>
                    </>
                  ) : (
                    <>
                      <Eye size={15} aria-hidden="true" />
                      <span>Inspect clue {clue.id}</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="srq-note-box">
        <label htmlFor="srq-learner-note" className="srq-label">
          Optional practice notes (do not enter personal data)
        </label>
        <p className="srq-muted srq-helper" id="srq-learner-note-help">
          Jot down non-personal observations like clue IDs (for example: &ldquo;Compare L1-C1 and L1-C3&rdquo;). Never type Aadhaar numbers, bank details, passwords, or OTPs.
        </p>
        <textarea
          id="srq-learner-note"
          className="srq-textarea"
          rows={3}
          value={runState.learnerNote || ''}
          aria-describedby="srq-learner-note-help"
          aria-invalid={noteCheck.hasSensitiveData}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="Example: Notice which channel shows a healthy signal vs a failure..."
        />
        {noteCheck.hasSensitiveData && (
          <div className="srq-banner srq-banner--danger" role="alert">
            <ShieldAlert size={18} aria-hidden="true" className="srq-banner-icon" />
            <div>
              <strong>Sensitive pattern blocked — remove before saving</strong>
              <p className="srq-banner-text">
                Detected: {noteCheck.matches.map((m) => m.label).join(', ')}. This practice tool never saves or needs real IDs, OTPs, passwords, or bank/UPI details.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="srq-actions-row">
        <button
          type="button"
          className="srq-btn srq-btn--primary"
          onClick={onNextStage}
        >
          <span>Continue to Diagnose Cause</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
