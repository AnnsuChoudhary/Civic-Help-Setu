/**
 * @file ReportingPanels.jsx
 * @description Accessible sub-panels for Essential Medicine Availability and
 * Public Hospital Stock-Out Reporting (#6932): source provenance cards,
 * process stages & status explanations, document checklist & privacy-safe
 * draft builder, local follow-up tracker with JSON/CSV/text exports,
 * escalation ladder, filterable official source directory, correction
 * reporter, and glossary.
 */

import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CATEGORY_OPTIONS,
  DOCUMENT_CHECKLIST,
  FACILITY_TIER_OPTIONS,
  GLOSSARY_TERMS,
  ILLUSTRATIVE_SAMPLE_LOGS,
  OFFICIAL_SOURCES,
  PROCESS_STAGES,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionReportDraft,
  buildSanitizedReportDraft,
  calculateChecklistProgress,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  exportEntriesAsText,
  filterFollowUpEntries,
  filterOfficialSources,
  summarizeFollowUps,
} from './engine.js';
import { safeHttpsUrl } from './privacy.js';
import {
  CORRECTION_ISSUE_TYPES,
  DATA_KINDS,
  DATA_QUALITY_STATUSES,
  DEFAULT_REFERENCE_DATE,
  FOLLOW_UP_STATUSES,
  GOVERNANCE_TIER_LABELS,
  RECORD_PROVENANCE_TYPES,
  validateFollowUpEntry,
} from './schema.js';

export function SourceMetadataCard({ source, isOffline = false }) {
  const verifiedUrl = source.safeUrl || safeHttpsUrl(source.sourceUrl);
  const freshness = source.freshness;
  const isIllustrative = source.dataKind === DATA_KINDS.ILLUSTRATIVE_EDGE_CASE;
  const linkAllowed = Boolean(verifiedUrl) && freshness.status !== DATA_QUALITY_STATUSES.UNAVAILABLE;

  return (
    <article
      className={`em-source-card em-source-card--${freshness.status}`}
      aria-label={`${source.title} source metadata`}
    >
      <div className="em-source-card__header">
        <div>
          <span className="em-tier-pill">
            {GOVERNANCE_TIER_LABELS[source.tier] || source.tier}
          </span>
          {isIllustrative && (
            <span className="em-badge em-badge--illustrative">
              Illustrative Edge Case
            </span>
          )}
          <h3 className="em-source-card__title">{source.title}</h3>
        </div>
        <span className={`em-badge em-badge--${freshness.status}`}>
          {freshness.label}
        </span>
      </div>

      <dl className="em-meta-grid">
        <div>
          <dt>Authority</dt>
          <dd>{source.authority}</dd>
        </div>
        <div>
          <dt>Geography</dt>
          <dd>{source.geography}</dd>
        </div>
        <div>
          <dt>Last verified</dt>
          <dd>{source.lastVerifiedDate || 'Pending / Not recorded'}</dd>
        </div>
        <div>
          <dt>Rule version</dt>
          <dd>
            <code>{source.ruleVersion}</code>
          </dd>
        </div>
      </dl>

      {freshness.warning && (
        <p className="em-banner em-banner--warning" role="status">
          <strong>Data freshness notice:</strong> {freshness.warning}
        </p>
      )}

      {source.notes && <p className="em-muted">{source.notes}</p>}

      {linkAllowed ? (
        <p style={{ margin: '0.4rem 0 0' }}>
          <a
            className="em-source-link"
            href={verifiedUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {verifiedUrl}
          </a>
          {isOffline && (
            <span className="em-muted"> (Requires internet connection)</span>
          )}
        </p>
      ) : (
        <p className="em-muted" role="status">
          External link disabled — non-HTTPS or marked unavailable. Verify directly at the hospital counter or official state portal.
        </p>
      )}
    </article>
  );
}

export function StagesAndStatusPanel() {
  return (
    <div className="em-stack">
      <section aria-labelledby="em-stages-heading">
        <h2 id="em-stages-heading">Process Stages (Informational Map)</h2>
        <p className="em-muted">
          Follow these general public-hospital stages from pharmacy enquiry to district/state escalation. Timelines and local rules vary by state.
        </p>
        <ol className="em-stage-list">
          {PROCESS_STAGES.map((stage) => (
            <li key={stage.id} className="em-card">
              <span className="em-tier-pill">Stage {stage.step}</span>
              <h3>{stage.title}</h3>
              <p style={{ margin: '0.2rem 0' }}>
                <strong>Typical authority:</strong> {stage.authority}
              </p>
              <p className="em-muted" style={{ margin: 0 }}>{stage.summary}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="em-status-meanings-heading">
        <h2 id="em-status-meanings-heading">Status Explanations & Boundaries</h2>
        <div className="em-grid">
          {STATUS_EXPLANATIONS.map((item) => (
            <article key={item.id} className="em-card">
              <h3>{item.label}</h3>
              <p style={{ margin: '0.25rem 0' }}>{item.meaning}</p>
              <p className="em-muted" style={{ margin: 0 }}>
                <strong>Boundary:</strong> {item.civicLimit}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ChecklistAndDraftPanel({
  routeInput,
  routeResult,
  checkedDocIds,
  onToggleDoc,
}) {
  const [rawNotes, setRawNotes] = useState('');
  const [copyMsg, setCopyMsg] = useState('');

  const progress = useMemo(
    () => calculateChecklistProgress(checkedDocIds, DOCUMENT_CHECKLIST),
    [checkedDocIds],
  );

  const draft = useMemo(
    () => buildSanitizedReportDraft(routeInput, routeResult, rawNotes),
    [routeInput, routeResult, rawNotes],
  );

  async function handleCopyDraft() {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(draft.draftText);
        setCopyMsg('Privacy-sanitized draft copied to clipboard.');
      } else {
        setCopyMsg('Clipboard unavailable — select and copy the draft text below.');
      }
    } catch {
      setCopyMsg('Clipboard permission denied — copy the draft text manually below.');
    }
  }

  return (
    <div className="em-stack">
      <section aria-labelledby="em-checklist-heading">
        <h2 id="em-checklist-heading">Document Preparation Checklist</h2>
        <p className="em-muted">
          Completed {progress.completedCount} of {progress.totalCount} items (
          {progress.completedRequired} of {progress.totalRequired} required).
          {progress.readyToEscalate
            ? ' Ready to prepare a factual enquiry.'
            : ' Finish required checks before escalating.'}
        </p>
        <div
          className="em-progress"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Document preparation progress"
        >
          <div className="em-progress__fill" style={{ width: `${progress.percent}%` }} />
        </div>

        <div className="em-stack">
          {DOCUMENT_CHECKLIST.map((doc) => {
            const checked = checkedDocIds.includes(doc.id);
            return (
              <label key={doc.id} className="em-checkbox-row" htmlFor={`em-doc-${doc.id}`}>
                <input
                  id={`em-doc-${doc.id}`}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleDoc(doc.id)}
                />
                <span>
                  <strong>
                    {doc.label} {doc.optional ? '(Optional)' : '(Required)'}
                  </strong>
                  <br />
                  <span className="em-muted">{doc.why}</span>
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="em-draft-heading" className="em-stack">
        <h2 id="em-draft-heading">Privacy-Safe Stock-Out Enquiry Draft</h2>
        <div className="em-field">
          <label htmlFor="em-draft-notes">
            Optional factual notes (auto-redacted — do NOT enter names, phone, Aadhaar, ABHA, or diagnoses)
          </label>
          <textarea
            id="em-draft-notes"
            className="em-textarea"
            value={rawNotes}
            onChange={(e) => setRawNotes(e.target.value)}
            placeholder="Example: Generic antihypertensive strength out of stock at OPD counter for 3 days; display board dated last month."
          />
        </div>

        {draft.clinicalAdviceBlocked && (
          <div className="em-banner em-banner--safety" role="alert">
            <h3>Clinical Safety Refusal</h3>
            <p>
              This guide cannot recommend substitute medicines, alternative therapies, dosage adjustments, or stopping treatment. Please consult the prescribing Medical Officer directly.
            </p>
          </div>
        )}

        {draft.sensitiveWarnings.length > 0 && (
          <div className="em-banner em-banner--warning" role="alert">
            <h3>Sensitive Data Redacted</h3>
            <p>
              Automatically masked potential {draft.sensitiveWarnings.join(', ')} from the draft preview below. Raw values were not stored or echoed back.
            </p>
          </div>
        )}

        <pre className="em-code-block" aria-label="Sanitized enquiry draft preview">
          {draft.draftText}
        </pre>

        <div className="em-actions">
          <button type="button" className="em-btn em-btn--primary" onClick={handleCopyDraft}>
            Copy Sanitized Draft
          </button>
          <button
            type="button"
            className="em-btn"
            onClick={() => typeof window !== 'undefined' && window.print?.()}
          >
            Print Summary
          </button>
          {copyMsg && (
            <span className="em-live-msg" role="status" aria-live="polite">
              {copyMsg}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

export function LocalTrackerPanel({
  entries,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
  onLoadSamples,
  defaultStateId,
  defaultFacilityTier,
  defaultCategoryId,
  defaultLocalBodyType,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [statusId, setStatusId] = useState('preparing_enquiry');
  const [observedDate, setObservedDate] = useState(DEFAULT_REFERENCE_DATE);
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState([]);
  const [filterQuery, setFilterQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [exportPreview, setExportPreview] = useState('');
  const [feedback, setFeedback] = useState('');

  const summary = useMemo(() => summarizeFollowUps(entries), [entries]);
  const filteredEntries = useMemo(
    () =>
      filterFollowUpEntries(entries, {
        query: filterQuery,
        statusId: filterStatus,
      }),
    [entries, filterQuery, filterStatus],
  );

  function handleSubmit(e) {
    e.preventDefault();
    const candidate = {
      id: `local-${Date.now()}`,
      shortLabel: shortLabel.trim(),
      stateId: defaultStateId,
      facilityTier: defaultFacilityTier,
      categoryId: defaultCategoryId,
      localBodyType: defaultLocalBodyType,
      statusId,
      observedDate,
      nextReviewDate: '',
      notes,
      provenance: RECORD_PROVENANCE_TYPES.USER_ENTERED,
      officiallyConfirmed: false,
    };
    const check = validateFollowUpEntry(candidate);
    if (!check.valid) {
      setFormErrors(check.errors);
      setFeedback('');
      return;
    }
    setFormErrors([]);
    onAddEntry(candidate);
    setShortLabel('');
    setNotes('');
    setFeedback('Saved locally in your browser only (never transmitted).');
  }

  return (
    <div className="em-stack">
      <div className="em-kpi-row" aria-label="Local tracker summary">
        <div className="em-kpi">
          <span className="em-kpi__value">{summary.total}</span>
          <span className="em-kpi__label">Total Local Notes</span>
        </div>
        <div className="em-kpi">
          <span className="em-kpi__value">{summary.open}</span>
          <span className="em-kpi__label">Open Follow-Ups</span>
        </div>
        <div className="em-kpi">
          <span className="em-kpi__value">{summary.resolved}</span>
          <span className="em-kpi__label">Resolved / Closed</span>
        </div>
        <div className="em-kpi">
          <span className="em-kpi__value">{summary.illustrative}</span>
          <span className="em-kpi__label">Illustrative Samples</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="em-card em-stack" aria-labelledby="em-add-log-heading">
        <h2 id="em-add-log-heading" style={{ margin: 0 }}>
          Add Private Local Follow-Up Note
        </h2>
        <p className="em-muted" style={{ margin: 0 }}>
          Stored exclusively in browser <code>localStorage</code> with automatic redaction. Civic Help Setu never marks entries as officially confirmed.
        </p>

        {formErrors.length > 0 && (
          <div className="em-banner em-banner--safety" role="alert">
            <ul>
              {formErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="em-grid">
          <div className="em-field">
            <label htmlFor="em-log-label">Short non-personal label *</label>
            <input
              id="em-log-label"
              className="em-input"
              type="text"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
              placeholder="e.g. PHC iron tablet counter gap"
            />
          </div>
          <div className="em-field">
            <label htmlFor="em-log-status">Status</label>
            <select
              id="em-log-status"
              className="em-select"
              value={statusId}
              onChange={(e) => setStatusId(e.target.value)}
            >
              {FOLLOW_UP_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_EXPLANATIONS.find((s) => s.id === st)?.label || st}
                </option>
              ))}
            </select>
          </div>
          <div className="em-field">
            <label htmlFor="em-log-date">Observed date</label>
            <input
              id="em-log-date"
              className="em-input"
              type="date"
              value={observedDate}
              onChange={(e) => setObservedDate(e.target.value)}
            />
          </div>
        </div>

        <div className="em-field">
          <label htmlFor="em-log-notes">Notes (optional, auto-redacted)</label>
          <textarea
            id="em-log-notes"
            className="em-textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Do not enter patient name, Aadhaar, ABHA, phone number, or diagnosis."
          />
        </div>

        <div className="em-actions">
          <button type="submit" className="em-btn em-btn--primary">
            Save Local Note
          </button>
          <button type="button" className="em-btn" onClick={() => onLoadSamples(ILLUSTRATIVE_SAMPLE_LOGS)}>
            Load Illustrative Samples
          </button>
          {feedback && (
            <span className="em-live-msg" role="status" aria-live="polite">
              {feedback}
            </span>
          )}
        </div>
      </form>

      <div className="em-grid">
        <div className="em-field">
          <label htmlFor="em-tracker-search">Filter local notes</label>
          <input
            id="em-tracker-search"
            className="em-input"
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Search label, state, or note"
          />
        </div>
        <div className="em-field">
          <label htmlFor="em-tracker-status">Filter by status</label>
          <select
            id="em-tracker-status"
            className="em-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {FOLLOW_UP_STATUSES.map((st) => (
              <option key={st} value={st}>
                {STATUS_EXPLANATIONS.find((s) => s.id === st)?.label || st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <EmptyState
          title="No local follow-up notes yet"
          message="Add a privacy-safe reminder above or load clearly labelled illustrative sample entries to explore the workflow."
          actionLabel="Load Illustrative Samples"
          onAction={() => onLoadSamples(ILLUSTRATIVE_SAMPLE_LOGS)}
        />
      ) : (
        <ul className="em-stage-list" aria-label="Local follow-up entries">
          {filteredEntries.map((entry) => (
            <li key={entry.id} className="em-card em-stack">
              <div className="em-source-card__header">
                <div>
                  <strong>{entry.shortLabel}</strong>
                  {entry.provenance === RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE && (
                    <span className="em-badge em-badge--illustrative">
                      Illustrative Sample
                    </span>
                  )}
                  <div className="em-muted">
                    {entry.observedDate} · {entry.stateId} · {FACILITY_TIER_OPTIONS.find((f) => f.id === entry.facilityTier)?.label || entry.facilityTier} · {CATEGORY_OPTIONS.find((c) => c.id === entry.categoryId)?.label || entry.categoryId}
                  </div>
                </div>
                <span className="em-badge em-badge--unverified">Local Only</span>
              </div>
              {entry.notes && <p style={{ margin: 0 }}>{entry.notes}</p>}
              <div className="em-actions">
                <label htmlFor={`em-status-${entry.id}`} className="em-muted">
                  Update status:
                </label>
                <select
                  id={`em-status-${entry.id}`}
                  className="em-select"
                  style={{ maxWidth: 260 }}
                  value={entry.statusId}
                  onChange={(e) => onUpdateStatus(entry.id, e.target.value)}
                >
                  {FOLLOW_UP_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {STATUS_EXPLANATIONS.find((s) => s.id === st)?.label || st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="em-btn em-btn--danger em-btn--sm"
                  onClick={() => onDeleteEntry(entry.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="em-card em-stack">
        <h3 style={{ margin: 0 }}>Privacy-Safe Exports (Preview)</h3>
        <div className="em-actions">
          <button type="button" className="em-btn" onClick={() => setExportPreview(exportEntriesAsText(filteredEntries))}>
            Export Text
          </button>
          <button type="button" className="em-btn" onClick={() => setExportPreview(exportEntriesAsJson(filteredEntries))}>
            Export JSON
          </button>
          <button type="button" className="em-btn" onClick={() => setExportPreview(exportEntriesAsCsv(filteredEntries))}>
            Export CSV (Formula-Safe)
          </button>
        </div>
        {exportPreview && (
          <pre className="em-code-block" aria-label="Sanitized export preview">
            {exportPreview}
          </pre>
        )}
      </div>
    </div>
  );
}

export function EscalationLadderPanel({ escalationChain, isOffline }) {
  return (
    <div className="em-stack">
      <h2>Safe Escalation Ladder</h2>
      <p className="em-muted">
        Escalate step-by-step from the dispensary counter to district and state authorities. Civic Help Setu does not file or track grievances on government portals.
      </p>
      <ol className="em-escalation-list">
        {escalationChain.map((step) => (
          <li key={step.level} className="em-card em-stack">
            <div>
              <span className="em-tier-pill">
                Level {step.level} · {GOVERNANCE_TIER_LABELS[step.tier] || step.tier}
              </span>
              <h3>{step.title}</h3>
              <p style={{ margin: '0.2rem 0' }}>
                <strong>Authority:</strong> {step.authority}
              </p>
              <p className="em-muted" style={{ margin: 0 }}>{step.whenToUse}</p>
            </div>
            {step.source && (
              <SourceMetadataCard source={step.source} isOffline={isOffline} />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SourcesDirectoryPanel({ referenceDate, isOffline }) {
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('all');
  const [status, setStatus] = useState('all');
  const [includeIllustrative, setIncludeIllustrative] = useState(true);

  const filtered = useMemo(
    () =>
      filterOfficialSources(
        OFFICIAL_SOURCES,
        { query, tier, status, includeIllustrative },
        referenceDate,
      ),
    [query, tier, status, includeIllustrative, referenceDate],
  );

  return (
    <div className="em-stack">
      <h2>Official Sources & Freshness Audit</h2>
      <p className="em-muted">
        Showing {filtered.length} of {OFFICIAL_SOURCES.length} records evaluated against reference date <code>{referenceDate}</code>. Outdated, aging, conflicting, superseded, unverified, and non-HTTPS records are flagged transparently.
      </p>

      <div className="em-grid">
        <div className="em-field">
          <label htmlFor="em-src-search">Search sources</label>
          <input
            id="em-src-search"
            className="em-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. NLEM, TNMSC, NPPA, stale"
          />
        </div>
        <div className="em-field">
          <label htmlFor="em-src-tier">Governance tier</label>
          <select
            id="em-src-tier"
            className="em-select"
            value={tier}
            onChange={(e) => setTier(e.target.value)}
          >
            <option value="all">All tiers</option>
            <option value="central">Central</option>
            <option value="state">State / UT</option>
            <option value="district">District</option>
            <option value="local_body">Local Body</option>
          </select>
        </div>
        <div className="em-field">
          <label htmlFor="em-src-status">Freshness status</label>
          <select
            id="em-src-status"
            className="em-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {Object.values(DATA_QUALITY_STATUSES).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="em-checkbox-row" htmlFor="em-include-illustrative">
        <input
          id="em-include-illustrative"
          type="checkbox"
          checked={includeIllustrative}
          onChange={(e) => setIncludeIllustrative(e.target.checked)}
        />
        <span>Include clearly labelled illustrative edge-case records (conflicting / unavailable / superseded / unverified)</span>
      </label>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching source records"
          message="Try clearing your search or changing the tier/freshness filter."
          actionLabel="Reset filters"
          onAction={() => {
            setQuery('');
            setTier('all');
            setStatus('all');
            setIncludeIllustrative(true);
          }}
        />
      ) : (
        <div className="em-stack">
          {filtered.map((source) => (
            <SourceMetadataCard key={source.id} source={source} isOffline={isOffline} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CorrectionReportPanel() {
  const [issueType, setIssueType] = useState('outdated_url');
  const [stateId, setStateId] = useState('MH');
  const [sourceId, setSourceId] = useState('');
  const [suggestedUrl, setSuggestedUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [result, setResult] = useState(null);

  function handleGenerate(e) {
    e.preventDefault();
    setResult(
      buildCorrectionReportDraft({
        issueType,
        stateId,
        sourceId,
        suggestedUrl,
        summary,
      }),
    );
  }

  return (
    <div className="em-stack">
      <h2>Report Outdated, Conflicting, or Missing Data</h2>
      <p className="em-muted">
        Generate a privacy-sanitized Markdown draft for filing a repository correction issue. Never include patient names, prescriptions, phone numbers, or Aadhaar/ABHA identifiers.
      </p>

      <form onSubmit={handleGenerate} className="em-card em-stack">
        <div className="em-grid">
          <div className="em-field">
            <label htmlFor="em-corr-type">Issue type</label>
            <select
              id="em-corr-type"
              className="em-select"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
            >
              {CORRECTION_ISSUE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="em-field">
            <label htmlFor="em-corr-state">Geography / Scope</label>
            <select
              id="em-corr-state"
              className="em-select"
              value={stateId}
              onChange={(e) => setStateId(e.target.value)}
            >
              {STATE_PROFILES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>
          <div className="em-field">
            <label htmlFor="em-corr-source">Affected source ID (optional)</label>
            <input
              id="em-corr-source"
              className="em-input"
              type="text"
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              placeholder="e.g. src-up-mscl"
            />
          </div>
        </div>

        <div className="em-field">
          <label htmlFor="em-corr-url">Suggested official HTTPS URL (optional)</label>
          <input
            id="em-corr-url"
            className="em-input"
            type="url"
            value={suggestedUrl}
            onChange={(e) => setSuggestedUrl(e.target.value)}
            placeholder="https://example.gov.in/"
          />
        </div>

        <div className="em-field">
          <label htmlFor="em-corr-summary">Discrepancy summary (min 10 chars, auto-redacted) *</label>
          <textarea
            id="em-corr-summary"
            className="em-textarea"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe which portal link, authority, or EDL circular changed."
          />
        </div>

        <button type="submit" className="em-btn em-btn--primary" style={{ alignSelf: 'flex-start' }}>
          Generate Sanitized Correction Draft
        </button>
      </form>

      {result && !result.valid && (
        <div className="em-banner em-banner--safety" role="alert">
          <ul>
            {result.errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {result && result.valid && (
        <div className="em-stack">
          {result.sensitiveWarnings.length > 0 && (
            <div className="em-banner em-banner--warning" role="alert">
              Masked potential {result.sensitiveWarnings.join(', ')} automatically.
            </div>
          )}
          <pre className="em-code-block" aria-label="Correction report Markdown draft">
            {result.markdown}
          </pre>
        </div>
      )}
    </div>
  );
}

export function GlossaryPanel() {
  return (
    <div className="em-stack">
      <h2>Essential Medicines Glossary</h2>
      <div className="em-grid">
        {GLOSSARY_TERMS.map((item) => (
          <article key={item.term} className="em-card">
            <h3>{item.term}</h3>
            <p className="em-muted" style={{ margin: 0 }}>{item.definition}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
