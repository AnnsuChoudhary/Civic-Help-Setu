/**
 * @file ProcessAndKnowledgeGuide.jsx
 * @description Accessible workflow for official PBR access/correction steps,
 * authority routing, required documents, and privacy-safe local draft preparation
 * (strictly non-submitting, with automatic PII & sensitive-location redaction).
 */

import { useMemo, useState } from 'react';
import {
  ACCESS_AND_CORRECTION_PROCESSES,
  COMMUNITY_KNOWLEDGE_GUIDANCE,
  DEFAULT_AS_OF_DATE,
  OFFICIAL_SOURCE_REFERENCES,
  STATE_OPTIONS,
} from './catalog.js';
import { buildPrintableDraftSummary, recommendAuthorityPath } from './engine.js';
import { redactDraftObject, safeHttpUrl } from './privacy.js';
import { validateRequestDraft } from './schema.js';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from './storage.js';

const EMPTY_DRAFT = {
  requestType: 'inspect_pbr',
  state: 'Kerala',
  district: '',
  committeeRef: '',
  observedDate: DEFAULT_AS_OF_DATE,
  requestSummary: '',
  speciesOrHabitatNote: '',
  evidenceNote: '',
  userRefNote: '',
  externalUrl: '',
  involvesCommunityKnowledge: false,
  communityConsentConfirmed: false,
  officialStatus: 'local_draft_unverified',
};

export function ProcessGuideSection({ asOfDate = DEFAULT_AS_OF_DATE, initialDraftState = null }) {
  const [draft, setDraft] = useState(() => {
    if (initialDraftState) return { ...EMPTY_DRAFT, ...initialDraftState };
    const saved = loadLocalDraft('default');
    return saved?.draft ? { ...EMPTY_DRAFT, ...saved.draft } : EMPTY_DRAFT;
  });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [redactedFields, setRedactedFields] = useState([]);
  const [printableSummary, setPrintableSummary] = useState('');

  const authority = useMemo(
    () =>
      recommendAuthorityPath({
        state: draft.state,
        requestType: draft.requestType,
        sources: OFFICIAL_SOURCE_REFERENCES,
      }),
    [draft.state, draft.requestType],
  );

  function updateField(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleSaveDraft(e) {
    e.preventDefault();
    const result = validateRequestDraft(draft);
    if (!result.valid) {
      setErrors(result.errors);
      setNotice('Please resolve the highlighted validation errors before saving your local draft.');
      return;
    }

    const { draft: cleanDraft, redactedFields: masked } = redactDraftObject(draft);
    const saved = saveLocalDraft(cleanDraft, 'default');
    setDraft(cleanDraft);
    setRedactedFields(masked);
    setErrors({});
    setPrintableSummary(buildPrintableDraftSummary(cleanDraft, asOfDate));
    setNotice(
      masked.length > 0
        ? `Saved locally (${saved.storageMode}) as an unverified draft. Sensitive values were automatically redacted from: ${masked.join(', ')}. Nothing was submitted to any government portal.`
        : `Saved locally (${saved.storageMode}) as an unverified draft. Nothing was submitted to any government portal.`,
    );
  }

  function handleClear() {
    clearLocalDraft('default');
    setDraft({ ...EMPTY_DRAFT, observedDate: asOfDate });
    setErrors({});
    setRedactedFields([]);
    setPrintableSummary('');
    setNotice('Local draft cleared from this device.');
  }

  return (
    <div className="bpd-section-stack">
      <div className="bpd-callout bpd-callout--info" role="note">
        <h3>Official access, correction &amp; escalation pathways</h3>
        <p>
          Follow the statutory steps below to contact the right authority directly. Every workflow
          here is informational only — Civic Help Setu <strong>never submits applications</strong>,
          never verifies statutory eligibility, and never treats your local notes as official case
          status.
        </p>
      </div>

      <div className="bpd-card-grid">
        {ACCESS_AND_CORRECTION_PROCESSES.map((proc) => {
          const safeUrl = safeHttpUrl(proc.sourceUrl);
          return (
            <article key={proc.id} className="bpd-card">
              <div className="bpd-card__header">
                <h3>{proc.title}</h3>
                <span className="bpd-badge bpd-badge--verified">[OFFICIAL] Last verified: {proc.lastVerifiedAt}</span>
              </div>
              <p className="bpd-meta">
                <strong>Authority:</strong> {proc.targetAuthority}
              </p>
              <p>{proc.applicableWhen}</p>
              <h4>Step-by-step process</h4>
              <ol className="bpd-ordered-list">
                {proc.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <h4>Documents to prepare</h4>
              <ul className="bpd-list">
                {proc.requiredDocuments.map((doc) => (
                  <li key={doc}>{doc}</li>
                ))}
              </ul>
              <p className="bpd-subtle">{proc.notes}</p>
              {safeUrl && (
                <a className="bpd-link" href={safeUrl} target="_blank" rel="noopener noreferrer">
                  Verify current instructions on official portal
                </a>
              )}
            </article>
          );
        })}
      </div>

      <section className="bpd-card bpd-card--form" aria-labelledby="bpd-draft-heading">
        <div className="bpd-card__header">
          <h3 id="bpd-draft-heading">Prepare a privacy-safe local request draft (not submitted)</h3>
          <span className="bpd-badge bpd-badge--warning">[LOCAL DRAFT] Unverified</span>
        </div>
        <p className="bpd-subtle">
          Use this optional scratchpad to organize details before writing to your BMC or State
          Biodiversity Board. Personal identifiers (phone, email, Aadhaar, PAN), OTPs, bank/UPI/IFSC,
          application reference IDs, and GPS coordinates of sensitive habitats are automatically
          redacted before saving.
        </p>

        <div className="bpd-authority-box" role="region" aria-label="Recommended authority pathway">
          <h4>Recommended official authority for your selection</h4>
          <p>
            <strong>Start with:</strong> {authority.primaryAuthority}
          </p>
          <p>
            <strong>Escalation chain:</strong> {authority.escalationPath}
          </p>
          <p className="bpd-subtle">{authority.note}</p>
          {authority.portalUrl && (
            <a
              className="bpd-link"
              href={authority.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open official reference: {authority.portalLabel}
            </a>
          )}
        </div>

        <form className="bpd-form" onSubmit={handleSaveDraft} noValidate>
          <div className="bpd-form-grid">
            <label className="bpd-field">
              <span>Request purpose *</span>
              <select
                value={draft.requestType}
                onChange={(e) => updateField('requestType', e.target.value)}
                aria-invalid={Boolean(errors.requestType)}
              >
                <option value="inspect_pbr">Inspect or request a copy of a published PBR</option>
                <option value="correct_pbr">Request a factual correction or update in a PBR</option>
                <option value="missing_bmc">Enquire about missing BMC / unverified register</option>
              </select>
              {errors.requestType && <span className="bpd-error" role="alert">{errors.requestType}</span>}
            </label>

            <label className="bpd-field">
              <span>State / UT *</span>
              <select
                value={draft.state}
                onChange={(e) => updateField('state', e.target.value)}
                aria-invalid={Boolean(errors.state)}
              >
                <option value="">Select a State / UT</option>
                {STATE_OPTIONS.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              {errors.state && <span className="bpd-error" role="alert">{errors.state}</span>}
            </label>

            <label className="bpd-field">
              <span>District (optional)</span>
              <input
                type="text"
                value={draft.district}
                onChange={(e) => updateField('district', e.target.value)}
                placeholder="e.g. Ernakulam"
              />
            </label>

            <label className="bpd-field">
              <span>Observation / request date *</span>
              <input
                type="date"
                value={draft.observedDate}
                onChange={(e) => updateField('observedDate', e.target.value)}
                aria-invalid={Boolean(errors.observedDate)}
              />
              {errors.observedDate && <span className="bpd-error" role="alert">{errors.observedDate}</span>}
            </label>
          </div>

          <label className="bpd-field">
            <span>Local body or BMC name *</span>
            <input
              type="text"
              value={draft.committeeRef}
              onChange={(e) => updateField('committeeRef', e.target.value)}
              placeholder="e.g. Example Gram Panchayat BMC"
              aria-invalid={Boolean(errors.committeeRef)}
            />
            {errors.committeeRef && <span className="bpd-error" role="alert">{errors.committeeRef}</span>}
          </label>

          <label className="bpd-field">
            <span>What do you want to view, verify, or correct? *</span>
            <textarea
              rows={3}
              value={draft.requestSummary}
              onChange={(e) => updateField('requestSummary', e.target.value)}
              placeholder="Describe the factual item clearly. Avoid personal IDs, phone numbers, healer names, or exact GPS coordinates of rare species."
              aria-invalid={Boolean(errors.requestSummary)}
            />
            {errors.requestSummary && <span className="bpd-error" role="alert">{errors.requestSummary}</span>}
          </label>

          <div className="bpd-form-grid">
            <label className="bpd-field">
              <span>Generalized habitat / species note (optional)</span>
              <input
                type="text"
                value={draft.speciesOrHabitatNote}
                onChange={(e) => updateField('speciesOrHabitatNote', e.target.value)}
                placeholder="Broad habitat type only (no exact GPS)"
              />
            </label>

            <label className="bpd-field">
              <span>Your local diary / reference note (redacted automatically)</span>
              <input
                type="text"
                value={draft.userRefNote}
                onChange={(e) => updateField('userRefNote', e.target.value)}
                placeholder="Optional personal note (not official status)"
              />
            </label>
          </div>

          <label className="bpd-field">
            <span>Optional public reference URL (http/https only)</span>
            <input
              type="url"
              value={draft.externalUrl}
              onChange={(e) => updateField('externalUrl', e.target.value)}
              placeholder="https://..."
              aria-invalid={Boolean(errors.externalUrl)}
            />
            {errors.externalUrl && <span className="bpd-error" role="alert">{errors.externalUrl}</span>}
          </label>

          <label className="bpd-checkbox">
            <input
              type="checkbox"
              checked={draft.involvesCommunityKnowledge}
              onChange={(e) => updateField('involvesCommunityKnowledge', e.target.checked)}
            />
            <span>This draft references traditional or community-held knowledge</span>
          </label>

          {draft.involvesCommunityKnowledge && (
            <div className="bpd-field">
              <label className="bpd-checkbox bpd-checkbox--warn">
                <input
                  type="checkbox"
                  checked={draft.communityConsentConfirmed}
                  onChange={(e) => updateField('communityConsentConfirmed', e.target.checked)}
                  aria-invalid={Boolean(errors.communityConsentConfirmed)}
                />
                <span>
                  I confirm that the knowledge holders gave Prior Informed Consent (PIC) to note
                  this summary, and no secret or unconsented remedies are included.
                </span>
              </label>
              {errors.communityConsentConfirmed && (
                <span className="bpd-error" role="alert">{errors.communityConsentConfirmed}</span>
              )}
            </div>
          )}

          <div className="bpd-form-actions">
            <button type="submit" className="bpd-btn bpd-btn--primary">
              Validate &amp; save redacted local draft
            </button>
            <button type="button" className="bpd-btn" onClick={handleClear}>
              Clear local draft
            </button>
            {printableSummary && (
              <button
                type="button"
                className="bpd-btn"
                onClick={() => typeof window !== 'undefined' && window.print?.()}
              >
                Print redacted summary
              </button>
            )}
          </div>
        </form>

        {notice && (
          <div className="bpd-callout bpd-callout--status" role="status" aria-live="polite">
            <p>{notice}</p>
            {redactedFields.length > 0 && (
              <p className="bpd-subtle">
                Redacted fields: <strong>{redactedFields.join(', ')}</strong>
              </p>
            )}
          </div>
        )}

        {printableSummary && (
          <div className="bpd-summary-box">
            <h4>Redacted local draft preview (not an official submission)</h4>
            <pre>{printableSummary}</pre>
          </div>
        )}
      </section>
    </div>
  );
}

export function CommunityKnowledgeSection() {
  const tkdlSource = OFFICIAL_SOURCE_REFERENCES.find((s) => s.id === 'src-tkdl');
  const tkdlUrl = safeHttpUrl(tkdlSource?.url);

  return (
    <div className="bpd-section-stack">
      <div className="bpd-callout bpd-callout--warning" role="note">
        <h3>Responsible handling of community &amp; traditional knowledge</h3>
        <p>
          People’s Biodiversity Registers document living biodiversity and local knowledge held by
          communities, farmers, fisherfolk, forest dwellers, and traditional practitioners. Treat
          community knowledge with care, consent, and confidentiality — public curiosity never
          overrides custodian rights.
        </p>
      </div>

      <div className="bpd-card-grid">
        {COMMUNITY_KNOWLEDGE_GUIDANCE.map((item) => (
          <article key={item.id} className="bpd-card">
            <div className="bpd-card__header">
              <h3>{item.title}</h3>
              <span className="bpd-badge bpd-badge--neutral">{item.level}</span>
            </div>
            <p>{item.summary}</p>
            <h4>Do</h4>
            <ul className="bpd-list">
              {item.doItems.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <h4>Avoid</h4>
            <ul className="bpd-list bpd-list--avoid">
              {item.avoidItems.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {tkdlUrl && (
        <div className="bpd-card">
          <h3>Official prior-art reference: Traditional Knowledge Digital Library (TKDL)</h3>
          <p className="bpd-subtle">
            Authority: {tkdlSource.authority} · Last verified: {tkdlSource.lastVerifiedAt}
          </p>
          <p>{tkdlSource.summary}</p>
          <a className="bpd-link" href={tkdlUrl} target="_blank" rel="noopener noreferrer">
            Visit TKDL official website
          </a>
        </div>
      )}
    </div>
  );
}
