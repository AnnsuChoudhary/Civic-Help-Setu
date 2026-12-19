import { AlertTriangle, GitBranch, ShieldCheck } from 'lucide-react';
import {
  detectSensitiveInput,
  selectPlainOrStandard,
} from '../../services/emergencyRelayGameService.js';

export default function RelayBranchingStage({
  scenario,
  branchResolution,
  branchChoiceId,
  onSelectBranchChoice,
  safetyChecks,
  onToggleSafetyCheck,
  reflectionNote,
  onChangeReflectionNote,
  isPlainLanguage = false,
}) {
  const branch = branchResolution?.branch;
  const branchRuleSource = branchResolution?.ruleSource;
  const sensitiveCheck = detectSensitiveInput(reflectionNote);

  return (
    <section className="erg-card" aria-labelledby="erg-branching-heading">
      <h2 id="erg-branching-heading" className="erg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 3: Handle a Field Twist & Check Safety'
          : 'Stage 3: Branching Field Consequence & Non-PII Safety Check'}
      </h2>

      {branch && (
        <div className="erg-subcard erg-subcard--branch">
          <div className="erg-meta-row" style={{ marginBottom: '0.4rem' }}>
            <span className="erg-badge erg-badge--info">
              <GitBranch size={13} aria-hidden="true" />
              Deterministic Field Branch
            </span>
            {branchRuleSource && (
              <span>
                Rule: <code>{branchRuleSource.sourceVersion}</code> ({branchRuleSource.jurisdiction})
              </span>
            )}
          </div>
          <h3 className="erg-subheading" style={{ marginTop: '0.25rem' }}>
            {selectPlainOrStandard(branch.title, branch.plainTitle, isPlainLanguage)}
          </h3>
          <p>
            {selectPlainOrStandard(branch.situation, branch.plainSituation, isPlainLanguage)}
          </p>

          <fieldset className="erg-fieldset">
            <legend className="erg-legend">Choose your relay response</legend>
            {branch.options.map((opt) => {
              const inputId = `branch-opt-${opt.id}`;
              return (
                <label key={opt.id} htmlFor={inputId} className="erg-option-label">
                  <input
                    id={inputId}
                    type="radio"
                    name="relay-branch-option"
                    value={opt.id}
                    checked={branchChoiceId === opt.id}
                    onChange={() => onSelectBranchChoice(opt.id)}
                  />
                  <span>
                    {selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}
                  </span>
                </label>
              );
            })}
          </fieldset>
        </div>
      )}

      <div className="erg-subcard" style={{ marginTop: '1rem' }}>
        <h3 className="erg-subheading">
          <ShieldCheck size={16} aria-hidden="true" />
          Pre-Release Safety &amp; Anti-Harassment Checklist
        </h3>
        {(scenario?.safetyChecklist || []).map((item) => {
          const id = `safety-${item.id}`;
          return (
            <label key={item.id} htmlFor={id} className="erg-checkbox-label">
              <input
                id={id}
                type="checkbox"
                checked={Boolean(safetyChecks?.[item.id])}
                onChange={(e) => onToggleSafetyCheck(item.id, e.target.checked)}
              />
              <span>
                {selectPlainOrStandard(item.label, item.plainLabel, isPlainLanguage)}
              </span>
            </label>
          );
        })}
      </div>

      <div className="erg-subcard" style={{ marginTop: '1rem' }}>
        <div className="erg-field">
          <label htmlFor="erg-reflection-note">
            Optional plain-language practice summary (never enter real names, Aadhaar, OTPs, passwords, or bank details)
          </label>
          <textarea
            id="erg-reflection-note"
            className="erg-textarea"
            rows={3}
            value={reflectionNote}
            onChange={(e) => onChangeReflectionNote(e.target.value)}
            placeholder="Example: Sent short Hindi/Bengali SMS, placed ramp arrow signs, and debunked the fake fee rumor."
          />
        </div>

        {sensitiveCheck.hasSensitive && (
          <div className="erg-banner erg-banner--error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>Sensitive information blocked:</strong>
              <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.2rem' }}>
                {sensitiveCheck.matches.map((m) => (
                  <li key={m.code}>{m.message}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
