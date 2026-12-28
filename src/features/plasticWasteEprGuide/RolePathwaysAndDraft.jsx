/**
 * @file RolePathwaysAndDraft.jsx
 * @description Role-specific verification pathways (Citizen, PIBO, PWP, ULB),
 * required-document checklists, state/footprint authority router, and local-only
 * privacy-redacted verification note builder (#6479).
 */

import { useMemo, useState } from 'react';
import {
  DEFAULT_AS_OF_DATE,
  ENTITY_ROLES,
  RECORD_TYPES,
  ROLE_PATHWAYS,
  STATE_OPTIONS,
} from './catalog.js';
import { buildRedactedVerificationNote, resolveAuthorityPathway } from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { validateVerificationDraft } from './schema.js';
import { clearDraft, loadDraft, saveDraft } from './storage.js';

const EMPTY_DRAFT = {
  role: 'citizen',
  recordType: 'registration',
  state: 'Maharashtra',
  district: '',
  footprint: 'unsure',
  entityName: '',
  referenceCode: '',
  reportingPeriod: '',
  customSourceAuthority: '',
  customSourceUrl: '',
  checkedDate: DEFAULT_AS_OF_DATE,
  observationNote: '',
  privacyAck: false,
};

export default function RolePathwaysAndDraft({
  asOfDate = DEFAULT_AS_OF_DATE,
  initialDraftState = null,
}) {
  const [selectedRole, setSelectedRole] = useState('citizen');
  const [checkedSteps, setCheckedSteps] = useState({});
  const [draft, setDraft] = useState(() => ({
    ...EMPTY_DRAFT,
    ...(initialDraftState || loadDraft() || {}),
  }));
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');
  const [previewResult, setPreviewResult] = useState(null);

  const activePathway = useMemo(
    () => ROLE_PATHWAYS.find((item) => item.id === selectedRole) || ROLE_PATHWAYS[0],
    [selectedRole],
  );

  const routing = useMemo(
    () =>
      resolveAuthorityPathway({
        state: draft.state,
        role: draft.role,
        footprint: draft.footprint,
      }),
    [draft.state, draft.role, draft.footprint],
  );

  const updateDraftField = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleChecklistItem = (roleId, idx) => {
    const key = `${roleId}-${idx}`;
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleBuildPreview = (event) => {
    event.preventDefault();
    const validation = validateVerificationDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFeedback('Please fix the highlighted fields before generating your local note.');
      return;
    }
    setErrors({});
    const result = buildRedactedVerificationNote(draft, asOfDate);
    setPreviewResult(result);
    setFeedback(
      result.redactedFields.length > 0
        ? `Local note generated with auto-redaction on: ${result.redactedFields.join(', ')}.`
        : 'Local note generated. Nothing was submitted to any government portal.',
    );
  };

  const handleSaveLocal = () => {
    const validation = validateVerificationDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFeedback('Please complete required fields before saving locally.');
      return;
    }
    const saved = saveDraft(draft);
    setDraft((prev) => ({ ...prev, ...saved.draft }));
    const built = buildRedactedVerificationNote(saved.draft, asOfDate);
    setPreviewResult(built);
    setFeedback(
      saved.redactedFields.length > 0
        ? `Saved locally in browser (${saved.storageMode}). Redacted sensitive fields: ${saved.redactedFields.join(', ')}.`
        : `Saved locally in browser (${saved.storageMode}). Nothing leaves your device.`,
    );
  };

  const handleCopyNote = async () => {
    const note = previewResult?.text || buildRedactedVerificationNote(draft, asOfDate).text;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(note);
        setFeedback('Redacted verification note copied to clipboard.');
      } else {
        setFeedback('Clipboard API unavailable — copy the note manually from the preview box.');
      }
    } catch {
      setFeedback('Could not copy automatically — select and copy the text below.');
    }
  };

  const handleClear = () => {
    clearDraft();
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setPreviewResult(null);
    setFeedback('Local verification note cleared.');
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const completedCount = activePathway.steps.filter((_, idx) => checkedSteps[`${activePathway.id}-${idx}`]).length;
  const primaryHref = safeHttpUrl(routing.primaryPortal?.url || '');
  const stateHref = safeHttpUrl(routing.statePortal?.url || '');
  const grievanceHref = safeHttpUrl(routing.grievancePortal?.url || '');

  return (
    <div>
      <section className="epr-card" aria-labelledby="epr-role-heading">
        <h2 id="epr-role-heading">1. Role-specific verification pathways</h2>
        <p className="epr-muted">
          Choose your role to see the official verification sequence, authority responsibility, and documents to inspect.
        </p>

        <div className="epr-actions-row" role="group" aria-label="Choose verification role">
          {ROLE_PATHWAYS.map((pathway) => (
            <button
              key={pathway.id}
              type="button"
              className={`epr-btn${selectedRole === pathway.id ? ' epr-btn--active' : ''}`}
              aria-pressed={selectedRole === pathway.id}
              onClick={() => {
                setSelectedRole(pathway.id);
                updateDraftField('role', pathway.id);
              }}
            >
              {pathway.roleLabel}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 16 }}>
          <h3>{activePathway.roleLabel}</h3>
          <p>{activePathway.whoFor}</p>
          <p className="epr-muted">
            <strong>Primary authority:</strong> {activePathway.primaryAuthority} ·{' '}
            <strong>Checklist progress:</strong> {completedCount} / {activePathway.steps.length}
          </p>

          <ul className="epr-checklist">
            {activePathway.steps.map((step, idx) => {
              const stepId = `epr-step-${activePathway.id}-${idx}`;
              return (
                <li key={stepId}>
                  <label className="epr-checkbox" htmlFor={stepId}>
                    <input
                      id={stepId}
                      type="checkbox"
                      checked={Boolean(checkedSteps[`${activePathway.id}-${idx}`])}
                      onChange={() => toggleChecklistItem(activePathway.id, idx)}
                    />
                    <span>{step}</span>
                  </label>
                </li>
              );
            })}
          </ul>

          <h4>Documents &amp; disclosures to cross-check</h4>
          <ul>
            {activePathway.documentsToCheck.map((doc) => (
              <li key={doc}>{doc}</li>
            ))}
          </ul>

          <div className="epr-banner epr-banner--info" role="note">
            <strong>Escalation &amp; scope note</strong>
            {activePathway.escalationNote}
          </div>
        </div>
      </section>

      <section className="epr-card" aria-labelledby="epr-draft-heading">
        <h2 id="epr-draft-heading">2. Authority router &amp; local-only verification note</h2>
        <p className="epr-muted">
          Identify the likely lead authority by State / UT and operational footprint, then prepare a private note.
          Sensitive IDs (EPR/CTO refs, GSTIN, CIN, PAN, Aadhaar, phone, email, OTP, bank/IFSC/UPI, vehicle plates)
          are automatically redacted when previewed or saved.
        </p>

        <div className="epr-banner epr-banner--info" role="region" aria-label="Recommended authority routing">
          <strong>Likely lead authority: {routing.leadAuthority}</strong>
          <span>{routing.routingReason}</span>
          <div className="epr-actions-row">
            {primaryHref && (
              <a className="epr-link" href={primaryHref} target="_blank" rel="noopener noreferrer">
                CPCB Common EPR Portal
              </a>
            )}
            {stateHref && (
              <a className="epr-link" href={stateHref} target="_blank" rel="noopener noreferrer">
                {routing.statePortal.title}
              </a>
            )}
            {grievanceHref && (
              <a className="epr-link" href={grievanceHref} target="_blank" rel="noopener noreferrer">
                CPGRAMS Grievance Portal
              </a>
            )}
          </div>
        </div>

        <form onSubmit={handleBuildPreview} noValidate>
          <div className="epr-filters">
            <div className="epr-field">
              <label htmlFor="epr-draft-role">Role pathway</label>
              <select
                id="epr-draft-role"
                className="epr-select"
                value={draft.role}
                onChange={(e) => updateDraftField('role', e.target.value)}
                aria-invalid={Boolean(errors.role)}
              >
                {ENTITY_ROLES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              {errors.role && <p className="epr-error-text" role="alert">{errors.role}</p>}
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-record-type">Record type checked</label>
              <select
                id="epr-draft-record-type"
                className="epr-select"
                value={draft.recordType}
                onChange={(e) => updateDraftField('recordType', e.target.value)}
                aria-invalid={Boolean(errors.recordType)}
              >
                {RECORD_TYPES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              {errors.recordType && <p className="epr-error-text" role="alert">{errors.recordType}</p>}
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-state">State / UT</label>
              <select
                id="epr-draft-state"
                className="epr-select"
                value={draft.state}
                onChange={(e) => updateDraftField('state', e.target.value)}
                aria-invalid={Boolean(errors.state)}
              >
                <option value="">Select State / UT</option>
                {STATE_OPTIONS.filter((item) => item.code !== 'ALL').map((item) => (
                  <option key={item.code} value={item.name}>
                    {item.name} ({item.boardAcronym})
                  </option>
                ))}
              </select>
              {errors.state && <p className="epr-error-text" role="alert">{errors.state}</p>}
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-footprint">Operational footprint</label>
              <select
                id="epr-draft-footprint"
                className="epr-select"
                value={draft.footprint}
                onChange={(e) => updateDraftField('footprint', e.target.value)}
                aria-invalid={Boolean(errors.footprint)}
              >
                <option value="unsure">Unsure / checking</option>
                <option value="single_state">1 State / UT (SPCB / PCC)</option>
                <option value="two_states">2 States / UTs (SPCB / PCC)</option>
                <option value="multi_state">3+ States / UTs (CPCB)</option>
              </select>
              {errors.footprint && <p className="epr-error-text" role="alert">{errors.footprint}</p>}
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-district">District / city (optional)</label>
              <input
                id="epr-draft-district"
                className="epr-input"
                value={draft.district}
                onChange={(e) => updateDraftField('district', e.target.value)}
                placeholder="e.g. Pune"
              />
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-entity">Public entity name (optional)</label>
              <input
                id="epr-draft-entity"
                className="epr-input"
                value={draft.entityName}
                onChange={(e) => updateDraftField('entityName', e.target.value)}
                placeholder="Public-facing name only"
              />
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-ref">User-entered reference (auto-redacted)</label>
              <input
                id="epr-draft-ref"
                className="epr-input"
                value={draft.referenceCode}
                onChange={(e) => updateDraftField('referenceCode', e.target.value)}
                placeholder="Do not enter live secrets"
              />
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-period">Reporting period (optional)</label>
              <input
                id="epr-draft-period"
                className="epr-input"
                value={draft.reportingPeriod}
                onChange={(e) => updateDraftField('reportingPeriod', e.target.value)}
                placeholder="e.g. FY 2025-26"
              />
            </div>

            <div className="epr-field">
              <label htmlFor="epr-draft-checked-date">Date checked (YYYY-MM-DD)</label>
              <input
                id="epr-draft-checked-date"
                className="epr-input"
                type="date"
                value={draft.checkedDate}
                onChange={(e) => updateDraftField('checkedDate', e.target.value)}
                aria-invalid={Boolean(errors.checkedDate)}
              />
              {errors.checkedDate && <p className="epr-error-text" role="alert">{errors.checkedDate}</p>}
            </div>

            <div className="epr-field epr-field--full">
              <label htmlFor="epr-draft-source-url">Official URL checked (optional)</label>
              <input
                id="epr-draft-source-url"
                className="epr-input"
                type="url"
                value={draft.customSourceUrl}
                onChange={(e) => updateDraftField('customSourceUrl', e.target.value)}
                placeholder="https://epr.cpcb.gov.in/"
                aria-invalid={Boolean(errors.customSourceUrl)}
              />
              {errors.customSourceUrl && (
                <p className="epr-error-text" role="alert">{errors.customSourceUrl}</p>
              )}
            </div>

            <div className="epr-field epr-field--full">
              <label htmlFor="epr-draft-note">Factual observation / question</label>
              <textarea
                id="epr-draft-note"
                className="epr-textarea"
                maxLength={1200}
                value={draft.observationNote}
                onChange={(e) => updateDraftField('observationNote', e.target.value)}
                placeholder="Keep factual. Do not enter personal phone numbers, emails, GSTIN, PAN, Aadhaar, or live passwords."
                aria-invalid={Boolean(errors.observationNote)}
              />
              {errors.observationNote && (
                <p className="epr-error-text" role="alert">{errors.observationNote}</p>
              )}
            </div>

            <div className="epr-field epr-field--full">
              <label className="epr-checkbox" htmlFor="epr-draft-privacy-ack">
                <input
                  id="epr-draft-privacy-ack"
                  type="checkbox"
                  checked={draft.privacyAck}
                  onChange={(e) => updateDraftField('privacyAck', e.target.checked)}
                  aria-invalid={Boolean(errors.privacyAck)}
                />
                <span>
                  I understand this note stays local in my browser, does not submit an application, and does not certify legal compliance.
                </span>
              </label>
              {errors.privacyAck && (
                <p className="epr-error-text" role="alert">{errors.privacyAck}</p>
              )}
            </div>
          </div>

          <div className="epr-actions-row">
            <button type="submit" className="epr-btn epr-btn--primary">
              Generate redacted note
            </button>
            <button type="button" className="epr-btn" onClick={handleSaveLocal}>
              Save locally
            </button>
            <button type="button" className="epr-btn" onClick={handleCopyNote}>
              Copy note
            </button>
            <button type="button" className="epr-btn" onClick={handlePrint}>
              Print note
            </button>
            <button type="button" className="epr-btn" onClick={handleClear}>
              Clear draft
            </button>
          </div>
        </form>

        {feedback && (
          <p className="epr-muted" role="status" aria-live="polite" style={{ marginTop: 12 }}>
            {feedback}
          </p>
        )}

        {previewResult && (
          <div>
            <pre className="epr-note-preview" aria-label="Redacted local verification note preview">
              {previewResult.text}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
