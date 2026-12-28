/**
 * @file TakebackGuidancePanels.jsx
 * @description Modular sub-panels for Authority & Producer Take-Back Routing,
 * Official Registration References & Handover Receipt Checklist, and the
 * Local Misleading Collection Claim Report Draft Builder (#6478).
 */

import { useMemo, useState } from 'react';
import {
  AUDIENCE_PROFILES,
  DEPARTMENT_VARIATIONS,
  MISLEADING_CLAIM_CATEGORIES,
  RECEIPT_CHECKLIST_ITEMS,
  REGISTRATION_REFERENCE_ITEMS,
  STATE_OPTIONS,
} from './catalog.js';
import {
  buildLocalReportSummary,
  evaluateReceiptReadiness,
  groupRulesByJurisdiction,
  routeAuthorityGuidance,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from './storage.js';

const EMPTY_REPORT_DRAFT = {
  category: '',
  state: '',
  district: '',
  observedDate: '2026-12-28',
  claimedEntity: '',
  referenceNote: '',
  claimUrl: '',
  summary: '',
};

export function AuthorityNavigatorPanel({ onJumpToRoutes }) {
  const [audience, setAudience] = useState('household');
  const [state, setState] = useState('All India');
  const [district, setDistrict] = useState('');
  const [department, setDepartment] = useState('general_environment');

  const guidance = useMemo(
    () => routeAuthorityGuidance({ audience, state, district, department }),
    [audience, state, district, department],
  );
  const ruleGroups = useMemo(() => groupRulesByJurisdiction(), []);

  return (
    <div className="etn-stack">
      <section className="etn-card" aria-labelledby="etn-route-finder-heading">
        <h2 id="etn-route-finder-heading">1. Identify Your Authority &amp; Take-Back Obligations</h2>
        <p className="etn-muted">
          Select who you are, your location, and department context. All rules and dates link to
          official government portals.
        </p>

        <div className="etn-grid etn-grid--2">
          <div className="etn-field">
            <label htmlFor="etn-audience">Who is handing over e-waste?</label>
            <select
              id="etn-audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
            >
              {AUDIENCE_PROFILES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="etn-field">
            <label htmlFor="etn-nav-state">State / Union Territory</label>
            <select id="etn-nav-state" value={state} onChange={(e) => setState(e.target.value)}>
              {STATE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="etn-field">
            <label htmlFor="etn-nav-district">District / City (optional)</label>
            <input
              id="etn-nav-district"
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="e.g., Pune, Bengaluru Urban"
              maxLength={80}
            />
          </div>

          <div className="etn-field">
            <label htmlFor="etn-nav-dept">Department / Channel Context</label>
            <select
              id="etn-nav-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              {DEPARTMENT_VARIATIONS.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="etn-card etn-card--accent" aria-labelledby="etn-guidance-result-heading">
        <div className="etn-card-head">
          <h3 id="etn-guidance-result-heading">{guidance.audience.label}</h3>
          <span className="etn-badge etn-badge--verified">
            [OK] EPR Portal Registration Required:{' '}
            {guidance.audience.eprPortalRegistrationRequired ? 'Yes' : 'No'}
          </span>
        </div>
        <p>{guidance.audience.summary}</p>

        <div className="etn-callout">
          <strong>Authority Chain:</strong> {guidance.audience.authorityPath}
          <br />
          <strong>Regulator for {guidance.state}:</strong>{' '}
          <a
            href={safeHttpUrl(guidance.stateAuthority.portalUrl)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {guidance.stateAuthority.authorityName}
          </a>
          <br />
          <span className="etn-muted">{guidance.stateAuthority.regionalNote}</span>
        </div>

        <div className="etn-callout">
          <strong>Department Variation ({guidance.department.label}):</strong>{' '}
          {guidance.department.guidance}
        </div>

        <div className="etn-grid etn-grid--2">
          <div>
            <h4>Key Obligations</h4>
            <ul className="etn-list">
              {guidance.audience.keyObligations.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Documents to Keep</h4>
            <ul className="etn-list">
              {guidance.audience.documentsToKeep.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>

        <h4>Recommended Step-by-Step Path</h4>
        <ol className="etn-list etn-list--ordered">
          {guidance.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <div className="etn-actions">
          <button
            type="button"
            className="etn-btn etn-btn--primary"
            onClick={() => onJumpToRoutes?.({ audience, state })}
          >
            View sample routes for {guidance.audience.shortLabel} ({guidance.state})
          </button>
          <a
            className="etn-btn"
            href={safeHttpUrl(guidance.stateAuthority.secondaryPortalUrl)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open CPCB EPR Portal
          </a>
        </div>

        <p className="etn-meta">
          Last verified: {guidance.audience.lastVerifiedAt} &middot; {guidance.officialStatusNote}
        </p>
      </section>

      <section className="etn-card" aria-labelledby="etn-rules-heading">
        <h3 id="etn-rules-heading">2. Rules Separated by Jurisdiction Tier</h3>
        <div className="etn-stack">
          {ruleGroups.map((group) => (
            <div key={group.id} className="etn-subpanel">
              <h4>{group.label}</h4>
              <ul className="etn-rule-list">
                {group.rules.map((rule) => (
                  <li key={rule.id} className="etn-rule-item">
                    <div className="etn-card-head">
                      <strong>{rule.title}</strong>
                      <span className="etn-badge etn-badge--verified">
                        [OK] Effective {rule.effectiveDate}
                      </span>
                    </div>
                    <p>{rule.summary}</p>
                    <p className="etn-meta">
                      Verified: {rule.lastVerifiedAt} &middot;{' '}
                      <a
                        href={safeHttpUrl(rule.sourceUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Official source
                      </a>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ReceiptAndRegistrationPanel() {
  const savedInitial = useMemo(() => loadLocalDraft('receipt_checklist'), []);
  const [checkedIds, setCheckedIds] = useState(
    Array.isArray(savedInitial?.draft?.checkedIds) ? savedInitial.draft.checkedIds : [],
  );
  const [saveMessage, setSaveMessage] = useState('');

  const readiness = useMemo(() => evaluateReceiptReadiness(checkedIds), [checkedIds]);

  function toggleItem(id) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSaveMessage('');
  }

  function handleSaveChecklist() {
    const res = saveLocalDraft({ checkedIds }, 'receipt_checklist');
    setSaveMessage(`Saved locally (${res.storageMode}) — nothing was sent online.`);
  }

  function handleResetChecklist() {
    setCheckedIds([]);
    clearLocalDraft('receipt_checklist');
    setSaveMessage('Checklist cleared.');
  }

  return (
    <div className="etn-stack">
      <section className="etn-card" aria-labelledby="etn-reg-refs-heading">
        <h2 id="etn-reg-refs-heading">Official Registration References</h2>
        <p className="etn-muted">
          Understand what authorization references mean under the E-Waste (Management) Rules, 2022.
          Always confirm live status directly on CPCB / SPCB portals.
        </p>

        <div className="etn-grid etn-grid--3">
          {REGISTRATION_REFERENCE_ITEMS.map((item) => (
            <article key={item.id} className="etn-subpanel">
              <h3>{item.title}</h3>
              <p className="etn-meta">
                <strong>Issued by:</strong> {item.issuedBy}
              </p>
              <p>
                <strong>Who needs it:</strong> {item.whoNeedsIt}
              </p>
              <p>
                <strong>What to check:</strong> {item.whatToCheck}
              </p>
              <p className="etn-warning-note">{item.caveat}</p>
              <a
                href={safeHttpUrl(item.officialPortalUrl)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Verify on official portal
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="etn-card" aria-labelledby="etn-receipt-heading">
        <div className="etn-card-head">
          <h2 id="etn-receipt-heading">Handover Receipt Readiness Checklist</h2>
          <span
            className={`etn-badge ${readiness.isReady ? 'etn-badge--verified' : 'etn-badge--warning'}`}
          >
            {readiness.isReady ? '[OK] Ready for handover' : '[PARTIAL] Checks remaining'} (
            {readiness.completedRequired}/{readiness.requiredCount} required)
          </span>
        </div>

        <ul className="etn-checklist">
          {RECEIPT_CHECKLIST_ITEMS.map((item) => (
            <li key={item.id} className="etn-checklist-item">
              <label>
                <input
                  type="checkbox"
                  checked={checkedIds.includes(item.id)}
                  onChange={() => toggleItem(item.id)}
                />
                <span>
                  <strong>{item.label}</strong>{' '}
                  <span className="etn-meta">
                    ({item.stage} &middot; {item.required ? 'Required' : 'Optional'})
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>

        <div className="etn-actions">
          <button type="button" className="etn-btn etn-btn--primary" onClick={handleSaveChecklist}>
            Save checklist locally
          </button>
          <button type="button" className="etn-btn" onClick={handleResetChecklist}>
            Clear checklist
          </button>
          <button type="button" className="etn-btn" onClick={() => window.print()}>
            Print checklist
          </button>
        </div>

        {saveMessage && (
          <p className="etn-meta" role="status" aria-live="polite">
            {saveMessage}
          </p>
        )}
      </section>
    </div>
  );
}

export function MisleadingClaimReportPanel() {
  const saved = useMemo(() => loadLocalDraft('misleading_claim_draft'), []);
  const [draft, setDraft] = useState(saved?.draft ? { ...EMPTY_REPORT_DRAFT, ...saved.draft } : EMPTY_REPORT_DRAFT);
  const [submittedPreview, setSubmittedPreview] = useState(null);
  const [feedback, setFeedback] = useState('');

  const liveSummary = useMemo(() => buildLocalReportSummary(draft), [draft]);

  function updateField(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setFeedback('');
  }

  function handleBuildDraft(event) {
    event.preventDefault();
    const summary = buildLocalReportSummary(draft);
    setSubmittedPreview(summary);
    if (!summary.valid) {
      setFeedback('Fix the highlighted fields before saving your local report summary.');
      return;
    }
    const savedResult = saveLocalDraft(draft, 'misleading_claim_draft');
    const redactedNote =
      savedResult.redactedFields.length > 0
        ? ` Sensitive values were automatically redacted from: ${savedResult.redactedFields.join(', ')}.`
        : '';
    setFeedback(
      `Local report draft saved (${savedResult.storageMode}). NOT submitted to any government portal.${redactedNote}`,
    );
  }

  function handleClear() {
    setDraft(EMPTY_REPORT_DRAFT);
    setSubmittedPreview(null);
    clearLocalDraft('misleading_claim_draft');
    setFeedback('Draft cleared.');
  }

  const errors = submittedPreview ? submittedPreview.fieldErrors : {};

  return (
    <div className="etn-stack">
      <section className="etn-card" aria-labelledby="etn-report-heading">
        <h2 id="etn-report-heading">Misleading Collection Claim — Local Report Draft Builder</h2>
        <p className="etn-muted">
          Prepare a privacy-redacted summary to attach when filing your own grievance with the
          State PCB/PCC, CPCB, or CPGRAMS. <strong>This form does NOT submit anything online.</strong>{' '}
          Never enter OTPs, passwords, Aadhaar/PAN, bank/UPI details, phone numbers, or device
          serial/IMEI numbers.
        </p>

        {liveSummary.privacyWarnings.length > 0 && (
          <div className="etn-alert etn-alert--warning" role="alert">
            <strong>Privacy protection warning:</strong>
            <ul className="etn-list">
              {liveSummary.privacyWarnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleBuildDraft} noValidate className="etn-stack">
          <div className="etn-grid etn-grid--2">
            <div className="etn-field">
              <label htmlFor="etn-rpt-category">Claim Category *</label>
              <select
                id="etn-rpt-category"
                value={draft.category}
                onChange={(e) => updateField('category', e.target.value)}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'etn-rpt-category-err' : undefined}
              >
                <option value="">Select a misleading claim type</option>
                {MISLEADING_CLAIM_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              {errors.category && (
                <span id="etn-rpt-category-err" className="etn-error-text">
                  {errors.category}
                </span>
              )}
            </div>

            <div className="etn-field">
              <label htmlFor="etn-rpt-state">State / UT *</label>
              <select
                id="etn-rpt-state"
                value={draft.state}
                onChange={(e) => updateField('state', e.target.value)}
                aria-invalid={Boolean(errors.state)}
                aria-describedby={errors.state ? 'etn-rpt-state-err' : undefined}
              >
                <option value="">Select State / UT</option>
                {STATE_OPTIONS.filter((s) => s !== 'All India').map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.state && (
                <span id="etn-rpt-state-err" className="etn-error-text">
                  {errors.state}
                </span>
              )}
            </div>

            <div className="etn-field">
              <label htmlFor="etn-rpt-district">District / City *</label>
              <input
                id="etn-rpt-district"
                type="text"
                value={draft.district}
                onChange={(e) => updateField('district', e.target.value)}
                placeholder="e.g., Pune"
                aria-invalid={Boolean(errors.district)}
                aria-describedby={errors.district ? 'etn-rpt-district-err' : undefined}
              />
              {errors.district && (
                <span id="etn-rpt-district-err" className="etn-error-text">
                  {errors.district}
                </span>
              )}
            </div>

            <div className="etn-field">
              <label htmlFor="etn-rpt-date">Date Observed (YYYY-MM-DD) *</label>
              <input
                id="etn-rpt-date"
                type="date"
                value={draft.observedDate}
                onChange={(e) => updateField('observedDate', e.target.value)}
                aria-invalid={Boolean(errors.observedDate)}
                aria-describedby={errors.observedDate ? 'etn-rpt-date-err' : undefined}
              />
              {errors.observedDate && (
                <span id="etn-rpt-date-err" className="etn-error-text">
                  {errors.observedDate}
                </span>
              )}
            </div>

            <div className="etn-field">
              <label htmlFor="etn-rpt-entity">Claimed Organisation / Flyer Name *</label>
              <input
                id="etn-rpt-entity"
                type="text"
                value={draft.claimedEntity}
                onChange={(e) => updateField('claimedEntity', e.target.value)}
                placeholder="Name printed on pamphlet, signage, or message"
                aria-invalid={Boolean(errors.claimedEntity)}
                aria-describedby={errors.claimedEntity ? 'etn-rpt-entity-err' : undefined}
              />
              {errors.claimedEntity && (
                <span id="etn-rpt-entity-err" className="etn-error-text">
                  {errors.claimedEntity}
                </span>
              )}
            </div>

            <div className="etn-field">
              <label htmlFor="etn-rpt-ref">Non-Sensitive Reference Note (optional)</label>
              <input
                id="etn-rpt-ref"
                type="text"
                value={draft.referenceNote}
                onChange={(e) => updateField('referenceNote', e.target.value)}
                placeholder="e.g., list edition month or booth label (no IDs/phones)"
              />
            </div>
          </div>

          <div className="etn-field">
            <label htmlFor="etn-rpt-url">Public Listing URL (optional, http/https only)</label>
            <input
              id="etn-rpt-url"
              type="url"
              value={draft.claimUrl}
              onChange={(e) => updateField('claimUrl', e.target.value)}
              placeholder="https://example.org/listing"
              aria-invalid={Boolean(errors.claimUrl)}
              aria-describedby={errors.claimUrl ? 'etn-rpt-url-err' : undefined}
            />
            {errors.claimUrl && (
              <span id="etn-rpt-url-err" className="etn-error-text">
                {errors.claimUrl}
              </span>
            )}
          </div>

          <div className="etn-field">
            <label htmlFor="etn-rpt-summary">What Happened? *</label>
            <textarea
              id="etn-rpt-summary"
              rows={4}
              value={draft.summary}
              onChange={(e) => updateField('summary', e.target.value)}
              placeholder="Describe the authorization claim made, whether a receipt was refused, or why the claim appears misleading (at least 15 characters)."
              aria-invalid={Boolean(errors.summary)}
              aria-describedby={errors.summary ? 'etn-rpt-summary-err' : undefined}
            />
            {errors.summary && (
              <span id="etn-rpt-summary-err" className="etn-error-text">
                {errors.summary}
              </span>
            )}
          </div>

          <div className="etn-actions">
            <button type="submit" className="etn-btn etn-btn--primary">
              Generate &amp; save local draft
            </button>
            <button type="button" className="etn-btn" onClick={handleClear}>
              Clear draft
            </button>
          </div>
        </form>

        {feedback && (
          <p className="etn-meta" role="status" aria-live="polite">
            {feedback}
          </p>
        )}
      </section>

      {submittedPreview && submittedPreview.valid && (
        <section className="etn-card etn-card--accent" aria-labelledby="etn-preview-heading">
          <div className="etn-card-head">
            <h3 id="etn-preview-heading">{submittedPreview.label}</h3>
            <button type="button" className="etn-btn" onClick={() => window.print()}>
              Print summary
            </button>
          </div>
          <dl className="etn-dl">
            <div>
              <dt>Category</dt>
              <dd>{submittedPreview.categoryLabel}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>
                {submittedPreview.district}, {submittedPreview.state}
              </dd>
            </div>
            <div>
              <dt>Observed Date</dt>
              <dd>{submittedPreview.observedDate}</dd>
            </div>
            <div>
              <dt>Claimed Entity</dt>
              <dd>{submittedPreview.claimedEntity}</dd>
            </div>
            <div>
              <dt>Redacted Summary</dt>
              <dd>{submittedPreview.summary}</dd>
            </div>
          </dl>
          <h4>Official Escalation Channels</h4>
          <ul className="etn-list">
            {submittedPreview.escalationChannels.map((ch) => (
              <li key={ch.url}>
                <a href={safeHttpUrl(ch.url)} target="_blank" rel="noopener noreferrer">
                  {ch.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
