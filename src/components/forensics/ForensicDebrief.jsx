import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import { computeDebrief, LAB_MODES } from '../../services/civicForensicsLabService';

export default function ForensicDebrief({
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
    <section aria-labelledby="debrief-heading" className="forensics-lab__card forensics-lab__card--highlight">
      <div className="forensics-lab__header-row">
        <div>
          <span className="forensics-lab__badge forensics-lab__badge--verified">
            <Award size={14} aria-hidden="true" />
            Investigation Debrief
          </span>
          <h2 id="debrief-heading" ref={headingRef} tabIndex={-1} style={{ margin: '0.45rem 0 0.25rem' }}>
            Case Debrief: {scenario.title}
          </h2>
        </div>
        <span className="forensics-lab__badge">
          Mode: {debrief.mode === LAB_MODES.PRACTICE ? 'Practice (Untimed)' : 'Investigation'}
        </span>
      </div>

      <div className="forensics-lab__banner forensics-lab__banner--warn" role="note">
        <strong>Educational Simulation Only:</strong> {debrief.educationalDisclaimer}
      </div>

      <div className="forensics-lab__grid">
        <div className="forensics-lab__card" style={{ margin: 0 }}>
          <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Evidence-Tracing Summary</h3>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Decisions aligned with primary records:</strong> {debrief.preferredDecisions} of {debrief.totalDecisions} ({debrief.accuracyPercent}%)
          </p>
          {debrief.mode === LAB_MODES.INVESTIGATION ? (
            <p style={{ margin: '0.25rem 0' }}>
              <strong>Educational Practice Score:</strong> {debrief.score} / {debrief.maxScore}
            </p>
          ) : (
            <p style={{ margin: '0.25rem 0' }}>
              <strong>Practice Mode:</strong> Untimed learning run with zero competitive scoring pressure.
            </p>
          )}
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Records Inspected:</strong> {debrief.inspectedCount} of {debrief.totalRecords} &middot;{' '}
            <strong>Non-primary Records Flagged:</strong> {debrief.accurateFlagCount}
          </p>
        </div>

        <div className="forensics-lab__card" style={{ margin: 0 }}>
          <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Confidence Calibration</h3>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Final Evidence Confidence:</strong> {debrief.confidenceScore}%
          </p>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Calibration Pattern:</strong> {debrief.calibrationLabel}
          </p>
          <p style={{ margin: '0.25rem 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {debrief.tookRemedialBranch
              ? 'You completed an extra provenance-check branch to verify document supersession.'
              : 'You followed the direct primary-record verification trail.'}
          </p>
        </div>
      </div>

      <div className="forensics-lab__card">
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>What Happened &amp; Why Primary Sources Matter</h3>
        <p>{scenario.debrief.summary}</p>
        <h4 style={{ fontSize: '0.98rem', marginBottom: '0.4rem' }}>Why primary sources matter here</h4>
        <ul style={{ paddingLeft: '1.25em', margin: '0 0 0.75rem' }}>
          {scenario.debrief.whyPrimarySourcesMatter.map((line) => (
            <li key={line} style={{ margin: '0.3rem 0' }}>{line}</li>
          ))}
        </ul>

        <h4 style={{ fontSize: '0.98rem', marginBottom: '0.4rem' }}>Key habits to apply to real civic claims</h4>
        <ul style={{ paddingLeft: '1.25em', margin: '0 0 0.75rem' }}>
          {scenario.debrief.keyTakeaways.map((item) => (
            <li key={item} style={{ margin: '0.3rem 0' }}>{item}</li>
          ))}
        </ul>

        <h4 style={{ fontSize: '0.98rem', marginBottom: '0.4rem' }}>Provenance verification checklist</h4>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {scenario.debrief.provenanceChecklist.map((chk) => (
            <li key={chk} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem', margin: '0.3rem 0' }}>
              <CheckCircle2 size={16} aria-hidden="true" style={{ marginTop: '0.2rem', flexShrink: 0 }} />
              <span>{chk}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="forensics-lab__card">
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Stage-by-Stage Evidence Trail</h3>
        <ol style={{ paddingLeft: '1.25em', margin: 0 }}>
          {session.decisions.map((d) => (
            <li key={d.stageId} style={{ margin: '0.65rem 0' }}>
              <p style={{ margin: 0, fontWeight: 700 }}>{d.stageObjective}</p>
              <p style={{ margin: '0.2rem 0' }}>
                <strong>Your choice ({d.confidence} confidence):</strong>{' '}
                {isPlainLanguage ? d.plainLanguageOptionLabel : d.optionLabel} —{' '}
                <span className={`forensics-lab__badge ${d.isPreferred ? 'forensics-lab__badge--verified' : 'forensics-lab__badge--stale'}`}>
                  {d.isPreferred ? 'Preferred forensic path' : 'Alternative / Pitfall'}
                </span>
              </p>
              <p style={{ margin: '0.2rem 0', fontSize: '0.92rem' }}>
                <strong>Reasoning:</strong> {isPlainLanguage ? d.plainLanguageReasoning : d.reasoning}
              </p>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <strong>Supporting evidence:</strong> {d.evidenceCitation}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="forensics-lab__controls-row">
        <button type="button" className="btn btn-primary forensics-lab__btn" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          Restart Scenario
        </button>
        {hasSavedProgress && (
          <button type="button" className="btn btn-secondary forensics-lab__btn" onClick={onClearSaved}>
            <ShieldCheck size={16} aria-hidden="true" />
            Clear Saved Progress
          </button>
        )}
        <Link to="/learn/forensics-lab" className="btn btn-secondary forensics-lab__btn">
          All Forensics Lab Cases
        </Link>
      </div>
    </section>
  );
}
