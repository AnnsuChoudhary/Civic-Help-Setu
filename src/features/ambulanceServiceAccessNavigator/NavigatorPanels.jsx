/**
 * @file NavigatorPanels.jsx
 * @description Accessible sub-panels for source provenance, status stages,
 * document checklist & privacy-safe draft builder, local follow-up log,
 * escalation ladder, filterable sources directory, correction reporter,
 * and glossary (#6933).
 */

import { useMemo, useState } from 'react';
import {
  DOCUMENT_CHECKLIST,
  GLOSSARY_TERMS,
  ISSUE_TYPE_OPTIONS,
  LOCAL_CONTEXT_OPTIONS,
  OFFICIAL_SOURCES,
  SERVICE_TIER_OPTIONS,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionReportMarkdown,
  buildSanitizedComplaintDraft,
  computeChecklistProgress,
  exportFollowUpsToCsv,
  exportFollowUpsToJson,
  filterSources,
  getHydratedEscalationLadder,
} from './engine.js';
import { detectSensitivePatterns, sanitizeFollowUpForStorage } from './privacy.js';
import {
  CORRECTION_CATEGORIES,
  DEFAULT_REFERENCE_DATE,
  FRESHNESS_STATUSES,
  GEOGRAPHY_LEVELS,
  MAX_LOCAL_RECORDS,
  TRACKING_STAGES,
  validateCorrectionReport,
  validateFollowUpEntry,
} from './schema.js';

const STAGE_LABELS = {
  draft_prepared: 'Draft Prepared (Local Only)',
  submitted_to_operator: 'Reported to Operator / Facility Desk',
  escalated_district_cmo: 'Escalated to District CMO / Civil Surgeon',
  escalated_state_nhm: 'Escalated to State NHM / Health Dept',
  escalated_portal_or_commission: 'Filed on CPGRAMS / e-Jagriti',
  resolved_or_closed: 'Resolved / Closed',
};

const DATA_KIND_LABELS = {
  official_reference: 'Official reference',
  illustrative_edge_case: 'Illustrative edge case',
  local_draft_unverified: 'Local draft (unverified)',
};

function copyToClipboard(text, onDone) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => onDone('Copied to clipboard (kept local).'))
      .catch(() => onDone('Clipboard unavailable; select and copy the text box manually.'));
  } else {
    onDone('Clipboard unavailable; select and copy the text box manually.');
  }
}

export function SourceLinkCard({ source }) {
  const freshness = source.freshness || { status: 'unverified', label: 'Unverified', clickableUrl: '' };
  const badgeClass = `amb-badge amb-badge--${freshness.status}`;

  return (
    <article className="amb-card">
      <h4>{source.title}</h4>
      <div className="amb-badges">
        <span className={badgeClass}>{freshness.label}</span>
        <span className="amb-badge">Level: {source.level.replace('_', ' ')}</span>
        <span className="amb-badge">{DATA_KIND_LABELS[source.dataKind] || source.dataKind}</span>
      </div>
      <p>{source.summary}</p>
      <ul className="amb-meta-list">
        <li>
          <strong>Authority:</strong> {source.authority}
        </li>
        <li>
          <strong>Geography:</strong> {source.geography}
        </li>
        <li>
          <strong>Last verified:</strong> {source.lastVerifiedDate || 'Unverified'}
        </li>
        <li>
          <strong>Rule version:</strong> {source.ruleVersion}
        </li>
      </ul>
      {freshness.clickableUrl ? (
        <p style={{ marginTop: '0.55rem' }}>
          <a
            className="amb-link"
            href={freshness.clickableUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {freshness.clickableUrl}
          </a>
        </p>
      ) : (
        <p className="amb-muted" style={{ marginTop: '0.55rem' }}>
          Link withheld: source is unavailable or does not use HTTPS.
        </p>
      )}
    </article>
  );
}

export function StatusStagesPanel() {
  return (
    <section aria-labelledby="amb-status-heading">
      <h2 id="amb-status-heading" className="amb-section-title">
        Common Dispatch, Referral & Complaint Status Explanations
      </h2>
      <p className="amb-muted">
        Plain-language guidance on what common delays or statuses mean and safe next steps. Always
        prioritise immediate medical safety before paperwork.
      </p>
      <div className="amb-grid-wide" style={{ marginTop: '0.9rem' }}>
        {STATUS_EXPLANATIONS.map((item) => (
          <article key={item.id} className="amb-card">
            <h4>{item.title}</h4>
            <p>
              <strong>What it means:</strong> {item.meaning}
            </p>
            <p>
              <strong>Next safe step:</strong> {item.nextSafeStep}
            </p>
            <p className="amb-muted">
              <strong>Responsible authority:</strong> {item.whoControls}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ChecklistAndDraftPanel({
  route,
  checkedChecklistIds,
  onToggleChecklist,
  onStatus,
}) {
  const [eventDate, setEventDate] = useState(DEFAULT_REFERENCE_DATE);
  const [rawNote, setRawNote] = useState('');

  const progress = useMemo(
    () => computeChecklistProgress(checkedChecklistIds),
    [checkedChecklistIds]
  );

  const detectedSensitive = useMemo(() => detectSensitivePatterns(rawNote), [rawNote]);

  const draftText = useMemo(
    () => buildSanitizedComplaintDraft({ route, note: rawNote, eventDate }),
    [route, rawNote, eventDate]
  );

  return (
    <section aria-labelledby="amb-checklist-heading">
      <h2 id="amb-checklist-heading" className="amb-section-title">
        Document Preparation & Privacy-Safe Draft Builder
      </h2>
      <p className="amb-muted">
        Checklist progress: <strong>{progress.completed}</strong> of <strong>{progress.total}</strong>{' '}
        ({progress.percent}%). Drafts are generated locally in your browser and never submitted.
      </p>
      <div
        className="amb-progress-track"
        role="progressbar"
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Document preparation progress"
      >
        <div className="amb-progress-fill" style={{ width: `${progress.percent}%` }} />
      </div>

      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className="amb-subsection-title">Preparation Checklist</legend>
        {DOCUMENT_CHECKLIST.map((item) => {
          const checked = checkedChecklistIds.includes(item.id);
          return (
            <label key={item.id} className="amb-checkbox-row">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleChecklist(item.id)}
              />
              <span>
                <strong>{item.label}</strong>
                <br />
                <span className="amb-muted">Needed for: {item.requiredFor}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <h3 className="amb-subsection-title">Build a Sanitized Complaint / Review Draft</h3>
      <div className="amb-grid">
        <div className="amb-field">
          <label htmlFor="amb-draft-date">Incident Date (YYYY-MM-DD)</label>
          <input
            id="amb-draft-date"
            type="date"
            className="amb-input"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
        </div>
      </div>
      <div className="amb-field">
        <label htmlFor="amb-draft-note">
          Brief factual note (do NOT enter Aadhaar, phone numbers, diagnoses, or vehicle IDs)
        </label>
        <textarea
          id="amb-draft-note"
          className="amb-textarea"
          value={rawNote}
          onChange={(e) => setRawNote(e.target.value)}
          placeholder="Example: Requested inter-facility transfer around afternoon; written referral slip not initially issued."
        />
      </div>

      {detectedSensitive.length > 0 && (
        <div className="amb-alert amb-alert--warning" role="alert">
          <strong>Privacy protection active — sensitive text redacted from draft</strong>
          Detected and masked: {detectedSensitive.join(', ')}. Avoid pasting personal identifiers or
          clinical details into browser tools.
        </div>
      )}

      <pre className="amb-pre" aria-label="Sanitized complaint draft preview">
        {draftText}
      </pre>
      <div className="amb-actions">
        <button
          type="button"
          className="amb-btn amb-btn--primary"
          onClick={() => copyToClipboard(draftText, onStatus)}
        >
          Copy sanitized draft
        </button>
      </div>
    </section>
  );
}

export function FollowUpLogPanel({
  entries,
  defaultStateId,
  defaultServiceTier,
  defaultIssueType,
  defaultLocalContext,
  onAddEntry,
  onUpdateStage,
  onDeleteEntry,
  onStatus,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [districtHint, setDistrictHint] = useState('');
  const [eventDate, setEventDate] = useState(DEFAULT_REFERENCE_DATE);
  const [nextReviewDate, setNextReviewDate] = useState('');
  const [stage, setStage] = useState('draft_prepared');
  const [safeNotes, setSafeNotes] = useState('');
  const [writtenSlipReceived, setWrittenSlipReceived] = useState(false);
  const [errors, setErrors] = useState([]);
  const [exportPreview, setExportPreview] = useState('');

  const validStateIds = useMemo(() => STATE_PROFILES.map((s) => s.id), []);
  const sensitiveInNotes = useMemo(
    () => detectSensitivePatterns(`${shortLabel} ${districtHint} ${safeNotes}`),
    [shortLabel, districtHint, safeNotes]
  );

  function handleSubmit(e) {
    e.preventDefault();
    const candidate = {
      shortLabel,
      districtHint,
      stateId: defaultStateId,
      serviceTier: defaultServiceTier,
      issueType: defaultIssueType,
      localContext: defaultLocalContext,
      stage,
      eventDate,
      nextReviewDate,
      safeNotes,
      writtenSlipReceived,
    };
    const check = validateFollowUpEntry(candidate, validStateIds);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    if (entries.length >= MAX_LOCAL_RECORDS) {
      setErrors([`Local log limit (${MAX_LOCAL_RECORDS}) reached. Remove an old item first.`]);
      return;
    }
    setErrors([]);
    const record = sanitizeFollowUpForStorage({
      ...candidate,
      id: `loc-${Date.now()}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    onAddEntry(record);
    setShortLabel('');
    setDistrictHint('');
    setSafeNotes('');
    setNextReviewDate('');
    setWrittenSlipReceived(false);
    onStatus('Local follow-up entry saved in this browser (redacted).');
  }

  return (
    <section aria-labelledby="amb-followup-heading">
      <h2 id="amb-followup-heading" className="amb-section-title">
        Local Browser-Only Follow-Up Log
      </h2>
      <p className="amb-muted">
        Track follow-up dates privately inside this browser ({entries.length}/{MAX_LOCAL_RECORDS}).
        Records are never uploaded and are automatically scrubbed before saving.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="amb-grid">
          <div className="amb-field">
            <label htmlFor="amb-log-label">Short Non-Personal Label *</label>
            <input
              id="amb-log-label"
              type="text"
              className="amb-input"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
              placeholder="e.g., CHC night referral follow-up"
              aria-invalid={errors.some((err) => err.toLowerCase().includes('label'))}
            />
          </div>
          <div className="amb-field">
            <label htmlFor="amb-log-district">District / Block Hint (optional)</label>
            <input
              id="amb-log-district"
              type="text"
              className="amb-input"
              value={districtHint}
              onChange={(e) => setDistrictHint(e.target.value)}
              placeholder="General district name only"
            />
          </div>
          <div className="amb-field">
            <label htmlFor="amb-log-event-date">Incident Date *</label>
            <input
              id="amb-log-event-date"
              type="date"
              className="amb-input"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </div>
          <div className="amb-field">
            <label htmlFor="amb-log-next-date">Next Review Date (optional)</label>
            <input
              id="amb-log-next-date"
              type="date"
              className="amb-input"
              value={nextReviewDate}
              onChange={(e) => setNextReviewDate(e.target.value)}
            />
          </div>
          <div className="amb-field">
            <label htmlFor="amb-log-stage">Current Stage</label>
            <select
              id="amb-log-stage"
              className="amb-select"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
            >
              {TRACKING_STAGES.map((st) => (
                <option key={st} value={st}>
                  {STAGE_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="amb-checkbox-row">
          <input
            type="checkbox"
            checked={writtenSlipReceived}
            onChange={(e) => setWrittenSlipReceived(e.target.checked)}
          />
          <span>Written referral slip or payment receipt obtained</span>
        </label>

        <div className="amb-field">
          <label htmlFor="amb-log-notes">Safe Factual Notes (sensitive fields auto-redacted)</label>
          <textarea
            id="amb-log-notes"
            className="amb-textarea"
            value={safeNotes}
            onChange={(e) => setSafeNotes(e.target.value)}
            placeholder="General observations only — avoid names, phones, Aadhaar, diagnoses, or vehicle plates."
          />
        </div>

        {sensitiveInNotes.length > 0 && (
          <div className="amb-alert amb-alert--warning" role="alert">
            <strong>Sensitive data will be redacted on save</strong>
            Detected: {sensitiveInNotes.join(', ')}.
          </div>
        )}

        {errors.length > 0 && (
          <div className="amb-alert amb-alert--emergency" role="alert">
            <strong>Please fix the following:</strong>
            <ul className="amb-error-list">
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="amb-actions">
          <button type="submit" className="amb-btn amb-btn--primary">
            Save local entry
          </button>
          <button
            type="button"
            className="amb-btn"
            onClick={() => {
              const csv = exportFollowUpsToCsv(entries);
              setExportPreview(csv);
              onStatus('Formula-safe CSV preview generated locally.');
            }}
          >
            Preview safe CSV
          </button>
          <button
            type="button"
            className="amb-btn"
            onClick={() => {
              const json = exportFollowUpsToJson(entries);
              setExportPreview(json);
              onStatus('JSON export preview generated locally.');
            }}
          >
            Preview JSON
          </button>
        </div>
      </form>

      {exportPreview && (
        <div style={{ marginTop: '0.85rem' }}>
          <pre className="amb-pre" aria-label="Export preview">
            {exportPreview}
          </pre>
          <div className="amb-actions">
            <button
              type="button"
              className="amb-btn"
              onClick={() => copyToClipboard(exportPreview, onStatus)}
            >
              Copy export preview
            </button>
            <button type="button" className="amb-btn" onClick={() => setExportPreview('')}>
              Hide preview
            </button>
          </div>
        </div>
      )}

      <h3 className="amb-subsection-title">Saved Local Entries ({entries.length})</h3>
      {entries.length === 0 ? (
        <div className="amb-card">
          <p className="amb-muted">No local follow-up entries saved yet.</p>
        </div>
      ) : (
        <div className="amb-grid-wide">
          {entries.map((entry) => (
            <article key={entry.id} className="amb-card">
              <h4>{entry.shortLabel}</h4>
              <p className="amb-muted">
                Date: {entry.eventDate} | State: {entry.stateId}
                {entry.districtHint ? ` | District: ${entry.districtHint}` : ''}
              </p>
              <p>
                Service: {SERVICE_TIER_OPTIONS.find((s) => s.id === entry.serviceTier)?.label || entry.serviceTier}
              </p>
              <p>
                Issue: {ISSUE_TYPE_OPTIONS.find((i) => i.id === entry.issueType)?.label || entry.issueType}
              </p>
              {entry.safeNotes && <p>{entry.safeNotes}</p>}
              <div className="amb-field" style={{ marginTop: '0.5rem' }}>
                <label htmlFor={`amb-stage-${entry.id}`}>Stage</label>
                <select
                  id={`amb-stage-${entry.id}`}
                  className="amb-select"
                  value={entry.stage}
                  onChange={(e) => onUpdateStage(entry.id, e.target.value)}
                >
                  {TRACKING_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="amb-btn amb-btn--danger"
                onClick={() => onDeleteEntry(entry.id)}
              >
                Remove entry
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function EscalationLadderPanel({ referenceDate }) {
  const ladder = useMemo(() => getHydratedEscalationLadder(referenceDate), [referenceDate]);

  return (
    <section aria-labelledby="amb-escalation-heading">
      <h2 id="amb-escalation-heading" className="amb-section-title">
        Safe Escalation Ladder (Local → District → State → Central)
      </h2>
      <p className="amb-muted">
        Start at the lowest level responsible for the ambulance fleet or hospital desk, and move up
        when unresolved or when a written response is not provided.
      </p>
      <div className="amb-grid-wide" style={{ marginTop: '0.9rem' }}>
        {ladder.map((step) => (
          <article key={step.tier} className="amb-card">
            <div className="amb-badges">
              <span className="amb-badge">Tier {step.tier}</span>
              <span className="amb-badge">{step.level.replace('_', ' ')}</span>
            </div>
            <h4>{step.title}</h4>
            <p>{step.role}</p>
            <p className="amb-muted">
              <strong>Typical response window:</strong> {step.timeframe}
            </p>
            {step.sources.map((src) => (
              <p key={src.id} style={{ fontSize: '0.86rem' }}>
                {src.freshness.clickableUrl ? (
                  <a
                    className="amb-link"
                    href={src.freshness.clickableUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {src.title}
                  </a>
                ) : (
                  <span>{src.title} (link withheld)</span>
                )}{' '}
                <span className="amb-muted">({src.freshness.label})</span>
              </p>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}

export function SourcesDirectoryPanel({ referenceDate }) {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [freshnessFilter, setFreshnessFilter] = useState('all');

  const results = useMemo(
    () => filterSources({ query, level, freshnessFilter, referenceDate }),
    [query, level, freshnessFilter, referenceDate]
  );

  return (
    <section aria-labelledby="amb-sources-heading">
      <h2 id="amb-sources-heading" className="amb-section-title">
        Official Sources, Freshness & Data-Quality Cases
      </h2>
      <p className="amb-muted">
        Every reference shows its issuing authority, geography, last-verified date, rule version,
        and data kind. Illustrative edge cases are clearly labeled to demonstrate stale,
        conflicting, superseded, and unavailable source handling.
      </p>

      <div className="amb-grid" style={{ marginTop: '0.8rem' }}>
        <div className="amb-field">
          <label htmlFor="amb-src-search">Search sources</label>
          <input
            id="amb-src-search"
            type="search"
            className="amb-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search state, authority, 108, 102, CATS..."
          />
        </div>
        <div className="amb-field">
          <label htmlFor="amb-src-level">Geography level</label>
          <select
            id="amb-src-level"
            className="amb-select"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="all">All levels</option>
            {GEOGRAPHY_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="amb-field">
          <label htmlFor="amb-src-freshness">Freshness status</label>
          <select
            id="amb-src-freshness"
            className="amb-select"
            value={freshnessFilter}
            onChange={(e) => setFreshnessFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            {FRESHNESS_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="amb-muted" role="status" aria-live="polite">
        Showing {results.length} of {OFFICIAL_SOURCES.length} catalog records.
      </p>

      {results.length === 0 ? (
        <div className="amb-card">
          <p>No sources matched the current filters. Try clearing the search box or status filter.</p>
        </div>
      ) : (
        <div className="amb-grid-wide" style={{ marginTop: '0.75rem' }}>
          {results.map((src) => (
            <SourceLinkCard key={src.id} source={src} />
          ))}
        </div>
      )}
    </section>
  );
}

export function CorrectionReportPanel({ onStatus }) {
  const [category, setCategory] = useState('stale_source');
  const [sourceId, setSourceId] = useState('src-state-up-stale');
  const [geography, setGeography] = useState('');
  const [observedDate, setObservedDate] = useState(DEFAULT_REFERENCE_DATE);
  const [suggestedUrl, setSuggestedUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [errors, setErrors] = useState([]);
  const [markdown, setMarkdown] = useState('');

  const sensitiveFindings = useMemo(
    () => detectSensitivePatterns(`${geography} ${summary}`),
    [geography, summary]
  );

  function handleGenerate(e) {
    e.preventDefault();
    const check = validateCorrectionReport({
      category,
      sourceId,
      geography,
      observedDate,
      suggestedUrl,
      summary,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors([]);
    setMarkdown(
      buildCorrectionReportMarkdown({
        category,
        sourceId,
        geography,
        observedDate,
        suggestedUrl,
        summary,
      })
    );
    onStatus('Privacy-sanitized correction draft generated locally.');
  }

  return (
    <section aria-labelledby="amb-correction-heading">
      <h2 id="amb-correction-heading" className="amb-section-title">
        Report Outdated Data, Broken Link, or Rule Change
      </h2>
      <p className="amb-muted">
        Generates a privacy-scrubbed Markdown draft for a repository issue. Nothing is transmitted
        from this page.
      </p>

      <form onSubmit={handleGenerate} noValidate>
        <div className="amb-grid">
          <div className="amb-field">
            <label htmlFor="amb-corr-category">Category</label>
            <select
              id="amb-corr-category"
              className="amb-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CORRECTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="amb-field">
            <label htmlFor="amb-corr-source">Affected Source</label>
            <select
              id="amb-corr-source"
              className="amb-select"
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
            >
              <option value="">General / not listed</option>
              {OFFICIAL_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.id} — {src.geography}
                </option>
              ))}
            </select>
          </div>
          <div className="amb-field">
            <label htmlFor="amb-corr-geo">State / District (no street addresses)</label>
            <input
              id="amb-corr-geo"
              type="text"
              className="amb-input"
              value={geography}
              onChange={(e) => setGeography(e.target.value)}
              placeholder="e.g., Uttar Pradesh / Lucknow district"
            />
          </div>
          <div className="amb-field">
            <label htmlFor="amb-corr-date">Observed Date</label>
            <input
              id="amb-corr-date"
              type="date"
              className="amb-input"
              value={observedDate}
              onChange={(e) => setObservedDate(e.target.value)}
            />
          </div>
        </div>
        <div className="amb-field">
          <label htmlFor="amb-corr-url">Suggested Official HTTPS URL (optional)</label>
          <input
            id="amb-corr-url"
            type="url"
            className="amb-input"
            value={suggestedUrl}
            onChange={(e) => setSuggestedUrl(e.target.value)}
            placeholder="https://example.gov.in/..."
          />
        </div>
        <div className="amb-field">
          <label htmlFor="amb-corr-summary">What changed? (at least 10 characters) *</label>
          <textarea
            id="amb-corr-summary"
            className="amb-textarea"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe the official circular, broken URL, or updated state ambulance number."
          />
        </div>

        {sensitiveFindings.length > 0 && (
          <div className="amb-alert amb-alert--warning" role="alert">
            <strong>Sensitive content detected — it will be redacted in the draft</strong>
            Found: {sensitiveFindings.join(', ')}.
          </div>
        )}

        {errors.length > 0 && (
          <div className="amb-alert amb-alert--emergency" role="alert">
            <ul className="amb-error-list">
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="amb-actions">
          <button type="submit" className="amb-btn amb-btn--primary">
            Generate correction draft
          </button>
        </div>
      </form>

      {markdown && (
        <div style={{ marginTop: '0.9rem' }}>
          <pre className="amb-pre" aria-label="Correction report markdown preview">
            {markdown}
          </pre>
          <div className="amb-actions">
            <button
              type="button"
              className="amb-btn"
              onClick={() => copyToClipboard(markdown, onStatus)}
            >
              Copy Markdown draft
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function GlossaryPanel() {
  return (
    <section aria-labelledby="amb-glossary-heading">
      <h2 id="amb-glossary-heading" className="amb-section-title">
        Ambulance & Referral Governance Glossary
      </h2>
      <div className="amb-table-wrap" style={{ marginTop: '0.75rem' }}>
        <table className="amb-table">
          <thead>
            <tr>
              <th scope="col">Term</th>
              <th scope="col">Plain-Language Explanation</th>
            </tr>
          </thead>
          <tbody>
            {GLOSSARY_TERMS.map((item) => (
              <tr key={item.term}>
                <th scope="row">{item.term}</th>
                <td>{item.definition}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="amb-subsection-title">Local Context Reference</h3>
      <ul className="amb-error-list">
        {LOCAL_CONTEXT_OPTIONS.map((ctx) => (
          <li key={ctx.id} style={{ marginBottom: '0.35rem' }}>
            <strong>{ctx.label}:</strong> {ctx.authorityNote}
          </li>
        ))}
      </ul>
    </section>
  );
}
