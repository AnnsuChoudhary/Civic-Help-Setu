/**
 * @file ComplaintDraftBuilder.jsx
 * @description Local-only, non-submitting complaint note builder with strict
 * validation, complainant anonymity/location-masking privacy controls, automatic
 * PII/secret/reference redaction, and printable summary preview.
 */

import { useMemo, useState } from 'react';
import {
  POLLUTION_CATEGORIES,
  STATE_AUTHORITY_DIRECTORY,
} from './catalog.js';
import { buildRedactedDraftSummary, resolveAuthorityRoute } from './engine.js';
import { redactComplaintDraft, safeHttpUrl } from './privacy.js';
import { validateComplaintDraft } from './schema.js';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from './storage.js';

const DEFAULT_DRAFT = {
  state: 'Maharashtra',
  district: 'Pune',
  category: 'stack_smoke',
  observedDate: '2026-12-27',
  timeWindow: 'Evening / Night',
  landmarkNote: '',
  unitHint: '',
  observationSummary: '',
  evidenceNote: '',
  priorComplaintRef: '',
  complainantLabel: '',
  keepAnonymous: true,
  maskExactLocation: true,
  noPriorResponse: false,
  evidenceSafetyConfirmed: false,
};

export default function ComplaintDraftBuilder() {
  const [draft, setDraft] = useState(() => {
    const saved = loadLocalDraft('default');
    return saved?.draft ? { ...DEFAULT_DRAFT, ...saved.draft } : DEFAULT_DRAFT;
  });
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [summaryPreview, setSummaryPreview] = useState('');

  const stateEntry = useMemo(
    () => STATE_AUTHORITY_DIRECTORY.find((s) => s.state === draft.state) || STATE_AUTHORITY_DIRECTORY[0],
    [draft.state],
  );

  const liveRoute = useMemo(
    () =>
      resolveAuthorityRoute({
        state: draft.state,
        district: draft.district,
        category: draft.category,
        noPriorResponse: draft.noPriorResponse,
      }),
    [draft.state, draft.district, draft.category, draft.noPriorResponse],
  );

  const liveRedactionCheck = useMemo(() => redactComplaintDraft(draft), [draft]);

  const updateField = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleStateChange = (nextState) => {
    const entry = STATE_AUTHORITY_DIRECTORY.find((s) => s.state === nextState);
    setDraft((prev) => ({
      ...prev,
      state: nextState,
      district: entry?.districts?.[0] || '',
    }));
  };

  const handleSave = (event) => {
    event.preventDefault();
    const validation = validateComplaintDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      setStatusMessage('Please fix the highlighted fields before saving your local note.');
      setSummaryPreview('');
      return;
    }

    setErrors({});
    const saved = saveLocalDraft(draft, 'default');
    setDraft(saved.payload.draft);
    setSummaryPreview(buildRedactedDraftSummary(saved.payload.draft));
    const redactedNote =
      saved.redactedFields.length > 0
        ? ` Automatic privacy redaction masked: ${saved.redactedFields.join(', ')}.`
        : '';
    setStatusMessage(
      `Saved locally only (${saved.storageMode}). Official status: local_draft_unverified — NOT submitted to any government portal.${redactedNote}`,
    );
  };

  const handleClear = () => {
    clearLocalDraft('default');
    setDraft(DEFAULT_DRAFT);
    setErrors({});
    setSummaryPreview('');
    setStatusMessage('Local complaint draft cleared from this browser.');
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const officialUrl = safeHttpUrl(liveRoute.stateEntry?.url || 'https://cpcb.gov.in/');

  return (
    <section className="dapt-card" aria-labelledby="dapt-draft-heading">
      <h2 id="dapt-draft-heading" className="dapt-section-title">
        Local Complaint Note Builder (Privacy-Safe, Not Submitted)
      </h2>
      <p className="dapt-muted">
        Draft and sanitize your observations offline before filing directly on an official SPCB/PCC,
        SAMEER, CAQM, or CPGRAMS portal. Phone numbers, emails, Aadhaar/PAN, OTPs, UPI/IFSC, home GPS
        coordinates, house numbers, vehicle plates, and complaint reference IDs are automatically masked.
      </p>

      <div className="dapt-alert dapt-alert--info" role="note">
        <strong>No automatic submission:</strong> Saving this form only stores a redacted note in your
        browser (<code>local_draft_unverified</code>). It never sends data to a server or government agency.
      </div>

      <form className="dapt-form" onSubmit={handleSave} noValidate>
        <fieldset className="dapt-fieldset">
          <legend>Privacy Controls for Complainants</legend>
          <label className="dapt-checkbox-label" htmlFor="draft-anon">
            <input
              id="draft-anon"
              type="checkbox"
              checked={Boolean(draft.keepAnonymous)}
              onChange={(e) => updateField('keepAnonymous', e.target.checked)}
            />
            <span>Keep complainant name/label anonymous in local summary (recommended for public sharing)</span>
          </label>
          <label className="dapt-checkbox-label" htmlFor="draft-mask-loc">
            <input
              id="draft-mask-loc"
              type="checkbox"
              checked={Boolean(draft.maskExactLocation)}
              onChange={(e) => updateField('maskExactLocation', e.target.checked)}
            />
            <span>Prefix landmark note as area-only so exact home street/door is not implied</span>
          </label>
          {!draft.keepAnonymous && (
            <div className="dapt-field">
              <label htmlFor="draft-label">Optional local label (avoid phone/email/ID numbers)</label>
              <input
                id="draft-label"
                type="text"
                value={draft.complainantLabel}
                onChange={(e) => updateField('complainantLabel', e.target.value)}
                placeholder="e.g., Ward resident group"
              />
            </div>
          )}
        </fieldset>

        <div className="dapt-filter-grid">
          <div className="dapt-field">
            <label htmlFor="draft-state">State / UT *</label>
            <select
              id="draft-state"
              value={draft.state}
              onChange={(e) => handleStateChange(e.target.value)}
              aria-invalid={Boolean(errors.state)}
            >
              {STATE_AUTHORITY_DIRECTORY.map((entry) => (
                <option key={entry.id} value={entry.state}>
                  {entry.state} ({entry.boardCode})
                </option>
              ))}
            </select>
            {errors.state && <p className="dapt-error" role="alert">{errors.state}</p>}
          </div>

          <div className="dapt-field">
            <label htmlFor="draft-district">District *</label>
            <select
              id="draft-district"
              value={draft.district}
              onChange={(e) => updateField('district', e.target.value)}
              aria-invalid={Boolean(errors.district)}
            >
              {(stateEntry?.districts || []).map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
            {errors.district && <p className="dapt-error" role="alert">{errors.district}</p>}
          </div>

          <div className="dapt-field">
            <label htmlFor="draft-category">Pollution category *</label>
            <select
              id="draft-category"
              value={draft.category}
              onChange={(e) => updateField('category', e.target.value)}
              aria-invalid={Boolean(errors.category)}
            >
              {POLLUTION_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
            {errors.category && <p className="dapt-error" role="alert">{errors.category}</p>}
          </div>

          <div className="dapt-field">
            <label htmlFor="draft-date">Observation date (YYYY-MM-DD) *</label>
            <input
              id="draft-date"
              type="date"
              value={draft.observedDate}
              onChange={(e) => updateField('observedDate', e.target.value)}
              aria-invalid={Boolean(errors.observedDate)}
            />
            {errors.observedDate && <p className="dapt-error" role="alert">{errors.observedDate}</p>}
          </div>
        </div>

        <div className="dapt-filter-grid">
          <div className="dapt-field">
            <label htmlFor="draft-time">Observed time window</label>
            <select
              id="draft-time"
              value={draft.timeWindow}
              onChange={(e) => updateField('timeWindow', e.target.value)}
            >
              <option value="Morning (6am-12pm)">Morning (6am-12pm)</option>
              <option value="Afternoon (12pm-6pm)">Afternoon (12pm-6pm)</option>
              <option value="Evening / Night">Evening / Night</option>
              <option value="Continuous / All day">Continuous / All day</option>
            </select>
          </div>

          <div className="dapt-field">
            <label htmlFor="draft-landmark">Public landmark / area (no house number)</label>
            <input
              id="draft-landmark"
              type="text"
              value={draft.landmarkNote}
              onChange={(e) => updateField('landmarkNote', e.target.value)}
              placeholder="e.g., Near public bus stand, estate road"
            />
          </div>

          <div className="dapt-field">
            <label htmlFor="draft-unit">Estate / unit hint visible from outside (optional)</label>
            <input
              id="draft-unit"
              type="text"
              value={draft.unitHint}
              onChange={(e) => updateField('unitHint', e.target.value)}
              placeholder="e.g., Foundry cluster near Phase II gate"
            />
          </div>

          <div className="dapt-field">
            <label htmlFor="draft-ref">Prior complaint / RTI ref (auto-redacted on save)</label>
            <input
              id="draft-ref"
              type="text"
              value={draft.priorComplaintRef}
              onChange={(e) => updateField('priorComplaintRef', e.target.value)}
              placeholder="e.g., SPCB-2026-0001 (will be masked)"
            />
          </div>
        </div>

        <div className="dapt-field">
          <label htmlFor="draft-summary">Observation summary (smoke colour, odour, wind, duration) *</label>
          <textarea
            id="draft-summary"
            rows={4}
            value={draft.observationSummary}
            onChange={(e) => updateField('observationSummary', e.target.value)}
            placeholder="Describe what you safely observed from a public spot..."
            aria-invalid={Boolean(errors.observationSummary)}
          />
          {errors.observationSummary && <p className="dapt-error" role="alert">{errors.observationSummary}</p>}
        </div>

        <div className="dapt-field">
          <label htmlFor="draft-evidence">Evidence &amp; EXIF safety notes (optional)</label>
          <textarea
            id="draft-evidence"
            rows={2}
            value={draft.evidenceNote}
            onChange={(e) => updateField('evidenceNote', e.target.value)}
            placeholder="e.g., Photos taken from public road; metadata stripped before saving"
          />
        </div>

        <label className="dapt-checkbox-label" htmlFor="draft-no-response">
          <input
            id="draft-no-response"
            type="checkbox"
            checked={Boolean(draft.noPriorResponse)}
            onChange={(e) => updateField('noPriorResponse', e.target.checked)}
          />
          <span>I already complained earlier and want escalation guidance (CPCB / CPGRAMS)</span>
        </label>

        <label className="dapt-checkbox-label" htmlFor="draft-safety-confirm">
          <input
            id="draft-safety-confirm"
            type="checkbox"
            checked={Boolean(draft.evidenceSafetyConfirmed)}
            onChange={(e) => updateField('evidenceSafetyConfirmed', e.target.checked)}
          />
          <span>I confirm observations were recorded from a safe public location without trespassing or confrontation *</span>
        </label>
        {errors.evidenceSafetyConfirmed && (
          <p className="dapt-error" role="alert">{errors.evidenceSafetyConfirmed}</p>
        )}

        {liveRedactionCheck.redactedFields.length > 0 && (
          <p className="dapt-privacy-hint" role="status" aria-live="polite">
            Privacy shield ready: sensitive values will be masked in{' '}
            <strong>{liveRedactionCheck.redactedFields.join(', ')}</strong> when saved.
          </p>
        )}

        <div className="dapt-actions">
          <button type="submit" className="dapt-btn dapt-btn--primary">
            Save Redacted Local Note
          </button>
          <button type="button" className="dapt-btn" onClick={handlePrint}>
            Print Summary
          </button>
          <button type="button" className="dapt-btn dapt-btn--ghost" onClick={handleClear}>
            Clear Local Draft
          </button>
          {officialUrl && (
            <a href={officialUrl} target="_blank" rel="noopener noreferrer" className="dapt-link">
              Official portal: {liveRoute.primaryAuthority}
            </a>
          )}
        </div>
      </form>

      {statusMessage && (
        <div className="dapt-alert dapt-alert--info" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      {summaryPreview && (
        <div className="dapt-summary-box">
          <h3>Redacted Local Summary Preview</h3>
          <pre>{summaryPreview}</pre>
        </div>
      )}
    </section>
  );
}
