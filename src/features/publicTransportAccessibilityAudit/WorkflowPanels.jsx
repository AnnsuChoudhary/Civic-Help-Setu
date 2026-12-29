/**
 * @file WorkflowPanels.jsx
 * @description Accessible, responsive panels for the Public Transport
 * Accessibility Audit and Complaint Workflow (#7285). All dynamic content is
 * rendered strictly as React text nodes and external links pass HTTPS checks.
 */

import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  ASSET_TYPE_CATALOG,
  EVIDENCE_MODALITY_OPTIONS,
  FOLLOW_UP_STAGE_META,
  ILLUSTRATIVE_EXAMPLES,
  JURISDICTION_PROFILES,
  OFFICIAL_SOURCES,
  OPERATOR_MODE_OPTIONS,
  SEVERITY_OPTIONS,
  WORKFLOW_META,
  getAssetTypeById,
  getBarrierById,
  getBarriersForAssetType,
  getSourceById,
} from './catalog.js';
import {
  assessEvidenceReadiness,
  buildComplaintDraft,
  buildEscalationGuidance,
  buildGapReportDraft,
  exportAuditLogCsv,
  exportAuditLogJson,
  getSourceFreshness,
  summarizeSourcesFreshness,
} from './engine.js';
import {
  looksLikeSensitiveFilename,
  redactCivicNote,
  sanitizeEvidenceItemForStorage,
} from './privacy.js';
import {
  CORRECTION_ISSUE_TYPES,
  FOLLOW_UP_STAGES,
  MAX_EVIDENCE_ITEMS,
  validateLocalEvidenceFileMeta,
} from './schema.js';
import { GLOSSARY_ITEMS } from './translations.js';

const STATUS_SYMBOL = Object.freeze({
  verified: '✓',
  stale: '⚠',
  expired: '✕',
  conflicting: '⚠',
  unavailable: '✕',
  missing: '?',
  incomplete: 'ℹ',
  superseded: '✕',
});

function triggerTextDownload(filename, content, mimeType) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export function FreshnessBadge({ status, label }) {
  const safeStatus = STATUS_SYMBOL[status] ? status : 'missing';
  const symbol = STATUS_SYMBOL[safeStatus];
  return (
    <span className={`pta-badge pta-badge--${safeStatus}`}>
      <span aria-hidden="true">{symbol}</span>
      <span>{label}</span>
    </span>
  );
}

export function SourceLinkCard({ source, referenceDate }) {
  const freshness = getSourceFreshness(source, referenceDate);
  if (!source) {
    return (
      <div className="pta-card">
        <div className="pta-card-header">
          <strong>Official source missing</strong>
          <FreshnessBadge status="missing" label="Missing source" />
        </div>
        <p className="pta-muted">No verified source entry is attached to this item.</p>
      </div>
    );
  }

  return (
    <article className="pta-card">
      <div className="pta-card-header">
        <strong>{source.title}</strong>
        <div className="pta-badges">
          <FreshnessBadge status={freshness.status} label={freshness.label} />
          {source.dataKind === 'illustrative_edge_case' && (
            <span className="pta-badge pta-badge--neutral">Illustrative edge case</span>
          )}
        </div>
      </div>
      <ul className="pta-meta-list">
        <li>
          <strong>Authority:</strong> {source.authority}
        </li>
        <li>
          <strong>Jurisdiction:</strong> {source.jurisdiction}
        </li>
        <li>
          <strong>Last verified:</strong> {source.lastVerifiedDate || 'Not recorded'}
          {freshness.ageDays !== null ? ` (${freshness.ageDays} days)` : ''}
        </li>
        {source.expiresOn && (
          <li>
            <strong>Expiry / target date:</strong> {source.expiresOn}
          </li>
        )}
        <li>
          <strong>Covers:</strong> {source.covers}
        </li>
        <li>
          <strong>Fees:</strong> {source.feeStatus}
        </li>
        <li>
          <strong>Deadlines / SLA:</strong> {source.deadlineStatus}
        </li>
        <li>
          <strong>Status note:</strong> {freshness.reason}
        </li>
        {source.caveat && (
          <li>
            <strong>Caveat:</strong> {source.caveat}
          </li>
        )}
        {source.conflictNote && (
          <li>
            <strong>Overlap note:</strong> {source.conflictNote}
          </li>
        )}
      </ul>
      <div className="pta-btn-row">
        {freshness.safeUrl ? (
          <a
            className="pta-link"
            href={freshness.safeUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open official HTTPS portal (opens new tab)
          </a>
        ) : (
          <span className="pta-muted">
            No verified HTTPS portal link available — check official government notices directly.
          </span>
        )}
      </div>
    </article>
  );
}

/**
 * Tab 1: Audit & Authority Router Panel
 */
export function AuditAndRoutePanel({
  draft,
  onChangeDraft,
  onLoadExample,
  validation,
  route,
  referenceDate,
  onProceedToEvidence,
  onValidateNow,
  showValidation,
}) {
  const barriers = getBarriersForAssetType(draft.assetType);
  const errors = showValidation ? validation.errors : {};

  const handleAssetChange = (nextAssetType) => {
    const assetMeta = getAssetTypeById(nextAssetType);
    const nextBarriers = getBarriersForAssetType(nextAssetType);
    onChangeDraft({
      assetType: nextAssetType,
      barrierType: nextBarriers[0]?.id || '',
      operatorMode: assetMeta.defaultOperatorMode,
    });
  };

  return (
    <div className="pta-grid pta-grid--two">
      <div className="pta-stack">
        <div>
          <h2>Report an accessibility barrier &amp; find the right authority</h2>
          <p className="pta-muted">
            Capture what is blocked or inaccessible using a general station, stop, or landmark name.
            No personal IDs, tickets, phone numbers, or home addresses are needed.
          </p>
        </div>

        <div className="pta-btn-row" role="group" aria-label="Illustrative demo scenarios">
          {ILLUSTRATIVE_EXAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              className="pta-btn pta-btn--ghost"
              onClick={() => onLoadExample(sample)}
            >
              Load {sample.id === 'demo-lift-outage' ? 'lift outage sample' : 'bus stop curb sample'}
            </button>
          ))}
        </div>

        {showValidation && Object.keys(errors).length > 0 && (
          <div className="pta-banner pta-banner--urgent" role="alert" aria-live="assertive">
            <strong>Please fix {Object.keys(errors).length} required item(s):</strong>
            <ul>
              {Object.values(errors).map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {validation.warnings.length > 0 && (
          <div className="pta-banner pta-banner--warning" role="status" aria-live="polite">
            <strong>Privacy &amp; quality notices</strong>
            <ul>
              {validation.warnings.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="pta-form-grid pta-form-grid--two">
          <div className="pta-field">
            <label htmlFor="pta-jurisdiction">State / Union Territory</label>
            <select
              id="pta-jurisdiction"
              className="pta-select"
              value={draft.jurisdictionId}
              onChange={(e) => onChangeDraft({ jurisdictionId: e.target.value })}
            >
              {JURISDICTION_PROFILES.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pta-field">
            <label htmlFor="pta-asset-type">Transport asset / facility</label>
            <select
              id="pta-asset-type"
              className="pta-select"
              value={draft.assetType}
              aria-invalid={Boolean(errors.assetType)}
              aria-describedby={errors.assetType ? 'pta-asset-error' : 'pta-asset-hint'}
              onChange={(e) => handleAssetChange(e.target.value)}
            >
              {ASSET_TYPE_CATALOG.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.label}
                </option>
              ))}
            </select>
            <p id="pta-asset-hint" className="pta-field-hint">
              {route.asset.description}
            </p>
            {errors.assetType && (
              <p id="pta-asset-error" className="pta-field-error">
                {errors.assetType}
              </p>
            )}
          </div>
        </div>

        <div className="pta-field">
          <label htmlFor="pta-barrier-type">Barrier type</label>
          <select
            id="pta-barrier-type"
            className="pta-select"
            value={draft.barrierType}
            aria-invalid={Boolean(errors.barrierType)}
            aria-describedby={errors.barrierType ? 'pta-barrier-error' : 'pta-barrier-hint'}
            onChange={(e) => {
              const selected = getBarrierById(e.target.value);
              onChangeDraft({
                barrierType: e.target.value,
                severity: selected?.defaultSeverity || draft.severity,
              });
            }}
          >
            {barriers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          {route.barrier?.plainHint && (
            <p id="pta-barrier-hint" className="pta-field-hint">
              {route.barrier.plainHint}
            </p>
          )}
          {errors.barrierType && (
            <p id="pta-barrier-error" className="pta-field-error">
              {errors.barrierType}
            </p>
          )}
        </div>

        <div className="pta-form-grid pta-form-grid--two">
          <div className="pta-field">
            <label htmlFor="pta-operator-mode">Operator / transport mode</label>
            <select
              id="pta-operator-mode"
              className="pta-select"
              value={draft.operatorMode}
              onChange={(e) => onChangeDraft({ operatorMode: e.target.value })}
            >
              {OPERATOR_MODE_OPTIONS.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pta-field">
            <label htmlFor="pta-severity">Impact on access</label>
            <select
              id="pta-severity"
              className="pta-select"
              value={draft.severity}
              onChange={(e) => onChangeDraft({ severity: e.target.value })}
            >
              {SEVERITY_OPTIONS.map((sev) => (
                <option key={sev.id} value={sev.id}>
                  {sev.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pta-form-grid pta-form-grid--two">
          <div className="pta-field">
            <label htmlFor="pta-location">General location / station / stop *</label>
            <input
              id="pta-location"
              type="text"
              className="pta-input"
              maxLength={160}
              placeholder="e.g., Central Station — Gate 2 Concourse"
              value={draft.generalLocation}
              aria-invalid={Boolean(errors.generalLocation)}
              aria-describedby={errors.generalLocation ? 'pta-location-error' : 'pta-location-hint'}
              onChange={(e) => onChangeDraft({ generalLocation: e.target.value })}
            />
            <p id="pta-location-hint" className="pta-field-hint">
              General public landmark only. Exact GPS coordinates and home addresses are redacted.
            </p>
            {errors.generalLocation && (
              <p id="pta-location-error" className="pta-field-error">
                {errors.generalLocation}
              </p>
            )}
          </div>

          <div className="pta-field">
            <label htmlFor="pta-route-line">Route / line / platform / gate (optional)</label>
            <input
              id="pta-route-line"
              type="text"
              className="pta-input"
              maxLength={80}
              placeholder="e.g., Route 42, Platform 3, Lift B"
              value={draft.routeOrLine}
              onChange={(e) => onChangeDraft({ routeOrLine: e.target.value })}
            />
          </div>
        </div>

        <div className="pta-field">
          <label htmlFor="pta-observed-date">Date observed *</label>
          <input
            id="pta-observed-date"
            type="date"
            className="pta-input"
            value={draft.observedDate}
            aria-invalid={Boolean(errors.observedDate)}
            aria-describedby={errors.observedDate ? 'pta-date-error' : undefined}
            onChange={(e) => onChangeDraft({ observedDate: e.target.value })}
          />
          {errors.observedDate && (
            <p id="pta-date-error" className="pta-field-error">
              {errors.observedDate}
            </p>
          )}
        </div>

        <div className="pta-field">
          <label htmlFor="pta-description">Factual description of the barrier *</label>
          <textarea
            id="pta-description"
            className="pta-textarea"
            maxLength={800}
            placeholder="Describe what was broken, missing, or unreadable, and whether an accessible alternative was offered."
            value={draft.description}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'pta-desc-error' : 'pta-desc-hint'}
            onChange={(e) => onChangeDraft({ description: e.target.value })}
          />
          <p id="pta-desc-hint" className="pta-field-hint">
            Avoid personal names, PNR/ticket numbers, UDID/Aadhaar IDs, phone numbers, or license plates.
          </p>
          {errors.description && (
            <p id="pta-desc-error" className="pta-field-error">
              {errors.description}
            </p>
          )}
        </div>

        <fieldset className="pta-checkbox-list">
          <legend>
            <strong>Urgency &amp; scope checks</strong>
          </legend>
          <label className="pta-checkbox-row">
            <input
              type="checkbox"
              checked={draft.isSafetyHazard}
              onChange={(e) => onChangeDraft({ isSafetyHazard: e.target.checked })}
            />
            <span>Immediate physical safety hazard (open drain, electrical fault, lift entrapment, traffic exposure)</span>
          </label>
          <label className="pta-checkbox-row">
            <input
              type="checkbox"
              checked={draft.hasImmediateTravelNeed}
              onChange={(e) => onChangeDraft({ hasImmediateTravelNeed: e.target.checked })}
            />
            <span>I need immediate boarding or step-free travel assistance right now</span>
          </label>
          <label className="pta-checkbox-row">
            <input
              type="checkbox"
              checked={draft.isSystemicBarrier}
              onChange={(e) => onChangeDraft({ isSystemicBarrier: e.target.checked })}
            />
            <span>Recurring / systemic barrier affecting many passengers (highlights SCPD/CCPD options)</span>
          </label>
        </fieldset>

        <div className="pta-btn-row">
          <button type="button" className="pta-btn pta-btn--primary" onClick={onProceedToEvidence}>
            Check &amp; continue to Evidence
          </button>
          <button type="button" className="pta-btn" onClick={onValidateNow}>
            Validate fields now
          </button>
        </div>
      </div>

      {/* Right Column: Live Operator & Authority Routing */}
      <aside className="pta-stack" aria-label="Recommended operator and authority routing">
        <h3>Recommended routing ({route.jurisdiction.label})</h3>

        {route.alerts.map((alert) => (
          <div
            key={alert.title}
            className={`pta-banner pta-banner--${alert.level === 'urgent' ? 'urgent' : alert.level === 'warning' ? 'warning' : 'info'}`}
            role={alert.level === 'urgent' ? 'alert' : 'status'}
          >
            <strong>{alert.title}</strong>
            <p>{alert.message}</p>
          </div>
        ))}

        <div className="pta-card pta-card--highlight">
          <div className="pta-card-header">
            <strong>Primary operator / intake channel</strong>
            <FreshnessBadge status={route.primaryFreshness.status} label={route.primaryFreshness.label} />
          </div>
          <p>
            <strong>{route.primaryOperatorLabel}</strong>
          </p>
          <p className="pta-muted">{route.channelSummary}</p>
          <p className="pta-field-hint">{route.helplineNote}</p>
          <div className="pta-btn-row">
            {route.primaryFreshness.safeUrl ? (
              <a
                className="pta-link"
                href={route.primaryFreshness.safeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open verified official portal
              </a>
            ) : (
              <span className="pta-muted">
                No verified HTTPS portal link recorded — do not use unofficial mirror sites.
              </span>
            )}
          </div>
        </div>

        <div className="pta-banner pta-banner--disclaimer">
          <strong>Fees &amp; deadlines transparency</strong>
          <p>{route.unverifiedFeeAndSlaNote}</p>
        </div>

        <div className="pta-stack">
          <h3>Secondary &amp; escalation authorities</h3>
          {route.secondaryAuthorities.map((item) => (
            <div key={item.role} className="pta-card">
              <div className="pta-card-header">
                <strong>{item.role}</strong>
                <FreshnessBadge status={item.freshness.status} label={item.freshness.label} />
              </div>
              <p>
                <strong>{item.authority}</strong>
              </p>
              <p className="pta-muted">{item.note}</p>
              {item.freshness.safeUrl && (
                <a
                  className="pta-link"
                  href={item.freshness.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.source?.title || 'Official portal'}
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="pta-stack">
          <h3>Linked accessibility standards &amp; laws</h3>
          {route.standards.map(({ source }) => (
            <SourceLinkCard key={source.id} source={source} referenceDate={referenceDate} />
          ))}
        </div>
      </aside>
    </div>
  );
}

/**
 * Tab 2: Accessible Evidence Submission Panel (local metadata only — zero upload)
 */
export function EvidenceSubmissionPanel({
  evidenceItems,
  onAddEvidence,
  onRemoveEvidence,
  referenceDate,
  announce,
}) {
  const [modality, setModality] = useState('photo_with_alt_text');
  const [summary, setSummary] = useState('');
  const [altTextOrTranscript, setAltTextOrTranscript] = useState('');
  const [fileMeta, setFileMeta] = useState(null);
  const [fileError, setFileError] = useState('');
  const [facesAndPlatesRemoved, setFacesAndPlatesRemoved] = useState(false);
  const [noPersonalOrMedicalDataConfirmed, setNoPersonalOrMedicalDataConfirmed] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const selectedModality =
    EVIDENCE_MODALITY_OPTIONS.find((item) => item.id === modality) || EVIDENCE_MODALITY_OPTIONS[0];
  const readiness = useMemo(() => assessEvidenceReadiness(evidenceItems), [evidenceItems]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setFileMeta(null);
      setFileError('');
      return;
    }
    const meta = { name: file.name, type: file.type, size: file.size };
    const check = validateLocalEvidenceFileMeta(meta);
    if (!check.valid) {
      setFileMeta(null);
      setFileError(check.errors.join(' '));
      return;
    }
    if (looksLikeSensitiveFilename(file.name)) {
      setFileError(
        'Warning: file name suggests an ID, medical, or bank document. Do NOT attach personal or medical records.'
      );
      setFileMeta(meta);
      return;
    }
    setFileError('');
    setFileMeta(meta);
  };

  const handleAdd = (event) => {
    event.preventDefault();
    const errs = {};
    if (evidenceItems.length >= MAX_EVIDENCE_ITEMS) {
      errs.limit = `Maximum ${MAX_EVIDENCE_ITEMS} local evidence notes reached. Remove an old item first.`;
    }
    if (summary.trim().length < 8) {
      errs.summary = 'Enter a short factual summary (at least 8 characters).';
    }
    if (selectedModality.requiresAltOrTranscript && altTextOrTranscript.trim().length < 10) {
      errs.altText =
        modality === 'photo_with_alt_text'
          ? 'Provide an alt-text description (at least 10 characters) so screen-reader and text-portal reviewers understand the photo.'
          : 'Provide a transcript summary (at least 10 characters) for this audio note.';
    }
    if (!noPersonalOrMedicalDataConfirmed) {
      errs.privacy = 'Confirm this note does not contain personal IDs, medical documents, or staff personal data.';
    }
    if (modality === 'photo_with_alt_text' && !facesAndPlatesRemoved) {
      errs.faces = 'Confirm bystander faces and vehicle plates are excluded or blurred before sharing externally.';
    }
    if (fileError && fileMeta === null) {
      errs.file = fileError;
    }

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const item = sanitizeEvidenceItemForStorage({
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      modality,
      sourceMode: fileMeta ? 'local_file_reference' : 'metadata_only',
      summary,
      altTextOrTranscript,
      fileLabel: fileMeta ? fileMeta.name : '',
      fileType: fileMeta ? fileMeta.type : '',
      fileSizeBytes: fileMeta ? fileMeta.size : 0,
      facesAndPlatesRemoved,
      noPersonalOrMedicalDataConfirmed,
      capturedDate: referenceDate,
    });

    onAddEvidence(item);
    setSummary('');
    setAltTextOrTranscript('');
    setFileMeta(null);
    setFileError('');
    setFacesAndPlatesRemoved(false);
    setNoPersonalOrMedicalDataConfirmed(false);
    setFormErrors({});
    announce('Accessible evidence descriptor added to your local brief.');
  };

  return (
    <div className="pta-grid pta-grid--two">
      <form className="pta-stack" onSubmit={handleAdd} noValidate>
        <div>
          <h2>Accessible evidence preparation (local only)</h2>
          <p className="pta-muted">
            Prepare barrier evidence that works for screen-reader users, deaf/hard-of-hearing reviewers,
            and text-only portals. Files are <strong>never uploaded or read</strong> — only format/size
            checks run locally in your browser.
          </p>
        </div>

        {Object.keys(formErrors).length > 0 && (
          <div className="pta-banner pta-banner--urgent" role="alert" aria-live="assertive">
            <strong>Check these evidence items:</strong>
            <ul>
              {Object.values(formErrors).map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="pta-field">
          <label htmlFor="pta-ev-modality">Evidence format</label>
          <select
            id="pta-ev-modality"
            className="pta-select"
            value={modality}
            onChange={(e) => setModality(e.target.value)}
          >
            {EVIDENCE_MODALITY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="pta-field-hint">{selectedModality.guidance}</p>
        </div>

        <div className="pta-field">
          <label htmlFor="pta-ev-summary">Factual evidence summary *</label>
          <input
            id="pta-ev-summary"
            type="text"
            className="pta-input"
            maxLength={350}
            placeholder="e.g., Lift B at Platform 2 closed with no alternate-route sign"
            value={summary}
            aria-invalid={Boolean(formErrors.summary)}
            onChange={(e) => setSummary(e.target.value)}
          />
          {formErrors.summary && <p className="pta-field-error">{formErrors.summary}</p>}
        </div>

        <div className="pta-field">
          <label htmlFor="pta-ev-alt">
            {selectedModality.promptLabel}
            {selectedModality.requiresAltOrTranscript ? ' *' : ''}
          </label>
          <textarea
            id="pta-ev-alt"
            className="pta-textarea"
            maxLength={600}
            placeholder={
              modality === 'audio_note_with_transcript'
                ? 'Type a short written summary of what you recorded...'
                : 'Describe visually what the barrier looks like and why it blocks access...'
            }
            value={altTextOrTranscript}
            aria-invalid={Boolean(formErrors.altText)}
            onChange={(e) => setAltTextOrTranscript(e.target.value)}
          />
          {formErrors.altText && <p className="pta-field-error">{formErrors.altText}</p>}
        </div>

        <div className="pta-field">
          <label htmlFor="pta-ev-file">Optional local file check (metadata only — never uploaded)</label>
          <input
            id="pta-ev-file"
            type="file"
            className="pta-input"
            accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/mp4,audio/wav,audio/ogg,text/plain,application/pdf"
            onChange={handleFileChange}
          />
          <p className="pta-field-hint">
            Accepted for local check: JPG, PNG, WebP, MP3/MP4/WAV/OGG, TXT, or PDF up to 10 MB.
          </p>
          {fileMeta && !fileError && (
            <p className="pta-muted" role="status">
              Checked locally: {redactCivicNote(fileMeta.name, { max: 80, multiline: false })} ({fileMeta.type || 'unknown'}, {Math.max(1, Math.round(fileMeta.size / 1024))} KB) — not uploaded.
            </p>
          )}
          {fileError && (
            <p className="pta-field-error" role="alert">
              {fileError}
            </p>
          )}
        </div>

        <fieldset className="pta-checkbox-list">
          <legend>
            <strong>Privacy &amp; accessibility confirmations</strong>
          </legend>
          {modality === 'photo_with_alt_text' && (
            <label className="pta-checkbox-row">
              <input
                type="checkbox"
                checked={facesAndPlatesRemoved}
                onChange={(e) => setFacesAndPlatesRemoved(e.target.checked)}
              />
              <span>No bystander faces, staff faces, or vehicle number plates are visible (or I will blur them before submitting externally).</span>
            </label>
          )}
          <label className="pta-checkbox-row">
            <input
              type="checkbox"
              checked={noPersonalOrMedicalDataConfirmed}
              onChange={(e) => setNoPersonalOrMedicalDataConfirmed(e.target.checked)}
            />
            <span>No Aadhaar, PAN, UDID card, medical report, ticket/PNR, phone number, or bank detail is included.</span>
          </label>
        </fieldset>

        <div className="pta-btn-row">
          <button type="submit" className="pta-btn pta-btn--primary">
            Add evidence descriptor
          </button>
        </div>
      </form>

      <div className="pta-stack">
        <h3>Evidence checklist ({readiness.readyCount}/{readiness.count} ready)</h3>

        {readiness.accessibilityGaps.length > 0 && (
          <div className="pta-banner pta-banner--warning" role="status">
            <strong>Accessibility gaps detected</strong>
            <ul>
              {readiness.accessibilityGaps.map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          </div>
        )}

        {readiness.privacyWarnings.length > 0 && (
          <div className="pta-banner pta-banner--urgent" role="alert">
            <strong>Privacy warnings</strong>
            <ul>
              {readiness.privacyWarnings.map((warn) => (
                <li key={warn}>{warn}</li>
              ))}
            </ul>
          </div>
        )}

        {evidenceItems.length === 0 ? (
          <EmptyState
            title="No evidence descriptors added yet"
            message="Evidence is optional. You can add plain-text notes, photo descriptions with alt text, audio transcripts, or offline paper/IVRS logs."
            compact
          />
        ) : (
          <div className="pta-stack">
            {evidenceItems.map((item) => {
              const modLabel =
                EVIDENCE_MODALITY_OPTIONS.find((m) => m.id === item.modality)?.label || item.modality;
              return (
                <article key={item.id} className="pta-card">
                  <div className="pta-card-header">
                    <strong>{modLabel}</strong>
                    <span className="pta-badge pta-badge--info">
                      {item.sourceMode === 'local_file_reference' ? 'Local check only' : 'Metadata note'}
                    </span>
                  </div>
                  <p>{item.summary}</p>
                  {item.altTextOrTranscript && (
                    <p className="pta-muted">
                      <strong>Alt-text / transcript:</strong> {item.altTextOrTranscript}
                    </p>
                  )}
                  {item.fileLabel && (
                    <p className="pta-field-hint">Local file label: {item.fileLabel}</p>
                  )}
                  <div className="pta-btn-row">
                    <button
                      type="button"
                      className="pta-btn pta-btn--danger"
                      onClick={() => {
                        onRemoveEvidence(item.id);
                        announce('Evidence descriptor removed.');
                      }}
                    >
                      Remove item
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Tab 3: Privacy-Safe Complaint Brief & Save Panel
 */
export function ComplaintBriefPanel({
  draft,
  validation,
  route,
  evidenceItems,
  referenceDate,
  lang,
  onSaveFollowUp,
  announce,
}) {
  const [copyStatus, setCopyStatus] = useState('');
  const [downloadStatus, setDownloadStatus] = useState('');
  const [shortLabel, setShortLabel] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  const briefText = useMemo(
    () => buildComplaintDraft({ draft, route, evidenceItems, referenceDate, lang }),
    [draft, route, evidenceItems, referenceDate, lang]
  );

  const handleCopy = async () => {
    try {
      if (!navigator?.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(briefText);
      setCopyStatus('Copied complaint draft to clipboard.');
      announce('Copied complaint draft to clipboard.');
    } catch {
      setCopyStatus(
        'Automatic copy is blocked in this browser. Select the text box below and copy manually.'
      );
      announce('Automatic copy failed. Select the draft text box to copy manually.');
    }
  };

  const handleDownload = () => {
    const ok = triggerTextDownload(
      `transport-accessibility-draft-${referenceDate}.txt`,
      briefText,
      'text/plain;charset=utf-8'
    );
    setDownloadStatus(
      ok
        ? 'Downloaded plain-text draft locally.'
        : 'Download could not start in this environment. Copy the text directly instead.'
    );
  };

  const handleSave = () => {
    if (!validation.valid) {
      setSaveMessage('Complete the required fields in Tab 1 (Audit & Route) before saving to your follow-up log.');
      return;
    }
    const label =
      redactCivicNote(shortLabel || `${route.asset.shortLabel}: ${draft.generalLocation}`, {
        max: 120,
        multiline: false,
      }) || 'Transport barrier draft';

    onSaveFollowUp({
      id: `pta-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      shortLabel: label,
      generalLocation: draft.generalLocation,
      jurisdictionId: draft.jurisdictionId,
      assetType: draft.assetType,
      barrierType: draft.barrierType,
      operatorMode: draft.operatorMode,
      severity: draft.severity,
      stage: 'draft_prepared',
      observedDate: draft.observedDate,
      nextReviewDate: '',
      notes: draft.description,
      hasWrittenRef: false,
      isSystemicBarrier: draft.isSystemicBarrier,
      evidenceItems,
      updatedAt: referenceDate,
    });
    setShortLabel('');
    setSaveMessage('Saved to your private local Follow-Up Log (Tab 4). Nothing was sent to any government agency.');
    announce('Draft saved to local Follow-Up Log.');
  };

  return (
    <div className="pta-stack">
      <div>
        <h2>Privacy-safe complaint brief</h2>
        <p className="pta-muted">
          Review, copy, or download this plain-language draft and submit it yourself via the official
          HTTPS portal or offline station/depot desk. Civic Help Setu never submits forms for you.
        </p>
      </div>

      {!validation.valid && (
        <div className="pta-banner pta-banner--warning" role="status">
          <strong>Draft incomplete:</strong> Finish the required fields in Tab 1 ({Object.values(validation.errors).join(' ')}) before saving.
        </div>
      )}

      <pre className="pta-pre" tabIndex={0} aria-label="Generated complaint brief text">
        {briefText}
      </pre>

      <div className="pta-btn-row pta-no-print">
        <button type="button" className="pta-btn pta-btn--primary" onClick={handleCopy}>
          Copy brief text
        </button>
        <button type="button" className="pta-btn" onClick={handleDownload}>
          Download .txt draft
        </button>
        <button type="button" className="pta-btn" onClick={() => window.print()}>
          Print brief
        </button>
      </div>

      {copyStatus && (
        <p className="pta-banner pta-banner--info" role="status" aria-live="polite">
          {copyStatus}
        </p>
      )}
      {downloadStatus && (
        <p className="pta-banner pta-banner--info" role="status" aria-live="polite">
          {downloadStatus}
        </p>
      )}

      <div className="pta-card pta-no-print">
        <h3>Save to local Follow-Up Log</h3>
        <div className="pta-form-grid pta-form-grid--two">
          <div className="pta-field">
            <label htmlFor="pta-save-label">Short non-personal label (optional)</label>
            <input
              id="pta-save-label"
              type="text"
              className="pta-input"
              maxLength={120}
              placeholder="e.g., Gate 2 lift outage"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
            />
          </div>
          <div className="pta-btn-row">
            <button type="button" className="pta-btn pta-btn--primary" onClick={handleSave}>
              Save draft to Follow-Up Log
            </button>
          </div>
        </div>
        {saveMessage && (
          <p className="pta-muted" role="status" aria-live="polite">
            {saveMessage}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Tab 4: Local Follow-Up Log Panel
 */
export function FollowUpLogPanel({
  entries,
  onUpdateStage,
  onDeleteEntry,
  onToggleWrittenRef,
  onOpenEscalationForEntry,
  referenceDate,
  announce,
}) {
  const [stageFilter, setStageFilter] = useState('all');
  const [assetFilter, setAssetFilter] = useState('all');
  const [exportNote, setExportNote] = useState('');

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (stageFilter !== 'all' && entry.stage !== stageFilter) return false;
      if (assetFilter !== 'all' && entry.assetType !== assetFilter) return false;
      return true;
    });
  }, [entries, stageFilter, assetFilter]);

  const handleJsonExport = () => {
    const ok = triggerTextDownload(
      `transport-accessibility-log-${referenceDate}.json`,
      exportAuditLogJson(entries, referenceDate),
      'application/json;charset=utf-8'
    );
    setExportNote(ok ? 'Exported sanitized JSON locally.' : 'Export blocked by browser settings.');
  };

  const handleCsvExport = () => {
    const ok = triggerTextDownload(
      `transport-accessibility-log-${referenceDate}.csv`,
      exportAuditLogCsv(entries),
      'text/csv;charset=utf-8'
    );
    setExportNote(ok ? 'Exported formula-safe CSV locally.' : 'Export blocked by browser settings.');
  };

  return (
    <div className="pta-stack">
      <div>
        <h2>Local follow-up log (private browser storage)</h2>
        <p className="pta-muted">
          Track barriers you prepared or submitted externally. Records carry{' '}
          <code>dataKind: local_draft_unverified</code> and never sync to government servers.
        </p>
      </div>

      <div className="pta-form-grid pta-form-grid--two">
        <div className="pta-field">
          <label htmlFor="pta-filter-stage">Filter by stage</label>
          <select
            id="pta-filter-stage"
            className="pta-select"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
          >
            <option value="all">All stages</option>
            {FOLLOW_UP_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {FOLLOW_UP_STAGE_META[stage].label}
              </option>
            ))}
          </select>
        </div>
        <div className="pta-field">
          <label htmlFor="pta-filter-asset">Filter by asset type</label>
          <select
            id="pta-filter-asset"
            className="pta-select"
            value={assetFilter}
            onChange={(e) => setAssetFilter(e.target.value)}
          >
            <option value="all">All transport assets</option>
            {ASSET_TYPE_CATALOG.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="pta-btn-row pta-no-print">
          <button type="button" className="pta-btn" onClick={handleJsonExport}>
            Export sanitized JSON
          </button>
          <button type="button" className="pta-btn" onClick={handleCsvExport}>
            Export formula-safe CSV
          </button>
        </div>
      )}

      {exportNote && (
        <p className="pta-muted" role="status" aria-live="polite">
          {exportNote}
        </p>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={entries.length === 0 ? 'No saved follow-up entries yet' : 'No entries match your filters'}
          message={
            entries.length === 0
              ? 'Save a draft from Tab 3 (Complaint Brief) to track its status locally in this browser.'
              : 'Change the stage or asset filter to see saved entries.'
          }
          compact
        />
      ) : (
        <div className="pta-stack">
          {filtered.map((entry) => {
            const stageMeta =
              FOLLOW_UP_STAGE_META[entry.stage] || FOLLOW_UP_STAGE_META.draft_prepared;
            return (
              <article key={entry.id} className="pta-card">
                <div className="pta-card-header">
                  <strong>{entry.shortLabel}</strong>
                  <span className={`pta-badge pta-badge--${stageMeta.tone}`}>
                    {stageMeta.label}
                  </span>
                </div>
                <ul className="pta-meta-list">
                  <li>
                    <strong>Location:</strong> {entry.generalLocation}
                  </li>
                  <li>
                    <strong>Asset:</strong> {getAssetTypeById(entry.assetType).label} |{' '}
                    <strong>Observed:</strong> {entry.observedDate}
                  </li>
                  <li>
                    <strong>Evidence items:</strong> {entry.evidenceItems?.length || 0} |{' '}
                    <strong>Data label:</strong> local draft (unverified)
                  </li>
                </ul>
                <div className="pta-form-grid pta-form-grid--two" style={{ marginTop: '0.75rem' }}>
                  <div className="pta-field">
                    <label htmlFor={`pta-stage-${entry.id}`}>Update status</label>
                    <select
                      id={`pta-stage-${entry.id}`}
                      className="pta-select"
                      value={entry.stage}
                      onChange={(e) => {
                        onUpdateStage(entry.id, e.target.value);
                        announce(`Updated stage for ${entry.shortLabel}.`);
                      }}
                    >
                      {FOLLOW_UP_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {FOLLOW_UP_STAGE_META[stage].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="pta-checkbox-row" style={{ alignSelf: 'end' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(entry.hasWrittenRef)}
                      onChange={(e) => onToggleWrittenRef(entry.id, e.target.checked)}
                    />
                    <span>I hold a written complaint/docket ref offline</span>
                  </label>
                </div>
                <div className="pta-btn-row">
                  <button
                    type="button"
                    className="pta-btn"
                    onClick={() => onOpenEscalationForEntry(entry)}
                  >
                    View escalation path
                  </button>
                  <button
                    type="button"
                    className="pta-btn pta-btn--danger"
                    onClick={() => {
                      onDeleteEntry(entry.id);
                      announce(`Removed ${entry.shortLabel} from local log.`);
                    }}
                  >
                    Delete entry
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Tab 5: Escalation Guidance Ladder Panel
 */
export function EscalationPanel({
  jurisdictionId,
  operatorMode,
  isSystemicBarrier,
  referenceDate,
}) {
  const [currentStage, setCurrentStage] = useState('submitted_externally');
  const [daysWaiting, setDaysWaiting] = useState(0);
  const [hasWrittenRef, setHasWrittenRef] = useState(false);
  const [systemic, setSystemic] = useState(Boolean(isSystemicBarrier));

  const guidance = useMemo(
    () =>
      buildEscalationGuidance({
        jurisdictionId,
        operatorMode,
        currentStage,
        daysWaiting,
        hasWrittenRef,
        isSystemicBarrier: systemic,
        referenceDate,
      }),
    [jurisdictionId, operatorMode, currentStage, daysWaiting, hasWrittenRef, systemic, referenceDate]
  );

  return (
    <div className="pta-stack">
      <div>
        <h2>Escalation ladder ({guidance.jurisdiction.label})</h2>
        <p className="pta-muted">
          Ordered escalation guidance for{' '}
          <strong>{guidance.isRailway ? 'Indian Railways / Kolkata Metro' : 'City Bus / Metro / State Transport'}</strong>.
          No statutory deadlines, filing fees, or outcomes are guaranteed or invented here.
        </p>
      </div>

      <div className="pta-form-grid pta-form-grid--two">
        <div className="pta-field">
          <label htmlFor="pta-esc-stage">Current complaint stage</label>
          <select
            id="pta-esc-stage"
            className="pta-select"
            value={currentStage}
            onChange={(e) => setCurrentStage(e.target.value)}
          >
            {FOLLOW_UP_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {FOLLOW_UP_STAGE_META[stage].label}
              </option>
            ))}
          </select>
        </div>

        <div className="pta-field">
          <label htmlFor="pta-esc-days">Days elapsed since last report (offline note)</label>
          <input
            id="pta-esc-days"
            type="number"
            min={0}
            max={999}
            className="pta-input"
            value={daysWaiting}
            onChange={(e) => setDaysWaiting(Math.max(0, Number(e.target.value) || 0))}
          />
        </div>
      </div>

      <div className="pta-checkbox-list">
        <label className="pta-checkbox-row">
          <input
            type="checkbox"
            checked={hasWrittenRef}
            onChange={(e) => setHasWrittenRef(e.target.checked)}
          />
          <span>I have a written acknowledgement slip or portal reference number stored offline</span>
        </label>
        <label className="pta-checkbox-row">
          <input
            type="checkbox"
            checked={systemic}
            onChange={(e) => setSystemic(e.target.checked)}
          />
          <span>This is a systemic or recurring barrier affecting multiple passengers</span>
        </label>
      </div>

      {guidance.guidanceNotes.map((note) => (
        <div key={note} className="pta-banner pta-banner--warning" role="status">
          <p>{note}</p>
        </div>
      ))}

      <div className="pta-stack">
        {guidance.steps.map((step) => (
          <article
            key={step.stepNumber}
            className={`pta-card ${step.isRecommendedNow ? 'pta-card--highlight' : ''}`}
          >
            <div className="pta-card-header">
              <strong>
                Step {step.stepNumber}: {step.tier}
              </strong>
              <div className="pta-badges">
                {step.isRecommendedNow && (
                  <span className="pta-badge pta-badge--info">Relevant now</span>
                )}
                <FreshnessBadge status={step.freshness.status} label={step.freshness.label} />
              </div>
            </div>
            <p>
              <strong>{step.authority}</strong>
            </p>
            <p>{step.action}</p>
            <ul className="pta-meta-list">
              <li>
                <strong>Fee note:</strong> {step.feeNote}
              </li>
              <li>
                <strong>Timeline note:</strong> {step.deadlineNote}
              </li>
              <li>
                <strong>Source verified:</strong> {step.source?.lastVerifiedDate || 'Not recorded'}
              </li>
            </ul>
            {step.freshness.safeUrl ? (
              <div className="pta-btn-row">
                <a
                  className="pta-link"
                  href={step.freshness.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open official source ({step.source?.title})
                </a>
              </div>
            ) : (
              <p className="pta-muted">Direct HTTPS link unavailable — verify on official portal.</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

/**
 * Tab 6: Official Sources & Freshness Registry Panel
 */
export function SourcesDirectoryPanel({ referenceDate }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');

  const summary = useMemo(
    () => summarizeSourcesFreshness(OFFICIAL_SOURCES, referenceDate),
    [referenceDate]
  );

  const filteredSources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OFFICIAL_SOURCES.filter((src) => {
      const freshness = getSourceFreshness(src, referenceDate);
      if (statusFilter !== 'all' && freshness.status !== statusFilter) return false;
      if (!q) return true;
      return (
        src.title.toLowerCase().includes(q) ||
        src.authority.toLowerCase().includes(q) ||
        src.jurisdiction.toLowerCase().includes(q) ||
        src.covers.toLowerCase().includes(q)
      );
    });
  }, [statusFilter, query, referenceDate]);

  return (
    <div className="pta-stack">
      <div>
        <h2>Official sources &amp; freshness audit (as of {referenceDate})</h2>
        <p className="pta-muted">
          Every statutory rule, operator portal, and edge-case caveat is tracked with jurisdiction,
          last-verified date, and a transparent status. Entries older than 180 days are flagged{' '}
          <strong>Stale</strong> automatically.
        </p>
      </div>

      <div className="pta-stats" aria-label="Source freshness counts">
        <div className="pta-stat">
          <strong>{summary.total}</strong>
          <span>Total records</span>
        </div>
        <div className="pta-stat">
          <strong>{summary.verified}</strong>
          <span>Verified</span>
        </div>
        <div className="pta-stat">
          <strong>{summary.stale}</strong>
          <span>Stale (&gt;180d)</span>
        </div>
        <div className="pta-stat">
          <strong>{summary.expired}</strong>
          <span>Expired</span>
        </div>
        <div className="pta-stat">
          <strong>{summary.conflicting}</strong>
          <span>Conflicting</span>
        </div>
        <div className="pta-stat">
          <strong>{summary.unavailable + summary.missing}</strong>
          <span>Unavailable / missing</span>
        </div>
      </div>

      <div className="pta-form-grid pta-form-grid--two">
        <div className="pta-field">
          <label htmlFor="pta-src-filter">Filter by freshness status</label>
          <select
            id="pta-src-filter"
            className="pta-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="stale">Stale (&gt;180 days)</option>
            <option value="expired">Expired</option>
            <option value="conflicting">Conflicting</option>
            <option value="unavailable">Unavailable</option>
            <option value="missing">Missing</option>
          </select>
        </div>

        <div className="pta-field">
          <label htmlFor="pta-src-search">Search authority, state, or standard</label>
          <input
            id="pta-src-search"
            type="search"
            className="pta-input"
            placeholder="e.g., RailMadad, DMRC, RPwD, Kerala"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredSources.length === 0 ? (
        <EmptyState
          title="No sources match your filter"
          message="Try clearing the search box or switching the freshness status filter to All statuses."
          actionLabel="Reset filters"
          onAction={() => {
            setStatusFilter('all');
            setQuery('');
          }}
          compact
        />
      ) : (
        <div className="pta-grid pta-grid--cards">
          {filteredSources.map((src) => (
            <SourceLinkCard key={src.id} source={src} referenceDate={referenceDate} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Tab 7: Report Gap / Data-Update Process Panel
 */
export function GapReportPanel({ referenceDate, announce }) {
  const [issueType, setIssueType] = useState('broken_official_link');
  const [jurisdictionId, setJurisdictionId] = useState('delhi');
  const [officialUrl, setOfficialUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [errors, setErrors] = useState({});
  const [markdown, setMarkdown] = useState('');
  const [copyMsg, setCopyMsg] = useState('');

  const handleGenerate = (event) => {
    event.preventDefault();
    const res = buildGapReportDraft(
      { issueType, jurisdictionId, officialUrl, summary },
      referenceDate
    );
    if (!res.valid) {
      setErrors(res.errors);
      setMarkdown('');
      return;
    }
    setErrors({});
    setMarkdown(res.markdown);
    announce('Sanitized gap report generated locally.');
  };

  const handleCopy = async () => {
    try {
      if (!navigator?.clipboard?.writeText) throw new Error('unavailable');
      await navigator.clipboard.writeText(markdown);
      setCopyMsg('Copied sanitized issue template.');
    } catch {
      setCopyMsg('Select the report box below and copy manually.');
    }
  };

  return (
    <div className="pta-stack">
      <div>
        <h2>Report a broken link, stale rule, or ownership gap</h2>
        <p className="pta-muted">
          Rule version <code>{WORKFLOW_META.ruleVersion}</code> is reviewed every{' '}
          {WORKFLOW_META.reviewCadenceDays} days. This form produces a sanitized maintainer issue
          draft locally without personal data or automatic submission.
        </p>
      </div>

      <form className="pta-stack" onSubmit={handleGenerate} noValidate>
        <div className="pta-form-grid pta-form-grid--two">
          <div className="pta-field">
            <label htmlFor="pta-gap-type">Issue type</label>
            <select
              id="pta-gap-type"
              className="pta-select"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
            >
              {CORRECTION_ISSUE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="pta-field">
            <label htmlFor="pta-gap-jurisdiction">Affected jurisdiction</label>
            <select
              id="pta-gap-jurisdiction"
              className="pta-select"
              value={jurisdictionId}
              onChange={(e) => setJurisdictionId(e.target.value)}
            >
              {JURISDICTION_PROFILES.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pta-field">
          <label htmlFor="pta-gap-url">Suggested official HTTPS link (optional)</label>
          <input
            id="pta-gap-url"
            type="url"
            className="pta-input"
            placeholder="https://example.gov.in/"
            value={officialUrl}
            aria-invalid={Boolean(errors.officialUrl)}
            onChange={(e) => setOfficialUrl(e.target.value)}
          />
          {errors.officialUrl && <p className="pta-field-error">{errors.officialUrl}</p>}
        </div>

        <div className="pta-field">
          <label htmlFor="pta-gap-summary">Describe the gap (no personal data) *</label>
          <textarea
            id="pta-gap-summary"
            className="pta-textarea"
            maxLength={800}
            value={summary}
            aria-invalid={Boolean(errors.summary)}
            onChange={(e) => setSummary(e.target.value)}
          />
          {errors.summary && <p className="pta-field-error">{errors.summary}</p>}
        </div>

        <div className="pta-btn-row">
          <button type="submit" className="pta-btn pta-btn--primary">
            Generate sanitized update report
          </button>
        </div>
      </form>

      {markdown && (
        <div className="pta-stack">
          <pre className="pta-pre" tabIndex={0} aria-label="Sanitized data update report markdown">
            {markdown}
          </pre>
          <div className="pta-btn-row">
            <button type="button" className="pta-btn" onClick={handleCopy}>
              Copy report markdown
            </button>
          </div>
          {copyMsg && (
            <p className="pta-muted" role="status">
              {copyMsg}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Tab 8: Plain-Language Glossary Panel
 */
export function GlossaryPanel({ referenceDate }) {
  return (
    <div className="pta-stack">
      <div>
        <h2>Plain-language accessibility glossary</h2>
        <p className="pta-muted">
          Key statutes, technical standards, and grievance terms explained without jargon.
        </p>
      </div>
      <div className="pta-grid pta-grid--cards">
        {GLOSSARY_ITEMS.map((item) => {
          const src = getSourceById(item.sourceId);
          const freshness = getSourceFreshness(src, referenceDate);
          return (
            <article key={item.term} className="pta-card">
              <div className="pta-card-header">
                <strong>{item.term}</strong>
                <FreshnessBadge status={freshness.status} label={freshness.label} />
              </div>
              <p>{item.plain}</p>
              {freshness.safeUrl && (
                <a
                  className="pta-link"
                  href={freshness.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Official reference ({src?.authority})
                </a>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
