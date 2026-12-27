/**
 * @file CaseTrackerPanel.jsx
 * @description Local-only, privacy-safe encroachment case-stage tracker for
 * Issue #6482. Strictly separates user-entered notes (`officiallyConfirmed: false`)
 * from official government dockets and guards private landholder & complainant data.
 */

import { useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CASE_STAGES,
  DEFAULT_REFERENCE_DATE,
  PRIVACY_SAFE_SAMPLE_CASES,
  STATE_PROFILES,
} from './catalog.js';
import { buildPrivacySafeExport, validateCaseEntry } from './engine.js';
import { scanSensitiveText } from './privacy.js';

const EMPTY_FORM = {
  maskedReference: '',
  title: '',
  stateCode: 'KL',
  districtName: 'Kollam',
  authorityName: 'State Wetland Authority Kerala (SWAK)',
  stageId: 'observation_logged',
  submittedDate: '',
  lastUpdatedDate: '',
  sanitizedNotes: '',
};

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getStageLabel(stageId) {
  return CASE_STAGES.find((s) => s.id === stageId)?.label || stageId;
}

export default function CaseTrackerPanel({
  entries,
  onEntriesChange,
  onClearAll,
  asOfDate = DEFAULT_REFERENCE_DATE,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  const liveNotesScan = scanSensitiveText(form.sanitizedNotes);
  const liveRefScan = scanSensitiveText(form.maskedReference);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function handleStateSelect(stateCode) {
    const profile = STATE_PROFILES.find((s) => s.code === stateCode);
    setForm((prev) => ({
      ...prev,
      stateCode,
      districtName: profile?.districts[0]?.name || 'Verify locally',
      authorityName: profile?.authorityName || 'State / UT Wetland Authority',
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateCaseEntry(form, entries, asOfDate);
    if (!validation.valid) {
      setErrors(validation.errors);
      setStatusMessage('');
      return;
    }

    onEntriesChange([validation.sanitizedEntry, ...entries]);
    setForm(EMPTY_FORM);
    setErrors({});
    if (validation.redactedWarnings.length > 0) {
      setStatusMessage(
        `Saved locally with automatic privacy redaction (${validation.redactedWarnings.join(', ')}). User-entered only — not officially confirmed.`,
      );
    } else {
      setStatusMessage(
        'Saved locally in your browser. Not sent to any server or government portal.',
      );
    }
  }

  function handleLoadSamples() {
    const existingIds = new Set(entries.map((e) => e.id));
    const freshSamples = PRIVACY_SAFE_SAMPLE_CASES.filter((s) => !existingIds.has(s.id));
    if (freshSamples.length === 0) {
      setStatusMessage('Illustrative sample cases are already loaded.');
      return;
    }
    onEntriesChange([...freshSamples, ...entries]);
    setStatusMessage('Loaded privacy-safe illustrative sample cases (not real dockets).');
  }

  function handleStageAdvance(entryId, nextStageId) {
    const updated = entries.map((entry) =>
      entry.id === entryId
        ? {
            ...entry,
            stageId: nextStageId,
            lastUpdatedDate: asOfDate,
          }
        : entry,
    );
    onEntriesChange(updated);
    setStatusMessage('Updated local case stage. Confirm official status on the government portal.');
  }

  function handleDelete(entryId) {
    onEntriesChange(entries.filter((entry) => entry.id !== entryId));
    setStatusMessage('Removed local entry.');
  }

  function handleExport(format) {
    const content = buildPrivacySafeExport(entries, format);
    const mime =
      format === 'csv'
        ? 'text/csv;charset=utf-8'
        : format === 'txt'
          ? 'text/plain;charset=utf-8'
          : 'application/json;charset=utf-8';
    triggerDownload(`wetland-case-tracker-redacted.${format}`, content, mime);
    setStatusMessage(`Exported privacy-safe ${format.toUpperCase()} summary.`);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <div className="werg-banner werg-banner--privacy" role="note">
        <p className="werg-banner__title">Privacy-Safe Local Case-Stage Tracker</p>
        <p>
          Entries stay strictly in your browser&apos;s local storage and are marked{' '}
          <strong>User-entered · Not officially confirmed</strong>. Never enter full Aadhaar/PAN
          numbers, OTPs, phone numbers, emails, bank details, high-precision private GPS coordinates,
          or private landholder/complainant names.
        </p>
      </div>

      <section className="werg-card" aria-labelledby="werg-tracker-form-title">
        <div className="werg-actions-row" style={{ justifyContent: 'space-between' }}>
          <h2 id="werg-tracker-form-title">Add a local case-stage note</h2>
          <button type="button" className="werg-btn" onClick={handleLoadSamples}>
            Load privacy-safe sample cases
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="werg-grid">
            <div className="werg-field">
              <label htmlFor="werg-ref-input">Masked reference code *</label>
              <input
                id="werg-ref-input"
                type="text"
                value={form.maskedReference}
                onChange={(e) => handleChange('maskedReference', e.target.value)}
                placeholder="e.g. SWAK-****-204"
                aria-invalid={Boolean(errors.maskedReference || liveRefScan.hasSensitiveData)}
                aria-describedby="werg-ref-hint werg-ref-err"
              />
              <p id="werg-ref-hint" className="werg-hint">
                Mask middle digits with <code>****</code>. Do not paste unmasked IDs.
              </p>
              {(errors.maskedReference || liveRefScan.hasSensitiveData) && (
                <p id="werg-ref-err" className="werg-error" role="alert">
                  {errors.maskedReference ||
                    `Sensitive data detected: ${liveRefScan.flags.map((f) => f.label).join(', ')}.`}
                </p>
              )}
            </div>

            <div className="werg-field">
              <label htmlFor="werg-title-input">Short factual title *</label>
              <input
                id="werg-title-input"
                type="text"
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="e.g. Debris dumping near culvert edge"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'werg-title-err' : undefined}
              />
              {errors.title && (
                <p id="werg-title-err" className="werg-error" role="alert">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="werg-field">
              <label htmlFor="werg-tracker-state">State / UT</label>
              <select
                id="werg-tracker-state"
                value={form.stateCode}
                onChange={(e) => handleStateSelect(e.target.value)}
              >
                {STATE_PROFILES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="werg-field">
              <label htmlFor="werg-tracker-district">District / local office</label>
              <input
                id="werg-tracker-district"
                type="text"
                value={form.districtName}
                onChange={(e) => handleChange('districtName', e.target.value)}
              />
            </div>

            <div className="werg-field">
              <label htmlFor="werg-stage-select">Current case stage</label>
              <select
                id="werg-stage-select"
                value={form.stageId}
                onChange={(e) => handleChange('stageId', e.target.value)}
              >
                {CASE_STAGES.map((stage) => (
                  <option key={stage.id} value={stage.id}>
                    {stage.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="werg-field">
              <label htmlFor="werg-sub-date">Submitted date (YYYY-MM-DD)</label>
              <input
                id="werg-sub-date"
                type="date"
                value={form.submittedDate}
                onChange={(e) => handleChange('submittedDate', e.target.value)}
                aria-invalid={Boolean(errors.submittedDate)}
              />
              {errors.submittedDate && (
                <p className="werg-error" role="alert">{errors.submittedDate}</p>
              )}
            </div>

            <div className="werg-field">
              <label htmlFor="werg-upd-date">Last updated date (YYYY-MM-DD)</label>
              <input
                id="werg-upd-date"
                type="date"
                value={form.lastUpdatedDate}
                onChange={(e) => handleChange('lastUpdatedDate', e.target.value)}
                aria-invalid={Boolean(errors.lastUpdatedDate)}
              />
              {errors.lastUpdatedDate && (
                <p className="werg-error" role="alert">{errors.lastUpdatedDate}</p>
              )}
            </div>
          </div>

          <div className="werg-field">
            <label htmlFor="werg-notes-input">Factual progress notes (auto-redacted on save)</label>
            <textarea
              id="werg-notes-input"
              rows={3}
              value={form.sanitizedNotes}
              onChange={(e) => handleChange('sanitizedNotes', e.target.value)}
              placeholder="Summarize public milestones or published notice dates only. Avoid names, phone numbers, Aadhaar, PAN, or exact home/nesting GPS."
              aria-describedby="werg-notes-warning"
            />
            {liveNotesScan.hasSensitiveData ? (
              <p id="werg-notes-warning" className="werg-error" role="alert">
                Privacy safeguard: the following will be redacted automatically before saving —{' '}
                {liveNotesScan.flags.map((f) => f.label).join(', ')}.
              </p>
            ) : (
              <p id="werg-notes-warning" className="werg-hint">
                Personal contact info and labeled landholder/complainant names are automatically scrubbed on save and export.
              </p>
            )}
          </div>

          <div className="werg-actions-row">
            <button type="submit" className="werg-btn werg-btn--primary">
              Save local tracking note
            </button>
            {statusMessage && (
              <span role="status" aria-live="polite" className="werg-hint">
                {statusMessage}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="werg-card" aria-labelledby="werg-saved-cases-title">
        <div className="werg-actions-row" style={{ justifyContent: 'space-between' }}>
          <h2 id="werg-saved-cases-title">Saved local entries ({entries.length})</h2>
          <div className="werg-actions-row werg-no-print">
            <button type="button" className="werg-btn" onClick={() => handleExport('json')} disabled={entries.length === 0}>
              Export JSON
            </button>
            <button type="button" className="werg-btn" onClick={() => handleExport('csv')} disabled={entries.length === 0}>
              Export CSV
            </button>
            <button type="button" className="werg-btn" onClick={() => handleExport('txt')} disabled={entries.length === 0}>
              Export TXT
            </button>
            {entries.length > 0 && (
              <button type="button" className="werg-btn werg-btn--danger" onClick={onClearAll}>
                Clear all local data
              </button>
            )}
          </div>
        </div>

        {entries.length === 0 ? (
          <EmptyState
            title="No local case entries saved yet"
            message="Add a masked reference above after filing through an official authority portal, or load privacy-safe illustrative sample cases to explore the workflow."
            actionLabel="Load privacy-safe sample cases"
            onAction={handleLoadSamples}
            provenanceNote="Local browser storage only. Nothing is submitted to any government portal."
          />
        ) : (
          <div className="werg-grid--two">
            {entries.map((entry) => (
              <article key={entry.id} className="werg-card">
                <div className="werg-badge-row">
                  <span className="werg-badge werg-badge--neutral">
                    {entry.maskedReference}
                  </span>
                  <span className="werg-badge werg-badge--incomplete">
                    {entry.isIllustrativeSample
                      ? 'Illustrative sample · Not real docket'
                      : 'User-entered · Not officially confirmed'}
                  </span>
                </div>
                <h3>{entry.title}</h3>
                <p>
                  <strong>Authority:</strong> {entry.authorityName} ({entry.stateCode} ·{' '}
                  {entry.districtName})
                </p>
                <p>
                  <strong>Stage:</strong> {getStageLabel(entry.stageId)}
                </p>
                <p>
                  <strong>Dates:</strong> Submitted {entry.submittedDate || 'Not entered'} ·
                  Updated {entry.lastUpdatedDate || 'Not entered'}
                </p>
                {entry.sanitizedNotes && <p>{entry.sanitizedNotes}</p>}
                <div className="werg-field werg-no-print">
                  <label htmlFor={`stage-${entry.id}`}>Update local stage</label>
                  <select
                    id={`stage-${entry.id}`}
                    value={entry.stageId}
                    onChange={(e) => handleStageAdvance(entry.id, e.target.value)}
                  >
                    {CASE_STAGES.map((stage) => (
                      <option key={stage.id} value={stage.id}>
                        {stage.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="werg-actions-row werg-no-print">
                  <button
                    type="button"
                    className="werg-btn werg-btn--danger"
                    onClick={() => handleDelete(entry.id)}
                  >
                    Remove entry
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="werg-card" aria-labelledby="werg-lifecycle-title">
        <h2 id="werg-lifecycle-title">Statutory encroachment case lifecycle guide</h2>
        <div className="werg-stage-rail">
          {CASE_STAGES.map((stage) => (
            <article key={stage.id} className="werg-stage-card">
              <h3>{stage.label}</h3>
              <p>{stage.plainMeaning}</p>
              <p>
                <strong>Next step:</strong> {stage.citizenNextStep}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
