import { AlertTriangle, CheckCircle2, Lock, UserCheck } from 'lucide-react';
import {
  EXPORT_TECHNIQUES,
  HUMAN_REVIEW_DECISIONS,
  evaluateExportChecks,
} from '../../services/evidenceRedactionService';

export default function ExportCheckPanel({
  scenario,
  session,
  isPlainLanguage = false,
  noteWarning = null,
  onExportTechniqueChange,
  onMetadataScrubChange,
  onHumanReviewChange,
}) {
  const exportEval = evaluateExportChecks(scenario, session);

  return (
    <section aria-labelledby="export-check-heading" className="redaction-puzzle__card">
      <div className="redaction-puzzle__header-row">
        <div>
          <span className="redaction-puzzle__badge">
            <Lock size={14} aria-hidden="true" />
            Step 2 · Irreversible Export &amp; Human Review Gate
          </span>
          <h2 id="export-check-heading" style={{ margin: '0.45rem 0 0.25rem', fontSize: '1.15rem' }}>
            Pre-Release Export Hygiene &amp; Human Sign-Off
          </h2>
        </div>
        <span
          className={`redaction-puzzle__badge ${
            exportEval.readyForRelease
              ? 'redaction-puzzle__badge--verified'
              : 'redaction-puzzle__badge--stale'
          }`}
        >
          {exportEval.passedCount} / {exportEval.totalChecks} Gate Checks Passed
        </span>
      </div>

      <fieldset className="redaction-puzzle__fieldset">
        <legend className="redaction-puzzle__legend">
          1. Choose Export Redaction Technique
        </legend>
        {EXPORT_TECHNIQUES.map((tech) => (
          <label key={tech.id} className="redaction-puzzle__option-label">
            <input
              type="radio"
              name={`export-tech-${scenario.slug}`}
              value={tech.id}
              checked={session.exportTechniqueId === tech.id}
              onChange={() => onExportTechniqueChange(tech.id)}
            />
            <span>{isPlainLanguage ? tech.plainLanguageLabel : tech.label}</span>
          </label>
        ))}
      </fieldset>

      <div className="redaction-puzzle__fieldset">
        <label className="redaction-puzzle__option-label">
          <input
            type="checkbox"
            checked={Boolean(session.metadataScrubbed)}
            onChange={(e) => onMetadataScrubChange(e.target.checked)}
          />
          <span>
            {isPlainLanguage
              ? '2. Confirm hidden file properties, comment history, tracked edits, and photo GPS tags are removed'
              : '2. Confirm document metadata, tracked changes, revision logs, comments, and EXIF coordinates are stripped before export'}
          </span>
        </label>
      </div>

      <div className="redaction-puzzle__card" style={{ margin: '0.85rem 0' }}>
        <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Automated Irreversible Export Verification</h3>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {exportEval.checks.map((chk) => (
            <li
              key={chk.id}
              style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', margin: '0.45rem 0' }}
            >
              {chk.passed ? (
                <CheckCircle2 size={17} aria-hidden="true" style={{ color: '#10b981', flexShrink: 0, marginTop: '0.2rem' }} />
              ) : (
                <AlertTriangle size={17} aria-hidden="true" style={{ color: '#f59e0b', flexShrink: 0, marginTop: '0.2rem' }} />
              )}
              <div>
                <p style={{ margin: 0, fontWeight: 600 }}>
                  {isPlainLanguage ? chk.plainLanguageLabel : chk.label}
                </p>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {chk.detail}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <fieldset className="redaction-puzzle__fieldset">
        <legend className="redaction-puzzle__legend" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <UserCheck size={16} aria-hidden="true" />
          3. Human Review Sign-Off Decision
        </legend>
        {HUMAN_REVIEW_DECISIONS.map((dec) => (
          <label key={dec.id} className="redaction-puzzle__option-label">
            <input
              type="radio"
              name={`human-review-${scenario.slug}`}
              value={dec.id}
              checked={session.humanReviewDecisionId === dec.id}
              onChange={() => onHumanReviewChange({ decisionId: dec.id })}
            />
            <span>{isPlainLanguage ? dec.plainLanguageLabel : dec.label}</span>
          </label>
        ))}

        <div style={{ marginTop: '0.75rem' }}>
          <label htmlFor={`reviewer-note-${scenario.slug}`} style={{ display: 'block', fontWeight: 600, marginBottom: '0.3rem' }}>
            Optional Reviewer Audit Note (Synthetic Practice Only — No Real PII)
          </label>
          <input
            id={`reviewer-note-${scenario.slug}`}
            type="text"
            className="redaction-puzzle__input"
            style={{ maxWidth: '100%' }}
            value={session.humanReviewerNote || ''}
            onChange={(e) => onHumanReviewChange({ note: e.target.value })}
            placeholder="e.g. Verified dates intact; indirect witness landmark generalized"
          />
          {noteWarning && (
            <p className="redaction-puzzle__banner redaction-puzzle__banner--error" role="alert">
              {noteWarning}
            </p>
          )}
        </div>
      </fieldset>
    </section>
  );
}
