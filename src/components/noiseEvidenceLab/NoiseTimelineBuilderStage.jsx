import { ArrowDown, ArrowUp, CheckSquare, HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  detectSensitiveInput,
  selectPlainOrStandard,
} from '../../services/noiseEvidenceLabService.js';

export default function NoiseTimelineBuilderStage({
  scenario,
  orderedIds,
  includedIds,
  selectedReasonTags,
  rationaleText,
  hintsRevealed,
  guidedMode,
  isPlainLanguage,
  liveAnnouncement,
  onToggleInclude,
  onMoveEvent,
  onSetDirectPosition,
  onToggleReasonTag,
  onChangeRationale,
  onRevealHint,
  onBack,
  onSubmitTimeline,
  headingRef,
}) {
  const eventsById = Object.fromEntries(
    (scenario?.timelineEvents || []).map((ev) => [ev.id, ev])
  );
  const orderedEvents = orderedIds.map((id) => eventsById[id]).filter(Boolean);
  const includedSet = new Set(includedIds);
  const hints = scenario?.hints?.['timeline-builder'] || [];
  const visibleHintCount = guidedMode ? hints.length : hintsRevealed;

  const sensitiveCheck = detectSensitiveInput(rationaleText);
  const includedOrderedEvents = orderedEvents.filter((ev) => includedSet.has(ev.id));

  return (
    <section className="nne-card" aria-labelledby="nne-stage-heading">
      <div className="nne-stage-header">
        <div>
          <span className="nne-step-kicker">Step 4 of 5 · Responsible Complaint Timeline</span>
          <h2 id="nne-stage-heading" ref={headingRef} tabIndex={-1} className="nne-stage-title">
            Filter &amp; Sequence the Responsible Complaint Timeline
          </h2>
        </div>
        <button
          type="button"
          className="nne-btn nne-btn--secondary"
          onClick={onRevealHint}
          disabled={guidedMode || hintsRevealed >= hints.length}
        >
          <HelpCircle size={16} aria-hidden="true" />
          Hint ({visibleHintCount}/{hints.length})
        </button>
      </div>

      <p className="nne-muted">
        Select <strong>only</strong> safe, lawful, privacy-respecting observations to include in
        your practice timeline, and arrange included entries in chronological order using keyboard
        buttons or the position selector.
      </p>

      {visibleHintCount > 0 && (
        <div className="nne-hint-box" role="note" aria-label="Step 4 practice hints">
          <strong>Practice Hint:</strong>
          <ul>
            {hints.slice(0, visibleHintCount).map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <div className="nne-timeline-list" role="list" aria-label="Candidate timeline entries">
        {orderedEvents.map((ev, index) => {
          const isIncluded = includedSet.has(ev.id);
          return (
            <div
              key={ev.id}
              role="listitem"
              className={`nne-timeline-row ${isIncluded ? 'nne-timeline-row--included' : ''}`}
            >
              <div className="nne-timeline-main">
                <div className="nne-entry-legend">
                  <span className="nne-order-badge">#{index + 1}</span>
                  <strong>{selectPlainOrStandard(ev.title, ev.plainTitle, isPlainLanguage)}</strong>
                  <span className="nne-badge nne-badge--neutral">{ev.evidenceRef}</span>
                </div>
                <p className="nne-muted">{ev.contextNote}</p>
                <p className="nne-citation-line">
                  Timestamp: <strong>{ev.timestamp}</strong> · Source: <code>{ev.ruleSourceId}</code>
                </p>
              </div>

              <div className="nne-timeline-controls">
                <label className="nne-check-label">
                  <input
                    id={`nne-include-${ev.id}`}
                    type="checkbox"
                    checked={isIncluded}
                    onChange={() => onToggleInclude(ev.id)}
                  />
                  <span>Include in timeline</span>
                </label>

                <div className="nne-move-group">
                  <button
                    type="button"
                    className="nne-btn nne-btn--secondary nne-btn--sm"
                    onClick={() => onMoveEvent(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move up ${ev.timestamp}`}
                  >
                    <ArrowUp size={14} aria-hidden="true" /> Up
                  </button>
                  <button
                    type="button"
                    className="nne-btn nne-btn--secondary nne-btn--sm"
                    onClick={() => onMoveEvent(index, 1)}
                    disabled={index === orderedEvents.length - 1}
                    aria-label={`Move down ${ev.timestamp}`}
                  >
                    <ArrowDown size={14} aria-hidden="true" /> Down
                  </button>
                  <label htmlFor={`nne-pos-${ev.id}`} className="sr-only">
                    Timeline position for {ev.timestamp}
                  </label>
                  <select
                    id={`nne-pos-${ev.id}`}
                    value={index}
                    onChange={(e) => onSetDirectPosition(ev.id, Number(e.target.value))}
                  >
                    {orderedEvents.map((_, posIdx) => (
                      <option key={posIdx} value={posIdx}>
                        Pos {posIdx + 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reason Tags & PII-Guarded Cover Note */}
      <fieldset className="nne-entry-card">
        <legend className="nne-entry-legend">
          <span>Timeline Documentation Checks &amp; Optional Non-Identifying Note</span>
        </legend>

        <div className="nne-tag-grid">
          {(scenario?.reasonTags || []).map((tag) => {
            const active = selectedReasonTags.includes(tag.id);
            return (
              <label
                key={tag.id}
                className={`nne-radio-pill ${active ? 'nne-radio-pill--active' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => onToggleReasonTag(tag.id)}
                />
                <span>{tag.label}</span>
              </label>
            );
          })}
        </div>

        <div className="nne-note-field">
          <label htmlFor="nne-practice-note">
            Optional factual context note (synthetic practice only — never enter Aadhaar, PAN, OTPs,
            passwords, or bank/UPI details)
          </label>
          <textarea
            id="nne-practice-note"
            className="nne-textarea"
            rows={3}
            value={rationaleText}
            onChange={(e) => onChangeRationale(e.target.value)}
            placeholder="Example: Observed continuously from indoor apartment window facing public street; routed to official docket."
          />
          {sensitiveCheck.hasSensitiveData && (
            <div className="nne-warning-banner" role="alert">
              <ShieldAlert size={18} aria-hidden="true" />
              <span>
                Sensitive data blocked ({sensitiveCheck.matches.map((m) => m.label).join(', ')}).
                Remove personal numbers, OTPs, passwords, or bank/UPI details before finishing.
              </span>
            </div>
          )}
        </div>
      </fieldset>

      {/* Live Preview of Practice Timeline */}
      <div className="nne-preview-box" role="region" aria-label="Assembled practice timeline preview">
        <div className="nne-preview-head">
          <ShieldCheck size={16} aria-hidden="true" />
          <strong>
            Practice Timeline Preview ({includedOrderedEvents.length} entries selected · Synthetic
            Educational Draft)
          </strong>
        </div>
        {includedOrderedEvents.length === 0 ? (
          <p className="nne-muted">Select at least one safe factual entry above to preview the timeline.</p>
        ) : (
          <ol className="nne-preview-list">
            {includedOrderedEvents.map((ev) => (
              <li key={ev.id}>
                <strong>{ev.timestamp}</strong> — {selectPlainOrStandard(ev.title, ev.plainTitle, isPlainLanguage)}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="nne-stage-actions">
        <button type="button" className="nne-btn nne-btn--secondary" onClick={onBack}>
          Back to Step 3
        </button>
        <button
          type="button"
          className="nne-btn nne-btn--primary"
          onClick={onSubmitTimeline}
          disabled={includedOrderedEvents.length === 0 || sensitiveCheck.hasSensitiveData}
        >
          <CheckSquare size={16} aria-hidden="true" />
          Complete Timeline &amp; View Reasoning
        </button>
      </div>
    </section>
  );
}
