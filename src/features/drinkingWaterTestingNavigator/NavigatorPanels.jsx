/**
 * @file NavigatorPanels.jsx
 * @description Accessible, responsive feature panels for the Drinking Water
 * Quality Testing and Contamination Response Navigator (#7281).
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  ADVISORY_TYPES,
  DEFAULT_REFERENCE_DATE,
  NOTICE_SCOPE_VALUES,
  REPORT_STAGES,
  TEST_PURPOSES,
  validateCorrectionDraft,
  validateReportEntry,
} from './schema.js';
import {
  CORRECTION_REASONS,
  ESCALATION_LADDER,
  EVIDENCE_CHECKLIST,
  IS_10500_REFERENCE_ROWS,
  ISSUE_CATEGORY_META,
  OFFICIAL_SOURCES,
  RELATED_INTERNAL_TOOLS,
  REPORT_STAGE_META,
  SAMPLE_PROTOCOLS,
  SUPPLY_SETTING_META,
} from './catalog.js';
import {
  buildComplaintDraft,
  buildCorrectionDraft,
  buildCsvExport,
  buildJsonExport,
  buildSampleHandlingPlan,
  evaluateAdvisoryGuidance,
  filterSources,
  selectTestingLabOptions,
} from './engine.js';
import { detectSensitivePatterns, redactWaterNote, safeHttpsUrl } from './privacy.js';
import { GLOSSARY_TERMS } from './translations.js';

const FRESHNESS_ICON = {
  verified: '✓',
  review_soon: '◐',
  stale: '⚠',
  conflicting: '⇄',
  expired: '⏱',
  unavailable: '✕',
  missing: '?',
};

const ADVISORY_LABELS = {
  none_checked: 'Not checked / No official notice found',
  boil_water: 'Boil water notice',
  do_not_drink: 'Do not drink notice',
  do_not_use: 'Do not use notice',
  conflicting_notices: 'Conflicting notices circulating',
  lifting_notice: 'Lifting / all-clear notice',
};

const SCOPE_LABELS = {
  unconfirmed: 'Unconfirmed scope or date',
  current_same_supply: 'Confirmed current for this exact supply area',
  expired_or_older_area: 'Covers another area or earlier period',
};

function downloadTextFile(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(href);
}

export function FreshnessBadge({ freshness }) {
  const icon = FRESHNESS_ICON[freshness.status] || '?';
  return (
    <span className={`dwt-badge dwt-badge--${freshness.badgeTone}`}>
      <span aria-hidden="true">{icon}</span> {freshness.label}
    </span>
  );
}

export function SourceCard({ source }) {
  const safeUrl = safeHttpsUrl(source.url);
  const freshness = source.freshness;
  return (
    <article className="dwt-card dwt-source-card">
      <div className="dwt-card-head">
        <h4>{source.title}</h4>
        <div className="dwt-badge-row">
          {freshness && <FreshnessBadge freshness={freshness} />}
          <span className="dwt-badge dwt-badge--neutral">
            {source.dataKind === 'illustrative_edge_case'
              ? 'Illustrative Edge Case'
              : 'Official Reference'}
          </span>
        </div>
      </div>
      <p className="dwt-meta">
        <strong>Authority:</strong> {source.authority} · <strong>Jurisdiction:</strong>{' '}
        {source.jurisdiction}
      </p>
      <p className="dwt-meta">
        <strong>Published:</strong> {source.publishedDate || 'Date not confirmed'} ·{' '}
        <strong>Last verified:</strong> {source.lastVerifiedDate || 'Missing'}
      </p>
      <p>{source.summary}</p>
      {source.limitations && (
        <p className="dwt-note">
          <strong>Scope & limitation:</strong> {source.limitations}
        </p>
      )}
      {freshness?.warning && (
        <p className="dwt-inline-warn" role="status">
          <strong>Verification warning:</strong> {freshness.warning}
        </p>
      )}
      <div className="dwt-card-actions">
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dwt-btn dwt-btn--secondary"
          >
            Open official source (external)
          </a>
        ) : (
          <span className="dwt-unavailable-label">
            Link unavailable — do not guess URL; verify directly with authority.
          </span>
        )}
      </div>
    </article>
  );
}

export function LabsAndFeesPanel({ supplySetting, issueCategory }) {
  const [isDisputedOrLegal, setIsDisputedOrLegal] = useState(false);
  const labOptions = useMemo(
    () =>
      selectTestingLabOptions({
        supplySetting,
        issueCategory,
        isDisputedOrLegal,
      }),
    [supplySetting, issueCategory, isDisputedOrLegal],
  );

  return (
    <section aria-labelledby="dwt-labs-heading" className="dwt-panel">
      <h2 id="dwt-labs-heading">Laboratory Selection & Fee Transparency</h2>
      <p>
        Ranked based on your selected supply setting and issue category. Civic Help Setu never
        invents testing fees or guaranteed turnaround times — confirm exact tariffs and active
        scope directly with the laboratory.
      </p>

      <label className="dwt-check-row">
        <input
          type="checkbox"
          checked={isDisputedOrLegal}
          onChange={(e) => setIsDisputedOrLegal(e.target.checked)}
        />
        <span>
          Results are disputed, conflicting, or needed for formal escalation / independent
          documentation (prioritizes NABL-accredited ISO/IEC 17025 laboratories)
        </span>
      </label>

      <div className="dwt-card-grid">
        {labOptions.map((lab) => (
          <article
            key={lab.id}
            className={`dwt-card ${lab.recommended ? 'dwt-card--highlight' : ''}`}
          >
            <div className="dwt-card-head">
              <h3>
                {lab.rank}. {lab.name}
              </h3>
              <span
                className={`dwt-badge ${lab.recommended ? 'dwt-badge--success' : 'dwt-badge--info'}`}
              >
                {lab.recommended ? '★ Best Match' : lab.badge}
              </span>
            </div>
            <p>
              <strong>Best for:</strong> {lab.bestFor}
            </p>
            <p>
              <strong>Fee status:</strong> {lab.feeGuidance}
            </p>
            <p>
              <strong>Turnaround SLA:</strong> {lab.turnaroundGuidance}
            </p>
            <p className="dwt-note">
              <strong>How to verify credibility:</strong> {lab.credibilityNote}
            </p>
            <div className="dwt-link-list">
              {lab.sources.map((src) => {
                const url = safeHttpsUrl(src.url);
                return url ? (
                  <a
                    key={src.id}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dwt-text-link"
                  >
                    {src.title}
                  </a>
                ) : (
                  <span key={src.id} className="dwt-unavailable-label">
                    {src.title} (no verified link)
                  </span>
                );
              })}
            </div>
          </article>
        ))}
      </div>

      <div className="dwt-callout">
        <h3>Before Paying Any Laboratory — 4-Point Verification Checklist</h3>
        <ul>
          <li>Check active NABL certificate validity date at nabl-india.org (if claiming accreditation).</li>
          <li>Confirm drinking water / IS 10500 and your exact target parameter (e.g., Arsenic or E. coli) appear in the approved scope schedule.</li>
          <li>Ask whether you must pick up a sterile or preserved lab-issued bottle before collecting the sample.</li>
          <li>Request an itemized fee quote and written Chain-of-Custody intake slip listing bottle ID, collection time, and expected report date.</li>
        </ul>
      </div>
    </section>
  );
}

export function SampleHandlingPanel({
  testPurpose,
  onChangeTestPurpose,
  isChlorinatedSupply,
  onChangeChlorinated,
}) {
  const [isStagnantPlumbingCheck, setIsStagnantPlumbingCheck] = useState(false);
  const plan = useMemo(
    () =>
      buildSampleHandlingPlan({
        testPurpose,
        isChlorinatedSupply,
        isStagnantPlumbingCheck,
      }),
    [testPurpose, isChlorinatedSupply, isStagnantPlumbingCheck],
  );

  return (
    <section aria-labelledby="dwt-sampling-heading" className="dwt-panel">
      <h2 id="dwt-sampling-heading">Official Sample-Handling Guidance</h2>
      <p>
        Improper bottles, missing preservatives, or warm delayed transport frequently invalidate
        results. Always confirm final instructions with the accepting laboratory before collecting.
      </p>

      <div className="dwt-form-grid">
        <div className="dwt-field">
          <label htmlFor="dwt-test-purpose">Test type / suspected parameter group</label>
          <select
            id="dwt-test-purpose"
            value={testPurpose}
            onChange={(e) => onChangeTestPurpose(e.target.value)}
          >
            {TEST_PURPOSES.map((key) => (
              <option key={key} value={key}>
                {SAMPLE_PROTOCOLS[key].label}
              </option>
            ))}
          </select>
        </div>

        <label className="dwt-check-row dwt-check-row--boxed">
          <input
            type="checkbox"
            checked={isChlorinatedSupply}
            onChange={(e) => onChangeChlorinated(e.target.checked)}
          />
          <span>Supply is normally chlorinated (municipal piped water)</span>
        </label>

        {testPurpose === 'heavy_metals_toxics' && (
          <label className="dwt-check-row dwt-check-row--boxed">
            <input
              type="checkbox"
              checked={isStagnantPlumbingCheck}
              onChange={(e) => setIsStagnantPlumbingCheck(e.target.checked)}
            />
            <span>Checking building plumbing metals (e.g., lead in old pipes)</span>
          </label>
        )}
      </div>

      {plan.contextualAlerts.map((alert) => (
        <div key={alert} className="dwt-banner dwt-banner--warning" role="status">
          <strong>Key sample caution:</strong> {alert}
        </div>
      ))}

      <article className="dwt-card">
        <h3>{plan.label}</h3>
        <p>
          <strong>Container:</strong> {plan.container}
        </p>
        <p>
          <strong>Volume:</strong> {plan.volumeHint}
        </p>
        <p>
          <strong>Transport & holding time:</strong> {plan.transportAndHolding}
        </p>

        <h4>Step-by-step collection checklist</h4>
        <ol className="dwt-list">
          {plan.collectionSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <h4>Common reasons labs reject samples</h4>
        <ul className="dwt-list">
          {plan.commonRejectionReasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>

        <p className="dwt-inline-warn" role="alert">
          <strong>Safety note:</strong> {plan.safetyNote}
        </p>
      </article>
    </section>
  );
}

export function LimitsAndAdvisoriesPanel({ issueCategory, referenceDate }) {
  const [advisoryType, setAdvisoryType] = useState('none_checked');
  const [noticeScope, setNoticeScope] = useState('unconfirmed');
  const [issuedDate, setIssuedDate] = useState('');

  const advisory = useMemo(
    () =>
      evaluateAdvisoryGuidance({
        advisoryType,
        noticeScope,
        issueCategory,
        issuedDate,
        referenceDate,
      }),
    [advisoryType, noticeScope, issueCategory, issuedDate, referenceDate],
  );

  return (
    <section aria-labelledby="dwt-limits-heading" className="dwt-panel">
      <h2 id="dwt-limits-heading">IS 10500:2012 Reference & Advisory Interpreter</h2>
      <div className="dwt-banner dwt-banner--warning" role="status">
        <strong>Amendment / conflict transparency:</strong> Older unamended PDFs and third-party
        tables disagree with BIS IS 10500:2012 Amendment No. 1 (June 2015) for{' '}
        <strong>Arsenic (As)</strong> and <strong>Iron (Fe)</strong>. Always verify the current
        consolidated standard directly on{' '}
        <a href="https://standards.bis.gov.in/" target="_blank" rel="noopener noreferrer">
          standards.bis.gov.in
        </a>
        .
      </div>

      <h3>Check an Official Advisory Notice</h3>
      <div className="dwt-form-grid">
        <div className="dwt-field">
          <label htmlFor="dwt-advisory-type">Official notice type seen</label>
          <select
            id="dwt-advisory-type"
            value={advisoryType}
            onChange={(e) => setAdvisoryType(e.target.value)}
          >
            {ADVISORY_TYPES.map((type) => (
              <option key={type} value={type}>
                {ADVISORY_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-notice-scope">Area & date coverage</label>
          <select
            id="dwt-notice-scope"
            value={noticeScope}
            onChange={(e) => setNoticeScope(e.target.value)}
          >
            {NOTICE_SCOPE_VALUES.map((scope) => (
              <option key={scope} value={scope}>
                {SCOPE_LABELS[scope]}
              </option>
            ))}
          </select>
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-notice-date">Notice issue date (optional)</label>
          <input
            id="dwt-notice-date"
            type="date"
            value={issuedDate}
            onChange={(e) => setIssuedDate(e.target.value)}
          />
        </div>
      </div>

      <article
        className={`dwt-banner ${
          advisory.doNotBoilForChemicals ||
          ['do_not_use', 'do_not_drink', 'conflict_warning', 'conflicting'].includes(advisory.status)
            ? 'dwt-banner--emergency'
            : 'dwt-banner--info'
        }`}
        role="status"
      >
        <h4>{advisory.headline}</h4>
        <p>{advisory.guidance}</p>
        {advisory.doNotBoilForChemicals && (
          <p>
            <strong>CRITICAL:</strong> Boiling does NOT remove arsenic, lead, fluoride, nitrate,
            pesticides, or industrial chemicals — boiling can concentrate them.
          </p>
        )}
        {advisory.warnings.length > 0 && (
          <ul className="dwt-list">
            {advisory.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
      </article>

      <h3>Key IS 10500:2012 Drinking-Water Reference Parameters</h3>
      <p className="dwt-meta">
        Reference summary only — not a live lab checker or diagnosis tool. Always keep units and
        qualifiers (&lt;, ND, below reporting limit) exactly as printed on the laboratory report.
      </p>
      <div className="dwt-table-wrap">
        <table className="dwt-table">
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Unit</th>
              <th scope="col">Acceptable Limit</th>
              <th scope="col">Permissible (No Alt. Source)</th>
              <th scope="col">Test Method</th>
              <th scope="col">Plain-Language Meaning & Conflict Note</th>
            </tr>
          </thead>
          <tbody>
            {IS_10500_REFERENCE_ROWS.map((row) => (
              <tr key={row.code}>
                <th scope="row">{row.name}</th>
                <td>{row.unit}</td>
                <td>{row.acceptable}</td>
                <td>{row.permissible}</td>
                <td>{row.testMethod}</td>
                <td>
                  <span>{row.meaning}</span>
                  {row.conflictNote && (
                    <div className="dwt-table-conflict">
                      <strong>⚠ {row.conflictNote}</strong>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DraftAndEscalationPanel({
  stateId,
  supplySetting,
  issueCategory,
  checkedEvidenceIds,
  onToggleEvidence,
  referenceDate,
}) {
  const [areaHint, setAreaHint] = useState('');
  const [observedDate, setObservedDate] = useState(referenceDate || DEFAULT_REFERENCE_DATE);
  const [symptomNotes, setSymptomNotes] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const checkedLabels = useMemo(
    () =>
      EVIDENCE_CHECKLIST.filter((item) => checkedEvidenceIds.includes(item.id)).map(
        (item) => item.label,
      ),
    [checkedEvidenceIds],
  );

  const detectedSensitive = useMemo(
    () => detectSensitivePatterns(`${areaHint}\n${symptomNotes}`),
    [areaHint, symptomNotes],
  );

  const draftText = useMemo(
    () =>
      buildComplaintDraft({
        stateId,
        supplySetting,
        issueCategory,
        areaHint,
        observedDate,
        symptomNotes,
        checkedEvidenceLabels: checkedLabels,
        referenceDate,
      }),
    [stateId, supplySetting, issueCategory, areaHint, observedDate, symptomNotes, checkedLabels, referenceDate],
  );

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(draftText);
        setCopyStatus('Redacted draft copied locally. Paste only into the official authority portal.');
      } else {
        setCopyStatus('Clipboard unavailable — select and copy the text box manually.');
      }
    } catch {
      setCopyStatus('Copy blocked — select and copy the text box manually.');
    }
  };

  return (
    <section aria-labelledby="dwt-escalation-heading" className="dwt-panel">
      <h2 id="dwt-escalation-heading">Evidence Checklist, Redacted Draft & Escalation Ladder</h2>

      <h3>1. Evidence Preparation Checklist</h3>
      <div className="dwt-checklist">
        {EVIDENCE_CHECKLIST.map((item) => (
          <label key={item.id} className="dwt-check-row">
            <input
              type="checkbox"
              checked={checkedEvidenceIds.includes(item.id)}
              onChange={() => onToggleEvidence(item.id)}
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>

      <h3>2. Build Privacy-Safe Testing Request / Complaint Draft</h3>
      <p className="dwt-meta">
        Automatically redacts emails, phone numbers, Aadhaar/PAN, GPS coordinates, OTPs, flat/door
        numbers, and utility/sample/complaint reference IDs. Never submitted externally.
      </p>

      <div className="dwt-form-grid">
        <div className="dwt-field">
          <label htmlFor="dwt-draft-area">General locality / ward landmark</label>
          <input
            id="dwt-draft-area"
            type="text"
            value={areaHint}
            onChange={(e) => setAreaHint(e.target.value)}
            placeholder="e.g., Ward 14 main standpost near park"
          />
        </div>
        <div className="dwt-field">
          <label htmlFor="dwt-draft-date">Observation date</label>
          <input
            id="dwt-draft-date"
            type="date"
            value={observedDate}
            onChange={(e) => setObservedDate(e.target.value)}
          />
        </div>
      </div>

      <div className="dwt-field">
        <label htmlFor="dwt-draft-notes">Observation notes (auto-redacted)</label>
        <textarea
          id="dwt-draft-notes"
          rows={3}
          value={symptomNotes}
          onChange={(e) => setSymptomNotes(e.target.value)}
          placeholder="Describe colour, odour, timing, or whether nearby households noticed the same issue."
        />
      </div>

      {detectedSensitive.length > 0 && (
        <div className="dwt-banner dwt-banner--warning" role="alert">
          <strong>Privacy shield active:</strong> Removed sensitive-looking content (
          {detectedSensitive.join(', ')}) from the draft below. Keep personal IDs strictly on the
          official government portal.
        </div>
      )}

      <div className="dwt-field">
        <label htmlFor="dwt-draft-preview">Generated redacted draft (not submitted)</label>
        <textarea id="dwt-draft-preview" rows={11} readOnly value={draftText} />
      </div>

      <div className="dwt-btn-row">
        <button type="button" className="dwt-btn dwt-btn--primary" onClick={handleCopy}>
          Copy Redacted Draft
        </button>
        <button
          type="button"
          className="dwt-btn dwt-btn--secondary"
          onClick={() => downloadTextFile('water-testing-request-draft.txt', draftText, 'text/plain;charset=utf-8')}
        >
          Download Draft (.txt)
        </button>
      </div>
      {copyStatus && (
        <p className="dwt-banner dwt-banner--success" role="status">
          {copyStatus}
        </p>
      )}

      <h3>3. Escalation Ladder</h3>
      <ol className="dwt-ladder">
        {ESCALATION_LADDER.map((tier) => (
          <li key={tier.step} className="dwt-card">
            <h4>
              Step {tier.step}: {tier.level}
            </h4>
            <p>
              <strong>When:</strong> {tier.when}
            </p>
            <p>
              <strong>Action:</strong> {tier.action}
            </p>
            <p className="dwt-meta">
              <strong>Timeline note:</strong> {tier.slaNote}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ReportAndResponseLogPanel({
  entries,
  stateId,
  supplySetting,
  issueCategory,
  storageBackend,
  onAddEntry,
  onUpdateEntry,
  onRemoveEntry,
  onClearAll,
  referenceDate,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [areaHint, setAreaHint] = useState('');
  const [reportedDate, setReportedDate] = useState(referenceDate || DEFAULT_REFERENCE_DATE);
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [labPathway, setLabPathway] = useState('govt_phed_ulb_lab');
  const [stage, setStage] = useState('reported_to_authority');
  const [authorityResponseNote, setAuthorityResponseNote] = useState('');
  const [remediationAction, setRemediationAction] = useState('');
  const [noSensitiveDataConfirmed, setNoSensitiveDataConfirmed] = useState(false);

  const [errors, setErrors] = useState([]);
  const [feedback, setFeedback] = useState('');

  const sensitiveFound = useMemo(
    () =>
      detectSensitivePatterns(
        `${shortLabel}\n${areaHint}\n${authorityResponseNote}\n${remediationAction}`,
      ),
    [shortLabel, areaHint, authorityResponseNote, remediationAction],
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    const candidate = {
      shortLabel,
      areaHint,
      supplySetting,
      issueCategory,
      labPathway,
      stage,
      reportedDate,
      nextFollowUpDate,
      noSensitiveDataConfirmed,
    };
    const check = validateReportEntry(candidate, referenceDate);
    if (!check.valid) {
      setErrors(check.errors);
      setFeedback('');
      return;
    }
    setErrors([]);
    const entry = {
      id: `dwt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      shortLabel: redactWaterNote(shortLabel, { max: 100, multiline: false }),
      areaHint: redactWaterNote(areaHint, { max: 120, multiline: false }),
      stateId,
      supplySetting,
      issueCategory,
      labPathway,
      stage,
      reportedDate,
      nextFollowUpDate,
      authorityResponseNote: redactWaterNote(authorityResponseNote, { max: 600, multiline: true }),
      remediationAction: redactWaterNote(remediationAction, { max: 400, multiline: true }),
      retestConfirmed: false,
      noSensitiveDataConfirmed: true,
      dataKind: 'local_draft_unverified',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onAddEntry(entry);
    setShortLabel('');
    setAreaHint('');
    setNextFollowUpDate('');
    setAuthorityResponseNote('');
    setRemediationAction('');
    setNoSensitiveDataConfirmed(false);
    setFeedback('Saved locally on this device (redacted before saving). Nothing was submitted externally.');
  };

  return (
    <section aria-labelledby="dwt-log-heading" className="dwt-panel">
      <h2 id="dwt-log-heading">Local Record of Reports, Lab Status & Remediation</h2>
      <p className="dwt-meta">
        Stored locally in{' '}
        <strong>{storageBackend === 'localStorage' ? 'browser localStorage' : 'temporary session memory'}</strong>.
        No data leaves this device. Do NOT paste personal names, phone numbers, Aadhaar, or private
        ticket/consumer IDs.
      </p>

      <form onSubmit={handleSubmit} noValidate className="dwt-card">
        <h3>Add Report or Follow-Up Entry</h3>

        {errors.length > 0 && (
          <div className="dwt-banner dwt-banner--error" role="alert">
            <strong>Please fix the following before saving:</strong>
            <ul className="dwt-list">
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {sensitiveFound.length > 0 && (
          <div className="dwt-banner dwt-banner--warning" role="alert">
            <strong>Auto-redaction preview:</strong> Detected {sensitiveFound.join(', ')} — these
            will be redacted automatically when saved.
          </div>
        )}

        <div className="dwt-form-grid">
          <div className="dwt-field">
            <label htmlFor="dwt-log-label">Water-point short label *</label>
            <input
              id="dwt-log-label"
              type="text"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
              placeholder="e.g., North market standpost"
            />
          </div>

          <div className="dwt-field">
            <label htmlFor="dwt-log-area">General ward / locality *</label>
            <input
              id="dwt-log-area"
              type="text"
              value={areaHint}
              onChange={(e) => setAreaHint(e.target.value)}
              placeholder="e.g., Ward 8 east lane"
            />
          </div>

          <div className="dwt-field">
            <label htmlFor="dwt-log-date">Report / observation date *</label>
            <input
              id="dwt-log-date"
              type="date"
              value={reportedDate}
              onChange={(e) => setReportedDate(e.target.value)}
            />
          </div>

          <div className="dwt-field">
            <label htmlFor="dwt-log-next">Next follow-up date (optional)</label>
            <input
              id="dwt-log-next"
              type="date"
              value={nextFollowUpDate}
              onChange={(e) => setNextFollowUpDate(e.target.value)}
            />
          </div>

          <div className="dwt-field">
            <label htmlFor="dwt-log-lab">Lab / testing pathway</label>
            <select
              id="dwt-log-lab"
              value={labPathway}
              onChange={(e) => setLabPathway(e.target.value)}
            >
              <option value="govt_phed_ulb_lab">Government PHED / ULB Lab</option>
              <option value="nabl_accredited_lab">NABL-Accredited Private Lab</option>
              <option value="ftk_field_kit">Field Test Kit (Screening Only)</option>
              <option value="spcb_cpcb_referral">SPCB / CPCB Environmental Lab</option>
            </select>
          </div>

          <div className="dwt-field">
            <label htmlFor="dwt-log-stage">Current stage</label>
            <select id="dwt-log-stage" value={stage} onChange={(e) => setStage(e.target.value)}>
              {REPORT_STAGES.map((st) => (
                <option key={st} value={st}>
                  {REPORT_STAGE_META[st].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-log-response">Authority response note (redacted before saving)</label>
          <textarea
            id="dwt-log-response"
            rows={2}
            value={authorityResponseNote}
            onChange={(e) => setAuthorityResponseNote(e.target.value)}
            placeholder="e.g., Ward office noted inspection visit; sample bottle requested."
          />
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-log-remediation">Remediation action noted (optional)</label>
          <textarea
            id="dwt-log-remediation"
            rows={2}
            value={remediationAction}
            onChange={(e) => setRemediationAction(e.target.value)}
            placeholder="e.g., Pipeline flushing scheduled, tanker arranged pending retest."
          />
        </div>

        <label className="dwt-check-row">
          <input
            type="checkbox"
            checked={noSensitiveDataConfirmed}
            onChange={(e) => setNoSensitiveDataConfirmed(e.target.checked)}
          />
          <span>
            I confirm no names, phone numbers, Aadhaar, flat/door numbers, or private ticket IDs
            are intentionally entered here.
          </span>
        </label>

        <div className="dwt-btn-row">
          <button type="submit" className="dwt-btn dwt-btn--primary">
            Save Local Report Record
          </button>
        </div>

        {feedback && (
          <p className="dwt-banner dwt-banner--success" role="status">
            {feedback}
          </p>
        )}
      </form>

      <div className="dwt-toolbar">
        <h3>Saved Records ({entries.length})</h3>
        {entries.length > 0 && (
          <div className="dwt-btn-row">
            <button
              type="button"
              className="dwt-btn dwt-btn--secondary"
              onClick={() =>
                downloadTextFile(
                  'drinking-water-report-log.json',
                  buildJsonExport(entries, referenceDate),
                  'application/json;charset=utf-8',
                )
              }
            >
              Export JSON
            </button>
            <button
              type="button"
              className="dwt-btn dwt-btn--secondary"
              onClick={() =>
                downloadTextFile(
                  'drinking-water-report-log.csv',
                  buildCsvExport(entries),
                  'text/csv;charset=utf-8',
                )
              }
            >
              Export CSV
            </button>
            <button type="button" className="dwt-btn dwt-btn--danger" onClick={onClearAll}>
              Clear All Local Records
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="No local report records yet"
          message="Add a redacted observation above to track lab testing, authority responses, and post-remediation retests on this device."
          provenanceNote="Unverified local notes only — nothing is transmitted to any server."
        />
      ) : (
        <div className="dwt-card-grid">
          {entries.map((entry) => (
            <article key={entry.id} className="dwt-card">
              <div className="dwt-card-head">
                <h4>{entry.shortLabel}</h4>
                <span className="dwt-badge dwt-badge--info">
                  {REPORT_STAGE_META[entry.stage]?.label || entry.stage}
                </span>
              </div>
              <p className="dwt-meta">
                <strong>Area:</strong> {entry.areaHint} · <strong>Reported:</strong>{' '}
                {entry.reportedDate}
                {entry.nextFollowUpDate ? ` · Next check: ${entry.nextFollowUpDate}` : ''}
              </p>
              <p className="dwt-meta">
                <strong>Setting:</strong>{' '}
                {SUPPLY_SETTING_META[entry.supplySetting]?.label || entry.supplySetting} ·{' '}
                <strong>Issue:</strong>{' '}
                {ISSUE_CATEGORY_META[entry.issueCategory]?.label || entry.issueCategory}
              </p>
              {entry.authorityResponseNote && (
                <p>
                  <strong>Authority response:</strong> {entry.authorityResponseNote}
                </p>
              )}
              {entry.remediationAction && (
                <p>
                  <strong>Remediation:</strong> {entry.remediationAction}
                </p>
              )}

              <div className="dwt-inline-controls">
                <label className="dwt-field">
                  <span>Update stage</span>
                  <select
                    value={entry.stage}
                    onChange={(e) => onUpdateEntry(entry.id, { stage: e.target.value })}
                  >
                    {REPORT_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {REPORT_STAGE_META[st].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dwt-check-row">
                  <input
                    type="checkbox"
                    checked={Boolean(entry.retestConfirmed)}
                    onChange={(e) =>
                      onUpdateEntry(entry.id, { retestConfirmed: e.target.checked })
                    }
                  />
                  <span>Post-remediation retest reviewed</span>
                </label>
              </div>

              <div className="dwt-card-actions">
                <button
                  type="button"
                  className="dwt-btn dwt-btn--danger"
                  onClick={() => onRemoveEntry(entry.id)}
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function SourcesDirectoryPanel({ referenceDate }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const results = useMemo(
    () =>
      filterSources({
        sources: OFFICIAL_SOURCES,
        query,
        category,
        statusFilter,
        referenceDate,
      }),
    [query, category, statusFilter, referenceDate],
  );

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setStatusFilter('all');
  };

  return (
    <section aria-labelledby="dwt-sources-heading" className="dwt-panel">
      <h2 id="dwt-sources-heading">Official Source Provenance & Freshness Directory</h2>
      <p>
        Every rule, authority, standard, and caveat links back to an official source with
        jurisdiction and last-verified date. Stale (&gt;180 days), unavailable, conflicting, and
        expired records are flagged openly instead of hidden.
      </p>

      <div className="dwt-form-grid">
        <div className="dwt-field">
          <label htmlFor="dwt-source-search">Search authority, state, or standard</label>
          <input
            id="dwt-source-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., BIS, DJB, NABL, Arsenic, JJM..."
          />
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-source-cat">Category</label>
          <select
            id="dwt-source-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            <option value="standard">Standards (BIS / WHO)</option>
            <option value="laboratory">Laboratories (JJM / NABL)</option>
            <option value="sampling">Sampling guidance</option>
            <option value="authority">Water authorities & CPCB</option>
            <option value="health">Health & advisories</option>
            <option value="policy">Policy / frameworks</option>
            <option value="escalation">Escalation portals</option>
          </select>
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-source-status">Freshness status</label>
          <select
            id="dwt-source-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="verified">Checked (&le;120 days)</option>
            <option value="review_soon">Review soon (121–180 days)</option>
            <option value="stale">Stale (&gt;180 days)</option>
            <option value="conflicting">Conflicting</option>
            <option value="unavailable">Unavailable / missing URL</option>
            <option value="expired">Expired</option>
            <option value="missing">Date missing / anomaly</option>
          </select>
        </div>
      </div>

      <p className="dwt-meta" aria-live="polite">
        Showing {results.length} of {OFFICIAL_SOURCES.length} records (reference date:{' '}
        {referenceDate})
      </p>

      {results.length === 0 ? (
        <EmptyState
          title="No matching source records"
          message="Try clearing your search term or selecting a broader category/freshness filter."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="dwt-card-grid">
          {results.map((src) => (
            <SourceCard key={src.id} source={src} />
          ))}
        </div>
      )}
    </section>
  );
}

export function GapReportAndGlossaryPanel() {
  const [sourceId, setSourceId] = useState(OFFICIAL_SOURCES[0].id);
  const [reason, setReason] = useState(CORRECTION_REASONS[0]);
  const [details, setDetails] = useState('');
  const [officialReferenceUrl, setOfficialReferenceUrl] = useState('');
  const [errors, setErrors] = useState([]);
  const [preview, setPreview] = useState('');

  const handleBuild = (e) => {
    e.preventDefault();
    const check = validateCorrectionDraft({ sourceId, reason, details, officialReferenceUrl });
    if (!check.valid) {
      setErrors(check.errors);
      setPreview('');
      return;
    }
    setErrors([]);
    setPreview(buildCorrectionDraft({ sourceId, reason, details, officialReferenceUrl }));
  };

  return (
    <section aria-labelledby="dwt-glossary-heading" className="dwt-panel">
      <h2 id="dwt-glossary-heading">Report a Data Gap / Broken Link & Plain-Language Glossary</h2>

      <form onSubmit={handleBuild} noValidate className="dwt-card">
        <h3>Prepare a Sanitized Source-Correction Draft</h3>
        <p className="dwt-meta">
          Generates a copy-ready issue text without sending anything automatically. Personal details
          are redacted automatically.
        </p>

        {errors.length > 0 && (
          <div className="dwt-banner dwt-banner--error" role="alert">
            <ul className="dwt-list">
              {errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="dwt-form-grid">
          <div className="dwt-field">
            <label htmlFor="dwt-gap-source">Affected source record</label>
            <select
              id="dwt-gap-source"
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
            >
              {OFFICIAL_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.title}
                </option>
              ))}
            </select>
          </div>
          <div className="dwt-field">
            <label htmlFor="dwt-gap-reason">Reason</label>
            <select id="dwt-gap-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {CORRECTION_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-gap-url">Suggested official HTTPS URL (optional)</label>
          <input
            id="dwt-gap-url"
            type="url"
            value={officialReferenceUrl}
            onChange={(e) => setOfficialReferenceUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="dwt-field">
          <label htmlFor="dwt-gap-details">Describe what needs correction (min 15 chars)</label>
          <textarea
            id="dwt-gap-details"
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Mention the outdated date, changed portal path, or amendment discrepancy."
          />
        </div>

        <button type="submit" className="dwt-btn dwt-btn--primary">
          Generate Correction Draft
        </button>

        {preview && (
          <div className="dwt-field dwt-spaced-top">
            <label htmlFor="dwt-gap-output">Sanitized draft (copy to open a GitHub issue)</label>
            <textarea id="dwt-gap-output" rows={9} readOnly value={preview} />
          </div>
        )}
      </form>

      <h3>Plain-Language Water-Quality Glossary</h3>
      <dl className="dwt-glossary">
        {GLOSSARY_TERMS.map((item) => (
          <div key={item.term} className="dwt-card">
            <dt>{item.term}</dt>
            <dd>{item.definition}</dd>
          </div>
        ))}
      </dl>

      <div className="dwt-callout">
        <h3>Related Civic Help Setu Tools</h3>
        <ul className="dwt-list">
          {RELATED_INTERNAL_TOOLS.map((tool) => (
            <li key={tool.path}>
              <Link to={tool.path}>{tool.label}</Link> — {tool.note}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
