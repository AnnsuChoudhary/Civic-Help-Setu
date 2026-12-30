/**
 * @file WorkflowPanels.jsx
 * @description Accessible sub-panels for Public Hospital Patient Rights,
 * Medical Records and Referral Escalation (#6930). Renders all dynamic text
 * as escaped React children (no dangerouslySetInnerHTML).
 */

import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  GLOSSARY_TERMS,
  HOSPITAL_TIER_OPTIONS,
  ISSUE_CATEGORY_OPTIONS,
  LOCAL_BODY_OPTIONS,
  OFFICIAL_SOURCES,
  PROCESS_STAGES,
  RECORD_REQUEST_OPTIONS,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionReportPayload,
  buildSanitizedRequestDraft,
  computeChecklistProgress,
  exportCaseLogToCsv,
  exportCaseLogToJson,
  filterOfficialSources,
} from './engine.js';
import {
  buildPrivacyChecklist,
  detectScopeWarnings,
  detectSensitiveData,
  sanitizePatientNote,
} from './privacy.js';
import {
  CASE_LOG_STATUSES,
  CORRECTION_ISSUE_TYPES,
  DEFAULT_REFERENCE_DATE,
  GOVERNANCE_TIER_LABELS,
  MAX_CASE_LOG_ENTRIES,
  RECORD_PROVENANCE_TYPES,
  validateCaseLogEntry,
} from './schema.js';

function triggerDownload(filename, content, mimeType) {
  try {
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return false;
    }
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function SourceMetadataCard({ source, isOnline = true }) {
  const freshness = source.freshness || {
    status: 'unverified',
    badge: 'Unverified',
    glyph: '?',
    ageDays: null,
    safeUrl: '',
  };
  const isIllustrative = source.dataKind === 'illustrative_edge_case';

  return (
    <article className={`pr-source-card ${isIllustrative ? 'pr-source-card--illustrative' : ''}`}>
      <div className="pr-source-card__header">
        <div>
          <span className="pr-tier-tag">
            {GOVERNANCE_TIER_LABELS[source.tier] || source.tier}
          </span>
          {isIllustrative && (
            <span className="pr-provenance-tag">Illustrative Edge Case</span>
          )}
          <h3 className="pr-source-card__title">{source.title}</h3>
        </div>
        <span
          className={`pr-badge pr-badge--${freshness.status}`}
          aria-label={`Source status: ${freshness.badge}`}
        >
          <span aria-hidden="true">{freshness.glyph}</span> {freshness.badge}
        </span>
      </div>

      <dl className="pr-meta-grid">
        <div>
          <dt>Authority</dt>
          <dd>{source.authority}</dd>
        </div>
        <div>
          <dt>Geography</dt>
          <dd>{source.geography}</dd>
        </div>
        <div>
          <dt>Last Verified</dt>
          <dd>
            {source.lastVerified
              ? `${source.lastVerified}${typeof freshness.ageDays === 'number' ? ` (${freshness.ageDays}d ago)` : ''}`
              : 'Not verified'}
          </dd>
        </div>
        <div>
          <dt>Rule Version</dt>
          <dd>{source.ruleVersion}</dd>
        </div>
      </dl>

      {source.scopeNote && <p className="pr-source-card__note">{source.scopeNote}</p>}
      {source.freshnessNote && (
        <p className="pr-source-card__freshness">
          <strong>Freshness note:</strong> {source.freshnessNote}
        </p>
      )}

      <div className="pr-source-card__footer">
        {freshness.safeUrl ? (
          isOnline ? (
            <a
              className="pr-source-link"
              href={freshness.safeUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open official portal ({freshness.safeUrl})
            </a>
          ) : (
            <span className="pr-link-disabled" aria-disabled="true">
              Offline — external link paused: {freshness.safeUrl}
            </span>
          )
        ) : (
          <span className="pr-link-disabled">No live official portal URL available</span>
        )}
      </div>
    </article>
  );
}

export function StagesAndStatusPanel() {
  return (
    <div className="pr-stack">
      <section className="pr-card" aria-labelledby="pr-stages-heading">
        <h2 id="pr-stages-heading" className="pr-card__title">
          Process Stages (Care First, Escalation Second)
        </h2>
        <ol className="pr-stages-list">
          {PROCESS_STAGES.map((stage) => (
            <li key={stage.id} className="pr-stage-item">
              <div className="pr-stage-item__num" aria-hidden="true">
                {stage.order}
              </div>
              <div>
                <h3>{stage.title}</h3>
                <p>{stage.summary}</p>
                <p className="pr-muted">
                  <strong>Typical owner:</strong> {stage.owner}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="pr-card" aria-labelledby="pr-statuses-heading">
        <h2 id="pr-statuses-heading" className="pr-card__title">
          Local Log Status Explanations
        </h2>
        <p className="pr-muted">
          All statuses in Civic Help Setu are self-logged in your browser only — they do not confirm receipt or action by any hospital or government portal.
        </p>
        <div className="pr-status-grid">
          {STATUS_EXPLANATIONS.map((item) => (
            <article key={item.id} className="pr-mini-card">
              <h3>{item.label}</h3>
              <p>{item.meaning}</p>
              <p className="pr-muted">
                <strong>Next safe step:</strong> {item.nextStep}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function RecordsAndDraftPanel({
  state,
  workflow,
  onToggleDoc,
  onChangeRecordType,
  isOnline,
}) {
  const [draftNotes, setDraftNotes] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  const progress = computeChecklistProgress(workflow.checklist, state.checkedDocIds);
  const recordTypeObj = RECORD_REQUEST_OPTIONS.find((r) => r.id === state.recordRequestType);

  const draft = useMemo(
    () =>
      buildSanitizedRequestDraft({
        ...state,
        recordTypeLabel: recordTypeObj?.label || 'General request',
        notes: draftNotes,
      }),
    [state, recordTypeObj, draftNotes],
  );

  const privacyItems = useMemo(() => buildPrivacyChecklist(), []);
  const liveWarnings = useMemo(() => detectScopeWarnings(draftNotes), [draftNotes]);
  const liveSensitive = useMemo(() => detectSensitiveData(draftNotes), [draftNotes]);

  const handleCopyDraft = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(draft.text);
        setCopyMessage('Redacted draft copied to clipboard.');
      } else {
        setCopyMessage('Clipboard unavailable — select and copy the text box below.');
      }
    } catch {
      setCopyMessage('Clipboard blocked — select and copy the text box below.');
    }
  };

  return (
    <div className="pr-stack">
      <section className="pr-card" aria-labelledby="pr-checklist-heading">
        <div className="pr-row-between">
          <h2 id="pr-checklist-heading" className="pr-card__title">
            Document Preparation Checklist
          </h2>
          <span className="pr-pill" aria-live="polite">
            {progress.completed}/{progress.total} ready ({progress.percent}%)
          </span>
        </div>

        <div className="pr-progress" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Document preparation progress">
          <div className="pr-progress__bar" style={{ width: `${progress.percent}%` }} />
        </div>

        <ul className="pr-checklist">
          {workflow.checklist.map((item) => {
            const checked = state.checkedDocIds.includes(item.id);
            return (
              <li key={item.id} className="pr-checklist__item">
                <label className="pr-check-label">
                  <input
                    type="checkbox"
                    className="pr-checkbox"
                    checked={checked}
                    onChange={() => onToggleDoc(item.id)}
                  />
                  <span>
                    <strong>{item.title}</strong>
                    <span className="pr-check-why">{item.why}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="pr-card" aria-labelledby="pr-draft-heading">
        <h2 id="pr-draft-heading" className="pr-card__title">
          Privacy-Safe Request Draft Builder (Offline Only)
        </h2>
        <p className="pr-muted">
          Do NOT type patient names, phone numbers, Aadhaar, ABHA, UHID/MRN, or diagnoses here. Any sensitive patterns detected are automatically redacted in the preview.
        </p>

        <div className="pr-form-grid">
          <div className="pr-field">
            <label htmlFor="pr-record-type">Document / Record Request Type</label>
            <select
              id="pr-record-type"
              className="pr-select"
              value={state.recordRequestType}
              onChange={(e) => onChangeRecordType(e.target.value)}
            >
              {RECORD_REQUEST_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="pr-field">
            <label htmlFor="pr-draft-notes">Non-sensitive factual summary (optional)</label>
            <textarea
              id="pr-draft-notes"
              className="pr-textarea"
              rows={3}
              value={draftNotes}
              onChange={(e) => {
                setDraftNotes(e.target.value);
                setCopyMessage('');
              }}
              placeholder="e.g., Requested indoor record copy on Monday; desk did not issue dated receipt."
            />
          </div>
        </div>

        {liveSensitive.length > 0 && (
          <div className="pr-callout pr-callout--warning" role="alert">
            <strong>Sensitive data detected & redacted from draft:</strong> {liveSensitive.join(', ')}. Keep personal/health identifiers offline on your printed request only.
          </div>
        )}

        {liveWarnings.map((warn) => (
          <div key={warn.code} className="pr-callout pr-callout--critical" role="alert">
            <strong>{warn.title}:</strong> {warn.message}
          </div>
        ))}

        <div className="pr-field">
          <label htmlFor="pr-draft-output">Generated Redacted Draft (Not Submitted)</label>
          <textarea
            id="pr-draft-output"
            className="pr-textarea pr-textarea--mono"
            rows={12}
            readOnly
            value={draft.text}
          />
        </div>

        <div className="pr-actions">
          <button type="button" className="pr-btn pr-btn--primary" onClick={handleCopyDraft}>
            Copy Redacted Draft
          </button>
          <button
            type="button"
            className="pr-btn"
            onClick={() => triggerDownload('patient-rights-request-draft.txt', draft.text, 'text/plain;charset=utf-8')}
          >
            Download .txt Draft
          </button>
          {copyMessage && <span className="pr-muted" role="status">{copyMessage}</span>}
        </div>
      </section>

      <section className="pr-card" aria-labelledby="pr-privacy-heading">
        <h2 id="pr-privacy-heading" className="pr-card__title">
          Privacy & Data-Minimization Safeguards
        </h2>
        <ul className="pr-bullet-list">
          {privacyItems.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="pr-card" aria-labelledby="pr-point-sources-heading">
        <h2 id="pr-point-sources-heading" className="pr-card__title">
          Relevant Official Sources for This Request
        </h2>
        <div className="pr-source-list">
          {workflow.relevantSources.slice(0, 4).map((src) => (
            <SourceMetadataCard key={src.id} source={src} isOnline={isOnline} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function LocalCaseLogPanel({
  state,
  onAddEntry,
  onDeleteEntry,
  onLoadSamples,
  onClearEntries,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [statusId, setStatusId] = useState('preparing_documents');
  const [eventDate, setEventDate] = useState(state.eventDate || DEFAULT_REFERENCE_DATE);
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errorText, setErrorText] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorText('');
    setFeedback('');

    if (state.caseEntries.length >= MAX_CASE_LOG_ENTRIES) {
      setErrorText(`Local log limit reached (${MAX_CASE_LOG_ENTRIES} entries). Delete an older item first.`);
      return;
    }

    const cleanLabel = sanitizePatientNote(shortLabel, { max: 140, multiline: false });
    const cleanNotes = sanitizePatientNote(notes, { max: 400, multiline: true });
    const candidate = {
      id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      shortLabel: cleanLabel,
      stateId: state.stateId,
      hospitalTier: state.hospitalTier,
      issueCategory: state.issueCategory,
      localBodyType: state.localBodyType,
      statusId,
      eventDate,
      followUpDate: followUpDate.trim(),
      notes: cleanNotes,
      provenance: RECORD_PROVENANCE_TYPES.USER_ENTERED,
      officiallyConfirmed: false,
    };

    const result = validateCaseLogEntry(candidate);
    if (!result.valid) {
      setErrorText(result.errors.join(' '));
      return;
    }

    onAddEntry(candidate);
    setShortLabel('');
    setFollowUpDate('');
    setNotes('');
    setFeedback('Saved locally in this browser only (redacted, not officially submitted).');
  };

  return (
    <div className="pr-stack">
      <section className="pr-card" aria-labelledby="pr-log-form-heading">
        <h2 id="pr-log-form-heading" className="pr-card__title">
          Add Local Case-Follow-Up Note (Device Only)
        </h2>
        <p className="pr-muted">
          Track dates and self-logged stages without entering patient names, diagnoses, ABHA, or UHID numbers. Maximum {MAX_CASE_LOG_ENTRIES} local entries.
        </p>

        <form className="pr-form" onSubmit={handleSubmit} noValidate>
          <div className="pr-form-grid">
            <div className="pr-field">
              <label htmlFor="pr-log-label">Short Non-Sensitive Label *</label>
              <input
                id="pr-log-label"
                className="pr-input"
                type="text"
                required
                value={shortLabel}
                onChange={(e) => setShortLabel(e.target.value)}
                placeholder="e.g., MRD written request handed in"
              />
            </div>
            <div className="pr-field">
              <label htmlFor="pr-log-status">Self-Logged Status</label>
              <select
                id="pr-log-status"
                className="pr-select"
                value={statusId}
                onChange={(e) => setStatusId(e.target.value)}
              >
                {CASE_LOG_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_EXPLANATIONS.find((x) => x.id === s)?.label || s}
                  </option>
                ))}
              </select>
            </div>
            <div className="pr-field">
              <label htmlFor="pr-log-date">Event Date (YYYY-MM-DD) *</label>
              <input
                id="pr-log-date"
                className="pr-input"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
            <div className="pr-field">
              <label htmlFor="pr-log-followup">Personal Follow-Up Date (Optional)</label>
              <input
                id="pr-log-followup"
                className="pr-input"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
              />
            </div>
          </div>

          <div className="pr-field">
            <label htmlFor="pr-log-notes">Redacted Notes (Optional)</label>
            <textarea
              id="pr-log-notes"
              className="pr-textarea"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Avoid names, phone numbers, IDs, or medical conditions."
            />
          </div>

          {errorText && (
            <div className="pr-callout pr-callout--critical" role="alert">
              {errorText}
            </div>
          )}
          {feedback && (
            <div className="pr-callout pr-callout--info" role="status">
              {feedback}
            </div>
          )}

          <div className="pr-actions">
            <button type="submit" className="pr-btn pr-btn--primary">
              Save Local Entry
            </button>
            <button type="button" className="pr-btn" onClick={onLoadSamples}>
              Load Illustrative Examples
            </button>
            {state.caseEntries.length > 0 && (
              <>
                <button
                  type="button"
                  className="pr-btn"
                  onClick={() =>
                    triggerDownload(
                      'patient-rights-local-log.csv',
                      exportCaseLogToCsv(state.caseEntries),
                      'text/csv;charset=utf-8',
                    )
                  }
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  className="pr-btn"
                  onClick={() =>
                    triggerDownload(
                      'patient-rights-local-log.json',
                      exportCaseLogToJson(state.caseEntries),
                      'application/json;charset=utf-8',
                    )
                  }
                >
                  Export JSON
                </button>
                <button type="button" className="pr-btn pr-btn--danger" onClick={onClearEntries}>
                  Clear Log Entries
                </button>
              </>
            )}
          </div>
        </form>
      </section>

      <section className="pr-card" aria-labelledby="pr-log-list-heading">
        <h2 id="pr-log-list-heading" className="pr-card__title">
          Saved Entries ({state.caseEntries.length})
        </h2>

        {state.caseEntries.length === 0 ? (
          <EmptyState
            title="No local entries yet"
            message="Use the form above to track your own redacted dates, or load clearly tagged illustrative examples."
            actionLabel="Load Illustrative Examples"
            onAction={onLoadSamples}
            provenanceNote="Local browser storage only — zero server sync."
            compact
          />
        ) : (
          <div className="pr-entry-list">
            {state.caseEntries.map((entry) => (
              <article key={entry.id} className="pr-entry-card">
                <div className="pr-row-between">
                  <div>
                    <span className="pr-provenance-tag">
                      {entry.provenance === RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
                        ? 'Illustrative Example'
                        : 'User Entered · Unverified'}
                    </span>
                    <h3 className="pr-entry-card__title">{entry.shortLabel}</h3>
                  </div>
                  <button
                    type="button"
                    className="pr-btn pr-btn--sm pr-btn--danger"
                    onClick={() => onDeleteEntry(entry.id)}
                  >
                    Remove
                  </button>
                </div>
                <p className="pr-muted">
                  <strong>Date:</strong> {entry.eventDate}
                  {entry.followUpDate ? ` · Follow-up: ${entry.followUpDate}` : ''} ·{' '}
                  <strong>State:</strong> {entry.stateId} ·{' '}
                  <strong>Status:</strong>{' '}
                  {STATUS_EXPLANATIONS.find((s) => s.id === entry.statusId)?.label || entry.statusId}
                </p>
                {entry.notes && <p>{entry.notes}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function EscalationLadderPanel({ workflow, isOnline }) {
  return (
    <div className="pr-stack">
      <section className="pr-card" aria-labelledby="pr-escalation-heading">
        <h2 id="pr-escalation-heading" className="pr-card__title">
          Safe Escalation Ladder — {workflow.state.name}
        </h2>
        <p className="pr-muted">
          Matched for{' '}
          <strong>
            {HOSPITAL_TIER_OPTIONS.find((h) => h.id === workflow.hospitalTier)?.label}
          </strong>{' '}
          ({LOCAL_BODY_OPTIONS.find((l) => l.id === workflow.localBodyType)?.label}).
        </p>

        <ol className="pr-stages-list">
          {workflow.escalationSteps.map((step) => (
            <li
              key={step.step}
              className={`pr-stage-item ${step.recommendedNow ? 'pr-stage-item--active' : ''}`}
            >
              <div className="pr-stage-item__num" aria-hidden="true">
                {step.step}
              </div>
              <div>
                <div className="pr-row-inline">
                  <h3>{step.level}</h3>
                  {step.recommendedNow && (
                    <span className="pr-pill pr-pill--accent">Suggested starting step</span>
                  )}
                </div>
                <p>
                  <strong>Authority:</strong> {step.authority}
                </p>
                <p className="pr-muted">{step.when}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="pr-card" aria-labelledby="pr-esc-sources-heading">
        <h2 id="pr-esc-sources-heading" className="pr-card__title">
          Official Channels & Freshness Status
        </h2>
        <div className="pr-source-list">
          {workflow.relevantSources.map((source) => (
            <SourceMetadataCard key={source.id} source={source} isOnline={isOnline} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function SourcesDirectoryPanel({ referenceDate, isOnline }) {
  const [tier, setTier] = useState('all');
  const [freshness, setFreshness] = useState('all');
  const [dataKind, setDataKind] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () =>
      filterOfficialSources(
        OFFICIAL_SOURCES,
        { tier, freshness, dataKind, query },
        referenceDate,
      ),
    [tier, freshness, dataKind, query, referenceDate],
  );

  const resetFilters = () => {
    setTier('all');
    setFreshness('all');
    setDataKind('all');
    setQuery('');
  };

  return (
    <div className="pr-stack">
      <section className="pr-card" aria-labelledby="pr-sources-heading">
        <h2 id="pr-sources-heading" className="pr-card__title">
          Official Sources, Rule Versions & Freshness Audit
        </h2>
        <p className="pr-muted">
          Reference date for freshness calculation: <strong>{referenceDate}</strong>. Fresh: ≤90d · Aging: 91–180d · Stale: &gt;180d. Conflicting, unavailable, unverified, and superseded records are labeled explicitly.
        </p>

        <div className="pr-form-grid">
          <div className="pr-field">
            <label htmlFor="pr-filter-tier">Governance Tier</label>
            <select id="pr-filter-tier" className="pr-select" value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="all">All tiers</option>
              <option value="central">Central / Union</option>
              <option value="state">State / UT</option>
              <option value="district">District</option>
              <option value="local">Local Body / Facility</option>
            </select>
          </div>
          <div className="pr-field">
            <label htmlFor="pr-filter-freshness">Freshness Status</label>
            <select id="pr-filter-freshness" className="pr-select" value={freshness} onChange={(e) => setFreshness(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="fresh">Recently Verified</option>
              <option value="aging">Aging (91–180d)</option>
              <option value="stale">Stale (&gt;180d)</option>
              <option value="conflicting">Conflicting / Verify</option>
              <option value="unavailable">Unavailable</option>
              <option value="unverified">Unverified</option>
              <option value="superseded">Superseded</option>
            </select>
          </div>
          <div className="pr-field">
            <label htmlFor="pr-filter-kind">Record Type</label>
            <select id="pr-filter-kind" className="pr-select" value={dataKind} onChange={(e) => setDataKind(e.target.value)}>
              <option value="all">Official + Illustrative</option>
              <option value="official_reference">Official References Only</option>
              <option value="illustrative_edge_case">Illustrative Edge Cases Only</option>
            </select>
          </div>
          <div className="pr-field">
            <label htmlFor="pr-filter-query">Search Authority / Geography</label>
            <input
              id="pr-filter-query"
              className="pr-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Delhi, NMC, RTI, Cantonment"
            />
          </div>
        </div>

        <p className="pr-muted" role="status">
          Showing {filtered.length} of {OFFICIAL_SOURCES.length} catalog records.
        </p>

        {filtered.length === 0 ? (
          <EmptyState
            title="No sources match your filters"
            message="Try clearing the search query or selecting a broader tier or freshness filter."
            actionLabel="Reset Filters"
            onAction={resetFilters}
            compact
          />
        ) : (
          <div className="pr-source-list">
            {filtered.map((src) => (
              <SourceMetadataCard key={src.id} source={src} isOnline={isOnline} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function CorrectionReportPanel({ state }) {
  const [issueType, setIssueType] = useState('outdated_rule');
  const [sourceId, setSourceId] = useState('nmc-ethics-regulations');
  const [summary, setSummary] = useState('');
  const [suggestedOfficialUrl, setSuggestedOfficialUrl] = useState('');
  const [preview, setPreview] = useState(null);
  const [errors, setErrors] = useState([]);

  const handlePrepare = (e) => {
    e.preventDefault();
    const res = buildCorrectionReportPayload({
      issueType,
      sourceId,
      stateId: state.stateId,
      summary,
      suggestedOfficialUrl,
      preparedAt: state.eventDate || DEFAULT_REFERENCE_DATE,
    });
    setErrors(res.errors);
    setPreview(res.valid ? res : null);
  };

  return (
    <section className="pr-card" aria-labelledby="pr-correction-heading">
      <h2 id="pr-correction-heading" className="pr-card__title">
        Report Outdated Link, Conflict, or Missing State Rule
      </h2>
      <p className="pr-muted">
        Generates a redacted JSON correction note locally for maintainers (e.g., to open a repository issue). Nothing is submitted automatically, and please never include personal or medical details.
      </p>

      <form className="pr-form" onSubmit={handlePrepare} noValidate>
        <div className="pr-form-grid">
          <div className="pr-field">
            <label htmlFor="pr-corr-type">Issue Type</label>
            <select
              id="pr-corr-type"
              className="pr-select"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
            >
              {CORRECTION_ISSUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="pr-field">
            <label htmlFor="pr-corr-source">Affected Source (Optional)</label>
            <select
              id="pr-corr-source"
              className="pr-select"
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
            >
              <option value="">General / missing state profile</option>
              {OFFICIAL_SOURCES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pr-field">
          <label htmlFor="pr-corr-url">Official HTTPS Replacement URL (Optional)</label>
          <input
            id="pr-corr-url"
            className="pr-input"
            type="url"
            value={suggestedOfficialUrl}
            onChange={(e) => setSuggestedOfficialUrl(e.target.value)}
            placeholder="https://example.gov.in/"
          />
        </div>

        <div className="pr-field">
          <label htmlFor="pr-corr-summary">Factual Description of Gap (No PII / Health Data) *</label>
          <textarea
            id="pr-corr-summary"
            className="pr-textarea"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="e.g., State health grievance URL redirected to a new official portal."
          />
        </div>

        {errors.length > 0 && (
          <div className="pr-callout pr-callout--critical" role="alert">
            {errors.join(' ')}
          </div>
        )}

        <div className="pr-actions">
          <button type="submit" className="pr-btn pr-btn--primary">
            Prepare Correction Payload
          </button>
        </div>
      </form>

      {preview && (
        <div className="pr-stack" style={{ marginTop: '1rem' }}>
          {preview.sensitiveDetected.length > 0 && (
            <div className="pr-callout pr-callout--warning" role="alert">
              Redacted sensitive patterns: {preview.sensitiveDetected.join(', ')}.
            </div>
          )}
          <pre className="pr-code-block">{JSON.stringify(preview.payload, null, 2)}</pre>
          <div className="pr-actions">
            <button
              type="button"
              className="pr-btn"
              onClick={() =>
                triggerDownload(
                  'patient-rights-correction-report.json',
                  JSON.stringify(preview.payload, null, 2),
                  'application/json;charset=utf-8',
                )
              }
            >
              Download JSON
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function GlossaryPanel() {
  return (
    <div className="pr-stack">
      <section className="pr-card" aria-labelledby="pr-glossary-heading">
        <h2 id="pr-glossary-heading" className="pr-card__title">
          Key Public Hospital Terms & State Coverage
        </h2>
        <div className="pr-status-grid">
          {GLOSSARY_TERMS.map((item) => (
            <article key={item.term} className="pr-mini-card">
              <h3>{item.term}</h3>
              <p>{item.definition}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="pr-card" aria-labelledby="pr-coverage-heading">
        <h2 id="pr-coverage-heading" className="pr-card__title">
          State / UT Profile Coverage Summary
        </h2>
        <div className="pr-table-wrap">
          <table className="pr-table">
            <thead>
              <tr>
                <th>State / UT</th>
                <th>Framework</th>
                <th>Profile Status</th>
              </tr>
            </thead>
            <tbody>
              {STATE_PROFILES.map((sp) => (
                <tr key={sp.id}>
                  <td>{sp.name}</td>
                  <td>{sp.framework}</td>
                  <td>{sp.availability}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export { ISSUE_CATEGORY_OPTIONS };
