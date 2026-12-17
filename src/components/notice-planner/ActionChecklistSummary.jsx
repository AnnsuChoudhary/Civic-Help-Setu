import { useState } from 'react';
import { CheckSquare, Copy, Download, RotateCcw } from 'lucide-react';
import { buildTimelineSummaryText } from '../../services/noticeDeadlinePlannerService.js';

/**
 * Stage 4: Tailored action checklist, non-competitive learning reflection,
 * non-legal-determination disclaimer, and export/restart controls.
 */
export default function ActionChecklistSummary({
  scenario,
  sessionState,
  summary,
  plainLanguage,
  onToggleChecklist,
  onRestart,
  onBackToBranch,
}) {
  const [copyNote, setCopyNote] = useState('');
  const summaryText = buildTimelineSummaryText(scenario, sessionState, summary);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopyNote('Practice timeline summary copied.');
    } catch {
      setCopyNote('Clipboard is unavailable here; use Download summary instead.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${scenario.slug}-timeline-practice.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="ndp-card" aria-labelledby="ndp-checklist-stage-heading">
      <h2
        id="ndp-checklist-stage-heading"
        tabIndex={-1}
        style={{ marginTop: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
      >
        <CheckSquare size={18} aria-hidden="true" />
        Stage 4: Tailored Action Checklist &amp; Practice Reflection
      </h2>

      {/* Non-legal-determination notice */}
      <div className="ndp-banner ndp-banner--warning" role="note">
        <div>
          <strong>Not a legal determination:</strong> {summary.disclaimer}
        </div>
      </div>

      {/* Non-competitive feedback summary */}
      <div className="ndp-card" style={{ background: 'var(--bg-secondary)' }} role="status" aria-live="polite">
        <div className="ndp-title-row">
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{summary.feedbackTone}</h3>
          <span className="ndp-badge">Untimed Practice · No Ranking</span>
        </div>
        <p style={{ margin: '0.45rem 0' }}>
          Practice checks completed: <strong>{summary.totalScore} of {summary.maxScore}</strong> points across
          notice reading, verified rule calculation, and branching decisions ({summary.hintsUsed} hint
          {summary.hintsUsed === 1 ? '' : 's'} viewed, without penalty).
        </p>
        {summary.calculation.dueDate && (
          <p style={{ margin: 0, fontSize: '0.92rem' }}>
            Calculated target date: <strong>{summary.calculation.dueDate}</strong>
          </p>
        )}
      </div>

      {/* Interactive Action Checklist */}
      <fieldset style={{ border: 'none', padding: 0, margin: '1rem 0' }}>
        <legend style={{ fontWeight: 700, fontSize: '1.02rem', marginBottom: '0.35rem' }}>
          Prepared Action Checklist ({summary.checklist.completedCount} of {summary.checklist.totalCount} checked)
        </legend>
        <p style={{ marginTop: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Items below reflect the branches you explored. Never enter real Aadhaar, PAN, OTPs, passwords, or bank details.
        </p>
        {summary.checklist.items.map((item) => (
          <label key={item.id} className="ndp-checkbox-label">
            <input
              type="checkbox"
              checked={Boolean(sessionState.checklistTicks?.[item.id])}
              onChange={(e) => onToggleChecklist(item.id, e.target.checked)}
            />
            <div>
              <div>{plainLanguage ? item.plainLanguageLabel : item.label}</div>
              <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                [{item.category}] Evidence: {item.evidenceRef} · Source: {item.ruleCitation}
              </div>
            </div>
          </label>
        ))}
      </fieldset>

      <div className="ndp-actions">
        <button type="button" className="btn btn-primary ndp-btn" onClick={handleCopy}>
          <Copy size={16} aria-hidden="true" />
          Copy timeline summary
        </button>
        <button type="button" className="btn btn-secondary ndp-btn" onClick={handleDownload}>
          <Download size={16} aria-hidden="true" />
          Download summary (.txt)
        </button>
        <button type="button" className="btn btn-secondary ndp-btn" onClick={onBackToBranch}>
          Explore another branch
        </button>
        <button type="button" className="btn btn-secondary ndp-btn" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          Restart scenario
        </button>
      </div>

      {copyNote && (
        <p role="status" aria-live="polite" style={{ marginTop: '0.6rem', fontSize: '0.9rem' }}>
          {copyNote}
        </p>
      )}
    </section>
  );
}
