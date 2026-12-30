/**
 * @file WorkflowPanels.jsx
 * @description Modular, WCAG-accessible panels for Issue #6929:
 * Marriage Registration Across State and Special Marriage Procedures.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CATALOG_METADATA,
  ESCALATION_LADDER,
  ILLUSTRATIVE_SAMPLE_ENTRIES,
  OFFICIAL_SOURCES,
  PROCEDURES,
  RELATED_INTERNAL_LINKS,
  SAFETY_SUPPORT_RESOURCES,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionReportDraft,
  createSanitizedTrackerEntry,
  exportTrackerAsJson,
  exportTrackerAsText,
  filterOfficialSources,
  summarizeSourceHealth,
} from './engine.js';
import { safeHttpsUrl } from './privacy.js';
import {
  CORRECTION_ISSUE_TYPES,
  GOVERNANCE_TIER_LABELS,
  LOCAL_BODY_TYPES,
  RESIDENCY_DURATIONS,
  TRACKER_STATUSES,
} from './schema.js';
import { GLOSSARY_TERMS } from './translations.js';

export function SourceMetadataCard({ source, isOffline = false }) {
  const verifiedUrl = source.safeUrl ?? safeHttpsUrl(source.sourceUrl);
  const freshness = source.freshness;

  return (
    <article
      className={`issm-source-card issm-source-card--${freshness.status}`}
      aria-label={`${source.title} source metadata`}
    >
      <div className="issm-source-card__header">
        <div>
          <span className="issm-tier-pill">
            {GOVERNANCE_TIER_LABELS[source.tier] || source.tier}
          </span>
          <h3 className="issm-source-card__title">{source.title}</h3>
        </div>
        <span className={`issm-status-badge issm-status-badge--${freshness.status}`}>
          {freshness.label}
        </span>
      </div>

      <dl className="issm-meta-grid">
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

      {freshness.needsCaution && (
        <p className="issm-inline-caution" role="note">
          <strong>Data caution:</strong> {freshness.summary}
        </p>
      )}

      <p className="issm-source-card__caveat">{source.caveat}</p>

      <p className="issm-source-card__fallback">
        <strong>Offline / office fallback:</strong> {source.fallbackChannel}
      </p>

      <div className="issm-source-card__actions">
        {verifiedUrl ? (
          <a
            href={verifiedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="issm-official-link"
          >
            {isOffline
              ? 'Official HTTPS link (requires internet)'
              : 'Open official portal'}
            <span className="issm-visually-hidden"> (opens in a new tab)</span>
          </a>
        ) : (
          <span className="issm-muted">URL blocked or awaiting verification</span>
        )}
        <span className="issm-url-preview" title={source.sourceUrl}>
          {source.sourceUrl}
        </span>
      </div>
    </article>
  );
}

export function JurisdictionPlannerPanel({
  heading,
  plan,
  partyAStateCode,
  onPartyAStateChange,
  partyBStateCode,
  onPartyBStateChange,
  filingStateCode,
  onFilingStateChange,
  localBodyType,
  onLocalBodyChange,
  procedureId,
  onProcedureChange,
  residencyDuration,
  onResidencyChange,
  safetyConcern,
  onSafetyConcernChange,
  isOffline,
  onJumpToEscalation,
}) {
  const showResidencyControl =
    procedureId === 'sma_chapter_2' || procedureId === 'sma_chapter_3';

  return (
    <section aria-labelledby="issm-planner-heading" className="issm-panel">
      <h2 id="issm-planner-heading">{heading}</h2>
      <p className="issm-lead">
        Select states, statutory procedure, local-body tier, and residence duration to compare
        central, state, district, and local-body responsibilities. No names or personal IDs are
        collected.
      </p>

      <div className="issm-form-grid">
        <div className="issm-field">
          <label htmlFor="issm-procedure">Statutory Procedure</label>
          <select
            id="issm-procedure"
            className="issm-select"
            value={procedureId}
            onChange={(e) => onProcedureChange(e.target.value)}
          >
            {PROCEDURES.map((proc) => (
              <option key={proc.id} value={proc.id}>
                {proc.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="issm-field">
          <label htmlFor="issm-party-a-state">Party A Home State / UT</label>
          <select
            id="issm-party-a-state"
            className="issm-select"
            value={partyAStateCode}
            onChange={(e) => onPartyAStateChange(e.target.value)}
          >
            {STATE_PROFILES.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="issm-field">
          <label htmlFor="issm-party-b-state">Party B Home State / UT</label>
          <select
            id="issm-party-b-state"
            className="issm-select"
            value={partyBStateCode}
            onChange={(e) => onPartyBStateChange(e.target.value)}
          >
            {STATE_PROFILES.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="issm-field">
          <label htmlFor="issm-filing-state">Proposed Filing State / UT</label>
          <select
            id="issm-filing-state"
            className="issm-select"
            value={filingStateCode}
            onChange={(e) => onFilingStateChange(e.target.value)}
          >
            {STATE_PROFILES.map((st) => (
              <option key={st.code} value={st.code}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div className="issm-field">
          <label htmlFor="issm-local-body">Local Body / Area Tier</label>
          <select
            id="issm-local-body"
            className="issm-select"
            value={localBodyType}
            onChange={(e) => onLocalBodyChange(e.target.value)}
          >
            {LOCAL_BODY_TYPES.map((lb) => (
              <option key={lb.id} value={lb.id}>
                {lb.label}
              </option>
            ))}
          </select>
        </div>

        {showResidencyControl && (
          <div className="issm-field">
            <label htmlFor="issm-residency">Immediate Prior Residence (Filing District)</label>
            <select
              id="issm-residency"
              className="issm-select"
              value={residencyDuration}
              onChange={(e) => onResidencyChange(e.target.value)}
            >
              {RESIDENCY_DURATIONS.map((res) => (
                <option key={res.id} value={res.id}>
                  {res.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="issm-checkbox-row">
        <input
          id="issm-safety-flag"
          type="checkbox"
          className="issm-checkbox"
          checked={safetyConcern}
          onChange={(e) => onSafetyConcernChange(e.target.checked)}
        />
        <label htmlFor="issm-safety-flag">
          <strong>Highlight safety, coercion, or notice-privacy guidance</strong> (adds urgent
          helpline and legal-aid steps — kept only in your current view)
        </label>
      </div>

      <div className="issm-summary-strip" aria-label="Jurisdiction summary metrics">
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Cross-State Status</span>
          <span className="issm-stat-card__value">
            {plan.isInterState ? 'Cross-State / Inter-District' : 'Same State'}
          </span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Statutory Notice Window</span>
          <span className="issm-stat-card__value">
            {plan.procedure.noticeDays === 30
              ? '30 Days (Statutory)'
              : plan.procedure.noticeDays === 0
                ? 'No Universal 30-Day Notice'
                : 'Check Governing Rules'}
          </span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">SMA S.6(3) Forwarding</span>
          <span className="issm-stat-card__value">
            {plan.requiresOtherDistrictForwarding ? 'Likely / Verify Office' : 'Not Triggered'}
          </span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Active Rule Version</span>
          <span className="issm-stat-card__value">
            <code>{plan.filingState.ruleVersion}</code>
          </span>
        </div>
      </div>

      {plan.cautions.length > 0 && (
        <div className="issm-caution-list" role="region" aria-label="Transparent data and rule cautions">
          {plan.cautions.map((item, idx) => (
            <div
              key={`${item.level}-${idx}`}
              className={`issm-caution-item issm-caution-item--${item.level}`}
              role="note"
            >
              <strong>Transparent data notice: {item.title}</strong>
              <p>{item.detail}</p>
            </div>
          ))}
          {safetyConcern && (
            <div className="issm-action-row">
              <button
                type="button"
                className="issm-btn issm-btn--danger"
                onClick={onJumpToEscalation}
              >
                Open Safety Helplines &amp; Free Legal Aid
              </button>
            </div>
          )}
        </div>
      )}

      <h3>Central, State, District &amp; Local-Body Differences</h3>
      <div className="issm-tier-grid">
        {plan.tierBreakdown.map((item) => (
          <article key={item.tier} className="issm-tier-card">
            <span className="issm-tier-pill">
              {GOVERNANCE_TIER_LABELS[item.tier] || item.tier}
            </span>
            <h4 style={{ margin: '0.45rem 0 0.25rem' }}>{item.heading}</h4>
            <p style={{ margin: '0 0 0.35rem', fontWeight: 700, fontSize: '0.9rem' }}>
              {item.authority}
            </p>
            <p className="issm-muted" style={{ margin: 0, lineHeight: 1.48 }}>
              {item.detail}
            </p>
          </article>
        ))}
      </div>

      <h3>Key Procedure Rules ({plan.procedure.shortLabel})</h3>
      <div className="issm-card-grid">
        <div className="issm-info-card">
          <strong>Notice &amp; Residence Rule</strong>
          <p className="issm-muted">{plan.procedure.noticeRule}</p>
        </div>
        <div className="issm-info-card">
          <strong>Other-District / Inter-State Rule</strong>
          <p className="issm-muted">{plan.procedure.otherDistrictRule}</p>
        </div>
        <div className="issm-info-card">
          <strong>Witnesses &amp; Appeal Basis</strong>
          <p className="issm-muted">
            {plan.procedure.witnessRule} {plan.procedure.appealRule}
          </p>
        </div>
      </div>

      <h3>Point-of-Use Official Sources ({plan.filingState.name})</h3>
      <p className="issm-muted">
        Fees, forms, and appointment slots are NOT hard-coded here. Always confirm directly with
        these official authorities:
      </p>
      <div className="issm-card-grid">
        {plan.relevantSources.map((src) => (
          <SourceMetadataCard key={src.id} source={src} isOffline={isOffline} />
        ))}
      </div>
    </section>
  );
}

export function DocumentsStagesPanel({
  heading,
  plan,
  checkedDocs,
  onToggleDoc,
}) {
  const checkedSet = new Set(checkedDocs);
  const doneCount = plan.documents.filter((doc) => checkedSet.has(doc.id)).length;

  return (
    <section aria-labelledby="issm-docs-heading" className="issm-panel">
      <h2 id="issm-docs-heading">{heading}</h2>
      <p className="issm-lead">
        {CATALOG_METADATA.privacyNotice} Checklist ticks stay locally in your browser.
      </p>

      <div className="issm-summary-strip">
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Checklist Progress</span>
          <span className="issm-stat-card__value">
            {doneCount} / {plan.documents.length} prepared
          </span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Cross-State Add-Ons</span>
          <span className="issm-stat-card__value">
            {plan.isInterState ? 'Included' : 'Not Required (Same State)'}
          </span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Filing Authority</span>
          <span className="issm-stat-card__value">{plan.localBodyGuidance.tierLabel}</span>
        </div>
      </div>

      <h3>Document Preparation Checklist ({plan.procedure.shortLabel})</h3>
      <ul className="issm-checklist">
        {plan.documents.map((doc) => {
          const isDone = checkedSet.has(doc.id);
          return (
            <li
              key={doc.id}
              className={`issm-checklist-item${isDone ? ' issm-checklist-item--done' : ''}`}
            >
              <input
                id={`doc-chk-${doc.id}`}
                type="checkbox"
                className="issm-checkbox"
                checked={isDone}
                onChange={() => onToggleDoc(doc.id)}
              />
              <div>
                <label htmlFor={`doc-chk-${doc.id}`} style={{ fontWeight: 700, cursor: 'pointer' }}>
                  {doc.title}
                </label>
                {doc.interStateOnly && (
                  <span className="issm-tier-pill" style={{ marginLeft: '0.45rem' }}>
                    Cross-State
                  </span>
                )}
                <p>{doc.note}</p>
                <p className="issm-muted">
                  <strong>Privacy:</strong> {doc.privacyReminder}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <h3>Process Stages</h3>
      <ol className="issm-stage-list">
        {plan.stages.map((stage) => (
          <li key={stage.id} className="issm-stage-item">
            <span className="issm-stage-num" aria-hidden="true">
              {stage.order}
            </span>
            <div>
              <strong>{stage.title}</strong>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>{stage.description}</p>
              {plan.isInterState && (
                <p className="issm-muted" style={{ margin: '0.25rem 0 0' }}>
                  <strong>Inter-state note:</strong> {stage.interStateNote}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <h3>Plain-Language Status Explanations</h3>
      <div className="issm-table-wrap">
        <table className="issm-table">
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">What It Means</th>
              <th scope="col">Suggested Next Step</th>
            </tr>
          </thead>
          <tbody>
            {STATUS_EXPLANATIONS.map((item) => {
              const statusObj = TRACKER_STATUSES.find((s) => s.id === item.id);
              return (
                <tr key={item.id}>
                  <td>
                    <strong>{statusObj ? statusObj.label : item.id}</strong>
                  </td>
                  <td>{item.meaning}</td>
                  <td>{item.nextStep}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SourcesDirectoryPanel({
  heading,
  referenceDate,
  isOffline,
}) {
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('ALL');
  const [stateCode, setStateCode] = useState('ALL');
  const [status, setStatus] = useState('ALL');

  const health = useMemo(
    () => summarizeSourceHealth(OFFICIAL_SOURCES, referenceDate),
    [referenceDate],
  );

  const filtered = useMemo(
    () =>
      filterOfficialSources(OFFICIAL_SOURCES, {
        query,
        tier,
        stateCode,
        status,
        referenceDate,
      }),
    [query, tier, stateCode, status, referenceDate],
  );

  const resetFilters = () => {
    setQuery('');
    setTier('ALL');
    setStateCode('ALL');
    setStatus('ALL');
  };

  return (
    <section aria-labelledby="issm-sources-heading" className="issm-panel">
      <h2 id="issm-sources-heading">{heading}</h2>
      <p className="issm-lead">
        Every official source displays authority, geography, HTTPS URL, last-verified date, rule
        version, and offline fallback. Incomplete, conflicting, stale, and unavailable records are
        explicitly flagged.
      </p>

      <div className="issm-summary-strip" aria-label="Source freshness summary">
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Total Sources</span>
          <span className="issm-stat-card__value">{health.total}</span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Verified</span>
          <span className="issm-stat-card__value">{health.verified}</span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Aging / Stale</span>
          <span className="issm-stat-card__value">
            {health.aging + health.stale}
          </span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Conflicting</span>
          <span className="issm-stat-card__value">{health.conflicting}</span>
        </div>
        <div className="issm-stat-card">
          <span className="issm-stat-card__label">Incomplete / Unavailable</span>
          <span className="issm-stat-card__value">
            {health.incomplete + health.unavailable}
          </span>
        </div>
      </div>

      <div className="issm-form-grid">
        <div className="issm-field">
          <label htmlFor="issm-src-search">Search sources</label>
          <input
            id="issm-src-search"
            type="search"
            className="issm-input"
            placeholder="e.g. Kaveri, SMA, Telangana, RTI"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="issm-field">
          <label htmlFor="issm-src-tier">Governance tier</label>
          <select
            id="issm-src-tier"
            className="issm-select"
            value={tier}
            onChange={(e) => setTier(e.target.value)}
          >
            <option value="ALL">All tiers</option>
            <option value="central">Central</option>
            <option value="state">State / UT</option>
            <option value="district">District</option>
            <option value="local_body">Local body</option>
          </select>
        </div>
        <div className="issm-field">
          <label htmlFor="issm-src-state">State / UT filter</label>
          <select
            id="issm-src-state"
            className="issm-select"
            value={stateCode}
            onChange={(e) => setStateCode(e.target.value)}
          >
            <option value="ALL">All states &amp; central</option>
            {STATE_PROFILES.filter((s) => s.code !== 'OTHER').map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="issm-field">
          <label htmlFor="issm-src-status">Freshness / data quality</label>
          <select
            id="issm-src-status"
            className="issm-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="verified">Verified</option>
            <option value="aging">Aging (&gt;90 days)</option>
            <option value="stale">Stale (&gt;180 days)</option>
            <option value="incomplete">Incomplete</option>
            <option value="conflicting">Conflicting</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching official sources"
          message="No sources matched your current search or filter combination."
          actionLabel="Reset Source Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="issm-card-grid">
          {filtered.map((src) => (
            <SourceMetadataCard key={src.id} source={src} isOffline={isOffline} />
          ))}
        </div>
      )}
    </section>
  );
}

export function TrackerAndCorrectionPanel({
  heading,
  plan,
  entries,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
  onLoadSamples,
  referenceDate,
  storageMode,
}) {
  const [maskedRef, setMaskedRef] = useState('');
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [formError, setFormError] = useState('');
  const [redactionNotice, setRedactionNotice] = useState('');
  const [exportPreview, setExportPreview] = useState('');

  // Source correction draft state
  const [corrSourceId, setCorrSourceId] = useState('src-up-igrs');
  const [corrIssueType, setCorrIssueType] = useState('outdated_rule_version');
  const [corrGeography, setCorrGeography] = useState('');
  const [corrDetails, setCorrDetails] = useState('');
  const [corrUrl, setCorrUrl] = useState('');
  const [corrError, setCorrError] = useState('');
  const [corrDraft, setCorrDraft] = useState(null);

  const handleSaveEntry = (e) => {
    e.preventDefault();
    setFormError('');
    setRedactionNotice('');

    if (!maskedRef.trim() && !label.trim()) {
      setFormError('Enter a masked reference code or a short factual label.');
      return;
    }

    const sanitized = createSanitizedTrackerEntry(
      {
        maskedRef,
        label,
        notes,
        targetDate,
        procedureId: plan.procedure.id,
        filingStateCode: plan.filingState.code,
        isInterState: plan.isInterState,
        status: 'preparing_docs',
      },
      referenceDate,
    );

    if (!sanitized) {
      setFormError('Entry could not be saved. Avoid leaving fields blank.');
      return;
    }

    onAddEntry(sanitized);
    if (sanitized.redactedKinds.length > 0) {
      setRedactionNotice(
        `Auto-redacted sensitive patterns before saving locally: ${sanitized.redactedKinds.join(', ')}.`,
      );
    }
    setMaskedRef('');
    setLabel('');
    setNotes('');
    setTargetDate('');
  };

  const handleCreateCorrectionDraft = (e) => {
    e.preventDefault();
    setCorrError('');
    if (!corrDetails.trim()) {
      setCorrError('Describe what changed, broke, or conflicted on the official source.');
      return;
    }
    const draft = buildCorrectionReportDraft(
      {
        sourceId: corrSourceId,
        issueType: corrIssueType,
        geography: corrGeography || plan.filingState.name,
        details: corrDetails,
        suggestedOfficialUrl: corrUrl,
      },
      referenceDate,
    );
    setCorrDraft(draft);
  };

  return (
    <section aria-labelledby="issm-tracker-heading" className="issm-panel">
      <h2 id="issm-tracker-heading">{heading}</h2>
      <p className="issm-lead">
        Track preparation milestones strictly on this device ({storageMode}). Nothing is submitted
        to a government portal or Civic Help Setu server. Common identifiers (Aadhaar, PAN,
        passport, phone, email, named party labels, PIN codes) are automatically redacted.
      </p>

      <form onSubmit={handleSaveEntry} noValidate>
        <div className="issm-form-grid">
          <div className="issm-field">
            <label htmlFor="issm-masked-ref">Masked Filing Reference (No ID Numbers)</label>
            <input
              id="issm-masked-ref"
              type="text"
              className="issm-input"
              placeholder="e.g. SMA-DL-2026-042"
              value={maskedRef}
              onChange={(e) => setMaskedRef(e.target.value)}
            />
          </div>
          <div className="issm-field">
            <label htmlFor="issm-entry-label">Short Factual Preparation Label</label>
            <input
              id="issm-entry-label"
              type="text"
              className="issm-input"
              placeholder="e.g. Confirm Section 6(3) dispatch receipt"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="issm-field">
            <label htmlFor="issm-target-date">Optional Target / Follow-Up Date</label>
            <input
              id="issm-target-date"
              type="date"
              className="issm-input"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
        </div>

        <div className="issm-field" style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="issm-entry-notes">
            Private Notes (Do NOT enter names, phone numbers, emails, or addresses)
          </label>
          <textarea
            id="issm-entry-notes"
            className="issm-textarea"
            placeholder="Example: Ask counter for stamped receipt and dispatch date."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {formError && (
          <p role="alert" style={{ color: '#b91c1c', fontWeight: 600 }}>
            {formError}
          </p>
        )}
        {redactionNotice && (
          <p role="status" className="issm-inline-caution">
            <strong>Privacy protection applied:</strong> {redactionNotice}
          </p>
        )}

        <div className="issm-action-row">
          <button type="submit" className="issm-btn issm-btn--primary">
            Save to Local Tracker
          </button>
          <button type="button" className="issm-btn" onClick={onLoadSamples}>
            Load Illustrative Samples
          </button>
          <button
            type="button"
            className="issm-btn"
            onClick={() => setExportPreview(exportTrackerAsText(entries, plan))}
          >
            Preview Safe Text Summary
          </button>
          <button
            type="button"
            className="issm-btn"
            onClick={() => setExportPreview(exportTrackerAsJson(entries))}
          >
            Preview Safe JSON Export
          </button>
        </div>
      </form>

      {exportPreview && (
        <pre className="issm-pre-export" aria-label="Sanitized export preview">
          {exportPreview}
        </pre>
      )}

      {entries.length === 0 ? (
        <EmptyState
          title="No local tracker entries yet"
          message="Add a masked preparation note above, or load clearly labeled illustrative sample records."
          actionLabel="Load Sample Records"
          onAction={onLoadSamples}
          compact
        />
      ) : (
        <div className="issm-table-wrap">
          <table className="issm-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Label &amp; Notes</th>
                <th scope="col">Origin</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <strong>{entry.maskedRef}</strong>
                    {entry.targetDate && (
                      <div className="issm-muted">Target: {entry.targetDate}</div>
                    )}
                  </td>
                  <td>
                    <div>{entry.label}</div>
                    {entry.notes && <div className="issm-muted">{entry.notes}</div>}
                  </td>
                  <td>
                    <span className="issm-tier-pill">
                      {entry.isIllustrativeSample
                        ? 'Illustrative Sample'
                        : 'User Entered · Unconfirmed'}
                    </span>
                  </td>
                  <td>
                    <label htmlFor={`status-${entry.id}`} className="issm-visually-hidden">
                      Status for {entry.maskedRef}
                    </label>
                    <select
                      id={`status-${entry.id}`}
                      className="issm-select"
                      value={entry.status}
                      onChange={(e) => onUpdateStatus(entry.id, e.target.value)}
                    >
                      {TRACKER_STATUSES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="issm-btn issm-btn--small issm-btn--danger"
                      onClick={() => onDeleteEntry(entry.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>Source Correction Report Draft (Local Only)</h3>
      <p className="issm-muted">
        Spot a broken government link, outdated notice rule, or conflicting district practice?
        Prepare a redacted draft below — it is NOT transmitted automatically.
      </p>

      <form onSubmit={handleCreateCorrectionDraft} noValidate>
        <div className="issm-form-grid">
          <div className="issm-field">
            <label htmlFor="issm-corr-source">Affected Source</label>
            <select
              id="issm-corr-source"
              className="issm-select"
              value={corrSourceId}
              onChange={(e) => setCorrSourceId(e.target.value)}
            >
              {OFFICIAL_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.title}
                </option>
              ))}
            </select>
          </div>
          <div className="issm-field">
            <label htmlFor="issm-corr-type">Issue Type</label>
            <select
              id="issm-corr-type"
              className="issm-select"
              value={corrIssueType}
              onChange={(e) => setCorrIssueType(e.target.value)}
            >
              {CORRECTION_ISSUE_TYPES.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div className="issm-field">
            <label htmlFor="issm-corr-geo">State / District Geography</label>
            <input
              id="issm-corr-geo"
              type="text"
              className="issm-input"
              placeholder={plan.filingState.name}
              value={corrGeography}
              onChange={(e) => setCorrGeography(e.target.value)}
            />
          </div>
          <div className="issm-field">
            <label htmlFor="issm-corr-url">Optional Official HTTPS Replacement URL</label>
            <input
              id="issm-corr-url"
              type="url"
              className="issm-input"
              placeholder="https://services.india.gov.in/"
              value={corrUrl}
              onChange={(e) => setCorrUrl(e.target.value)}
            />
          </div>
        </div>
        <div className="issm-field" style={{ marginBottom: '0.75rem' }}>
          <label htmlFor="issm-corr-details">What changed or conflicts?</label>
          <textarea
            id="issm-corr-details"
            className="issm-textarea"
            placeholder="Describe the updated circular, broken link, or conflicting district practice without personal identifiers."
            value={corrDetails}
            onChange={(e) => setCorrDetails(e.target.value)}
          />
        </div>
        {corrError && (
          <p role="alert" style={{ color: '#b91c1c', fontWeight: 600 }}>
            {corrError}
          </p>
        )}
        <button type="submit" className="issm-btn issm-btn--primary">
          Prepare Redacted Correction Draft
        </button>
      </form>

      {corrDraft && (
        <div className="issm-info-card" style={{ marginTop: '0.9rem' }} role="status">
          <strong>Draft Ready (transmitted: false)</strong>
          <p className="issm-muted" style={{ margin: '0.25rem 0' }}>
            {corrDraft.note}
          </p>
          {corrDraft.suggestedUrlRejected && (
            <p className="issm-inline-caution">
              Submitted URL was dropped because it is not an allowlisted HTTPS official domain.
            </p>
          )}
          <pre className="issm-pre-export">{JSON.stringify(corrDraft, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}

export function EscalationAndGlossaryPanel({ heading, isOffline }) {
  const nalsaUrl = safeHttpsUrl('https://nalsa.gov.in/');
  const cpgramsUrl = safeHttpsUrl('https://pgportal.gov.in/');
  const ecourtsUrl = safeHttpsUrl('https://ecourts.gov.in/');

  return (
    <section aria-labelledby="issm-escalation-heading" className="issm-panel">
      <h2 id="issm-escalation-heading">{heading}</h2>
      <p className="issm-lead">
        Know the safe administrative escalation ladder, statutory court appeal windows, and
        urgent protection contacts. Civic Help Setu is NOT an emergency dispatch system or legal
        representative.
      </p>

      <h3>Urgent Safety &amp; Protection Support</h3>
      <div className="issm-card-grid">
        {SAFETY_SUPPORT_RESOURCES.map((item) => (
          <article key={item.id} className="issm-info-card">
            <strong>{item.title}</strong>
            <p style={{ margin: '0.35rem 0', fontWeight: 700, color: '#b91c1c' }}>
              {item.channel}
            </p>
            <p className="issm-muted" style={{ margin: 0 }}>
              {item.description}
            </p>
            {item.sourceUrl && safeHttpsUrl(item.sourceUrl) && (
              <div className="issm-source-card__actions">
                <a
                  href={safeHttpsUrl(item.sourceUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="issm-official-link"
                >
                  {isOffline ? 'NALSA link (requires internet)' : 'Visit NALSA portal'}
                  <span className="issm-visually-hidden"> (opens in a new tab)</span>
                </a>
              </div>
            )}
          </article>
        ))}
      </div>

      <h3>Administrative &amp; Judicial Escalation Ladder</h3>
      <ol className="issm-stage-list">
        {ESCALATION_LADDER.map((rung) => (
          <li key={rung.step} className="issm-stage-item">
            <span className="issm-stage-num" aria-hidden="true">
              {rung.step}
            </span>
            <div>
              <strong>
                {rung.level} — {rung.authority}
              </strong>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem' }}>
                <strong>When:</strong> {rung.whenToUse}
              </p>
              <p className="issm-muted" style={{ margin: '0.2rem 0 0' }}>
                <strong>Action:</strong> {rung.action}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="issm-action-row">
        {cpgramsUrl && (
          <a
            href={cpgramsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="issm-official-link"
          >
            CPGRAMS Grievance Portal
            <span className="issm-visually-hidden"> (opens in a new tab)</span>
          </a>
        )}
        {nalsaUrl && (
          <a
            href={nalsaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="issm-official-link"
          >
            NALSA Free Legal Aid
            <span className="issm-visually-hidden"> (opens in a new tab)</span>
          </a>
        )}
        {ecourtsUrl && (
          <a
            href={ecourtsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="issm-official-link"
          >
            eCourts District Court Info
            <span className="issm-visually-hidden"> (opens in a new tab)</span>
          </a>
        )}
      </div>

      <h3>Related Civic Help Setu Guides</h3>
      <ul className="issm-link-list">
        {RELATED_INTERNAL_LINKS.map((link) => (
          <li key={link.to} className="issm-link-card">
            <Link to={link.to}>{link.label}</Link>
            <p className="issm-muted">{link.note}</p>
          </li>
        ))}
      </ul>

      <h3>Plain-Language Statutory Glossary</h3>
      <dl className="issm-glossary">
        {GLOSSARY_TERMS.map((item) => (
          <div key={item.term}>
            <dt>{item.term}</dt>
            <dd>{item.definition}</dd>
          </div>
        ))}
      </dl>

      <p className="issm-muted" style={{ marginTop: '1rem' }}>
        Illustrative sample count in catalog: {ILLUSTRATIVE_SAMPLE_ENTRIES.length} synthetic
        entries (never real citizen records).
      </p>
    </section>
  );
}
