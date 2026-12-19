import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Copy, ShieldCheck } from 'lucide-react';
import {
  buildSyntheticDiagnosticSummary,
  evaluateSupportReadiness,
  selectPlainOrStandard,
} from '../../services/serviceReliabilityQuestService.js';

export default function QuestSupportStage({
  scenario,
  runState,
  isPlainLanguage = false,
  onSelectRetry,
  onSelectSupport,
  onToggleChecklist,
  onCheckSupport,
  onPrevStage,
  onCompleteQuest,
  onAnnounce,
}) {
  const [copied, setCopied] = useState(false);
  const stage = scenario.supportStage;
  const checkedSet = new Set(runState.safetyChecklistIds || []);
  const supportEval = runState.supportChecked
    ? evaluateSupportReadiness(
        scenario,
        runState.selectedRetryId,
        runState.selectedSupportId,
        runState.safetyChecklistIds
      )
    : null;

  const syntheticSummary = buildSyntheticDiagnosticSummary(scenario, runState);

  const handleCopySummary = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(syntheticSummary);
      }
      setCopied(true);
      onAnnounce?.('Copied PII-free synthetic diagnostic summary.');
    } catch {
      onAnnounce?.('Clipboard unavailable; you can select and copy the summary text manually.');
    }
  };

  return (
    <div className="srq-stage-body">
      <p className="srq-muted">
        {selectPlainOrStandard(stage.prompt, stage.plainPrompt, isPlainLanguage)}
      </p>

      <fieldset className="srq-fieldset">
        <legend className="srq-legend">Safe retry strategy (5 learning points)</legend>
        <div className="srq-option-list">
          {stage.retryOptions.map((opt) => {
            const selected = runState.selectedRetryId === opt.id;
            return (
              <label
                key={opt.id}
                htmlFor={`srq-retry-${opt.id}`}
                className={`srq-option-card${selected ? ' srq-option-card--selected' : ''}`}
              >
                <input
                  id={`srq-retry-${opt.id}`}
                  type="radio"
                  name="srq-retry-option"
                  value={opt.id}
                  checked={selected}
                  onChange={() => onSelectRetry(opt.id)}
                />
                <span className="srq-option-content">
                  <strong>{selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}</strong>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="srq-fieldset">
        <legend className="srq-legend">Official support / escalation path (5 learning points)</legend>
        <div className="srq-option-list">
          {stage.supportPaths.map((opt) => {
            const selected = runState.selectedSupportId === opt.id;
            return (
              <label
                key={opt.id}
                htmlFor={`srq-support-${opt.id}`}
                className={`srq-option-card${selected ? ' srq-option-card--selected' : ''}`}
              >
                <input
                  id={`srq-support-${opt.id}`}
                  type="radio"
                  name="srq-support-path"
                  value={opt.id}
                  checked={selected}
                  onChange={() => onSelectSupport(opt.id)}
                />
                <span className="srq-option-content">
                  <strong>{selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}</strong>
                  {opt.expectedResponseWindow && (
                    <span className="srq-muted">
                      Timeline note: {opt.expectedResponseWindow}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="srq-fieldset">
        <legend className="srq-legend">Pre-support safety checklist (5 learning points)</legend>
        <div className="srq-checkbox-list">
          {stage.safetyChecklist.map((item) => {
            const checked = checkedSet.has(item.id);
            return (
              <label
                key={item.id}
                htmlFor={`srq-chk-${item.id}`}
                className={`srq-checkbox-card${checked ? ' srq-checkbox-card--selected' : ''}`}
              >
                <input
                  id={`srq-chk-${item.id}`}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleChecklist(item.id)}
                />
                <span>
                  {selectPlainOrStandard(item.label, item.plainLabel, isPlainLanguage)}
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
          onClick={onCheckSupport}
          disabled={!runState.selectedRetryId || !runState.selectedSupportId}
        >
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Check Retry &amp; Support Readiness</span>
        </button>
      </div>

      {supportEval && supportEval.isComplete && (
        <div
          className="srq-feedback-panel srq-feedback-panel--good"
          role="status"
          aria-live="polite"
        >
          <div className="srq-row-between">
            <h3 className="srq-feedback-title">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Retry &amp; Support Review</span>
            </h3>
            <span className="srq-pill srq-pill--neutral">
              {supportEval.points} / {supportEval.maxPoints} learning pts
            </span>
          </div>
          {supportEval.retryEvaluation && (
            <p className="srq-feedback-text">
              <strong>Retry choice:</strong>{' '}
              {selectPlainOrStandard(
                supportEval.retryEvaluation.reasoning,
                supportEval.retryEvaluation.plainReasoning,
                isPlainLanguage
              )}
            </p>
          )}
          {supportEval.supportEvaluation && (
            <p className="srq-feedback-text">
              <strong>Support path:</strong>{' '}
              {selectPlainOrStandard(
                supportEval.supportEvaluation.reasoning,
                supportEval.supportEvaluation.plainReasoning,
                isPlainLanguage
              )}
            </p>
          )}
          <p className="srq-muted">
            Safety checklist completed: {supportEval.checklistCompletedCount} of{' '}
            {supportEval.requiredChecklistTotal}
          </p>
        </div>
      )}

      <div className="srq-summary-box">
        <div className="srq-row-between">
          <h3 className="srq-subhead">PII-Free Practice Ticket Summary</h3>
          <button
            type="button"
            className="srq-btn srq-btn--ghost srq-btn--sm"
            onClick={handleCopySummary}
          >
            <Copy size={14} aria-hidden="true" />
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
        </div>
        <pre className="srq-code-block" aria-label="Synthetic diagnostic summary">
          {syntheticSummary}
        </pre>
      </div>

      <div className="srq-actions-row srq-actions-split">
        <button type="button" className="srq-btn srq-btn--ghost" onClick={onPrevStage}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Safe Next Step</span>
        </button>
        <button
          type="button"
          className="srq-btn srq-btn--primary"
          onClick={onCompleteQuest}
          disabled={!runState.selectedRetryId || !runState.selectedSupportId}
        >
          <span>View Learning Debrief</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
