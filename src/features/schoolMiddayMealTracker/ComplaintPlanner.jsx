/**
 * @file ComplaintPlanner.jsx
 * @description Guided 5-step authority identification, documents checklist,
 * privacy-safe observation draft & masked reference tracker (#6490).
 *
 * Never submits complaints to government portals and never stores student PII
 * or unmasked complaint reference IDs in localStorage.
 */

import { useMemo, useState } from 'react';
import {
  COMPLAINT_JOURNEY_STEPS,
  DEFAULT_AS_OF_DATE,
  EVIDENCE_CHECKLIST_ITEMS,
  ISSUE_CATEGORIES,
  SCHOOL_TYPES,
  STATE_DEPARTMENT_VARIATIONS,
} from './catalog.js';
import {
  buildPrintableSummary,
  findDuplicateDraft,
  resolveAuthorityRoute,
} from './engine.js';
import { maskReferenceCode, safeHttpUrl, sanitizeComplaintDraft } from './privacy.js';
import { validateComplaintDraft } from './schema.js';

const STATE_OPTIONS = [
  ...STATE_DEPARTMENT_VARIATIONS.filter((v) => v.state !== 'Other State / UT (Unlisted)').map((v) => v.state),
  'Other State / UT (Unlisted)',
  'All-India / Central',
];

export default function ComplaintPlanner({
  draft,
  onChangeDraft,
  completedSteps,
  onToggleStep,
  checkedEvidence,
  onToggleEvidence,
  savedDrafts,
  onSaveDraft,
  onDeleteDraft,
  onClearAll,
  storageMode,
  lastSavedAt,
  saveNotice,
  copy,
  asOfDate = DEFAULT_AS_OF_DATE,
}) {
  const [formErrors, setFormErrors] = useState({});
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [showPrintable, setShowPrintable] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');

  const routeInfo = useMemo(
    () =>
      resolveAuthorityRoute({
        state: draft.state,
        schoolType: draft.schoolType,
        categoryId: draft.categoryId,
      }),
    [draft.state, draft.schoolType, draft.categoryId],
  );

  const liveValidation = useMemo(
    () => validateComplaintDraft(draft, { asOfDate }),
    [draft, asOfDate],
  );

  const printableSummary = useMemo(
    () => buildPrintableSummary(draft, routeInfo),
    [draft, routeInfo],
  );

  const maskedPreview = draft.referenceCode ? maskReferenceCode(draft.referenceCode) : '';

  const handleFieldChange = (field, value) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setDuplicateWarning(null);
    onChangeDraft({ ...draft, [field]: value });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const check = validateComplaintDraft(draft, { asOfDate });
    if (!check.valid) {
      setFormErrors(check.errors);
      return;
    }

    const dup = findDuplicateDraft(draft, savedDrafts);
    if (dup) {
      setDuplicateWarning(
        `A similar local draft already exists for ${dup.observedDate} (${dup.schoolLabel || 'unspecified school'}). Review your saved drafts below before adding another.`,
      );
      return;
    }

    const sanitized = sanitizeComplaintDraft(draft);
    const entry = {
      ...sanitized.draft,
      id: `DRAFT-${Date.now().toString(36).toUpperCase()}`,
      referenceCode: '',
      createdAt: new Date().toISOString(),
    };
    setFormErrors({});
    setDuplicateWarning(null);
    onSaveDraft(entry, sanitized.redactedKinds);
  };

  const handleCopySummary = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(printableSummary);
        setCopyStatus('Copied privacy-safe redacted summary.');
      } else {
        setCopyStatus('Clipboard unavailable — select and copy the summary text below.');
      }
    } catch {
      setCopyStatus('Could not copy automatically — select and copy the text below.');
    }
  };

  return (
    <div className="mdm-planner">
      <div className="mdm-callout mdm-callout--privacy" role="note">
        <strong>Privacy &amp; student protection:</strong> {copy.privacyBanner}
      </div>

      {/* Step 1: Guided 5-step workflow */}
      <section className="mdm-section" aria-labelledby="mdm-steps-heading">
        <h2 id="mdm-steps-heading" className="mdm-section__title">
          Guided Complaint &amp; Escalation Workflow
        </h2>
        <p className="mdm-muted">
          Track your preparation steps locally. Checking a step does not file a complaint with any government office.
        </p>
        <ol className="mdm-step-list">
          {COMPLAINT_JOURNEY_STEPS.map((step) => {
            const done = completedSteps.includes(step.id);
            return (
              <li key={step.id} className={`mdm-step-item${done ? ' mdm-step-item--done' : ''}`}>
                <label htmlFor={`check-${step.id}`} className="mdm-checkbox-label">
                  <input
                    id={`check-${step.id}`}
                    type="checkbox"
                    checked={done}
                    onChange={() => onToggleStep(step.id)}
                  />
                  <span>
                    <strong>{step.title}</strong>
                    <span className="mdm-step-detail">{step.detail}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Step 2: Authority Router */}
      <section className="mdm-section" aria-labelledby="mdm-authority-heading">
        <h2 id="mdm-authority-heading" className="mdm-section__title">
          Find the Right Authority &amp; Verified Complaint Channels
        </h2>
        <div className="mdm-form-grid">
          <div className="mdm-field">
            <label htmlFor="route-state">State / UT</label>
            <select
              id="route-state"
              value={draft.state}
              onChange={(e) => handleFieldChange('state', e.target.value)}
            >
              {STATE_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="mdm-field">
            <label htmlFor="route-school-type">School Management Type</label>
            <select
              id="route-school-type"
              value={draft.schoolType}
              onChange={(e) => handleFieldChange('schoolType', e.target.value)}
            >
              {SCHOOL_TYPES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
          <div className="mdm-field">
            <label htmlFor="route-category">Issue Category</label>
            <select
              id="route-category"
              value={draft.categoryId}
              onChange={(e) => handleFieldChange('categoryId', e.target.value)}
            >
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {routeInfo.urgentWarning && (
          <div className="mdm-callout mdm-callout--urgent" role="alert">
            <strong>Emergency priority:</strong> {routeInfo.urgentWarning}
          </div>
        )}
        {routeInfo.schemeWarning && (
          <div className="mdm-callout mdm-callout--warning" role="note">
            <strong>Scheme scope note:</strong> {routeInfo.schemeWarning}
          </div>
        )}
        {routeInfo.fallbackNote && (
          <div className="mdm-callout mdm-callout--warning" role="note">
            <strong>State portal fallback:</strong> {routeInfo.fallbackNote}
          </div>
        )}

        {routeInfo.variation && (
          <div className="mdm-chain-box">
            <p className="mdm-chain-box__label">Escalation chain for {routeInfo.variation.state}</p>
            <p className="mdm-chain-box__chain">{routeInfo.variation.localChain}</p>
            <p className="mdm-muted">{routeInfo.variation.note}</p>
            <p className="mdm-muted">
              <strong>Departments involved:</strong> {routeInfo.variation.departments.join(' · ')}
            </p>
          </div>
        )}

        <div className="mdm-card-grid">
          {routeInfo.channels.map((ch) => {
            const safePrimary = safeHttpUrl(ch.url);
            const safeSecondary = ch.secondaryUrl ? safeHttpUrl(ch.secondaryUrl) : '';
            return (
              <article key={ch.id} className="mdm-card mdm-card--official">
                <div className="mdm-card__badges">
                  <span className="mdm-badge mdm-badge--official">{ch.tier}</span>
                  <span
                    className={`mdm-badge mdm-badge--${ch.verificationStatus === 'verified' ? 'verified' : 'warning'}`}
                  >
                    {ch.verificationStatus === 'verified' ? '✓ Verified' : '◐ Partial / Caveat'}
                  </span>
                </div>
                <h3 className="mdm-card__title">{ch.title}</h3>
                <p className="mdm-muted">
                  <strong>{copy.labels.department}:</strong> {ch.department}
                </p>
                {ch.helpline && (
                  <p className="mdm-helpline">
                    Official Helpline: <strong>{ch.helpline}</strong>
                  </p>
                )}
                <p>{ch.steps}</p>
                <div className="mdm-card__subsection">
                  <strong>{copy.labels.documentsNeeded}:</strong>
                  <ul className="mdm-compact-list">
                    {ch.documents.map((doc) => (
                      <li key={doc}>{doc}</li>
                    ))}
                  </ul>
                </div>
                <p className="mdm-note">{ch.note}</p>
                <div className="mdm-card__meta">
                  <span>{copy.labels.lastVerified}: {ch.lastVerifiedAt}</span>
                </div>
                <div className="mdm-card__links">
                  {safePrimary && (
                    <a
                      href={safePrimary}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mdm-link"
                    >
                      {ch.urlLabel} {copy.labels.leavesSite}
                    </a>
                  )}
                  {safeSecondary && (
                    <a
                      href={safeSecondary}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mdm-link"
                    >
                      {ch.secondaryUrlLabel} {copy.labels.leavesSite}
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Step 3: Documents & Privacy Checklist */}
      <section className="mdm-section" aria-labelledby="mdm-evidence-heading">
        <h2 id="mdm-evidence-heading" className="mdm-section__title">
          Required vs Optional Evidence Checklist
        </h2>
        <ul className="mdm-checklist">
          {EVIDENCE_CHECKLIST_ITEMS.map((item) => {
            const checked = checkedEvidence.includes(item.id);
            return (
              <li key={item.id}>
                <label htmlFor={`ev-${item.id}`} className="mdm-checkbox-label">
                  <input
                    id={`ev-${item.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleEvidence(item.id)}
                  />
                  <span>
                    {item.label}{' '}
                    <span className={`mdm-badge ${item.required ? 'mdm-badge--official' : 'mdm-badge--muted'}`}>
                      {item.required ? 'Required' : 'Optional'}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Step 4: Privacy-Safe Local Observation & Reference Tracker */}
      <section className="mdm-section" aria-labelledby="mdm-draft-heading">
        <h2 id="mdm-draft-heading" className="mdm-section__title">
          Prepare a Privacy-Safe Local Draft &amp; Track Masked References
        </h2>
        <p className="mdm-muted">
          Saved drafts remain strictly on your device ({storageMode}). User-entered notes are labelled{' '}
          <strong>unverified</strong> and are never submitted to or verified by a government portal.
        </p>

        <form onSubmit={handleSubmit} className="mdm-form" noValidate>
          <div className="mdm-form-grid">
            <div className="mdm-field">
              <label htmlFor="draft-district">District / Block (optional)</label>
              <input
                id="draft-district"
                type="text"
                value={draft.district}
                onChange={(e) => handleFieldChange('district', e.target.value)}
                placeholder="e.g. Sample Block Central-1"
              />
            </div>
            <div className="mdm-field">
              <label htmlFor="draft-school">School label (no student names)</label>
              <input
                id="draft-school"
                type="text"
                value={draft.schoolLabel}
                onChange={(e) => handleFieldChange('schoolLabel', e.target.value)}
                placeholder="e.g. Govt. Primary School, Block A"
              />
            </div>
            <div className="mdm-field">
              <label htmlFor="draft-date">Observed Date *</label>
              <input
                id="draft-date"
                type="date"
                value={draft.observedDate}
                max={asOfDate}
                onChange={(e) => handleFieldChange('observedDate', e.target.value)}
                aria-invalid={Boolean(formErrors.observedDate)}
              />
              {formErrors.observedDate && (
                <span className="mdm-field-error" role="alert">
                  {formErrors.observedDate}
                </span>
              )}
            </div>
            <div className="mdm-field">
              <label htmlFor="draft-session">Meal Session</label>
              <select
                id="draft-session"
                value={draft.mealSession}
                onChange={(e) => handleFieldChange('mealSession', e.target.value)}
              >
                <option value="Midday Meal (Noon)">Midday Meal (Noon)</option>
                <option value="Morning Breakfast Scheme">Morning Breakfast Scheme</option>
                <option value="Dry Ration / Take-Home Notice">Dry Ration / Take-Home Notice</option>
              </select>
            </div>
            <div className="mdm-field">
              <label htmlFor="draft-ref">
                Official Complaint Reference Code (optional — stored masked)
              </label>
              <input
                id="draft-ref"
                type="text"
                autoComplete="off"
                value={draft.referenceCode}
                onChange={(e) => handleFieldChange('referenceCode', e.target.value)}
                placeholder="e.g. PGMS-2026-8472"
                aria-invalid={Boolean(formErrors.referenceCode)}
              />
              {maskedPreview && !formErrors.referenceCode && (
                <span className="mdm-field-hint">
                  Stored &amp; printed masked as: <code>{maskedPreview}</code>
                </span>
              )}
              {formErrors.referenceCode && (
                <span className="mdm-field-error" role="alert">
                  {formErrors.referenceCode}
                </span>
              )}
            </div>
            <div className="mdm-field">
              <label htmlFor="draft-status-note">Personal follow-up status note (unverified)</label>
              <input
                id="draft-status-note"
                type="text"
                value={draft.statusNote}
                onChange={(e) => handleFieldChange('statusNote', e.target.value)}
                placeholder="e.g. Spoken to Headmaster; awaiting slip"
              />
            </div>
          </div>

          <div className="mdm-field">
            <label htmlFor="draft-summary">
              Factual Summary * (minimum 15 chars — NO student names, roll numbers, or medical data)
            </label>
            <textarea
              id="draft-summary"
              rows={3}
              value={draft.summary}
              onChange={(e) => handleFieldChange('summary', e.target.value)}
              placeholder="Describe the date, meal session, and general observation factually..."
              aria-invalid={Boolean(formErrors.summary)}
            />
            {formErrors.summary && (
              <span className="mdm-field-error" role="alert">
                {formErrors.summary}
              </span>
            )}
          </div>

          <div className="mdm-field">
            <label htmlFor="draft-evidence">Supporting Notes (optional — no faces or child photos)</label>
            <textarea
              id="draft-evidence"
              rows={2}
              value={draft.evidenceNote}
              onChange={(e) => handleFieldChange('evidenceNote', e.target.value)}
              placeholder="e.g. Printed weekly menu board checked; substitution slip not visible"
            />
          </div>

          {liveValidation.warnings.length > 0 && (
            <div className="mdm-callout mdm-callout--warning" role="status" aria-live="polite">
              <strong>Privacy redaction active:</strong> {liveValidation.warnings.join(' ')}
            </div>
          )}

          {duplicateWarning && (
            <div className="mdm-callout mdm-callout--warning" role="alert">
              <strong>Duplicate check:</strong> {duplicateWarning}
            </div>
          )}

          <div className="mdm-button-row">
            <button type="submit" className="mdm-btn mdm-btn--primary">
              Save Privacy-Safe Local Draft
            </button>
            <button
              type="button"
              className="mdm-btn mdm-btn--secondary"
              onClick={() => setShowPrintable((prev) => !prev)}
            >
              {showPrintable ? 'Hide Redacted Summary' : 'Preview Redacted Summary'}
            </button>
            <button
              type="button"
              className="mdm-btn mdm-btn--ghost"
              onClick={onClearAll}
            >
              Clear All Local Data
            </button>
          </div>
        </form>

        {saveNotice && (
          <p className="mdm-status-notice" role="status" aria-live="polite">
            {saveNotice}
          </p>
        )}
        {lastSavedAt && (
          <p className="mdm-muted">
            Last saved locally: {new Date(lastSavedAt).toLocaleString()}
          </p>
        )}

        {showPrintable && (
          <div className="mdm-printable-box">
            <div className="mdm-printable-box__header">
              <strong>Redacted, Non-Identifying Summary (NOT submitted)</strong>
              <button type="button" className="mdm-btn mdm-btn--secondary" onClick={handleCopySummary}>
                Copy Summary
              </button>
            </div>
            {copyStatus && (
              <p className="mdm-field-hint" role="status" aria-live="polite">
                {copyStatus}
              </p>
            )}
            <pre className="mdm-pre">{printableSummary}</pre>
          </div>
        )}
      </section>

      {/* Saved Local Drafts */}
      <section className="mdm-section" aria-labelledby="mdm-saved-heading">
        <h2 id="mdm-saved-heading" className="mdm-section__title">
          Saved Local Drafts &amp; Masked Reference Log ({savedDrafts.length})
        </h2>
        {savedDrafts.length === 0 ? (
          <p className="mdm-muted">
            No local drafts saved yet. Use the form above to prepare a non-identifying note or store a masked complaint reference.
          </p>
        ) : (
          <div className="mdm-card-grid">
            {savedDrafts.map((item) => (
              <article key={item.id} className="mdm-card mdm-card--community">
                <div className="mdm-card__badges">
                  <span className="mdm-badge mdm-badge--community">
                    {copy.badges.communityObservation}
                  </span>
                  <span className="mdm-badge mdm-badge--muted">Local Draft Only</span>
                </div>
                <h3 className="mdm-card__title">
                  {item.schoolLabel || 'Unspecified school'} — {item.observedDate}
                </h3>
                <p className="mdm-muted">
                  {item.state}
                  {item.district ? ` · ${item.district}` : ''} · {item.categoryId}
                </p>
                <p>{item.summary}</p>
                <p className="mdm-muted">
                  <strong>Masked Reference:</strong>{' '}
                  {item.maskedReference ? <code>{item.maskedReference}</code> : 'None'}
                </p>
                {item.statusNote && (
                  <p className="mdm-muted">
                    <strong>Personal note (unverified):</strong> {item.statusNote}
                  </p>
                )}
                <button
                  type="button"
                  className="mdm-btn mdm-btn--ghost"
                  onClick={() => onDeleteDraft(item.id)}
                >
                  Delete Draft
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
