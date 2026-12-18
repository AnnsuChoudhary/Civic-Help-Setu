import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, RotateCcw } from 'lucide-react';
import { computeDebrief, GAME_MODES } from '../../services/evidenceRedactionService';

export default function RedactionDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  onRestart,
  onClearSaved,
  hasSavedProgress = false,
}) {
  const headingRef = useRef(null);
  const debrief = computeDebrief(scenario, session);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section
      aria-labelledby="redaction-debrief-heading"
      className="redaction-puzzle__card redaction-puzzle__card--highlight"
    >
      <div className="redaction-puzzle__header-row">
        <div>
          <span className="redaction-puzzle__badge redaction-puzzle__badge--verified">
            <Award size={14} aria-hidden="true" />
            Learning Debrief
          </span>
          <h2
            id="redaction-debrief-heading"
            ref={headingRef}
            tabIndex={-1}
            style={{ margin: '0.45rem 0 0.25rem' }}
          >
            Debrief: {isPlainLanguage ? scenario.plainLanguageTitle : scenario.title}
          </h2>
        </div>
        <span className="redaction-puzzle__badge">
          {debrief.mode === GAME_MODES.PRACTICE ? 'Untimed Practice Mode' : 'Guided Review Mode'}
        </span>
      </div>

      <div className="redaction-puzzle__banner redaction-puzzle__banner--warn" role="note">
        <strong>Educational Non-Determination Notice:</strong> {debrief.educationalDisclaimer}
      </div>

      <div className="redaction-puzzle__grid">
        <div className="redaction-puzzle__card" style={{ margin: 0 }}>
          <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Redaction &amp; Preservation Balance</h3>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Clause Accuracy:</strong> {debrief.redactionEval.correctCount} of {debrief.redactionEval.totalCount} clauses ({debrief.redactionEval.accuracyPercent}%)
          </p>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>PII &amp; Linkage Protection:</strong>{' '}
            {debrief.redactionEval.scan.isSafeToExport ? 'All personal & quasi-IDs protected' : 'Gaps remain in draft'}
          </p>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Public-Interest Dates &amp; Orders:</strong>{' '}
            {debrief.redactionEval.scan.preservesPublicInterest ? 'Preserved intact' : 'Some public facts hidden'}
          </p>
        </div>

        <div className="redaction-puzzle__card" style={{ margin: 0 }}>
          <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Export Hygiene &amp; Human Gate</h3>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Export Checks Passed:</strong> {debrief.exportEval.passedCount} of {debrief.exportEval.totalChecks}
          </p>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Branching Decisions:</strong> {debrief.optimalDecisions} of {debrief.totalDecisions} aligned with best practice
          </p>
          {debrief.mode === GAME_MODES.GUIDED ? (
            <p style={{ margin: '0.25rem 0' }}>
              <strong>Practice Score (Non-Competitive):</strong> {debrief.score} / {debrief.maxScore} ({debrief.accuracyPercent}%)
            </p>
          ) : (
            <p style={{ margin: '0.25rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Untimed Practice Mode focuses on reasoning and evidence feedback rather than score totals.
            </p>
          )}
        </div>
      </div>

      <div className="redaction-puzzle__card">
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Key Takeaways</h3>
        <p>{isPlainLanguage ? scenario.debrief.plainLanguageSummary : scenario.debrief.summary}</p>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {(isPlainLanguage ? scenario.debrief.plainLanguageTakeaways : scenario.debrief.keyPrinciples).map((item) => (
            <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem', margin: '0.35rem 0' }}>
              <CheckCircle2 size={16} aria-hidden="true" style={{ marginTop: '0.2rem', flexShrink: 0 }} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="redaction-puzzle__card">
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Clause-by-Clause Evidence Review</h3>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {debrief.redactionEval.items.map((item) => (
            <li key={item.segmentId} className="redaction-puzzle__card" style={{ margin: '0.55rem 0' }}>
              <p style={{ margin: 0, fontWeight: 700 }}>
                {item.label} — Chosen: <code>{item.chosenAction}</code> (Recommended: <code>{item.expectedAction}</code>)
              </p>
              <p style={{ margin: '0.25rem 0', fontSize: '0.92rem' }}>
                {isPlainLanguage ? item.plainLanguageExplanation : item.explanation}
              </p>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <strong>Citation:</strong> {item.citation}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="redaction-puzzle__card">
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Branching Decision Trail</h3>
        <ol style={{ paddingLeft: '1.25rem', margin: 0 }}>
          {(session.decisions || []).map((d) => (
            <li key={d.stageId} style={{ margin: '0.55rem 0' }}>
              <p style={{ margin: 0, fontWeight: 700 }}>
                {isPlainLanguage ? d.plainLanguageStageTitle : d.stageTitle}
              </p>
              <p style={{ margin: '0.2rem 0' }}>
                <strong>Choice:</strong> {isPlainLanguage ? d.plainLanguageOptionLabel : d.optionLabel}
              </p>
              <p style={{ margin: '0.2rem 0', fontSize: '0.9rem' }}>
                {isPlainLanguage ? d.plainLanguageExplanation : d.explanation}
              </p>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <strong>Citation:</strong> {d.citation}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="redaction-puzzle__controls-row">
        <button type="button" className="btn btn-primary redaction-puzzle__btn" onClick={onRestart}>
          <RotateCcw size={15} aria-hidden="true" />
          Restart Puzzle Level
        </button>

        {hasSavedProgress && (
          <button type="button" className="btn btn-secondary redaction-puzzle__btn" onClick={onClearSaved}>
            Delete Saved Progress for This Level
          </button>
        )}

        <Link to="/learn/civic-evidence-redaction-puzzle" className="btn btn-secondary redaction-puzzle__btn">
          All Redaction Levels
        </Link>
      </div>
    </section>
  );
}
