import { useMemo, useState } from 'react';
import {
  CORRECTION_FIELDS,
  DIRECTORY_META,
  OFFICIAL_SOURCES,
} from './catalog.js';
import { buildCorrectionPacket, resolveAuthority } from './engine.js';
import {
  detectSensitiveRedactions,
  maskReferenceId,
  safeOfficialUrl,
} from './privacy.js';
import { validateCorrectionDraft } from './schema.js';
import {
  clearCorrectionDrafts,
  deleteCorrectionDraft,
  loadCorrectionDrafts,
  saveCorrectionDraft,
} from './storage.js';

const INITIAL_DRAFT = {
  shelterId: '',
  submitterRole: 'local_official',
  section: 'accessibility',
  observedDate: DIRECTORY_META.referenceDate,
  referenceId: '',
  currentIssue: '',
  proposedCorrection: '',
  evidenceUrl: '',
  privacyConfirmed: false,
};

export default function CorrectionWorkflow({
  shelters = [],
  prefillShelterId = '',
  onSelectShelter = null,
}) {
  const [draft, setDraft] = useState(() => ({
    ...INITIAL_DRAFT,
    shelterId: prefillShelterId || shelters[0]?.id || '',
  }));
  const [activePrefill, setActivePrefill] = useState(prefillShelterId);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savedDrafts, setSavedDrafts] = useState(() => loadCorrectionDrafts());
  const [feedback, setFeedback] = useState('');
  const [lastPacket, setLastPacket] = useState(null);
  const [copiedId, setCopiedId] = useState('');

  // Sync shelter selection cleanly when user jumps from a shelter card
  if (prefillShelterId && prefillShelterId !== activePrefill) {
    setActivePrefill(prefillShelterId);
    setDraft((prev) => ({ ...prev, shelterId: prefillShelterId }));
  }

  const selectedShelter = useMemo(
    () => shelters.find((s) => s.id === draft.shelterId) || null,
    [shelters, draft.shelterId],
  );

  const authority = useMemo(
    () =>
      resolveAuthority({
        stateId: selectedShelter?.stateId || 'odisha',
        districtId: selectedShelter?.districtId || '',
        departmentId: selectedShelter?.departmentId || 'sdma-ddma',
        sources: OFFICIAL_SOURCES,
      }),
    [selectedShelter],
  );

  const issueRedaction = useMemo(
    () => detectSensitiveRedactions(draft.currentIssue),
    [draft.currentIssue],
  );
  const correctionRedaction = useMemo(
    () => detectSensitiveRedactions(draft.proposedCorrection),
    [draft.proposedCorrection],
  );
  const redactionTriggered = issueRedaction.changed || correctionRedaction.changed;
  const maskedRefPreview = useMemo(
    () => maskReferenceId(draft.referenceId),
    [draft.referenceId],
  );

  function updateField(name, value) {
    setDraft((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (feedback) setFeedback('');
    if (name === 'shelterId' && typeof onSelectShelter === 'function') {
      onSelectShelter(value);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const validation = validateCorrectionDraft(draft);
    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors);
      setFeedback('Please fix the highlighted fields before preparing the local draft.');
      return;
    }

    const packet = buildCorrectionPacket(draft, selectedShelter, OFFICIAL_SOURCES);
    const saved = saveCorrectionDraft({
      ...packet,
      id: `corr-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    setSavedDrafts(saved.drafts);
    setLastPacket(packet);
    setFieldErrors({});
    setFeedback(
      saved.persistedToDisk
        ? 'Redacted correction draft saved locally in your browser. It has NOT been submitted to any government portal.'
        : 'Redacted correction draft saved in session memory (browser storage unavailable). It has NOT been submitted.',
    );
  }

  function handleCopyJson(packet, id = 'latest') {
    const text = JSON.stringify(packet, null, 2);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => setCopiedId(id)).catch(() => setCopiedId(''));
    } else {
      setCopiedId(id);
    }
  }

  function handleDelete(id) {
    const next = deleteCorrectionDraft(id);
    setSavedDrafts(next);
    setFeedback('Removed local correction draft.');
  }

  function handleClearAll() {
    clearCorrectionDrafts();
    setSavedDrafts([]);
    setLastPacket(null);
    setFeedback('Cleared all local correction drafts from this browser.');
  }

  return (
    <div className="desd-panel" aria-labelledby="desd-corr-heading">
      <div className="desd-callout desd-callout--info" role="note">
        <strong>Local-only preparation workflow (no government submission):</strong>{' '}
        This form helps authorized local officials and community reviewers prepare a
        privacy-redacted correction packet to share via official SDMA / DEOC channels or
        CPGRAMS. Civic Help Setu does <strong>not</strong> verify your authority role or
        transmit data to any server.
      </div>

      <h2 id="desd-corr-heading" className="desd-section-title">
        Prepare an authority correction draft
      </h2>
      <p className="desd-lead">
        Flag outdated accessibility details, missing drinking-water tests, conflicting
        pet policies, or superseded notice versions. Personal phone numbers, emails,
        Aadhaar/PAN IDs, and reference codes are automatically masked before saving.
      </p>

      <form className="desd-form" onSubmit={handleSubmit} noValidate>
        <div className="desd-form-grid">
          <div className="desd-field">
            <label htmlFor="desd-corr-shelter">Shelter record</label>
            <select
              id="desd-corr-shelter"
              value={draft.shelterId}
              onChange={(e) => updateField('shelterId', e.target.value)}
              aria-invalid={Boolean(fieldErrors.shelterId)}
              aria-describedby={fieldErrors.shelterId ? 'desd-err-shelter' : undefined}
            >
              <option value="">Select a shelter record</option>
              {shelters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.noticeVersion})
                </option>
              ))}
            </select>
            {fieldErrors.shelterId && (
              <p id="desd-err-shelter" className="desd-field-error" role="alert">
                {fieldErrors.shelterId}
              </p>
            )}
          </div>

          <div className="desd-field">
            <label htmlFor="desd-corr-role">Your role</label>
            <select
              id="desd-corr-role"
              value={draft.submitterRole}
              onChange={(e) => updateField('submitterRole', e.target.value)}
              aria-invalid={Boolean(fieldErrors.submitterRole)}
              aria-describedby={fieldErrors.submitterRole ? 'desd-err-role' : undefined}
            >
              <option value="local_official">Authorized local official (DDMA / ULB / Health / Vet)</option>
              <option value="shelter_committee">Shelter management committee member</option>
              <option value="citizen_reviewer">Citizen / volunteer reporting a discrepancy</option>
            </select>
            {fieldErrors.submitterRole && (
              <p id="desd-err-role" className="desd-field-error" role="alert">
                {fieldErrors.submitterRole}
              </p>
            )}
          </div>

          <div className="desd-field">
            <label htmlFor="desd-corr-section">Section needing correction</label>
            <select
              id="desd-corr-section"
              value={draft.section}
              onChange={(e) => updateField('section', e.target.value)}
              aria-invalid={Boolean(fieldErrors.section)}
              aria-describedby={fieldErrors.section ? 'desd-err-section' : undefined}
            >
              {CORRECTION_FIELDS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
            {fieldErrors.section && (
              <p id="desd-err-section" className="desd-field-error" role="alert">
                {fieldErrors.section}
              </p>
            )}
          </div>

          <div className="desd-field">
            <label htmlFor="desd-corr-date">Notice or observation date</label>
            <input
              id="desd-corr-date"
              type="date"
              value={draft.observedDate}
              onChange={(e) => updateField('observedDate', e.target.value)}
              aria-invalid={Boolean(fieldErrors.observedDate)}
              aria-describedby={fieldErrors.observedDate ? 'desd-err-date' : undefined}
            />
            {fieldErrors.observedDate && (
              <p id="desd-err-date" className="desd-field-error" role="alert">
                {fieldErrors.observedDate}
              </p>
            )}
          </div>
        </div>

        <div className="desd-form-grid">
          <div className="desd-field">
            <label htmlFor="desd-corr-ref">Local notice / memo reference (optional, masked on save)</label>
            <input
              id="desd-corr-ref"
              type="text"
              placeholder="Example: DDMA-2026-0412"
              value={draft.referenceId}
              onChange={(e) => updateField('referenceId', e.target.value)}
            />
            {maskedRefPreview && (
              <p className="desd-hint">Stored as masked preview: <code>{maskedRefPreview}</code></p>
            )}
          </div>

          <div className="desd-field">
            <label htmlFor="desd-corr-url">Official notice URL (optional, https:// only)</label>
            <input
              id="desd-corr-url"
              type="url"
              placeholder="https://www.osdma.org/shelter-locations/"
              value={draft.evidenceUrl}
              onChange={(e) => updateField('evidenceUrl', e.target.value)}
              aria-invalid={Boolean(fieldErrors.evidenceUrl)}
              aria-describedby={fieldErrors.evidenceUrl ? 'desd-err-url' : undefined}
            />
            {fieldErrors.evidenceUrl && (
              <p id="desd-err-url" className="desd-field-error" role="alert">
                {fieldErrors.evidenceUrl}
              </p>
            )}
          </div>
        </div>

        <div className="desd-field">
          <label htmlFor="desd-corr-issue">What is outdated, missing, or conflicting?</label>
          <textarea
            id="desd-corr-issue"
            rows={3}
            placeholder="Describe the published mismatch without entering resident names, phones, or medical IDs."
            value={draft.currentIssue}
            onChange={(e) => updateField('currentIssue', e.target.value)}
            aria-invalid={Boolean(fieldErrors.currentIssue)}
            aria-describedby={fieldErrors.currentIssue ? 'desd-err-issue' : undefined}
          />
          {fieldErrors.currentIssue && (
            <p id="desd-err-issue" className="desd-field-error" role="alert">
              {fieldErrors.currentIssue}
            </p>
          )}
        </div>

        <div className="desd-field">
          <label htmlFor="desd-corr-proposed">Proposed correction or verification note</label>
          <textarea
            id="desd-corr-proposed"
            rows={3}
            placeholder="State the updated facility fact, inspection date, or exact question for the DEOC to confirm."
            value={draft.proposedCorrection}
            onChange={(e) => updateField('proposedCorrection', e.target.value)}
            aria-invalid={Boolean(fieldErrors.proposedCorrection)}
            aria-describedby={fieldErrors.proposedCorrection ? 'desd-err-proposed' : undefined}
          />
          {fieldErrors.proposedCorrection && (
            <p id="desd-err-proposed" className="desd-field-error" role="alert">
              {fieldErrors.proposedCorrection}
            </p>
          )}
        </div>

        {redactionTriggered && (
          <div className="desd-callout desd-callout--warning" role="status" aria-live="polite">
            <strong>Privacy redaction active:</strong> Sensitive text (such as a phone number,
            email/UPI, ID number, or reference code) was detected and will be masked before saving.
            {issueRedaction.changed && (
              <p className="desd-redaction-preview">
                <span>Masked issue preview:</span> {issueRedaction.redacted}
              </p>
            )}
            {correctionRedaction.changed && (
              <p className="desd-redaction-preview">
                <span>Masked correction preview:</span> {correctionRedaction.redacted}
              </p>
            )}
          </div>
        )}

        <div className="desd-checkbox-row">
          <input
            id="desd-corr-privacy"
            type="checkbox"
            checked={draft.privacyConfirmed}
            onChange={(e) => updateField('privacyConfirmed', e.target.checked)}
            aria-invalid={Boolean(fieldErrors.privacyConfirmed)}
            aria-describedby={fieldErrors.privacyConfirmed ? 'desd-err-privacy' : undefined}
          />
          <label htmlFor="desd-corr-privacy">
            I confirm this draft contains no resident names, Aadhaar/PAN numbers, personal phone
            numbers, or private health identities, and I understand it is saved only in my browser.
          </label>
        </div>
        {fieldErrors.privacyConfirmed && (
          <p id="desd-err-privacy" className="desd-field-error" role="alert">
            {fieldErrors.privacyConfirmed}
          </p>
        )}

        <div className="desd-actions">
          <button type="submit" className="desd-btn desd-btn--primary">
            Generate redacted local draft
          </button>
          <button
            type="button"
            className="desd-btn desd-btn--secondary"
            onClick={() => {
              setDraft({ ...INITIAL_DRAFT, shelterId: draft.shelterId });
              setFieldErrors({});
              setFeedback('');
            }}
          >
            Reset form
          </button>
        </div>

        {feedback && (
          <p className="desd-feedback" role="status" aria-live="polite">
            {feedback}
          </p>
        )}
      </form>

      {lastPacket && (
        <section className="desd-packet-card" aria-label="Generated correction draft packet">
          <div className="desd-card-header">
            <h3>Latest prepared draft (NOT SUBMITTED)</h3>
            <span className="desd-badge desd-badge--warning">
              Checksum: {lastPacket.checksum}
            </span>
          </div>
          <p className="desd-hint">
            Hand off this summary through an official portal below. Masked ref:{' '}
            <strong>{lastPacket.referenceIdMasked || 'none'}</strong>
          </p>
          <pre className="desd-code-block">{JSON.stringify(lastPacket, null, 2)}</pre>
          <div className="desd-actions">
            <button
              type="button"
              className="desd-btn desd-btn--secondary"
              onClick={() => handleCopyJson(lastPacket, 'latest')}
            >
              {copiedId === 'latest' ? 'Copied JSON' : 'Copy JSON packet'}
            </button>
          </div>
        </section>
      )}

      <section className="desd-official-handoff" aria-labelledby="desd-handoff-heading">
        <h3 id="desd-handoff-heading">Official channels to send verified updates</h3>
        <p className="desd-hint">
          For <strong>{authority.state.name} / {authority.district.name}</strong> ({authority.department.shortLabel}):
        </p>
        <ul className="desd-source-list">
          {authority.officialLinks.map((src) => {
            const href = safeOfficialUrl(src.url);
            return (
              <li key={src.id}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {src.title}
                </a>{' '}
                <span className="desd-meta">
                  ({src.jurisdiction} · Last verified {src.lastVerifiedAt})
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="desd-saved-drafts" aria-labelledby="desd-saved-heading">
        <div className="desd-card-header">
          <h3 id="desd-saved-heading">Saved local drafts ({savedDrafts.length})</h3>
          {savedDrafts.length > 0 && (
            <button
              type="button"
              className="desd-btn desd-btn--ghost"
              onClick={handleClearAll}
            >
              Clear all local drafts
            </button>
          )}
        </div>
        {savedDrafts.length === 0 ? (
          <p className="desd-hint">No correction drafts saved on this device yet.</p>
        ) : (
          <ul className="desd-draft-list">
            {savedDrafts.map((item) => (
              <li key={item.id} className="desd-draft-item">
                <div className="desd-card-header">
                  <strong>{item.shelterName}</strong>
                  <span className="desd-badge desd-badge--muted">
                    {item.submissionState}
                  </span>
                </div>
                <p className="desd-meta">
                  Section: {item.section} · Role: {item.submitterRole} · Observed: {item.observedDate || '—'} · Checksum: {item.checksum || '—'}
                </p>
                <p className="desd-small"><strong>Issue:</strong> {item.currentIssue}</p>
                <p className="desd-small"><strong>Proposed:</strong> {item.proposedCorrection}</p>
                <div className="desd-actions">
                  <button
                    type="button"
                    className="desd-btn desd-btn--secondary"
                    onClick={() => handleCopyJson(item, item.id)}
                  >
                    {copiedId === item.id ? 'Copied' : 'Copy JSON'}
                  </button>
                  <button
                    type="button"
                    className="desd-btn desd-btn--ghost"
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete draft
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
