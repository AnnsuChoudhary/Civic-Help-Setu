/**
 * @file GuidePanels.jsx
 * @description Accessible, modular UI panels for the Groundwater Extraction
 * Permission and Borewell Compliance Guide (#7282). Zero raw HTML injection;
 * every external link is validated through `safeOfficialUrl`.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  COMPANION_GUIDES,
  COMPLAINT_ISSUES,
  ESCALATION_LADDER,
  getSourceById,
  GUIDE_META,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  buildRedactedComplaintDraft,
  createLocalEntry,
  evaluateRenewalWindow,
  evaluateSourceFreshness,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  exportEntriesAsTxt,
  filterOfficialSources,
  formatGapReportMarkdown,
  getEvidenceChecklistForIssue,
  summarizeSourceHealth,
} from './engine.js';
import { safeOfficialUrl } from './privacy.js';
import {
  FOLLOW_UP_STAGES,
  SOURCE_STATUSES,
  validateGapReportInput,
  validateLocalEntryInput,
} from './schema.js';
import { GLOSSARY_TERMS } from './translations.js';

const STATUS_BADGE_ICONS = Object.freeze({
  verified: '✓',
  aging: '◷',
  stale: '⚠',
  expired: '⊘',
  conflicting: '⇄',
  missing: '?',
  unavailable: '×',
});

const STAGE_LABELS = Object.freeze({
  draft_prepared: 'Draft prepared (local only)',
  submitted_officially_by_user: 'Submitted on official portal (self-reported)',
  acknowledgement_noted: 'Acknowledgement noted locally',
  inspection_or_reply_pending: 'Inspection / authority reply pending',
  escalated_higher_authority: 'Escalated to higher authority / CPGRAMS / RTI',
  closed_by_authority: 'Closed by authority (self-reported)',
});

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function FreshnessBadge({ status, copy }) {
  const icon = STATUS_BADGE_ICONS[status] || '?';
  const label = (copy.statusLabels && copy.statusLabels[status]) || status;
  return (
    <span className={`gwg-badge gwg-badge--${status}`}>
      <span aria-hidden="true">{icon}</span>
      <span>{label}</span>
    </span>
  );
}

export function SourceLinkCard({ source, freshness, copy }) {
  if (!source) return null;
  const computed = freshness || evaluateSourceFreshness(source);
  const verifiedUrl = safeOfficialUrl(computed.safeUrl || source.url || '');

  return (
    <article className="gwg-source-card">
      <div className="gwg-source-card__top">
        <div>
          <h4 className="gwg-source-card__title">{source.title}</h4>
          <p className="gwg-source-card__meta">
            <strong>Authority:</strong> {source.authority} · <strong>Jurisdiction:</strong>{' '}
            {source.jurisdiction}
          </p>
        </div>
        <FreshnessBadge status={computed.status} copy={copy} />
      </div>

      <p className="gwg-source-card__summary">{source.summary}</p>

      <dl className="gwg-source-dates">
        <div>
          <dt>Published</dt>
          <dd>{source.publishedDate || 'Not listed'}</dd>
        </div>
        <div>
          <dt>Valid until</dt>
          <dd>{source.validTo || 'No fixed end date listed'}</dd>
        </div>
        <div>
          <dt>Last verified</dt>
          <dd>{source.lastVerifiedDate || 'Unverified / missing'}</dd>
        </div>
        <div>
          <dt>Freshness check</dt>
          <dd>{computed.reason}</dd>
        </div>
      </dl>

      {source.conflictNote && (
        <p className="gwg-inline-alert gwg-inline-alert--warning" role="note">
          <strong>Conflict / Amendment note:</strong> {source.conflictNote}
        </p>
      )}
      {source.caveats && (
        <p className="gwg-muted-note">
          <strong>Caveat:</strong> {source.caveats}
        </p>
      )}

      {verifiedUrl ? (
        <p className="gwg-source-card__link-row">
          <a
            href={verifiedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="gwg-ext-link"
          >
            Open official source ({verifiedUrl}) <span aria-hidden="true">↗</span>
          </a>
        </p>
      ) : (
        <p className="gwg-muted-note">
          <em>No verified HTTPS portal link is preloaded for this record.</em>
        </p>
      )}
    </article>
  );
}

export function AuthorityRoutePanel({ guidance, copy }) {
  const { profile } = guidance;

  return (
    <div className="gwg-stack">
      <section className="gwg-card" aria-labelledby="gwg-outcome-heading">
        <div className="gwg-card__header">
          <h2 id="gwg-outcome-heading">{guidance.headline}</h2>
          <span className={`gwg-outcome-pill gwg-outcome-pill--${guidance.outcomeId}`}>
            {profile.frameworkType === 'dual_overlap'
              ? 'Dual / Overlapping Jurisdiction'
              : profile.frameworkType === 'state_authority'
                ? 'State Authority Framework'
                : profile.frameworkType === 'central_cgwa'
                  ? 'Central CGWA Framework'
                  : 'Unverified Jurisdiction'}
          </span>
        </div>

        <p>{guidance.plainExplanation}</p>

        {guidance.conflictWarning && (
          <div className="gwg-banner gwg-banner--warning" role="alert">
            <strong>Conflict / review warning:</strong> {guidance.conflictWarning}
          </div>
        )}

        <div className="gwg-grid-2">
          <div className="gwg-subpanel">
            <h3>Likely competent authority</h3>
            <p>
              <strong>Primary:</strong> {profile.primaryAuthority}
            </p>
            <p>
              <strong>Secondary / local overlap:</strong> {profile.secondaryAuthority}
            </p>
            <p>
              <strong>Governing statute / framework:</strong> {profile.governingLaw}
            </p>
          </div>
          <div className="gwg-subpanel">
            <h3>Fees &amp; renewal snapshot</h3>
            <p>{profile.verifiedFeesNote}</p>
            <p className="gwg-muted-note">
              <strong>Borewell status note:</strong> {guidance.renewalNote}
            </p>
          </div>
        </div>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-exemptions-heading">
        <h3 id="gwg-exemptions-heading">Cautious exemption notes (what can void an exemption)</h3>
        <ul className="gwg-list">
          {guidance.exemptionCaveats.map((caveat, idx) => (
            <li key={idx}>{caveat}</li>
          ))}
        </ul>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-assumptions-heading">
        <h3 id="gwg-assumptions-heading">
          Jurisdiction assumptions (Reference date: {guidance.referenceDate})
        </h3>
        <ul className="gwg-list">
          {guidance.assumptions.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
        {guidance.nonVerifiedSourceFlags.length > 0 && (
          <div className="gwg-banner gwg-banner--warning" role="status">
            <strong>Sources requiring extra care:</strong>
            <ul className="gwg-list">
              {guidance.nonVerifiedSourceFlags.map((flag, idx) => (
                <li key={idx}>{flag}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="gwg-stack" aria-labelledby="gwg-linked-sources-heading">
        <h3 id="gwg-linked-sources-heading">Linked official sources for this jurisdiction</h3>
        {guidance.sources.map((src) => (
          <SourceLinkCard key={src.id} source={src} freshness={src.freshness} copy={copy} />
        ))}
      </section>
    </div>
  );
}

export function ObligationsRenewalPanel({
  guidance,
  checkedObligationIds,
  onToggleObligation,
  copy,
}) {
  const [expiryDate, setExpiryDate] = useState('');
  const renewalCheck = useMemo(
    () =>
      evaluateRenewalWindow({
        expiryDate,
        referenceDate: guidance.referenceDate,
        frameworkType: guidance.profile.frameworkType,
      }),
    [expiryDate, guidance.referenceDate, guidance.profile.frameworkType],
  );

  const completedCount = guidance.relevantObligations.filter((o) =>
    checkedObligationIds.includes(o.id),
  ).length;

  return (
    <div className="gwg-stack">
      <section className="gwg-card" aria-labelledby="gwg-renewal-heading">
        <h2 id="gwg-renewal-heading">Renewal Window Checker</h2>
        <p className="gwg-muted-note">
          Check how close an existing NOC expiry date is relative to{' '}
          <strong>{guidance.referenceDate}</strong>. The 90-day deemed-extension clause applies{' '}
          <strong>only</strong> where CGWA Clause 11.0(i) governs and timely compliant filing occurs.
        </p>
        <div className="gwg-field-row">
          <label htmlFor="gwg-expiry-date">Existing NOC expiry date (YYYY-MM-DD)</label>
          <input
            id="gwg-expiry-date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="gwg-input"
          />
        </div>
        <div
          className={`gwg-banner ${
            renewalCheck.status === 'expired' || renewalCheck.status === 'invalid'
              ? 'gwg-banner--error'
              : renewalCheck.status === 'urgent_window' ||
                  renewalCheck.status === 'urgent_verify_state'
                ? 'gwg-banner--warning'
                : renewalCheck.status === 'on_track'
                  ? 'gwg-banner--success'
                  : ''
          }`}
          role={renewalCheck.status === 'invalid' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {renewalCheck.message}
        </div>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-checklist-heading">
        <div className="gwg-card__header">
          <h3 id="gwg-checklist-heading">
            Compliance &amp; reporting checklist ({completedCount}/
            {guidance.relevantObligations.length} checked locally)
          </h3>
        </div>
        <ul className="gwg-checklist">
          {guidance.relevantObligations.map((ob) => {
            const checked = checkedObligationIds.includes(ob.id);
            const safeUrl = ob.freshness?.safeUrl || '';
            return (
              <li key={ob.id} className="gwg-checklist__item">
                <label className="gwg-checkbox-label">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleObligation(ob.id)}
                  />
                  <span>
                    <strong>{ob.title}</strong>
                    <span className="gwg-block-muted">{ob.detail}</span>
                  </span>
                </label>
                <div className="gwg-checklist__meta">
                  <FreshnessBadge status={ob.freshness.status} copy={copy} />
                  {safeUrl && (
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                      Source ({ob.source?.lastVerifiedDate || 'check'}) ↗
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-fees-heading">
        <h3 id="gwg-fees-heading">Source-linked rules, fees &amp; deadlines</h3>
        <div className="gwg-table-wrap">
          <table className="gwg-table">
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Jurisdiction scope</th>
                <th scope="col">Rule / fee / deadline</th>
                <th scope="col">Status &amp; source</th>
              </tr>
            </thead>
            <tbody>
              {guidance.applicableRules.map((rule) => {
                const safeUrl = rule.freshness?.safeUrl || '';
                return (
                  <tr key={rule.id}>
                    <td>
                      <strong>{rule.category}</strong>
                    </td>
                    <td>{rule.jurisdictionScope}</td>
                    <td>
                      <div>{rule.value}</div>
                      <small className="gwg-muted-note">{rule.detail}</small>
                    </td>
                    <td>
                      <FreshnessBadge status={rule.freshness.status} copy={copy} />
                      {rule.source && (
                        <div className="gwg-small-meta">
                          {safeUrl ? (
                            <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                              {rule.source.title} ↗
                            </a>
                          ) : (
                            <span>{rule.source.title}</span>
                          )}
                          <div>Verified: {rule.source.lastVerifiedDate || 'Unverified'}</div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function IllegalExtractionPanel({
  guidance,
  checkedEvidenceIds,
  onToggleEvidence,
  referenceDate,
  onSaveEntry,
}) {
  const [issueType, setIssueType] = useState('unpermitted_drilling');
  const [maskedRef, setMaskedRef] = useState('');
  const [publicLabel, setPublicLabel] = useState('');
  const [observedDate, setObservedDate] = useState(referenceDate);
  const [approxCoords, setApproxCoords] = useState('');
  const [notes, setNotes] = useState('');
  const [safePublicVantageConfirmed, setSafePublicVantageConfirmed] = useState(false);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [draftPreview, setDraftPreview] = useState('');

  const issueMeta = COMPLAINT_ISSUES.find((i) => i.id === issueType) || COMPLAINT_ISSUES[0];
  const evidenceItems = useMemo(() => getEvidenceChecklistForIssue(issueType), [issueType]);

  function handleSaveDraft(e) {
    e.preventDefault();
    const resolvedUsage =
      issueType === 'unlicensed_tanker_filling'
        ? 'bulk_water_tanker'
        : issueType === 'commercial_extraction_in_residential'
          ? 'industry'
          : 'domestic_individual';
    const fullValidation = validateLocalEntryInput(
      {
        maskedRef,
        entryKind: 'illegal_extraction_note',
        publicLabel,
        stateId: guidance.profile.id,
        usageCategory: resolvedUsage,
        issueType,
        stage: 'draft_prepared',
        observedDate,
        approxCoords,
        notes,
        safePublicVantageConfirmed,
      },
      { referenceDate },
    );

    if (!fullValidation.valid) {
      setErrors(fullValidation.errors);
      setFeedback({
        kind: 'error',
        text: `Please fix ${Object.keys(fullValidation.errors).length} validation issue(s) before saving locally.`,
      });
      return;
    }

    setErrors({});
    const entry = createLocalEntry(fullValidation.normalized);
    onSaveEntry(entry);
    setDraftPreview(buildRedactedComplaintDraft(entry));
    const redactedNotice =
      entry.redactionFindings.length > 0
        ? ` Auto-redacted ${entry.redactionFindings.length} sensitive pattern(s): ${entry.redactionFindings.join(', ')}.`
        : '';
    setFeedback({
      kind: 'success',
      text: `Saved local note ${entry.maskedRef} (NOT submitted to any authority).${redactedNotice}`,
    });
    setMaskedRef('');
    setPublicLabel('');
    setApproxCoords('');
    setNotes('');
    setSafePublicVantageConfirmed(false);
  }

  function handlePreviewOnly() {
    const draft = buildRedactedComplaintDraft({
      maskedRef: maskedRef || 'DRAFT-PREVIEW',
      entryKind: 'illegal_extraction_note',
      stateId: guidance.profile.id,
      usageCategory:
        issueType === 'unlicensed_tanker_filling'
          ? 'bulk_water_tanker'
          : issueType === 'commercial_extraction_in_residential'
            ? 'industry'
            : 'domestic_individual',
      issueType,
      stage: 'draft_prepared',
      observedDate,
      approxCoords,
      publicLabel: publicLabel || '(Public landmark pending)',
      notes,
    });
    setDraftPreview(draft);
    setFeedback({
      kind: 'status',
      text: 'Preview generated locally with automatic redaction. Nothing has been transmitted.',
    });
  }

  return (
    <div className="gwg-stack">
      <section className="gwg-card" aria-labelledby="gwg-report-steps-heading">
        <h2 id="gwg-report-steps-heading">Suspected Illegal Extraction — Who to Contact</h2>
        <p className="gwg-muted-note">
          Never trespass, confront drilling crews, or inspect private meters. For{' '}
          <strong>{guidance.profile.label}</strong>, verify the appropriate authority below:
        </p>
        <ul className="gwg-list">
          {guidance.profile.complaintAuthorities.map((auth, idx) => (
            <li key={idx}>{auth}</li>
          ))}
        </ul>

        <div className="gwg-field-row">
          <label htmlFor="gwg-issue-type">Suspected issue type</label>
          <select
            id="gwg-issue-type"
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="gwg-input"
          >
            {COMPLAINT_ISSUES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <p
          className={`gwg-banner ${
            issueType === 'open_abandoned_borewell' ||
            issueType === 'groundwater_contamination_concern'
              ? 'gwg-banner--emergency'
              : 'gwg-banner--safeguard'
          }`}
          role="note"
        >
          {issueMeta.urgencyNote}
        </p>

        <h3>Safe observation &amp; evidence checklist</h3>
        <ul className="gwg-checklist">
          {evidenceItems.map((item) => (
            <li key={item.id} className="gwg-checklist__item">
              <label className="gwg-checkbox-label">
                <input
                  type="checkbox"
                  checked={checkedEvidenceIds.includes(item.id)}
                  onChange={() => onToggleEvidence(item.id)}
                />
                <span>{item.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-draft-form-heading">
        <h3 id="gwg-draft-form-heading">Prepare a privacy-safe local complaint draft</h3>
        <p className="gwg-muted-note">
          Auto-redacts Aadhaar-like numbers, PAN, phone, email, UPI, vehicle plates, bank/IFSC,
          house/plot numbers, NOC IDs, and 4+ decimal GPS before saving locally.
        </p>

        {feedback && (
          <div
            className={`gwg-banner ${
              feedback.kind === 'error'
                ? 'gwg-banner--error'
                : feedback.kind === 'success'
                  ? 'gwg-banner--success'
                  : 'gwg-banner--safeguard'
            }`}
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSaveDraft} noValidate className="gwg-form">
          <div className="gwg-grid-2">
            <div className="gwg-field-row">
              <label htmlFor="gwg-masked-ref">Masked reference label *</label>
              <input
                id="gwg-masked-ref"
                type="text"
                value={maskedRef}
                onChange={(e) => setMaskedRef(e.target.value)}
                placeholder="GW-KA-2026-01"
                className="gwg-input"
                aria-invalid={Boolean(errors.maskedRef)}
                aria-describedby={errors.maskedRef ? 'gwg-err-ref' : undefined}
              />
              {errors.maskedRef && (
                <span id="gwg-err-ref" className="gwg-field-error">
                  {errors.maskedRef}
                </span>
              )}
            </div>

            <div className="gwg-field-row">
              <label htmlFor="gwg-observed-date">Observation date (YYYY-MM-DD) *</label>
              <input
                id="gwg-observed-date"
                type="date"
                value={observedDate}
                onChange={(e) => setObservedDate(e.target.value)}
                className="gwg-input"
                aria-invalid={Boolean(errors.observedDate)}
                aria-describedby={errors.observedDate ? 'gwg-err-date' : undefined}
              />
              {errors.observedDate && (
                <span id="gwg-err-date" className="gwg-field-error">
                  {errors.observedDate}
                </span>
              )}
            </div>
          </div>

          <div className="gwg-grid-2">
            <div className="gwg-field-row">
              <label htmlFor="gwg-public-label">Public landmark / road label *</label>
              <input
                id="gwg-public-label"
                type="text"
                value={publicLabel}
                onChange={(e) => setPublicLabel(e.target.value)}
                placeholder="Near Ward 4 Community Park Bus Stop"
                className="gwg-input"
                aria-invalid={Boolean(errors.publicLabel)}
                aria-describedby={errors.publicLabel ? 'gwg-err-label' : undefined}
              />
              {errors.publicLabel && (
                <span id="gwg-err-label" className="gwg-field-error">
                  {errors.publicLabel}
                </span>
              )}
            </div>

            <div className="gwg-field-row">
              <label htmlFor="gwg-approx-coords">
                Approx. rounded coords (optional, ≤3 decimals)
              </label>
              <input
                id="gwg-approx-coords"
                type="text"
                value={approxCoords}
                onChange={(e) => setApproxCoords(e.target.value)}
                placeholder="12.97, 77.59"
                className="gwg-input"
                aria-invalid={Boolean(errors.approxCoords)}
                aria-describedby={errors.approxCoords ? 'gwg-err-coords' : undefined}
              />
              {errors.approxCoords && (
                <span id="gwg-err-coords" className="gwg-field-error">
                  {errors.approxCoords}
                </span>
              )}
            </div>
          </div>

          <div className="gwg-field-row">
            <label htmlFor="gwg-notes">Factual public-vantage observation notes *</label>
            <textarea
              id="gwg-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe visible facts only (date, frequency, approximate duration). Do not enter names, phones, Aadhaar, or unverified accusations."
              className="gwg-input"
              aria-invalid={Boolean(errors.notes)}
              aria-describedby={errors.notes ? 'gwg-err-notes' : undefined}
            />
            {errors.notes && (
              <span id="gwg-err-notes" className="gwg-field-error">
                {errors.notes}
              </span>
            )}
          </div>

          <label className="gwg-checkbox-label">
            <input
              type="checkbox"
              checked={safePublicVantageConfirmed}
              onChange={(e) => setSafePublicVantageConfirmed(e.target.checked)}
              aria-invalid={Boolean(errors.safePublicVantageConfirmed)}
            />
            <span>
              I confirm this note was recorded safely from a public area without trespassing or
              confrontation.
            </span>
          </label>
          {errors.safePublicVantageConfirmed && (
            <span className="gwg-field-error">{errors.safePublicVantageConfirmed}</span>
          )}

          <div className="gwg-btn-row">
            <button type="submit" className="gwg-btn gwg-btn--primary">
              Save local note
            </button>
            <button type="button" className="gwg-btn" onClick={handlePreviewOnly}>
              Preview redacted draft
            </button>
          </div>
        </form>

        {draftPreview && (
          <div className="gwg-preview-box">
            <label htmlFor="gwg-draft-preview">Redacted draft summary (not submitted)</label>
            <textarea
              id="gwg-draft-preview"
              readOnly
              rows={12}
              value={draftPreview}
              aria-label="Redacted draft summary"
              className="gwg-mono-textarea"
            />
          </div>
        )}
      </section>
    </div>
  );
}

export function LocalCaseLogPanel({
  entries,
  onUpdateStage,
  onDeleteEntry,
  onLoadSamples,
  onClearAll,
}) {
  const [selectedDraft, setSelectedDraft] = useState('');

  return (
    <div className="gwg-stack">
      <section className="gwg-card" aria-labelledby="gwg-log-heading">
        <div className="gwg-card__header">
          <h2 id="gwg-log-heading">Local Case &amp; Compliance Log ({entries.length})</h2>
          <div className="gwg-btn-row">
            <button type="button" className="gwg-btn" onClick={onLoadSamples}>
              Load illustrative sample entries
            </button>
            {entries.length > 0 && (
              <>
                <button
                  type="button"
                  className="gwg-btn"
                  onClick={() =>
                    triggerDownload(
                      'groundwater-guide-local-notes.json',
                      exportEntriesAsJson(entries),
                      'application/json',
                    )
                  }
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  className="gwg-btn"
                  onClick={() =>
                    triggerDownload(
                      'groundwater-guide-local-notes.csv',
                      exportEntriesAsCsv(entries),
                      'text/csv;charset=utf-8',
                    )
                  }
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  className="gwg-btn"
                  onClick={() =>
                    triggerDownload(
                      'groundwater-guide-local-notes.txt',
                      exportEntriesAsTxt(entries),
                      'text/plain;charset=utf-8',
                    )
                  }
                >
                  Export TXT
                </button>
                <button type="button" className="gwg-btn gwg-btn--danger" onClick={onClearAll}>
                  Clear local data
                </button>
              </>
            )}
          </div>
        </div>

        <p className="gwg-muted-note">
          Stored strictly inside your browser’s <code>localStorage</code>. Nothing is synced to a
          server or government portal. Delete downloaded JSON/CSV files separately on shared
          devices.
        </p>

        {entries.length === 0 ? (
          <EmptyState
            title="No local case notes yet"
            message="Prepare a redacted note under Report Illegal Extraction or load fictional illustrative samples to test tracking and exports."
            actionLabel="Load illustrative sample entries"
            onAction={onLoadSamples}
          />
        ) : (
          <div className="gwg-stack">
            {entries.map((entry) => (
              <article key={entry.id} className="gwg-source-card">
                <div className="gwg-source-card__top">
                  <div>
                    <h3 className="gwg-source-card__title">
                      {entry.maskedRef} — {entry.publicLabel}
                    </h3>
                    <p className="gwg-source-card__meta">
                      State: {entry.stateId} · Date: {entry.observedDate}
                      {entry.approxCoords ? ` · Approx: ${entry.approxCoords}` : ''}
                    </p>
                  </div>
                  <span className="gwg-badge gwg-badge--aging">
                    {entry.isIllustrativeSample
                      ? 'Illustrative sample'
                      : 'Local draft (unverified)'}
                  </span>
                </div>

                <p>{entry.notes}</p>
                {entry.redactionFindings && entry.redactionFindings.length > 0 && (
                  <p className="gwg-muted-note">
                    <strong>Redacted patterns:</strong> {entry.redactionFindings.join(', ')}
                  </p>
                )}

                <div className="gwg-entry-actions">
                  <label className="gwg-control-inline">
                    <span>Stage</span>
                    <select
                      value={entry.stage}
                      onChange={(e) => onUpdateStage(entry.id, e.target.value)}
                      className="gwg-input"
                    >
                      {FOLLOW_UP_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {STAGE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="gwg-btn-row">
                    <button
                      type="button"
                      className="gwg-btn"
                      onClick={() => setSelectedDraft(buildRedactedComplaintDraft(entry))}
                    >
                      View redacted draft
                    </button>
                    <button
                      type="button"
                      className="gwg-btn gwg-btn--danger"
                      onClick={() => onDeleteEntry(entry.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {selectedDraft && (
          <div className="gwg-preview-box">
            <label htmlFor="gwg-log-draft-preview">Selected draft summary (not submitted)</label>
            <textarea
              id="gwg-log-draft-preview"
              readOnly
              rows={11}
              value={selectedDraft}
              className="gwg-mono-textarea"
            />
          </div>
        )}
      </section>
    </div>
  );
}

export function EscalationPanel({ copy, referenceDate }) {
  return (
    <div className="gwg-stack">
      <section className="gwg-card" aria-labelledby="gwg-escalation-heading">
        <h2 id="gwg-escalation-heading">Escalation Ladder &amp; Official Remedies</h2>
        <p className="gwg-muted-note">
          Follow step-by-step official channels when local complaints receive no action. Filing
          fees, limitation windows, and response SLAs vary — verify directly before initiating.
        </p>
        <ol className="gwg-escalation-list">
          {ESCALATION_LADDER.map((tier) => {
            const src = getSourceById(tier.sourceId);
            const freshness = evaluateSourceFreshness(src, referenceDate);
            const url = safeOfficialUrl(freshness.safeUrl || src?.url || '');
            return (
              <li key={tier.step} className="gwg-source-card">
                <div className="gwg-source-card__top">
                  <h3 className="gwg-source-card__title">
                    Step {tier.step}: {tier.level}
                  </h3>
                  <FreshnessBadge status={freshness.status} copy={copy} />
                </div>
                <p>{tier.detail}</p>
                <p className="gwg-muted-note">
                  <strong>Caveat:</strong> {tier.caveat}
                </p>
                {url && (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="gwg-ext-link">
                    Official portal ({url}) ↗
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-companions-heading">
        <h3 id="gwg-companions-heading">Companion Civic Help Setu Guides</h3>
        <ul className="gwg-list">
          {COMPANION_GUIDES.map((guide) => (
            <li key={guide.path}>
              <Link to={guide.path}>
                <strong>{guide.title}</strong>
              </Link>
              <div className="gwg-muted-note">{guide.summary}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function SourcesDirectoryPanel({ referenceDate, copy }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jurisdictionFilter, setJurisdictionFilter] = useState('all');

  const summary = useMemo(() => summarizeSourceHealth(referenceDate), [referenceDate]);
  const filtered = useMemo(
    () =>
      filterOfficialSources({
        query,
        statusFilter,
        jurisdictionFilter,
        referenceDate,
      }),
    [query, statusFilter, jurisdictionFilter, referenceDate],
  );

  function resetFilters() {
    setQuery('');
    setStatusFilter('all');
    setJurisdictionFilter('all');
  }

  return (
    <div className="gwg-stack">
      <section className="gwg-card" aria-labelledby="gwg-sources-heading">
        <h2 id="gwg-sources-heading">
          Official Sources &amp; Verification Dates (ref: {referenceDate})
        </h2>
        <div className="gwg-health-strip" aria-label="Source freshness summary">
          {SOURCE_STATUSES.map((st) => (
            <span key={st} className={`gwg-badge gwg-badge--${st}`}>
              <span aria-hidden="true">{STATUS_BADGE_ICONS[st]}</span>
              <span>
                {copy.statusLabels[st]}: {summary[st] || 0}
              </span>
            </span>
          ))}
        </div>

        <div className="gwg-grid-3">
          <div className="gwg-field-row">
            <label htmlFor="gwg-source-search">Search sources</label>
            <input
              id="gwg-source-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="CGWA, KGWA, UPGWD, S.O. 1509..."
              className="gwg-input"
            />
          </div>

          <div className="gwg-field-row">
            <label htmlFor="gwg-source-status">Freshness status</label>
            <select
              id="gwg-source-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="gwg-input"
            >
              <option value="all">All statuses</option>
              {SOURCE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {copy.statusLabels[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="gwg-field-row">
            <label htmlFor="gwg-source-jurisdiction">Jurisdiction</label>
            <select
              id="gwg-source-jurisdiction"
              value={jurisdictionFilter}
              onChange={(e) => setJurisdictionFilter(e.target.value)}
              className="gwg-input"
            >
              <option value="all">All jurisdictions</option>
              <option value="CENTRAL">Central / All India</option>
              {STATE_PROFILES.filter((p) => p.id !== 'CENTRAL_CGWA' && p.id !== 'OTHER').map(
                (p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ),
              )}
            </select>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          title="No official sources match your filters"
          message="Try clearing the search query or selecting All statuses / All jurisdictions."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="gwg-stack">
          {filtered.map((src) => (
            <SourceLinkCard key={src.id} source={src} freshness={src.freshness} copy={copy} />
          ))}
        </div>
      )}
    </div>
  );
}

export function GlossaryAndUpdatePanel() {
  const [sourceId, setSourceId] = useState('src-cgwa-2023-amendment');
  const [stateId, setStateId] = useState('CENTRAL_CGWA');
  const [issueKind, setIssueKind] = useState('stale_or_broken');
  const [officialUrlHint, setOfficialUrlHint] = useState('');
  const [summary, setSummary] = useState('');
  const [errors, setErrors] = useState({});
  const [markdownDraft, setMarkdownDraft] = useState('');

  function handleGenerateGapDraft(e) {
    e.preventDefault();
    const validation = validateGapReportInput({ sourceId, stateId, summary, officialUrlHint });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setMarkdownDraft(
      formatGapReportMarkdown({ sourceId, stateId, issueKind, summary, officialUrlHint }),
    );
  }

  return (
    <div className="gwg-stack">
      <section className="gwg-card" aria-labelledby="gwg-glossary-heading">
        <h2 id="gwg-glossary-heading">Plain-Language Glossary</h2>
        <dl className="gwg-glossary">
          {GLOSSARY_TERMS.map((entry) => (
            <div key={entry.term} className="gwg-glossary__item">
              <dt>{entry.term}</dt>
              <dd>{entry.definition}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-update-heading">
        <h2 id="gwg-update-heading">Data-Update Process &amp; Maintainer Review</h2>
        <p>
          Catalog version <code>{GUIDE_META.ruleVersion}</code> · Last reviewed:{' '}
          <strong>{GUIDE_META.lastCatalogReviewDate}</strong> · Recommended review cadence: every{' '}
          {GUIDE_META.reviewCadenceDays} days.
        </p>
        <ol className="gwg-list">
          <li>Open the official `.gov.in`, `.nic.in`, or verified Authority HTTPS link.</li>
          <li>
            Confirm Gazette notification number, effective period, fee schedule, and whether the
            rule amends or supersedes an earlier circular.
          </li>
          <li>
            Mark outdated links <code>stale</code>, superseded rules <code>expired</code>,
            ambiguous overlaps <code>conflicting</code>, and unverified state fees/URLs{' '}
            <code>missing</code> — never guess values.
          </li>
          <li>
            Update <code>src/features/groundwaterExtractionPermissionGuide/catalog.js</code> and{' '}
            <code>ALLOWED_OFFICIAL_HOSTS</code> in <code>privacy.js</code> (only after verifying the
            official domain).
          </li>
        </ol>
      </section>

      <section className="gwg-card" aria-labelledby="gwg-gap-heading">
        <h3 id="gwg-gap-heading">Generate a privacy-safe source-correction draft</h3>
        <form onSubmit={handleGenerateGapDraft} noValidate className="gwg-form">
          <div className="gwg-grid-3">
            <div className="gwg-field-row">
              <label htmlFor="gwg-gap-source">Source record</label>
              <select
                id="gwg-gap-source"
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="gwg-input"
              >
                <option value="">General / new state source</option>
                {OFFICIAL_SOURCES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="gwg-field-row">
              <label htmlFor="gwg-gap-state">State / UT</label>
              <select
                id="gwg-gap-state"
                value={stateId}
                onChange={(e) => setStateId(e.target.value)}
                className="gwg-input"
              >
                {STATE_PROFILES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="gwg-field-row">
              <label htmlFor="gwg-gap-kind">Issue kind</label>
              <select
                id="gwg-gap-kind"
                value={issueKind}
                onChange={(e) => setIssueKind(e.target.value)}
                className="gwg-input"
              >
                <option value="stale_or_broken">Stale date or broken URL</option>
                <option value="missing_state_rule">Missing state portal / fee rule</option>
                <option value="rule_conflict">Conflicting base vs amendment notice</option>
                <option value="new_gazette">New Gazette notification</option>
              </select>
            </div>
          </div>

          <div className="gwg-field-row">
            <label htmlFor="gwg-gap-url">Official HTTPS reference URL (optional)</label>
            <input
              id="gwg-gap-url"
              type="url"
              value={officialUrlHint}
              onChange={(e) => setOfficialUrlHint(e.target.value)}
              placeholder="https://..."
              className="gwg-input"
            />
            {errors.officialUrlHint && (
              <span className="gwg-field-error">{errors.officialUrlHint}</span>
            )}
          </div>

          <div className="gwg-field-row">
            <label htmlFor="gwg-gap-summary">Description of gap or change *</label>
            <textarea
              id="gwg-gap-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe what needs verification without entering personal data."
              className="gwg-input"
            />
            {errors.summary && <span className="gwg-field-error">{errors.summary}</span>}
          </div>

          <button type="submit" className="gwg-btn gwg-btn--primary">
            Generate correction draft
          </button>
        </form>

        {markdownDraft && (
          <div className="gwg-preview-box">
            <label htmlFor="gwg-gap-output">Local markdown correction draft</label>
            <textarea
              id="gwg-gap-output"
              readOnly
              rows={10}
              value={markdownDraft}
              className="gwg-mono-textarea"
            />
          </div>
        )}
      </section>
    </div>
  );
}

