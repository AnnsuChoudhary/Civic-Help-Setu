/**
 * @file VerificationPanels.jsx
 * @description Accessible sub-panels for Clinical Establishment Registration
 * Verification and Complaint Evidence (#6931): point-of-use source metadata,
 * process stages & status explanations, evidence checklist & privacy-sanitized
 * draft builder, local evidence log, escalation ladder, source directory,
 * correction reporter, and glossary.
 */

import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  FACILITY_TYPE_OPTIONS,
  GLOSSARY_TERMS,
  ISSUE_CATEGORY_OPTIONS,
  LOCAL_BODY_OPTIONS,
  OFFICIAL_SOURCES,
  PROCESS_STAGES,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionReportDraft,
  buildSanitizedDraft,
  computeChecklistProgress,
  exportEntriesToCsv,
  exportEntriesToJson,
  filterSourcesDirectory,
} from './engine.js';
import {
  CORRECTION_ISSUE_TYPES,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_STATUSES,
  FRESHNESS_STATUSES,
  GOVERNANCE_TIER_LABELS,
  validateEvidenceEntry,
} from './schema.js';
import { sanitizeClinicalNote } from './privacy.js';

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
  } finally {
    if (link.parentNode) link.parentNode.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

export function SourceMetadataCard({ source, isOffline = false }) {
  const freshness = source.freshness || {};
  const isOfficial = source.dataKind === 'official_reference';
  const showClickableLink = Boolean(freshness.linkAllowed) && !isOffline;

  return (
    <article className="ce-card ce-source-card" aria-label={source.title}>
      <div className="ce-source-header">
        <h4>{source.title}</h4>
        <div className="ce-actions">
          <span className={`ce-badge ${isOfficial ? 'ce-badge--official' : 'ce-badge--sample'}`}>
            {isOfficial ? 'Official Reference' : 'Illustrative Edge Case'}
          </span>
          <span className={`ce-badge ce-badge--${freshness.status || 'unverified'}`}>
            <span aria-hidden="true">{freshness.symbol || '[?]'}</span>
            <span>{freshness.label || 'Unverified'}</span>
          </span>
        </div>
      </div>

      <p>{source.summary}</p>

      <dl className="ce-meta-list">
        <div>
          <dt>Authority</dt>
          <dd>{source.authority}</dd>
        </div>
        <div>
          <dt>Geography</dt>
          <dd>{source.geography}</dd>
        </div>
        <div>
          <dt>Last Verified Date</dt>
          <dd>{source.lastVerifiedDate || 'Not verified'}</dd>
        </div>
        <div>
          <dt>Rule Version</dt>
          <dd>{source.ruleVersion}</dd>
        </div>
        <div>
          <dt>Governance Tier</dt>
          <dd>{GOVERNANCE_TIER_LABELS[source.level] || source.level}</dd>
        </div>
        <div>
          <dt>Source URL</dt>
          <dd>
            {showClickableLink ? (
              <a
                className="ce-source-link"
                href={freshness.safeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {freshness.safeUrl}
              </a>
            ) : (
              <span>
                {freshness.safeUrl || 'No safe HTTPS link available'}
                {isOffline && freshness.linkAllowed ? ' (link disabled while offline)' : ''}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {freshness.reason && (
        <p className="ce-help">
          <strong>Freshness note:</strong> {freshness.reason}
        </p>
      )}
    </article>
  );
}

export function StagesAndStatusPanel() {
  return (
    <div className="ce-stack">
      <section className="ce-card" aria-labelledby="ce-stages-heading">
        <h3 id="ce-stages-heading">Process Stages: Verification to Complaint Evidence</h3>
        <ol className="ce-list">
          {PROCESS_STAGES.map((stage) => (
            <li key={stage.step}>
              <strong>
                Stage {stage.step} — {stage.title}:
              </strong>{' '}
              {stage.detail}
            </li>
          ))}
        </ol>
      </section>

      <section className="ce-card" aria-labelledby="ce-statuses-heading">
        <h3 id="ce-statuses-heading">What Registration & Complaint Statuses Mean</h3>
        <p className="ce-help">
          Civic Help Setu explains typical statutory terminology only; always confirm an
          establishment’s live status directly with the registering authority.
        </p>
        <div className="ce-table-wrap">
          <table className="ce-table">
            <thead>
              <tr>
                <th scope="col">Status Label</th>
                <th scope="col">What It Generally Means</th>
                <th scope="col">What It Does NOT Prove / Caveat</th>
              </tr>
            </thead>
            <tbody>
              {STATUS_EXPLANATIONS.map((item) => (
                <tr key={item.code}>
                  <td>
                    <strong>{item.label}</strong>
                  </td>
                  <td>{item.meaning}</td>
                  <td>{item.caveat}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const [summaryText, setSummaryText] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const checklist = routeResult?.checklist || [];
  const progress = computeChecklistProgress(checklist, checkedDocIds);
  const draft = useMemo(
    () =>
      buildSanitizedDraft({
        routeInput,
        routeResult,
        checkedDocIds,
        summaryText,
        referenceDate,
      }),
    [routeInput, routeResult, checkedDocIds, summaryText, referenceDate],
  );

  async function handleCopy() {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(draft.text);
        setCopyStatus('Sanitized draft copied to clipboard.');
      } else {
        setCopyStatus('Clipboard unavailable — use Download Draft (.txt) or select text manually.');
      }
    } catch {
      setCopyStatus('Unable to copy automatically — use Download Draft (.txt).');
    }
  }

  return (
    <div className="ce-stack">
      <section className="ce-card" aria-labelledby="ce-checklist-heading">
        <h3 id="ce-checklist-heading">Document & Evidence Preparation Checklist</h3>
        <p className="ce-help">
          Progress: {progress.completed} of {progress.total} items prepared ({progress.percent}%).
          Only gather documents you legitimately hold and never interfere with patient care.
        </p>
        <div
          className="ce-progress-track"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Evidence checklist progress"
        >
          <div className="ce-progress-fill" style={{ width: `${progress.percent}%` }} />
        </div>

        <ul className="ce-list-plain" style={{ marginTop: '0.75rem' }}>
          {checklist.map((item) => {
            const checked = checkedDocIds.includes(item.id);
            return (
              <li key={item.id}>
                <label className="ce-checkbox-row" htmlFor={`doc-${item.id}`}>
                  <input
                    id={`doc-${item.id}`}
                    className="ce-checkbox"
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleDoc(item.id)}
                  />
                  <span>
                    <strong>{item.title}</strong>
                    <br />
                    <span className="ce-help">{item.safeNote}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="ce-card ce-stack" aria-labelledby="ce-draft-heading">
        <h3 id="ce-draft-heading">Privacy-Sanitized Evidence Draft Builder</h3>
        <p className="ce-help">
          Do NOT enter patient names, Aadhaar/ABHA numbers, phone numbers, diagnosis details, OTPs,
          bank/UPI details, or registration/bill numbers. Any detected sensitive values are
          automatically redacted below without echoing them back.
        </p>

        <div className="ce-field">
          <label className="ce-label" htmlFor="ce-draft-summary">
            Brief factual summary (auto-redacted locally)
          </label>
          <textarea
            id="ce-draft-summary"
            className="ce-textarea"
            value={summaryText}
            onChange={(e) => {
              setSummaryText(e.target.value);
              setCopyStatus('');
            }}
            placeholder="Example: Visited outpatient clinic on 2026-12-10; no registration certificate or rate board visible at reception."
          />
        </div>

        {draft.sensitiveFindings.length > 0 && (
          <div className="ce-banner ce-banner--warning" role="alert" aria-live="polite">
            <p>
              <strong>Sensitive data auto-redacted:</strong> Detected and masked{' '}
              {draft.sensitiveFindings.join(', ')}. Raw values are not included in the preview.
            </p>
          </div>
        )}

        {draft.scopeGuard.flagged && (
          <div className="ce-banner ce-banner--emergency" role="alert" aria-live="assertive">
            <p>
              <strong>Scope Boundary Notice:</strong> Detected request category:{' '}
              {draft.scopeGuard.categories.join(', ').replace(/_/g, ' ')}. Civic Help Setu cannot
              issue legal negligence verdicts, give clinical/emergency advice, or endorse covert
              recording. For emergencies call <strong>112</strong> / <strong>108</strong>; for legal
              advice consult a qualified lawyer or Legal Aid (DLSA).
            </p>
          </div>
        )}

        <pre className="ce-pre" aria-label="Sanitized evidence draft preview">
          {draft.text}
        </pre>

        <div className="ce-actions">
          <button type="button" className="ce-btn ce-btn--primary" onClick={handleCopy}>
            Copy Sanitized Draft
          </button>
          <button
            type="button"
            className="ce-btn"
            onClick={() =>
              triggerDownload(
                'clinical-establishment-evidence-draft.txt',
                draft.text,
                'text/plain;charset=utf-8',
              )
            }
          >
            Download Draft (.txt)
          </button>
          <button type="button" className="ce-btn" onClick={() => window.print()}>
            Print Summary
          </button>
        </div>

        {copyStatus && (
          <p className="ce-help" role="status" aria-live="polite">
            {copyStatus}
          </p>
        )}
      </section>
    </div>
  );
}

const STATUS_LABELS = Object.freeze({
  preparing_evidence: 'Preparing evidence locally',
  checked_official_portal: 'Checked official portal',
  ready_to_file_externally: 'Ready to file externally',
  filed_externally_unverified: 'Filed externally (unverified)',
  response_awaited: 'Response awaited',
  closed_locally: 'Closed locally',
});

export function LocalTrackerPanel({
  entries,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
  onLoadSamples,
  defaultStateId,
  defaultFacilityType,
  defaultIssueCategory,
  defaultLocalBodyType,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [stateId, setStateId] = useState(defaultStateId);
  const [facilityType, setFacilityType] = useState(defaultFacilityType);
  const [issueCategory, setIssueCategory] = useState(defaultIssueCategory);
  const [localBodyType, setLocalBodyType] = useState(defaultLocalBodyType);
  const [observedDate, setObservedDate] = useState(referenceDate);
  const [nextReviewDate, setNextReviewDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const candidate = {
      id: `local-${Date.now()}`,
      shortLabel: sanitizeClinicalNote(shortLabel, { max: 140, multiline: false }),
      stateId,
      facilityType,
      issueCategory,
      localBodyType,
      statusId: 'preparing_evidence',
      observedDate,
      nextReviewDate,
      notes: sanitizeClinicalNote(notes, { max: 500, multiline: true }),
      provenance: 'user_entered_local_only',
      officiallyConfirmed: false,
    };
    const result = validateEvidenceEntry(candidate);
    if (!result.valid) {
      setErrors(result.errors);
      setStatusMessage('');
      return;
    }
    setErrors({});
    onAddEntry(candidate);
    setShortLabel('');
    setNotes('');
    setNextReviewDate('');
    setStatusMessage('Saved locally in this browser (not submitted to any government portal).');
  }

  return (
    <div className="ce-stack">
      <section className="ce-card" aria-labelledby="ce-tracker-form-heading">
        <h3 id="ce-tracker-form-heading">Add Local Evidence / Follow-Up Entry</h3>
        <p className="ce-help">
          Entries stay strictly on this device, auto-redact sensitive IDs, and are never marked as
          officially confirmed or filed with a government authority.
        </p>

        <form onSubmit={handleSubmit} className="ce-stack" noValidate>
          <div className="ce-field">
            <label className="ce-label" htmlFor="ce-entry-label">
              Short non-identifying label *
            </label>
            <input
              id="ce-entry-label"
              className="ce-input"
              type="text"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
              aria-invalid={Boolean(errors.shortLabel)}
              placeholder="e.g., Ward clinic rate-chart check"
            />
            {errors.shortLabel && (
              <span className="ce-error-text" role="alert">
                {errors.shortLabel}
              </span>
            )}
          </div>

          <div className="ce-grid-2">
            <div className="ce-field">
              <label className="ce-label" htmlFor="ce-entry-state">
                State / UT
              </label>
              <select
                id="ce-entry-state"
                className="ce-select"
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

            <div className="ce-field">
              <label className="ce-label" htmlFor="ce-entry-facility">
                Establishment Type
              </label>
              <select
                id="ce-entry-facility"
                className="ce-select"
                value={facilityType}
                onChange={(e) => setFacilityType(e.target.value)}
              >
                {FACILITY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ce-field">
              <label className="ce-label" htmlFor="ce-entry-category">
                Topic
              </label>
              <select
                id="ce-entry-category"
                className="ce-select"
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value)}
              >
                {ISSUE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ce-field">
              <label className="ce-label" htmlFor="ce-entry-localbody">
                Local Body Area
              </label>
              <select
                id="ce-entry-localbody"
                className="ce-select"
                value={localBodyType}
                onChange={(e) => setLocalBodyType(e.target.value)}
              >
                {LOCAL_BODY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ce-field">
              <label className="ce-label" htmlFor="ce-entry-date">
                Observation Date *
              </label>
              <input
                id="ce-entry-date"
                className="ce-input"
                type="date"
                value={observedDate}
                onChange={(e) => setObservedDate(e.target.value)}
                aria-invalid={Boolean(errors.observedDate)}
              />
              {errors.observedDate && (
                <span className="ce-error-text" role="alert">
                  {errors.observedDate}
                </span>
              )}
            </div>

            <div className="ce-field">
              <label className="ce-label" htmlFor="ce-entry-review">
                Next Personal Review Date (optional)
              </label>
              <input
                id="ce-entry-review"
                className="ce-input"
                type="date"
                value={nextReviewDate}
                onChange={(e) => setNextReviewDate(e.target.value)}
                aria-invalid={Boolean(errors.nextReviewDate)}
              />
              {errors.nextReviewDate && (
                <span className="ce-error-text" role="alert">
                  {errors.nextReviewDate}
                </span>
              )}
            </div>
          </div>

          <div className="ce-field">
            <label className="ce-label" htmlFor="ce-entry-notes">
              Notes (auto-redacted; avoid personal IDs)
            </label>
            <textarea
              id="ce-entry-notes"
              className="ce-textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Noted official portal check date and saved original receipt safely."
            />
          </div>

          <div className="ce-actions">
            <button type="submit" className="ce-btn ce-btn--primary">
              Save Entry Locally
            </button>
            <button type="button" className="ce-btn" onClick={onLoadSamples}>
              Load Illustrative Samples
            </button>
            {entries.length > 0 && (
              <>
                <button
                  type="button"
                  className="ce-btn"
                  onClick={() =>
                    triggerDownload(
                      'clinical-establishment-evidence-log.csv',
                      exportEntriesToCsv(entries),
                      'text/csv;charset=utf-8',
                    )
                  }
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  className="ce-btn"
                  onClick={() =>
                    triggerDownload(
                      'clinical-establishment-evidence-log.json',
                      exportEntriesToJson(entries, referenceDate),
                      'application/json;charset=utf-8',
                    )
                  }
                >
                  Export JSON
                </button>
              </>
            )}
          </div>

          {statusMessage && (
            <p className="ce-help" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </form>
      </section>

      <section className="ce-card" aria-labelledby="ce-tracker-list-heading">
        <h3 id="ce-tracker-list-heading">Saved Local Entries ({entries.length})</h3>
        {entries.length === 0 ? (
          <EmptyState
            title="No local evidence entries yet"
            message="Add a privacy-safe note above or load clearly labeled illustrative samples to practice."
            actionLabel="Load Illustrative Samples"
            onAction={onLoadSamples}
            provenanceNote="Entries remain in browser storage only and are never sent to any server."
            compact
          />
        ) : (
          <ul className="ce-list-plain">
            {entries.map((entry) => (
              <li key={entry.id} className="ce-card">
                <div className="ce-source-header">
                  <strong>{entry.shortLabel}</strong>
                  <span
                    className={`ce-badge ${
                      entry.provenance === 'illustrative_sample'
                        ? 'ce-badge--sample'
                        : 'ce-badge--official'
                    }`}
                  >
                    {entry.provenance === 'illustrative_sample'
                      ? 'Illustrative Sample'
                      : 'Local Note (Unverified)'}
                  </span>
                </div>
                <p className="ce-help">
                  State: {entry.stateId} · Observed: {entry.observedDate}
                  {entry.nextReviewDate ? ` · Next review: ${entry.nextReviewDate}` : ''} ·
                  Officially confirmed: No
                </p>
                {entry.notes && <p>{entry.notes}</p>}
                <div className="ce-actions" style={{ marginTop: '0.5rem' }}>
                  <label className="ce-help" htmlFor={`status-${entry.id}`}>
                    Status:
                  </label>
                  <select
                    id={`status-${entry.id}`}
                    className="ce-select"
                    style={{ maxWidth: 260 }}
                    value={entry.statusId}
                    onChange={(e) => onUpdateStatus(entry.id, e.target.value)}
                  >
                    {EVIDENCE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st] || st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="ce-btn ce-btn--danger ce-btn--sm"
                    onClick={() => onDeleteEntry(entry.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function EscalationLadderPanel({ escalationChain = [], isOffline = false }) {
  return (
    <div className="ce-stack">
      <div className="ce-banner ce-banner--scope">
        <p>
          <strong>Safe Escalation Principle:</strong> Start at the lowest appropriate tier with
          calm, written, redacted facts. Escalate to statutory authorities only via official HTTPS
          portals or in-person receipts — Civic Help Setu does not file or track official cases.
        </p>
      </div>

      {escalationChain.map((tier) => (
        <section key={tier.id} className="ce-card ce-stack" aria-label={tier.level}>
          <div>
            <h3>{tier.level}</h3>
            <p>{tier.whenToUse}</p>
          </div>
          {tier.sources.map((src) => (
            <SourceMetadataCard key={`${tier.id}-${src.id}`} source={src} isOffline={isOffline} />
          ))}
        </section>
      ))}
    </div>
  );
}

export function SourcesDirectoryPanel({ referenceDate = DEFAULT_REFERENCE_DATE, isOffline = false }) {
  const [search, setSearch] = useState('');
  const [freshnessStatus, setFreshnessStatus] = useState('all');
  const [dataKind, setDataKind] = useState('all');

  const filtered = useMemo(
    () => filterSourcesDirectory({ search, freshnessStatus, dataKind }, referenceDate),
    [search, freshnessStatus, dataKind, referenceDate],
  );

  return (
    <div className="ce-stack">
      <section className="ce-card" aria-labelledby="ce-sources-filter-heading">
        <h3 id="ce-sources-filter-heading">Official Sources & Edge-Case Freshness Directory</h3>
        <p className="ce-help">
          Reference date: <strong>{referenceDate}</strong>. Freshness thresholds: Fresh (&lt;= 90
          days), Aging (91–180 days), Stale (&gt; 180 days). Non-HTTPS, conflicting, superseded, and
          unverified entries are surfaced explicitly.
        </p>

        <div className="ce-grid-2" style={{ marginTop: '0.75rem' }}>
          <div className="ce-field">
            <label className="ce-label" htmlFor="ce-src-search">
              Search sources
            </label>
            <input
              id="ce-src-search"
              className="ce-input"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g., WBCERC, CEA 2010, Karnataka, Odisha"
            />
          </div>

          <div className="ce-field">
            <label className="ce-label" htmlFor="ce-src-freshness">
              Freshness status
            </label>
            <select
              id="ce-src-freshness"
              className="ce-select"
              value={freshnessStatus}
              onChange={(e) => setFreshnessStatus(e.target.value)}
            >
              <option value="all">All statuses</option>
              {FRESHNESS_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="ce-field">
            <label className="ce-label" htmlFor="ce-src-kind">
              Record type
            </label>
            <select
              id="ce-src-kind"
              className="ce-select"
              value={dataKind}
              onChange={(e) => setDataKind(e.target.value)}
            >
              <option value="all">All records</option>
              <option value="official_reference">Official references only</option>
              <option value="illustrative_edge_case">Illustrative edge cases only</option>
            </select>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching sources found"
          message="Try clearing your search or switching the freshness filter to All statuses."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setFreshnessStatus('all');
            setDataKind('all');
          }}
          compact
        />
      ) : (
        <div className="ce-stack">
          <p className="ce-help" role="status" aria-live="polite">
            Showing {filtered.length} of {OFFICIAL_SOURCES.length} records.
          </p>
          {filtered.map((src) => (
            <SourceMetadataCard key={src.id} source={src} isOffline={isOffline} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CorrectionReportPanel() {
  const [issueType, setIssueType] = useState('outdated_rule');
  const [sourceId, setSourceId] = useState('src-od-health');
  const [suggestedUrl, setSuggestedUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [result, setResult] = useState(null);
  const [copyMessage, setCopyMessage] = useState('');

  function handleGenerate(event) {
    event.preventDefault();
    const built = buildCorrectionReportDraft({ issueType, sourceId, suggestedUrl, summary });
    setResult(built);
    setCopyMessage('');
  }

  async function handleCopy() {
    if (!result?.markdown) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(result.markdown);
        setCopyMessage('Sanitized correction report copied.');
      } else {
        setCopyMessage('Clipboard unavailable — copy manually from the preview box.');
      }
    } catch {
      setCopyMessage('Unable to copy automatically — copy manually from the preview box.');
    }
  }

  return (
    <section className="ce-card ce-stack" aria-labelledby="ce-correction-heading">
      <div>
        <h3 id="ce-correction-heading">Report a Broken Link, Rule Change, or Coverage Gap</h3>
        <p className="ce-help">
          Generates a privacy-sanitized Markdown draft locally. Suggested URLs must use HTTPS. No
          data is sent anywhere from this page.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="ce-stack" noValidate>
        <div className="ce-grid-2">
          <div className="ce-field">
            <label className="ce-label" htmlFor="ce-corr-type">
              Issue type
            </label>
            <select
              id="ce-corr-type"
              className="ce-select"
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

          <div className="ce-field">
            <label className="ce-label" htmlFor="ce-corr-source">
              Affected source or state
            </label>
            <select
              id="ce-corr-source"
              className="ce-select"
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
            >
              <option value="other_india">Other State / UT (missing profile)</option>
              {OFFICIAL_SOURCES.filter((s) => s.dataKind === 'official_reference').map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="ce-field">
          <label className="ce-label" htmlFor="ce-corr-url">
            Suggested official HTTPS URL (optional)
          </label>
          <input
            id="ce-corr-url"
            className="ce-input"
            type="url"
            value={suggestedUrl}
            onChange={(e) => setSuggestedUrl(e.target.value)}
            placeholder="https://example.gov.in/..."
            aria-invalid={Boolean(result?.errors?.suggestedUrl)}
          />
          {result?.errors?.suggestedUrl && (
            <span className="ce-error-text" role="alert">
              {result.errors.suggestedUrl}
            </span>
          )}
        </div>

        <div className="ce-field">
          <label className="ce-label" htmlFor="ce-corr-summary">
            Factual description (10–500 chars, no personal data) *
          </label>
          <textarea
            id="ce-corr-summary"
            className="ce-textarea"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe which circular, authority, or link changed."
            aria-invalid={Boolean(result?.errors?.summary)}
          />
          {result?.errors?.summary && (
            <span className="ce-error-text" role="alert">
              {result.errors.summary}
            </span>
          )}
        </div>

        <div className="ce-actions">
          <button type="submit" className="ce-btn ce-btn--primary">
            Generate Sanitized Report Draft
          </button>
        </div>
      </form>

      {result?.valid && (
        <div className="ce-stack">
          {result.sensitiveFindings.length > 0 && (
            <div className="ce-banner ce-banner--warning" role="alert">
              <p>
                Sensitive values detected and masked: {result.sensitiveFindings.join(', ')}.
              </p>
            </div>
          )}
          <pre className="ce-pre" aria-label="Correction report markdown preview">
            {result.markdown}
          </pre>
          <div className="ce-actions">
            <button type="button" className="ce-btn" onClick={handleCopy}>
              Copy Markdown Draft
            </button>
          </div>
          {copyMessage && (
            <p className="ce-help" role="status" aria-live="polite">
              {copyMessage}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function GlossaryPanel() {
  return (
    <section className="ce-card" aria-labelledby="ce-glossary-heading">
      <h3 id="ce-glossary-heading">Key Terms & Plain-Language Glossary</h3>
      <dl className="ce-stack" style={{ margin: '0.75rem 0 0' }}>
        {GLOSSARY_TERMS.map((entry) => (
          <div key={entry.term} className="ce-card">
            <dt>
              <strong>{entry.term}</strong>
            </dt>
            <dd style={{ margin: '0.3rem 0 0' }}>{entry.definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
