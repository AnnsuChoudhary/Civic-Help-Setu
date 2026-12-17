import { AlertTriangle, CheckCircle2, Eye, FileWarning, ShieldAlert } from 'lucide-react';
import {
  CLAUSE_RISK_LABELS,
  computeClauseDiagnostics,
  HAZARD_CATEGORY_LABELS,
} from '../../services/translationTournamentService.js';

export default function NoticeComparisonBoard({
  scenario,
  inspectedClauses = [],
  clauseCorrections = {},
  onToggleInspect,
  isPlainLanguage = false,
}) {
  if (!scenario) return null;

  const clauses = scenario.clausePairs || [];
  const diagnostics = computeClauseDiagnostics(scenario);
  const inspectedSet = new Set(inspectedClauses);

  return (
    <section className="tqt-card tqt-board" aria-labelledby="tqt-board-heading">
      <div className="tqt-board-head">
        <div>
          <h2 id="tqt-board-heading" className="tqt-section-title">
            Side-by-Side Notice Comparison Board
          </h2>
          <p className="tqt-muted">
            Compare the approved source clause against the unverified machine-translated draft and
            its semantic back-translation. Flag any clause to inspect what meaning was lost.
          </p>
        </div>
        <div className="tqt-diag-pills" aria-label="Notice translation diagnostics">
          <span className="tqt-diag-pill tqt-diag-pill--danger">
            {diagnostics.criticalInversionCount} Critical Inversion(s)
          </span>
          <span className="tqt-diag-pill tqt-diag-pill--warn">
            {diagnostics.highAmbiguityCount} High Ambiguity
          </span>
          <span className="tqt-diag-pill tqt-diag-pill--ok">
            {diagnostics.meaningPreservationPct}% Meaning Preserved
          </span>
        </div>
      </div>

      <div className="tqt-lang-legend">
        <span>
          <strong>Source:</strong> {scenario.sourceLanguage}
        </span>
        <span>
          <strong>Draft Under Audit:</strong> {scenario.targetLanguage}
        </span>
      </div>

      <ul className="tqt-clause-list">
        {clauses.map((clause) => {
          const isInspected = inspectedSet.has(clause.id);
          const isCritical = clause.riskStatus === 'critical_inversion';
          const isAmbiguous = clause.riskStatus === 'high_ambiguity';
          const selectedCorrectionId = clauseCorrections?.[clause.id];
          const selectedCorrection = clause.correctionOptions?.find(
            (opt) => opt.id === selectedCorrectionId
          );

          const sourceDisplay = isPlainLanguage
            ? clause.plainLanguageSource || clause.sourceText
            : clause.sourceText;
          const explanationDisplay = isPlainLanguage
            ? clause.plainLanguageLossExplanation || clause.lossExplanation
            : clause.lossExplanation;

          const badgeClass = isCritical
            ? 'tqt-badge--danger'
            : isAmbiguous
              ? 'tqt-badge--warn'
              : 'tqt-badge--ok';

          return (
            <li
              key={clause.id}
              className={`tqt-clause-card is-${clause.riskStatus} ${isInspected ? 'is-inspected' : ''}`}
            >
              <div className="tqt-clause-top">
                <div className="tqt-clause-title-row">
                  <strong>{clause.clauseRef}</strong>
                  <span className={`tqt-badge ${badgeClass}`}>
                    {isCritical ? (
                      <ShieldAlert size={13} aria-hidden="true" />
                    ) : isAmbiguous ? (
                      <AlertTriangle size={13} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={13} aria-hidden="true" />
                    )}
                    {CLAUSE_RISK_LABELS[clause.riskStatus] || clause.riskStatus}
                  </span>
                  <span className="tqt-badge tqt-badge--neutral">
                    {HAZARD_CATEGORY_LABELS[clause.hazardCategory] || clause.hazardCategory}
                  </span>
                </div>

                <button
                  type="button"
                  className="tqt-btn tqt-btn--secondary tqt-btn--sm"
                  onClick={() => onToggleInspect?.(clause.id)}
                  aria-pressed={isInspected}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>{isInspected ? 'Hide Clause Audit' : 'Inspect Meaning Loss'}</span>
                </button>
              </div>

              <div className="tqt-compare-grid">
                <div className="tqt-compare-col tqt-compare-col--source">
                  <div className="tqt-col-label">
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>Approved Source Text (Verified)</span>
                  </div>
                  <p>{sourceDisplay}</p>
                </div>

                <div className="tqt-compare-col tqt-compare-col--mt">
                  <div className="tqt-col-label">
                    <FileWarning size={13} aria-hidden="true" />
                    <span>
                      Machine-Translated Draft (
                      {clause.verificationStatus === 'verified' ? 'Verified' : 'UNVERIFIED'})
                    </span>
                  </div>
                  <p>{clause.machineTranslatedText}</p>
                  <p className="tqt-backtrans">
                    <strong>Back-translation:</strong> {clause.backTranslation}
                  </p>
                </div>
              </div>

              {selectedCorrection && (
                <div className="tqt-selected-fix" role="status">
                  <strong>Drafted Human-Review Fix:</strong> {selectedCorrection.label} —{' '}
                  <span>{selectedCorrection.proposedText}</span>
                </div>
              )}

              {isInspected && (
                <div className="tqt-clause-audit-detail" role="region" aria-label={`Audit notes for ${clause.clauseRef}`}>
                  <strong>Meaning-Loss Audit:</strong> {explanationDisplay}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
