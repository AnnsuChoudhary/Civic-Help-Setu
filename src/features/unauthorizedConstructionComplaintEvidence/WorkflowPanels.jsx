/**
 * @file WorkflowPanels.jsx
 * @description Modular, responsive, WCAG-accessible workflow panels for Issue #7279:
 * 1. AuthorityRouterPanel — Jurisdiction, governance & zone-overlap routing
 * 2. EvidenceAndRedactionPanel — Checklist, metadata-only file inspector & neutral-language check
 * 3. SourcesRulesPanel — Official source directory, health summary & linked rules/fees/deadlines
 * 4. FollowUpLogPanel — Local complaint pack, masked acknowledgement records & safe exports
 * 5. ProcedureAndGlossaryPanel — End-to-end steps, glossary, cross-links & data-update process
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CATALOG_METADATA,
  CONSTRUCTION_CONCERN_TYPES,
  OFFICIAL_SOURCES,
  RELATED_INTERNAL_GUIDES,
  STATE_PROFILES,
  SUBMISSION_WORKFLOW_STEPS,
  SYNTHETIC_SAMPLE_RECORDS,
  ZONE_OVERLAP_FLAGS,
} from './catalog.js';
import {
  DATA_QUALITY_STATUSES,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_CATEGORIES,
  FOLLOW_UP_STAGES,
  FOLLOW_UP_STAGE_LABELS,
  GOVERNANCE_TIERS,
  GOVERNANCE_TIER_LABELS,
} from './schema.js';
import {
  detectAccusatoryLanguage,
  inspectEvidenceFileMeta,
  redactSensitiveText,
} from './privacy.js';
import {
  buildLinkedRulesFeesDeadlines,
  buildRedactedComplaintDraft,
  createSanitizedFollowUpEntry,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  exportEntriesAsText,
  filterOfficialSources,
  summarizeSourceHealth,
} from './engine.js';
import { GLOSSARY_TERMS } from './translations.js';

function StatusBadge({ status }) {
  return (
    <span className={`ucce-status-badge ucce-status-badge--${status}`}>
      {status}
    </span>
  );
}

function OfficialLink({ url, label, isOffline }) {
  if (!url) {
    return (
      <span className="ucce-muted ucce-small">
        No verified HTTPS URL stored (use fallback office)
      </span>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="ucce-official-link"
      title={isOffline ? 'Requires internet connection' : url}
    >
      {label}
      <span className="ucce-visually-hidden"> (opens official site in new tab)</span>
    </a>
  );
}

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const GOVERNANCE_OPTIONS = [
  { value: 'municipal_corporation', label: 'Municipal Corporation / ULB' },
  { value: 'development_authority', label: 'Development / Planning Authority (e.g., DDA / CMDA / LDA)' },
  { value: 'special_ndmc_cantonment', label: 'NDMC / Notified Cantonment Board' },
  { value: 'panchayat_rural', label: 'Gram Panchayat / Town Panchayat / Rural' },
  { value: 'unknown_mixed', label: 'Not sure / Mixed boundary' },
];

const SANCTION_CERTAINTY_OPTIONS = [
  { value: 'unknown_uncertain', label: 'Unknown — have not checked sanction records yet' },
  { value: 'partial_or_disputed_record', label: 'Partial / conflicting public record or notice' },
  { value: 'confirmed_no_public_record', label: 'Checked public records; no sanction record found' },
];

const URGENCY_OPTIONS = [
  { value: 'active_ongoing_work', label: 'Active ongoing construction (no immediate collapse risk)' },
  { value: 'completed_or_historical', label: 'Completed or older structure (suspected concern)' },
  { value: 'immediate_collapse_hazard', label: 'Immediate danger: cracking, falling debris, collapse, or fire risk' },
];

export function AuthorityRouterPanel({
  routingPlan,
  stateCode,
  onStateChange,
  districtId,
  onDistrictChange,
  areaGovernanceType,
  onGovernanceChange,
  concernTypeId,
  onConcernChange,
  sanctionCertainty,
  onSanctionCertaintyChange,
  overlapIds,
  onToggleOverlap,
  urgencyLevel,
  onUrgencyChange,
  isOffline,
  onJumpToTab,
}) {
  return (
    <div className="ucce-panel-stack">
      <section className="ucce-card" aria-labelledby="ucce-router-heading">
        <h2 id="ucce-router-heading" className="ucce-section-title">
          Identify the Competent Authority &amp; Check Overlaps
        </h2>
        <p className="ucce-section-intro">
          Answer a few factual questions to see which municipal, planning, cantonment, or
          special-zone authority likely handles verification — while transparently preserving
          uncertainty instead of declaring any violation.
        </p>

        <div className="ucce-form-grid">
          <div className="ucce-field">
            <label htmlFor="ucce-state">State / Union Territory</label>
            <select
              id="ucce-state"
              value={stateCode}
              onChange={(e) => onStateChange(e.target.value)}
            >
              {STATE_PROFILES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="ucce-field">
            <label htmlFor="ucce-district">City Zone / District Profile</label>
            <select
              id="ucce-district"
              value={districtId}
              onChange={(e) => onDistrictChange(e.target.value)}
            >
              {routingPlan.state.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ucce-field">
            <label htmlFor="ucce-governance">Area Governance Type</label>
            <select
              id="ucce-governance"
              value={areaGovernanceType}
              onChange={(e) => onGovernanceChange(e.target.value)}
            >
              {GOVERNANCE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ucce-field">
            <label htmlFor="ucce-concern">Observed Construction Concern</label>
            <select
              id="ucce-concern"
              value={concernTypeId}
              onChange={(e) => onConcernChange(e.target.value)}
            >
              {CONSTRUCTION_CONCERN_TYPES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ucce-field">
            <label htmlFor="ucce-sanction-certainty">Public Sanction-Plan Record Status</label>
            <select
              id="ucce-sanction-certainty"
              value={sanctionCertainty}
              onChange={(e) => onSanctionCertaintyChange(e.target.value)}
            >
              {SANCTION_CERTAINTY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ucce-field">
            <label htmlFor="ucce-urgency">Urgency &amp; Safety Check</label>
            <select
              id="ucce-urgency"
              value={urgencyLevel}
              onChange={(e) => onUrgencyChange(e.target.value)}
            >
              {URGENCY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="ucce-fieldset">
          <legend>Possible special-zone overlaps (check any that may apply)</legend>
          <div className="ucce-overlap-grid">
            {ZONE_OVERLAP_FLAGS.map((flag) => {
              const checked = overlapIds.includes(flag.id);
              return (
                <label key={flag.id} className="ucce-checkbox-row">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleOverlap(flag.id)}
                  />
                  <span>{flag.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      {routingPlan.emergency && (
        <div className="ucce-alert ucce-alert--danger" role="alert">
          <strong>{routingPlan.emergency.heading}</strong> {routingPlan.emergency.message}{' '}
          <strong>
            Dial {routingPlan.emergency.numbers.join(' or ')}.
          </strong>
        </div>
      )}

      <section className="ucce-card" aria-labelledby="ucce-routing-result">
        <div className="ucce-result-header">
          <div>
            <h3 id="ucce-routing-result" className="ucce-section-title">
              Recommended Routing Summary
            </h3>
            <p className="ucce-muted ucce-small">
              Jurisdiction: {routingPlan.state.name} · Rule set {routingPlan.catalogRuleVersion} ·
              Catalog reviewed {routingPlan.lastCatalogReviewDate}
            </p>
          </div>
          <span
            className={`ucce-mode-badge ucce-mode-badge--${routingPlan.routingMode}`}
          >
            {routingPlan.routingMode === 'verify_sanction_first'
              ? 'Verify records & jurisdiction first'
              : 'Ready to prepare neutral complaint packet'}
          </span>
        </div>

        <dl className="ucce-summary-grid">
          <div>
            <dt>Primary Competent Authority</dt>
            <dd>{routingPlan.primaryAuthority}</dd>
          </div>
          <div>
            <dt>Possible Overlapping / Escalation Body</dt>
            <dd>{routingPlan.overlapAuthority}</dd>
          </div>
          <div>
            <dt>Routing Note</dt>
            <dd>{routingPlan.routingNote}</dd>
          </div>
          <div>
            <dt>Neutral Status Note</dt>
            <dd>
              No violation is declared by this tool. Only an official inspection by the
              competent authority can determine compliance.
            </dd>
          </div>
        </dl>

        <div className="ucce-plain-box">
          <strong>Neutral phrasing starter:</strong>{' '}
          <span>{routingPlan.neutralObservationTemplate}</span>
        </div>

        {routingPlan.uncertaintyFlags.length > 0 && (
          <div className="ucce-uncertainty-box" role="note">
            <strong>Uncertainty &amp; Overlap Notices (not hidden):</strong>
            <ul className="ucce-step-list">
              {routingPlan.uncertaintyFlags.map((flag, idx) => (
                <li key={`flag-${idx}`} className="ucce-flag">
                  {flag}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="ucce-plain-box">
          <strong>Suggested next steps:</strong>
          <ol className="ucce-step-list">
            {routingPlan.nextSteps.map((step, idx) => (
              <li key={`step-${idx}`}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="ucce-inline-actions">
          <button
            type="button"
            className="ucce-btn ucce-btn--primary"
            onClick={() => onJumpToTab('evidence')}
          >
            Prepare evidence &amp; check redaction
          </button>
          <button
            type="button"
            className="ucce-btn"
            onClick={() => onJumpToTab('log')}
          >
            Open local acknowledgement log
          </button>
        </div>
      </section>

      <section className="ucce-card" aria-labelledby="ucce-linked-sources-heading">
        <h3 id="ucce-linked-sources-heading" className="ucce-section-title">
          Linked Official Sources for This Route
        </h3>
        <ul className="ucce-card-grid">
          {routingPlan.recommendedSources.map((src) => (
            <li key={src.id} className="ucce-source-card">
              <div className="ucce-source-card__header">
                <div>
                  <span className="ucce-pill">
                    {GOVERNANCE_TIER_LABELS[src.tier] || src.tier}
                  </span>
                  <h4 className="ucce-source-card__title">{src.title}</h4>
                </div>
                <StatusBadge status={src.freshness.status} />
              </div>
              <p className="ucce-muted ucce-small">
                {src.authority} · {src.jurisdiction}
              </p>
              <p className="ucce-source-card__caveat">{src.caveat}</p>
              <p className="ucce-source-card__fallback">
                <strong>Offline / fallback office:</strong> {src.fallbackOffice}
              </p>
              <p className="ucce-muted ucce-small">
                Rule/portal version: {src.ruleVersion} · Last verified:{' '}
                {src.lastVerifiedDate || 'Not verified'}
              </p>
              {src.freshness.needsCaution && (
                <p className="ucce-inline-caution">{src.freshness.summary}</p>
              )}
              <div className="ucce-source-card__actions">
                <OfficialLink
                  url={src.safeUrl}
                  label="Open official portal"
                  isOffline={isOffline}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function EvidenceAndRedactionPanel({
  routingPlan,
  checkedEvidence,
  onToggleEvidence,
  evidenceDraftMeta,
  onAddEvidenceMeta,
  onRemoveEvidenceMeta,
}) {
  const [scratchText, setScratchText] = useState('');
  const [category, setCategory] = useState('exterior_photo');
  const [metaNote, setMetaNote] = useState('');
  const [lastFileInspection, setLastFileInspection] = useState(null);

  const redactionPreview = useMemo(
    () => redactSensitiveText(scratchText),
    [scratchText],
  );
  const neutralityPreview = useMemo(
    () => detectAccusatoryLanguage(redactionPreview.sanitized),
    [redactionPreview.sanitized],
  );

  const completedCount = routingPlan.evidenceChecklist.filter((item) =>
    checkedEvidence.includes(item.id),
  ).length;

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    // Metadata-only check: NEVER reads bytes or uploads the file.
    const inspection = inspectEvidenceFileMeta({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    setLastFileInspection(inspection);
    if (inspection.valid) {
      onAddEvidenceMeta({
        id: `ev-${Date.now()}`,
        category,
        name: inspection.sanitizedName,
        mimeType: inspection.mimeType,
        sizeBytes: inspection.sizeBytes,
        note: redactSensitiveText(metaNote).sanitized,
      });
      setMetaNote('');
    }
    event.target.value = '';
  };

  return (
    <div className="ucce-panel-stack">
      <section className="ucce-card" aria-labelledby="ucce-checklist-heading">
        <div className="ucce-result-header">
          <div>
            <h2 id="ucce-checklist-heading" className="ucce-section-title">
              Privacy-Conscious Evidence Checklist
            </h2>
            <p className="ucce-section-intro">
              Tailored for <strong>{routingPlan.concern.label}</strong>. Progress is saved
              strictly in your browser ({completedCount} of{' '}
              {routingPlan.evidenceChecklist.length} checked).
            </p>
          </div>
          <span className="ucce-pill">
            Public-road vantage only · No trespass
          </span>
        </div>

        <ul className="ucce-checklist">
          {routingPlan.evidenceChecklist.map((item) => {
            const isChecked = checkedEvidence.includes(item.id);
            return (
              <li
                key={item.id}
                className={`ucce-checklist-item${item.isPriority ? ' ucce-checklist-item--priority' : ''}`}
              >
                <label className="ucce-checkbox-row">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleEvidence(item.id)}
                  />
                  <span>
                    <strong>{item.title}</strong>{' '}
                    {item.isPriority && (
                      <span className="ucce-pill ucce-pill--priority">Priority</span>
                    )}
                  </span>
                </label>
                <p className="ucce-checklist-tip">
                  <strong>Why:</strong> {item.priorityReason}
                </p>
                <p className="ucce-checklist-tip">
                  <strong>Privacy safeguard:</strong> {item.privacyTip}
                </p>
                <p className="ucce-checklist-uncertainty">
                  <em>Uncertainty note:</em> {item.uncertaintyNote}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="ucce-card" aria-labelledby="ucce-file-meta-heading">
        <h3 id="ucce-file-meta-heading" className="ucce-section-title">
          Evidence File Metadata Inspector (Local Only — Never Uploads Bytes)
        </h3>
        <p className="ucce-section-intro">
          Select a local photo/PDF descriptor to check filename privacy, file size, format,
          and EXIF reminders. This tool inspects <strong>metadata only</strong> — it does not
          read, store, or transmit file contents.
        </p>

        <div className="ucce-form-grid">
          <div className="ucce-field">
            <label htmlFor="ucce-ev-category">Evidence Category</label>
            <select
              id="ucce-ev-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {EVIDENCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="ucce-field">
            <label htmlFor="ucce-ev-note">Brief Neutral Note (optional)</label>
            <input
              id="ucce-ev-note"
              type="text"
              value={metaNote}
              onChange={(e) => setMetaNote(e.target.value)}
              placeholder="e.g., West elevation from public road; EXIF stripped"
            />
          </div>
          <div className="ucce-field">
            <label htmlFor="ucce-ev-file">Inspect File Metadata (bytes not read)</label>
            <input
              id="ucce-ev-file"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,.txt"
              onChange={handleFileSelect}
            />
          </div>
        </div>

        {lastFileInspection && (
          <div
            className={`ucce-alert ${lastFileInspection.warnings.length > 0 ? 'ucce-alert--warning' : 'ucce-alert--success'}`}
            role="status"
          >
            <strong>Inspected metadata:</strong> {lastFileInspection.sanitizedName} (
            {lastFileInspection.mimeType}, {lastFileInspection.sizeBytes} bytes — zero bytes
            read or uploaded).
            {lastFileInspection.warnings.length > 0 && (
              <ul className="ucce-step-list">
                {lastFileInspection.warnings.map((w, i) => (
                  <li key={`evw-${i}`}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {evidenceDraftMeta.length === 0 ? (
          <p className="ucce-muted ucce-small">
            No staged evidence metadata yet. Files inspected here are attached as metadata
            only when you save a new record in the Acknowledgements &amp; Follow-Up tab.
          </p>
        ) : (
          <ul className="ucce-step-list">
            {evidenceDraftMeta.map((item) => (
              <li key={item.id} className="ucce-meta-row">
                <span>
                  <strong>[{item.category}]</strong> {item.name} ({item.mimeType})
                  {item.note ? ` — ${item.note}` : ''}
                </span>{' '}
                <button
                  type="button"
                  className="ucce-btn ucce-btn--danger ucce-btn--small"
                  onClick={() => onRemoveEvidenceMeta(item.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ucce-card" aria-labelledby="ucce-redaction-lab-heading">
        <h3 id="ucce-redaction-lab-heading" className="ucce-section-title">
          Neutral-Language &amp; Privacy Redaction Check
        </h3>
        <p className="ucce-section-intro">
          Test your observation note before saving or copying to an official portal. Private
          identifiers and precise GPS coords are redacted locally; accusatory wording is
          flagged so your note stays factual and neutral.
        </p>

        <div className="ucce-field">
          <label htmlFor="ucce-scratch-note">Draft observation text to test</label>
          <textarea
            id="ucce-scratch-note"
            rows={4}
            value={scratchText}
            onChange={(e) => setScratchText(e.target.value)}
            placeholder="Example: Observed extra floor construction on public link road; permit board not visible."
          />
        </div>

        {scratchText.trim() && (
          <div className="ucce-panel-stack ucce-spacer-top">
            {redactionPreview.hasSensitiveData ? (
              <div className="ucce-alert ucce-alert--warning" role="status">
                <strong>Sensitive data detected and auto-redacted:</strong>{' '}
                {redactionPreview.detected
                  .map((d) => `${d.label} (${d.count})`)
                  .join(', ')}
                .
              </div>
            ) : (
              <div className="ucce-alert ucce-alert--success" role="status">
                No common sensitive personal identifiers detected in the draft text.
              </div>
            )}

            {!neutralityPreview.isNeutral && (
              <div className="ucce-alert ucce-alert--info" role="note">
                <strong>Neutral-language suggestion:</strong> Consider rewriting conclusive
                terms so only the competent authority determines compliance:
                <ul className="ucce-step-list">
                  {neutralityPreview.findings.map((f, i) => (
                    <li key={`nf-${i}`}>
                      <strong>{f.term}</strong> ({f.count}) → {f.suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <pre
              className="ucce-draft-preview"
              aria-label="Sanitized observation preview"
            >
              {redactionPreview.sanitized}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

export function SourcesRulesPanel({ referenceDate = DEFAULT_REFERENCE_DATE, isOffline }) {
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('all');
  const [status, setStatus] = useState('all');

  const health = useMemo(
    () => summarizeSourceHealth(OFFICIAL_SOURCES, referenceDate),
    [referenceDate],
  );
  const filteredSources = useMemo(
    () => filterOfficialSources({ query, tier, status, referenceDate }),
    [query, tier, status, referenceDate],
  );
  const linkedRules = useMemo(
    () => buildLinkedRulesFeesDeadlines(referenceDate),
    [referenceDate],
  );

  const resetFilters = () => {
    setQuery('');
    setTier('all');
    setStatus('all');
  };

  return (
    <div className="ucce-panel-stack">
      <section className="ucce-card" aria-labelledby="ucce-sources-heading">
        <h2 id="ucce-sources-heading" className="ucce-section-title">
          Official Portals &amp; Verification Health
        </h2>
        <p className="ucce-section-intro">
          Every link is validated against an HTTPS official-domain allowlist. Conflicting,
          missing, aging, stale, expired, and unavailable states are shown transparently
          relative to <strong>{referenceDate}</strong>.
        </p>

        <div className="ucce-health-strip" role="region" aria-label="Source health summary">
          <div className="ucce-stat">
            <span className="ucce-stat__num">{health.total}</span>
            <span className="ucce-stat__label">Total sources</span>
          </div>
          <div className="ucce-stat">
            <span className="ucce-stat__num">{health.verified}</span>
            <span className="ucce-stat__label">Verified (&lt;=90d)</span>
          </div>
          <div className="ucce-stat">
            <span className="ucce-stat__num">{health.conflicting}</span>
            <span className="ucce-stat__label">Conflicting</span>
          </div>
          <div className="ucce-stat">
            <span className="ucce-stat__num">{health.missing}</span>
            <span className="ucce-stat__label">Missing / Unverified</span>
          </div>
          <div className="ucce-stat">
            <span className="ucce-stat__num">{health.unavailable}</span>
            <span className="ucce-stat__label">Unavailable / No API</span>
          </div>
        </div>

        <div className="ucce-form-grid ucce-spacer-bottom">
          <div className="ucce-field">
            <label htmlFor="ucce-source-search">Search sources</label>
            <input
              id="ucce-source-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Delhi, CMDA, eChhawani, RTI"
            />
          </div>
          <div className="ucce-field">
            <label htmlFor="ucce-source-tier">Authority tier</label>
            <select
              id="ucce-source-tier"
              value={tier}
              onChange={(e) => setTier(e.target.value)}
            >
              <option value="all">All tiers</option>
              {GOVERNANCE_TIERS.map((t) => (
                <option key={t} value={t}>
                  {GOVERNANCE_TIER_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="ucce-field">
            <label htmlFor="ucce-source-status">Verification status</label>
            <select
              id="ucce-source-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All statuses</option>
              {DATA_QUALITY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredSources.length === 0 ? (
          <EmptyState
            title="No official sources match your filters"
            message="Try clearing the search query or selecting a broader authority tier or status."
            actionLabel="Reset filters"
            onAction={resetFilters}
          />
        ) : (
          <ul className="ucce-card-grid">
            {filteredSources.map((src) => (
              <li key={src.id} className="ucce-source-card">
                <div className="ucce-source-card__header">
                  <div>
                    <span className="ucce-pill">
                      {GOVERNANCE_TIER_LABELS[src.tier] || src.tier}
                    </span>
                    <h3 className="ucce-source-card__title">{src.title}</h3>
                  </div>
                  <StatusBadge status={src.freshness.status} />
                </div>
                <p className="ucce-muted ucce-small">
                  {src.authority} · {src.jurisdiction}
                </p>
                <p className="ucce-source-card__caveat">{src.caveat}</p>
                <p className="ucce-source-card__fallback">
                  <strong>Fallback:</strong> {src.fallbackOffice}
                </p>
                <p className="ucce-muted ucce-small">
                  Rule/version: {src.ruleVersion} · Last verified:{' '}
                  {src.lastVerifiedDate || 'Not verified'}
                </p>
                {src.freshness.needsCaution && (
                  <p className="ucce-inline-caution">{src.freshness.summary}</p>
                )}
                <div className="ucce-source-card__actions">
                  <OfficialLink
                    url={src.safeUrl}
                    label="Open official portal"
                    isOffline={isOffline}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ucce-card" aria-labelledby="ucce-rules-heading">
        <h2 id="ucce-rules-heading" className="ucce-section-title">
          Policies, Eligibility, Fees &amp; Deadlines (Source-Linked)
        </h2>
        <p className="ucce-section-intro">
          Where municipal complaint fees or inspection SLAs vary by city or have not been
          verified centrally, this table explicitly states <strong>missing</strong>,{' '}
          <strong>conflicting</strong>, or <strong>unavailable</strong> instead of inventing
          numbers.
        </p>

        <div className="ucce-table-wrap">
          <table className="ucce-table">
            <thead>
              <tr>
                <th scope="col">Topic &amp; Jurisdiction</th>
                <th scope="col">Rule / Eligibility</th>
                <th scope="col">Official Fee</th>
                <th scope="col">Timeline / SLA</th>
                <th scope="col">Status &amp; Source</th>
              </tr>
            </thead>
            <tbody>
              {linkedRules.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.topic}</strong>
                    <div className="ucce-muted ucce-small">{row.jurisdiction}</div>
                  </td>
                  <td>{row.ruleOrEligibility}</td>
                  <td>{row.fee}</td>
                  <td>{row.deadline}</td>
                  <td>
                    <StatusBadge status={row.effectiveStatus} />
                    <div className="ucce-spacer-top-sm">
                      <OfficialLink
                        url={row.safeUrl}
                        label={row.source?.authority || 'Source'}
                        isOffline={isOffline}
                      />
                    </div>
                    <div className="ucce-muted ucce-small">
                      Last verified: {row.source?.lastVerifiedDate || 'Not verified'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function FollowUpLogPanel({
  entries,
  defaultStateCode,
  defaultGovernanceType,
  defaultConcernTypeId,
  defaultSanctionCertainty,
  stagedEvidenceMeta,
  referenceDate = DEFAULT_REFERENCE_DATE,
  storageMode,
  onAddEntry,
  onUpdateStage,
  onDeleteEntry,
  onLoadSamples,
  onClearAll,
  onClearStagedEvidence,
}) {
  const [maskedRef, setMaskedRef] = useState('');
  const [stateCode, setStateCode] = useState(defaultStateCode);
  const [districtLabel, setDistrictLabel] = useState('');
  const [areaGovernanceType, setAreaGovernanceType] = useState(defaultGovernanceType);
  const [issueTypeId, setIssueTypeId] = useState(defaultConcernTypeId);
  const [sanctionCertainty, setSanctionCertainty] = useState(defaultSanctionCertainty);
  const [stageId, setStageId] = useState('observation_logged');
  const [observedDate, setObservedDate] = useState(referenceDate);
  const [submittedDate, setSubmittedDate] = useState('');
  const [followUpDueDate, setFollowUpDueDate] = useState('');
  const [publicLocationLabel, setPublicLocationLabel] = useState('');
  const [approxCoords, setApproxCoords] = useState('');
  const [officialChannelUsed, setOfficialChannelUsed] = useState('');
  const [acknowledgementRef, setAcknowledgementRef] = useState('');
  const [observationNotes, setObservationNotes] = useState('');

  const [formErrors, setFormErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [previewEntryId, setPreviewEntryId] = useState(null);
  const [stageFilter, setStageFilter] = useState('all');

  const visibleEntries = useMemo(() => {
    if (stageFilter === 'all') return entries;
    return entries.filter((e) => e.stageId === stageFilter);
  }, [entries, stageFilter]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = createSanitizedFollowUpEntry(
      {
        maskedRef,
        stateCode,
        districtLabel,
        areaGovernanceType,
        issueTypeId,
        sanctionCertainty,
        stageId,
        observedDate,
        submittedDate,
        followUpDueDate,
        publicLocationLabel,
        approxCoords,
        officialChannelUsed,
        acknowledgementRef,
        observationNotes,
        evidenceMeta: stagedEvidenceMeta,
      },
      referenceDate,
    );

    if (!result.valid) {
      setFormErrors(result.errors);
      setFeedback({
        type: 'danger',
        message: 'Please fix the highlighted validation issues before saving.',
      });
      return;
    }

    onAddEntry(result.entry);
    onClearStagedEvidence();
    setFormErrors({});
    setMaskedRef('');
    setDistrictLabel('');
    setPublicLocationLabel('');
    setApproxCoords('');
    setOfficialChannelUsed('');
    setAcknowledgementRef('');
    setSubmittedDate('');
    setFollowUpDueDate('');
    setObservationNotes('');

    const parts = [`Saved local record ${result.entry.maskedRef} (not submitted externally).`];
    if (result.redactionCount > 0) {
      parts.push(
        `Auto-redacted ${result.redactionCount} sensitive pattern${result.redactionCount === 1 ? '' : 's'}.`,
      );
    }
    if (!result.neutralityCheck.isNeutral) {
      parts.push(
        'Note: consider replacing conclusive/accusatory words with neutral observations before official submission.',
      );
    }
    setFeedback({ type: 'success', message: parts.join(' ') });
  };

  const handleExport = (kind) => {
    if (entries.length === 0) {
      setFeedback({ type: 'warning', message: 'Add at least one local record before exporting.' });
      return;
    }
    if (kind === 'json') {
      triggerDownload(
        'unauthorized-construction-followup.json',
        exportEntriesAsJson(entries),
        'application/json',
      );
    } else if (kind === 'csv') {
      triggerDownload(
        'unauthorized-construction-followup.csv',
        exportEntriesAsCsv(entries),
        'text/csv;charset=utf-8',
      );
    } else {
      triggerDownload(
        'unauthorized-construction-drafts.txt',
        exportEntriesAsText(entries),
        'text/plain;charset=utf-8',
      );
    }
    setFeedback({
      type: 'success',
      message: `Prepared ${kind.toUpperCase()} export of ${entries.length} local record(s) with NOT SUBMITTED notice.`,
    });
  };

  return (
    <div className="ucce-panel-stack">
      <section className="ucce-card" aria-labelledby="ucce-log-form-heading">
        <div className="ucce-result-header">
          <div>
            <h2 id="ucce-log-form-heading" className="ucce-section-title">
              Add Local Complaint Pack &amp; Acknowledgement Record
            </h2>
            <p className="ucce-section-intro">
              Stored strictly in this browser ({storageMode}). Nothing is submitted to any
              government portal. Phone numbers, emails, Aadhaar/PAN, precise GPS, and
              labeled private names are auto-redacted.
            </p>
          </div>
          <span className="ucce-pill">Local only · Never officially confirmed</span>
        </div>

        {feedback && (
          <div
            className={`ucce-alert ucce-alert--${feedback.type}`}
            role={feedback.type === 'danger' ? 'alert' : 'status'}
          >
            {feedback.message}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="ucce-form-grid">
            <div className="ucce-field">
              <label htmlFor="ucce-masked-ref">Masked local reference *</label>
              <input
                id="ucce-masked-ref"
                type="text"
                value={maskedRef}
                onChange={(e) => setMaskedRef(e.target.value)}
                placeholder="e.g., UC-DL-2026-01"
                aria-invalid={Boolean(formErrors.maskedRef)}
                aria-describedby={formErrors.maskedRef ? 'ucce-err-ref' : undefined}
              />
              {formErrors.maskedRef && (
                <p id="ucce-err-ref" className="ucce-error-text">
                  {formErrors.maskedRef}
                </p>
              )}
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-log-state">State / UT *</label>
              <select
                id="ucce-log-state"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                aria-invalid={Boolean(formErrors.stateCode)}
              >
                {STATE_PROFILES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-log-district">Ward / Circle / Zone label</label>
              <input
                id="ucce-log-district"
                type="text"
                value={districtLabel}
                onChange={(e) => setDistrictLabel(e.target.value)}
                placeholder="e.g., South Zone Ward 14"
              />
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-log-gov">Governance type</label>
              <select
                id="ucce-log-gov"
                value={areaGovernanceType}
                onChange={(e) => setAreaGovernanceType(e.target.value)}
              >
                {GOVERNANCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-log-issue">Observed concern</label>
              <select
                id="ucce-log-issue"
                value={issueTypeId}
                onChange={(e) => setIssueTypeId(e.target.value)}
              >
                {CONSTRUCTION_CONCERN_TYPES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-log-sanction">Sanction-plan certainty</label>
              <select
                id="ucce-log-sanction"
                value={sanctionCertainty}
                onChange={(e) => setSanctionCertainty(e.target.value)}
              >
                {SANCTION_CERTAINTY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-log-stage">Workflow stage</label>
              <select
                id="ucce-log-stage"
                value={stageId}
                onChange={(e) => setStageId(e.target.value)}
              >
                {FOLLOW_UP_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {FOLLOW_UP_STAGE_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-observed-date">Observed date (YYYY-MM-DD) *</label>
              <input
                id="ucce-observed-date"
                type="date"
                value={observedDate}
                onChange={(e) => setObservedDate(e.target.value)}
                aria-invalid={Boolean(formErrors.observedDate)}
                aria-describedby={formErrors.observedDate ? 'ucce-err-obs-date' : undefined}
              />
              {formErrors.observedDate && (
                <p id="ucce-err-obs-date" className="ucce-error-text">{formErrors.observedDate}</p>
              )}
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-public-location">Public road / landmark label *</label>
              <input
                id="ucce-public-location"
                type="text"
                value={publicLocationLabel}
                onChange={(e) => setPublicLocationLabel(e.target.value)}
                placeholder="e.g., Main Market Link Road near water tank"
                aria-invalid={Boolean(formErrors.publicLocationLabel)}
                aria-describedby={formErrors.publicLocationLabel ? 'ucce-err-loc' : undefined}
              />
              {formErrors.publicLocationLabel && (
                <p id="ucce-err-loc" className="ucce-error-text">
                  {formErrors.publicLocationLabel}
                </p>
              )}
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-approx-coords">Approx. rounded coords (max 3 decimals)</label>
              <input
                id="ucce-approx-coords"
                type="text"
                value={approxCoords}
                onChange={(e) => setApproxCoords(e.target.value)}
                placeholder="Optional, e.g., 28.61, 77.21"
                aria-invalid={Boolean(formErrors.approxCoords)}
                aria-describedby={formErrors.approxCoords ? 'ucce-err-coords' : undefined}
              />
              {formErrors.approxCoords && (
                <p id="ucce-err-coords" className="ucce-error-text">
                  {formErrors.approxCoords}
                </p>
              )}
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-channel-used">Official channel used (if submitted)</label>
              <input
                id="ucce-channel-used"
                type="text"
                value={officialChannelUsed}
                onChange={(e) => setOfficialChannelUsed(e.target.value)}
                placeholder="e.g., MCD 311 / Ward CFC"
              />
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-ack-ref">Masked acknowledgement ref (optional)</label>
              <input
                id="ucce-ack-ref"
                type="text"
                value={acknowledgementRef}
                onChange={(e) => setAcknowledgementRef(e.target.value)}
                placeholder="e.g., ACK-MCD-XX42 (<10 digits)"
                aria-invalid={Boolean(formErrors.acknowledgementRef)}
                aria-describedby={formErrors.acknowledgementRef ? 'ucce-err-ack' : undefined}
              />
              {formErrors.acknowledgementRef && (
                <p id="ucce-err-ack" className="ucce-error-text">
                  {formErrors.acknowledgementRef}
                </p>
              )}
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-submitted-date">External submission date (optional)</label>
              <input
                id="ucce-submitted-date"
                type="date"
                value={submittedDate}
                onChange={(e) => setSubmittedDate(e.target.value)}
                aria-invalid={Boolean(formErrors.submittedDate)}
                aria-describedby={formErrors.submittedDate ? 'ucce-err-sub-date' : undefined}
              />
              {formErrors.submittedDate && (
                <p id="ucce-err-sub-date" className="ucce-error-text">{formErrors.submittedDate}</p>
              )}
            </div>

            <div className="ucce-field">
              <label htmlFor="ucce-followup-date">Follow-up reminder date (optional)</label>
              <input
                id="ucce-followup-date"
                type="date"
                value={followUpDueDate}
                onChange={(e) => setFollowUpDueDate(e.target.value)}
                aria-invalid={Boolean(formErrors.followUpDueDate)}
                aria-describedby={formErrors.followUpDueDate ? 'ucce-err-due-date' : undefined}
              />
              {formErrors.followUpDueDate && (
                <p id="ucce-err-due-date" className="ucce-error-text">{formErrors.followUpDueDate}</p>
              )}
            </div>
          </div>

          <div className="ucce-field ucce-field--full">
            <label htmlFor="ucce-obs-notes">
              Factual observation notes (avoid names/PII and accusatory terms)
            </label>
            <textarea
              id="ucce-obs-notes"
              rows={3}
              value={observationNotes}
              onChange={(e) => setObservationNotes(e.target.value)}
              placeholder="Describe visible construction activity, dates, and whether a permit display board was seen."
            />
          </div>

          {stagedEvidenceMeta.length > 0 && (
            <p className="ucce-muted ucce-small ucce-spacer-top-sm">
              Will attach {stagedEvidenceMeta.length} staged evidence metadata label(s)
              (zero file bytes stored).
            </p>
          )}

          <div className="ucce-inline-actions">
            <button type="submit" className="ucce-btn ucce-btn--primary">
              Save local record
            </button>
            <button
              type="button"
              className="ucce-btn"
              onClick={() => onLoadSamples(SYNTHETIC_SAMPLE_RECORDS)}
            >
              Load illustrative demo records
            </button>
            <button
              type="button"
              className="ucce-btn ucce-btn--danger"
              onClick={() => {
                onClearAll();
                setPreviewEntryId(null);
                setFeedback({ type: 'info', message: 'Cleared all local data.' });
              }}
            >
              Clear local data
            </button>
          </div>
        </form>
      </section>

      <section className="ucce-card" aria-labelledby="ucce-saved-list-heading">
        <div className="ucce-result-header">
          <div>
            <h3 id="ucce-saved-list-heading" className="ucce-section-title">
              Saved Local Records ({entries.length})
            </h3>
            <p className="ucce-muted ucce-small">
              Export redacted drafts to copy into an official portal or keep offline.
            </p>
          </div>
          <div className="ucce-inline-actions ucce-no-margin">
            <div className="ucce-inline-select">
              <label htmlFor="ucce-stage-filter" className="ucce-small">
                Stage:
              </label>
              <select
                id="ucce-stage-filter"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
              >
                <option value="all">All stages</option>
                {FOLLOW_UP_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {FOLLOW_UP_STAGE_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
            <button type="button" className="ucce-btn" onClick={() => handleExport('json')}>
              Export JSON
            </button>
            <button type="button" className="ucce-btn" onClick={() => handleExport('csv')}>
              Export CSV
            </button>
            <button type="button" className="ucce-btn" onClick={() => handleExport('txt')}>
              Export TXT
            </button>
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyState
            title="No local follow-up records yet"
            message="Use the form above to record an observation or acknowledgement receipt, or load synthetic illustrative samples to explore the layout."
          />
        ) : visibleEntries.length === 0 ? (
          <EmptyState
            title="No records match this stage filter"
            message="Choose another workflow stage or reset to All stages."
            actionLabel="Show all stages"
            onAction={() => setStageFilter('all')}
          />
        ) : (
          <div className="ucce-entry-list">
            {visibleEntries.map((entry) => {
              const previewOpen = previewEntryId === entry.id;
              return (
                <article key={entry.id} className="ucce-stage-card">
                  <div className="ucce-source-card__header">
                    <div>
                      <strong>{entry.maskedRef}</strong>{' '}
                      <span className="ucce-pill">
                        {entry.isIllustrativeSample
                          ? 'Illustrative sample (synthetic)'
                          : 'User-entered (unverified)'}
                      </span>{' '}
                      <span className="ucce-pill">Not submitted</span>
                    </div>
                    <div className="ucce-inline-select">
                      <label htmlFor={`ucce-stage-${entry.id}`} className="ucce-small">
                        Stage
                      </label>
                      <select
                        id={`ucce-stage-${entry.id}`}
                        value={entry.stageId}
                        onChange={(e) => onUpdateStage(entry.id, e.target.value)}
                      >
                        {FOLLOW_UP_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {FOLLOW_UP_STAGE_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <dl className="ucce-meta-grid">
                    <div>
                      <dt>Jurisdiction</dt>
                      <dd>
                        {entry.stateCode}
                        {entry.districtLabel ? ` — ${entry.districtLabel}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt>Public Location</dt>
                      <dd>{entry.publicLocationLabel}</dd>
                    </div>
                    <div>
                      <dt>Acknowledgement Ref</dt>
                      <dd>{entry.acknowledgementRef || 'None recorded'}</dd>
                    </div>
                    <div>
                      <dt>Observed / Follow-Up</dt>
                      <dd>
                        {entry.observedDate}
                        {entry.followUpDueDate ? ` → remind ${entry.followUpDueDate}` : ''}
                      </dd>
                    </div>
                  </dl>

                  {entry.observationNotes && (
                    <p className="ucce-source-card__caveat">{entry.observationNotes}</p>
                  )}

                  {Array.isArray(entry.evidenceMeta) && entry.evidenceMeta.length > 0 && (
                    <p className="ucce-muted ucce-small">
                      Attached metadata labels: {entry.evidenceMeta.length} (no file bytes stored)
                    </p>
                  )}

                  <div className="ucce-inline-actions">
                    <button
                      type="button"
                      className="ucce-btn"
                      onClick={() => setPreviewEntryId(previewOpen ? null : entry.id)}
                    >
                      {previewOpen ? 'Hide redacted draft' : 'Preview redacted draft'}
                    </button>
                    <button
                      type="button"
                      className="ucce-btn ucce-btn--danger"
                      onClick={() => onDeleteEntry(entry.id)}
                    >
                      Delete record
                    </button>
                  </div>

                  {previewOpen && (
                    <pre
                      className="ucce-draft-preview"
                      aria-label="Redacted complaint draft summary"
                    >
                      {buildRedactedComplaintDraft(entry)}
                    </pre>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function ProcedureAndGlossaryPanel() {
  return (
    <div className="ucce-panel-stack">
      <section className="ucce-card" aria-labelledby="ucce-steps-heading">
        <h2 id="ucce-steps-heading" className="ucce-section-title">
          End-to-End Citizen Workflow
        </h2>
        <ol className="ucce-stage-grid">
          {SUBMISSION_WORKFLOW_STEPS.map((item) => (
            <li key={item.step} className="ucce-stage-card">
              <span className="ucce-pill">Step {item.step}</span>
              <h3 className="ucce-source-card__title">{item.title}</h3>
              <p className="ucce-source-card__caveat">{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="ucce-card" aria-labelledby="ucce-glossary-heading">
        <h2 id="ucce-glossary-heading" className="ucce-section-title">
          Plain-Language Glossary
        </h2>
        <dl className="ucce-glossary">
          {GLOSSARY_TERMS.map((item) => (
            <div key={item.term} className="ucce-glossary__item">
              <dt>{item.term}</dt>
              <dd>{item.plainMeaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="ucce-card" aria-labelledby="ucce-related-heading">
        <h2 id="ucce-related-heading" className="ucce-section-title">
          Companion Civic Help Setu Guides
        </h2>
        <ul className="ucce-related-list">
          {RELATED_INTERNAL_GUIDES.map((guide) => (
            <li key={guide.to}>
              <Link to={guide.to} className="ucce-official-link">
                {guide.title}
              </Link>{' '}
              — <span className="ucce-muted">{guide.note}</span>
            </li>
          ))}
        </ul>
        <p className="ucce-update-note">
          <strong>Assumptions &amp; data-update process:</strong>{' '}
          {CATALOG_METADATA.maintainerNote} ({CATALOG_METADATA.updateCadence}; last
          reviewed {CATALOG_METADATA.lastCatalogReviewDate}.)
        </p>
      </section>
    </div>
  );
}
