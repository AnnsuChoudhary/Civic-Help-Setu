/**
 * @file NoticeAndDraftSection.jsx
 * @description Renders the applicable dust-control measures & steps guide and
 * the authority-routing + privacy-safe local complaint-preparation draft builder.
 * Never claims to submit complaints or verify legal compliance.
 */

import { useMemo, useState } from 'react';
import {
  DEFAULT_AS_OF_DATE,
  DEPARTMENT_OPTIONS,
  DUST_CONTROL_MEASURES,
  OFFICIAL_SOURCE_REFERENCES,
  STATE_OPTIONS,
} from './catalog.js';
import { buildPrintableDraftSummary, evaluateRecordFreshness, resolveComplaintChannels } from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { validateComplaintDraft } from './schema.js';
import { deleteLocalDraft, loadLocalDrafts, saveLocalDraft } from './storage.js';

function createEmptyDraft(defaultDate) {
  return {
    state: 'DL',
    district: 'Central Delhi',
    department: 'municipal',
    wardOrCorridor: '',
    observedDate: defaultDate || DEFAULT_AS_OF_DATE,
    observationSummary: '',
    userReferenceNote: '',
    priorComplaintNote: '',
    externalUrl: '',
    privacyConfirmed: false,
  };
}

export function DustControlsGuideSection({ asOfDate = DEFAULT_AS_OF_DATE }) {
  const sourceById = useMemo(
    () => new Map(OFFICIAL_SOURCE_REFERENCES.map((src) => [src.id, src])),
    [],
  );

  return (
    <section className="dcm-section" aria-labelledby="dcm-controls-heading">
      <h2 id="dcm-controls-heading">Applicable Dust-Control Measures &amp; Verification Steps</h2>
      <p className="dcm-muted">
        Plain-language summary of common construction-site and roadside dust controls across Indian urban
        jurisdictions. Applicability depends on plot size, city/state rules, and active GRAP/seasonal orders —
        always confirm the active threshold directly on the linked official portal.
      </p>

      <div className="dcm-card-grid">
        {DUST_CONTROL_MEASURES.map((measure) => {
          const source = sourceById.get(measure.sourceId);
          const safeUrl = source ? safeHttpUrl(source.url) : '';
          const freshness = source ? evaluateRecordFreshness(source, asOfDate) : null;
          return (
            <article key={measure.id} className="dcm-card">
              <div className="dcm-card__top">
                <span className="dcm-badge dcm-badge--neutral">{measure.category}</span>
                <span className="dcm-badge dcm-badge--verified">
                  <span aria-hidden="true">✓</span> Scope: {measure.jurisdictionScope}
                </span>
              </div>
              <h3 className="dcm-card__title">{measure.title}</h3>
              <p className="dcm-card__body">{measure.plainExplanation}</p>
              <p className="dcm-card__meta">
                <strong>What to check:</strong> {measure.requiredCheck}
              </p>
              <div className="dcm-tag-row">
                {measure.applicableStages.map((stage) => (
                  <span key={stage} className="dcm-chip">
                    {stage}
                  </span>
                ))}
              </div>
              <div className="dcm-card__footer">
                {safeUrl ? (
                  <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="dcm-link">
                    Official source: {source.authority}
                  </a>
                ) : (
                  <span className="dcm-muted">Official URL unavailable</span>
                )}
                <span className="dcm-date">
                  Last verified: {measure.lastVerifiedAt}
                  {freshness?.isStale ? ' (Stale — re-check)' : ''}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <div className="dcm-callout dcm-callout--info">
        <h3>Key Transition Note: C&amp;D Waste Rules 2016 → 2025</h3>
        <p>
          The <strong>Environment (Construction and Demolition) Waste Management Rules, 2025</strong>{' '}
          (G.S.R. 219(E)) were notified on <strong>2 April 2025</strong> and entered into force on{' '}
          <strong>1 April 2026</strong>, superseding the 2016 rules. Check the Official Sources &amp; Rules tab for
          both the active 2025 notification and the archived 2016 reference.
        </p>
      </div>
    </section>
  );
}

export function AuthorityAndDraftSection({ asOfDate = DEFAULT_AS_OF_DATE }) {
  const [routeState, setRouteState] = useState('DL');
  const [routeDistrict, setRouteDistrict] = useState('ALL');
  const [routeDept, setRouteDept] = useState('all');

  const [draft, setDraft] = useState(() => createEmptyDraft(asOfDate));
  const [errors, setErrors] = useState({});
  const [savedDrafts, setSavedDrafts] = useState(() => loadLocalDrafts());
  const [statusMessage, setStatusMessage] = useState('');
  const [previewResult, setPreviewResult] = useState(null);

  const selectedStateObj = useMemo(
    () => STATE_OPTIONS.find((s) => s.code === routeState) || STATE_OPTIONS[0],
    [routeState],
  );

  const draftStateObj = useMemo(
    () => STATE_OPTIONS.find((s) => s.code === draft.state) || STATE_OPTIONS[0],
    [draft.state],
  );

  const matchedChannels = useMemo(
    () =>
      resolveComplaintChannels(
        { state: routeState, district: routeDistrict, department: routeDept },
        OFFICIAL_SOURCE_REFERENCES,
        asOfDate,
      ),
    [routeState, routeDistrict, routeDept, asOfDate],
  );

  const draftChannels = useMemo(
    () =>
      resolveComplaintChannels(
        { state: draft.state, district: draft.district, department: draft.department },
        OFFICIAL_SOURCE_REFERENCES,
        asOfDate,
      ),
    [draft.state, draft.district, draft.department, asOfDate],
  );

  function updateDraftField(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleSaveDraft(event) {
    event.preventDefault();
    const validation = validateComplaintDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      setStatusMessage('Please fix the highlighted fields before saving your local preparation draft.');
      return;
    }

    const result = saveLocalDraft(draft);
    setSavedDrafts(result.drafts);
    const summary = buildPrintableDraftSummary(draft, draftChannels);
    setPreviewResult(summary);
    setErrors({});

    const redactedNotice =
      result.redactedFields.length > 0
        ? ` Sensitive values were redacted from: ${result.redactedFields.join(', ')}.`
        : '';

    setStatusMessage(
      result.persisted
        ? `Saved locally in browser storage only (NOT submitted to any government portal).${redactedNotice}`
        : `Saved in session memory only (storage unavailable; NOT submitted to any government portal).${redactedNotice}`,
    );
  }

  function handlePreviewOnly() {
    const validation = validateComplaintDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      setStatusMessage('Please fix the highlighted fields before generating a redacted summary.');
      return;
    }
    setErrors({});
    const summary = buildPrintableDraftSummary(draft, draftChannels);
    setPreviewResult(summary);
    setStatusMessage('Generated redacted local summary. Nothing has been transmitted or submitted.');
  }

  function handleDeleteDraft(draftId) {
    const updated = deleteLocalDraft(draftId);
    setSavedDrafts(updated);
    setStatusMessage('Removed local draft from browser storage.');
  }

  return (
    <div className="dcm-stack">
      <section className="dcm-section" aria-labelledby="dcm-authority-finder-heading">
        <h2 id="dcm-authority-finder-heading">Find the Right Official Authority &amp; Required Documents</h2>
        <p className="dcm-muted">
          State, district, and department responsibilities vary. Select your jurisdiction below to see official
          public complaint channels, required preparation details, and last-verified portal links.
        </p>

        <div className="dcm-filter-grid">
          <div className="dcm-field">
            <label htmlFor="dcm-route-state">State / UT</label>
            <select
              id="dcm-route-state"
              value={routeState}
              onChange={(e) => {
                setRouteState(e.target.value);
                setRouteDistrict('ALL');
              }}
            >
              {STATE_OPTIONS.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="dcm-field">
            <label htmlFor="dcm-route-district">District / City</label>
            <select
              id="dcm-route-district"
              value={routeDistrict}
              onChange={(e) => setRouteDistrict(e.target.value)}
            >
              <option value="ALL">All districts in {selectedStateObj.label}</option>
              {selectedStateObj.districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>
          <div className="dcm-field">
            <label htmlFor="dcm-route-department">Department / Agency</label>
            <select
              id="dcm-route-department"
              value={routeDept}
              onChange={(e) => setRouteDept(e.target.value)}
            >
              <option value="all">All relevant departments</option>
              {DEPARTMENT_OPTIONS.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dcm-card-grid">
          {matchedChannels.map((channel) => (
            <article key={channel.id} className="dcm-card">
              <div className="dcm-card__top">
                <span className="dcm-badge dcm-badge--verified">
                  <span aria-hidden="true">✓</span> {channel.department.replace('_', ' ')}
                </span>
                {channel.isFallbackMatch && (
                  <span className="dcm-badge dcm-badge--warning">
                    <span aria-hidden="true">?</span> Fallback match — confirm locally
                  </span>
                )}
              </div>
              <h3 className="dcm-card__title">{channel.authorityName}</h3>
              <p className="dcm-card__body">{channel.channelScope}</p>
              <div className="dcm-sublist">
                <strong>Prepare before visiting the portal:</strong>
                <ul>
                  {channel.requiredDocs.map((doc) => (
                    <li key={doc}>{doc}</li>
                  ))}
                </ul>
              </div>
              <div className="dcm-card__footer">
                {channel.sourceUrl ? (
                  <a
                    href={channel.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dcm-link"
                  >
                    Open official portal: {channel.sourceUrl}
                  </a>
                ) : (
                  <span className="dcm-muted">Official URL unavailable</span>
                )}
                <span className="dcm-date">
                  Last verified: {channel.sourceLastVerifiedAt || 'Unavailable'}
                  {channel.freshness?.isStale ? ' (Stale)' : ''}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="dcm-section" aria-labelledby="dcm-draft-heading">
        <h2 id="dcm-draft-heading">Privacy-Safe Local Complaint Preparation Draft</h2>
        <div className="dcm-callout dcm-callout--warning">
          <p>
            <strong>Local preparation only:</strong> This form does <strong>not</strong> submit a complaint to any
            government portal, does <strong>not</strong> verify eligibility or violations, and stores drafts only on
            this device after automatic PII redaction (phones, emails, Aadhaar/PAN, vehicle plates, GPS coordinates,
            and local tracking IDs).
          </p>
        </div>

        <form className="dcm-form" onSubmit={handleSaveDraft} noValidate>
          <div className="dcm-filter-grid">
            <div className="dcm-field">
              <label htmlFor="dcm-draft-state">State / UT</label>
              <select
                id="dcm-draft-state"
                value={draft.state}
                onChange={(e) => {
                  const nextState = e.target.value;
                  const match = STATE_OPTIONS.find((s) => s.code === nextState);
                  updateDraftField('state', nextState);
                  updateDraftField('district', match?.districts[0] || '');
                }}
                aria-invalid={Boolean(errors.state)}
                aria-describedby={errors.state ? 'dcm-err-state' : undefined}
              >
                {STATE_OPTIONS.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
              {errors.state && (
                <p id="dcm-err-state" className="dcm-error" role="alert">
                  {errors.state}
                </p>
              )}
            </div>

            <div className="dcm-field">
              <label htmlFor="dcm-draft-district">District / City</label>
              <select
                id="dcm-draft-district"
                value={draft.district}
                onChange={(e) => updateDraftField('district', e.target.value)}
              >
                {draftStateObj.districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="dcm-field">
              <label htmlFor="dcm-draft-dept">Department</label>
              <select
                id="dcm-draft-dept"
                value={draft.department}
                onChange={(e) => updateDraftField('department', e.target.value)}
                aria-invalid={Boolean(errors.department)}
                aria-describedby={errors.department ? 'dcm-err-dept' : undefined}
              >
                {DEPARTMENT_OPTIONS.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.label}
                  </option>
                ))}
              </select>
              {errors.department && (
                <p id="dcm-err-dept" className="dcm-error" role="alert">
                  {errors.department}
                </p>
              )}
            </div>
          </div>

          <div className="dcm-filter-grid">
            <div className="dcm-field">
              <label htmlFor="dcm-draft-corridor">Ward / Sector &amp; Public Road Landmark</label>
              <input
                id="dcm-draft-corridor"
                type="text"
                value={draft.wardOrCorridor}
                onChange={(e) => updateDraftField('wardOrCorridor', e.target.value)}
                placeholder="e.g., Ward 104, near Sample Bus Shelter (no home address)"
                aria-invalid={Boolean(errors.wardOrCorridor)}
                aria-describedby={errors.wardOrCorridor ? 'dcm-err-corridor' : undefined}
              />
              {errors.wardOrCorridor && (
                <p id="dcm-err-corridor" className="dcm-error" role="alert">
                  {errors.wardOrCorridor}
                </p>
              )}
            </div>

            <div className="dcm-field">
              <label htmlFor="dcm-draft-date">Observation date</label>
              <input
                id="dcm-draft-date"
                type="date"
                value={draft.observedDate}
                onChange={(e) => updateDraftField('observedDate', e.target.value)}
                aria-invalid={Boolean(errors.observedDate)}
                aria-describedby={errors.observedDate ? 'dcm-err-date' : undefined}
              />
              {errors.observedDate && (
                <p id="dcm-err-date" className="dcm-error" role="alert">
                  {errors.observedDate}
                </p>
              )}
            </div>
          </div>

          <div className="dcm-field">
            <label htmlFor="dcm-draft-summary">Factual observation (unverified citizen note)</label>
            <textarea
              id="dcm-draft-summary"
              rows={4}
              value={draft.observationSummary}
              onChange={(e) => updateDraftField('observationSummary', e.target.value)}
              placeholder="Describe visible dust controls neutrally (e.g., barrier sheet torn along footpath edge, uncovered rubble beside storm drain)."
              aria-invalid={Boolean(errors.observationSummary)}
              aria-describedby={errors.observationSummary ? 'dcm-err-summary' : undefined}
            />
            {errors.observationSummary && (
              <p id="dcm-err-summary" className="dcm-error" role="alert">
                {errors.observationSummary}
              </p>
            )}
          </div>

          <div className="dcm-filter-grid">
            <div className="dcm-field">
              <label htmlFor="dcm-draft-ref">Optional notice / complaint reference (auto-redacted)</label>
              <input
                id="dcm-draft-ref"
                type="text"
                value={draft.userReferenceNote}
                onChange={(e) => updateDraftField('userReferenceNote', e.target.value)}
                placeholder="e.g., Notice date or public display board note"
              />
            </div>

            <div className="dcm-field">
              <label htmlFor="dcm-draft-url">Optional public notice URL (query params stripped)</label>
              <input
                id="dcm-draft-url"
                type="url"
                value={draft.externalUrl}
                onChange={(e) => updateDraftField('externalUrl', e.target.value)}
                placeholder="https://..."
                aria-invalid={Boolean(errors.externalUrl)}
                aria-describedby={errors.externalUrl ? 'dcm-err-url' : undefined}
              />
              {errors.externalUrl && (
                <p id="dcm-err-url" className="dcm-error" role="alert">
                  {errors.externalUrl}
                </p>
              )}
            </div>
          </div>

          <div className="dcm-checkbox-row">
            <input
              id="dcm-draft-privacy"
              type="checkbox"
              checked={draft.privacyConfirmed}
              onChange={(e) => updateDraftField('privacyConfirmed', e.target.checked)}
              aria-invalid={Boolean(errors.privacyConfirmed)}
              aria-describedby={errors.privacyConfirmed ? 'dcm-err-privacy' : undefined}
            />
            <label htmlFor="dcm-draft-privacy">
              I confirm no home addresses, personal contacts, faces, or vehicle number plates are intentionally
              included in this draft.
            </label>
          </div>
          {errors.privacyConfirmed && (
            <p id="dcm-err-privacy" className="dcm-error" role="alert">
              {errors.privacyConfirmed}
            </p>
          )}

          <div className="dcm-toolbar">
            <button type="submit" className="dcm-btn dcm-btn--primary">
              Save local draft (redacted)
            </button>
            <button type="button" className="dcm-btn" onClick={handlePreviewOnly}>
              Preview redacted summary
            </button>
            <button
              type="button"
              className="dcm-btn"
              onClick={() => {
                setDraft(createEmptyDraft(asOfDate));
                setErrors({});
                setPreviewResult(null);
                setStatusMessage('Cleared draft form.');
              }}
            >
              Clear form
            </button>
          </div>

          {statusMessage && (
            <p className="dcm-status-msg" role="status" aria-live="polite">
              {statusMessage}
            </p>
          )}
        </form>

        {previewResult && (
          <div className="dcm-preview">
            <h3>Redacted Preparation Summary (Not Submitted)</h3>
            <pre className="dcm-pre">{previewResult.text}</pre>
          </div>
        )}

        {savedDrafts.length > 0 && (
          <div className="dcm-saved-drafts">
            <h3>Saved Local Drafts ({savedDrafts.length})</h3>
            <ul className="dcm-list">
              {savedDrafts.map((item) => (
                <li key={item.id} className="dcm-list-item">
                  <div>
                    <strong>{item.wardOrCorridor}</strong> —{' '}
                    <span className="dcm-badge dcm-badge--neutral">
                      <span aria-hidden="true">○</span> Unverified local draft
                    </span>
                    <p className="dcm-muted">{item.observationSummary}</p>
                    <small className="dcm-date">
                      {item.state} / {item.district || 'All'} • Observed: {item.observedDate}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="dcm-btn"
                    onClick={() => handleDeleteDraft(item.id)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
