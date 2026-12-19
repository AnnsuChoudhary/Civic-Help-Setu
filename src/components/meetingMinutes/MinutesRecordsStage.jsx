import { useState } from 'react';
import { CheckCircle2, FileText, ShieldAlert } from 'lucide-react';
import { RECORD_TYPE_IDS, RECORD_TYPES } from '../../services/meetingMinutesSchemas.js';
import { detectSensitiveInput, selectPlainOrStandard } from '../../services/meetingMinutesGameService.js';

export default function MinutesRecordsStage({
  scenario,
  inspectedRecordIds = [],
  learnerNote = '',
  isPlainLanguage = false,
  onToggleInspect,
  onInspectAll,
  onNoteChange,
  onNextStage,
}) {
  const [filterType, setFilterType] = useState('all');
  const records = Array.isArray(scenario?.records) ? scenario.records : [];
  const filtered =
    filterType === 'all'
      ? records
      : records.filter((r) => r.recordType === filterType);

  const inspectedSet = new Set(inspectedRecordIds);
  const sensitiveCheck = detectSensitiveInput(learnerNote);

  return (
    <div className="mmr-stage-body">
      <div className="mmr-scenario-brief">
        <p className="mmr-brief-meta">
          <strong>{scenario.fictionalBody}</strong> • {scenario.meetingTitle} •{' '}
          <code>{scenario.syntheticCaseRef}</code>
        </p>
        <p>{selectPlainOrStandard(scenario.briefing, scenario.plainBriefing, isPlainLanguage)}</p>
      </div>

      <div className="mmr-toolbar">
        <div className="mmr-filter-group" role="group" aria-label="Filter records by type">
          <button
            type="button"
            className={`mmr-chip${filterType === 'all' ? ' mmr-chip--active' : ''}`}
            aria-pressed={filterType === 'all'}
            onClick={() => setFilterType('all')}
          >
            All Records ({records.length})
          </button>
          {RECORD_TYPE_IDS.map((rtId) => {
            const rt = RECORD_TYPES[rtId];
            const count = records.filter((r) => r.recordType === rtId).length;
            return (
              <button
                key={rtId}
                type="button"
                className={`mmr-chip${filterType === rtId ? ' mmr-chip--active' : ''}`}
                aria-pressed={filterType === rtId}
                onClick={() => setFilterType(rtId)}
              >
                {selectPlainOrStandard(rt.label, rt.plainLabel, isPlainLanguage)} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="mmr-btn mmr-btn--ghost mmr-btn--sm"
          onClick={onInspectAll}
        >
          Mark All Records Read ({inspectedSet.size}/{records.length})
        </button>
      </div>

      <div className="mmr-record-grid">
        {filtered.map((rec) => {
          const isInspected = inspectedSet.has(rec.id);
          const typeMeta = RECORD_TYPES[rec.recordType];
          return (
            <article
              key={rec.id}
              className={`mmr-record-card${isInspected ? ' mmr-record-card--inspected' : ''}`}
            >
              <div className="mmr-record-top">
                <span className="mmr-pill mmr-pill--neutral">
                  <FileText size={13} aria-hidden="true" />
                  <span>{selectPlainOrStandard(typeMeta?.label, typeMeta?.plainLabel, isPlainLanguage)}</span>
                </span>
                <code className="mmr-record-code">{rec.recordCode}</code>
              </div>

              <h3 className="mmr-record-title">
                {selectPlainOrStandard(rec.title, rec.plainTitle, isPlainLanguage)}
              </h3>

              <p className="mmr-record-meta">
                Issued: {rec.issuedDate} • Role: {rec.authorityRole}
              </p>

              <p className="mmr-record-summary">
                {selectPlainOrStandard(rec.summary, rec.plainSummary, isPlainLanguage)}
              </p>

              <ul className="mmr-excerpt-list">
                {(rec.excerptLines || []).map((line, i) => (
                  <li key={`${rec.id}-ex-${i}`}>{line}</li>
                ))}
              </ul>

              <div className="mmr-record-footer">
                <button
                  type="button"
                  className={`mmr-btn mmr-btn--sm ${isInspected ? 'mmr-btn--secondary' : 'mmr-btn--primary'}`}
                  aria-pressed={isInspected}
                  onClick={() => onToggleInspect(rec.id)}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>{isInspected ? 'Inspected' : 'Mark Inspected'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mmr-note-box">
        <label htmlFor="mmr-learner-note" className="mmr-note-label">
          Optional non-sensitive practice notes (do not enter Aadhaar, bank details, passwords, or OTPs)
        </label>
        <textarea
          id="mmr-learner-note"
          className="mmr-textarea"
          rows={3}
          value={learnerNote}
          aria-describedby="mmr-note-help"
          aria-invalid={sensitiveCheck.hasSensitiveData}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="Example: Day 1 lacked quorum; check RES-01/B against ATR-01..."
        />
        <p id="mmr-note-help" className="mmr-muted">
          Notes stay strictly in memory unless you explicitly enable local saving.
        </p>

        {sensitiveCheck.hasSensitiveData && (
          <div className="mmr-banner mmr-banner--danger" role="alert">
            <ShieldAlert size={18} aria-hidden="true" className="mmr-banner-icon" />
            <div>
              <strong>Sensitive pattern detected — local saving paused</strong>
              <p className="mmr-banner-text">
                Detected:{' '}
                {sensitiveCheck.matches.map((m) => m.label).join(', ')}. Please remove any personal
                identifiers, credentials, or OTPs.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mmr-stage-actions">
        <button type="button" className="mmr-btn mmr-btn--primary" onClick={onNextStage}>
          Continue to Step 2: Reconstruct Decisions
        </button>
      </div>
    </div>
  );
}
