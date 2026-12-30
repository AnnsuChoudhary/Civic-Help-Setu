/**
 * @file GuidePanels.jsx
 * @description Accessible, privacy-minimized sub-panels for the Food Safety
 * Complaint Investigation and FSSAI Licence Verification Guide (#6935).
 */

import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  EVIDENCE_CHECKLIST,
  ESCALATION_LADDER,
  GUIDE_META,
  INVESTIGATION_STAGES,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  buildPrivacySafeComplaintDraft,
  buildSourceCorrectionDraft,
  evaluateSourceFreshness,
  exportFollowUpCsv,
  exportFollowUpJson,
  inspectFssaiNumber,
} from './engine.js';
import {
  detectSensitivePatterns,
  redactFoodSafetyNote,
  safeShareableHttpsUrl,
  sanitizeFollowUpForStorage,
  sanitizePublicFssaiNumber,
} from './privacy.js';
import {
  ALLOWED_CORRECTION_TYPES,
  ALLOWED_FOLLOWUP_STAGES,
  validateCorrectionDraft,
  validateFollowUpDraft,
} from './schema.js';
import { GLOSSARY_TERMS } from './translations.js';

const FRESHNESS_ICON = {
  fresh: '✓',
  stale: '⚠',
  unavailable: '⊘',
  conflicting: '⇄',
  expired: '⊗',
  superseded: '↺',
};

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') {
    return;
  }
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

export function SourceLinkCard({ source, referenceDate }) {
  if (!source) return null;
  const freshness = evaluateSourceFreshness(source, referenceDate);
  const shareUrl = safeShareableHttpsUrl(freshness.safeUrl);
  const icon = FRESHNESS_ICON[freshness.status] || '•';

  return (
    <article className={`fsc-source-card fsc-source-card--${freshness.status}`}>
      <div className="fsc-source-card__top">
        <h4 className="fsc-source-card__title">{source.title}</h4>
        <span className={`fsc-badge fsc-badge--${freshness.status}`}>
          <span aria-hidden="true">{icon}</span> {freshness.status.toUpperCase()}
        </span>
      </div>
      <dl className="fsc-meta-grid">
        <div>
          <dt>Authority</dt>
          <dd>{source.authority}</dd>
        </div>
        <div>
          <dt>Geography</dt>
          <dd>{source.geography}</dd>
        </div>
        <div>
          <dt>Last verified</dt>
          <dd>{source.lastVerifiedDate || 'Not recorded'} ({freshness.label})</dd>
        </div>
        <div>
          <dt>Rule version</dt>
          <dd>{source.ruleVersion}</dd>
        </div>
      </dl>
      {source.dataKind === 'illustrative_edge_case' && (
        <p className="fsc-kind-tag">Illustrative maintenance edge-case record (not an active filing link).</p>
      )}
      {source.notes && <p className="fsc-source-card__notes">{source.notes}</p>}
      <div className="fsc-source-card__footer">
        {shareUrl ? (
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fsc-link-btn"
          >
            Open official link ({shareUrl})
          </a>
        ) : (
          <span className="fsc-muted">No verified HTTPS link currently available — use FoSCoS fallback.</span>
        )}
      </div>
    </article>
  );
}

const SAMPLE_FSSAI_EXAMPLES = [
  { label: 'Central example', value: '10022011000456' },
  { label: 'State example (MH)', value: '11523012000789' },
  { label: 'Basic reg. example', value: '21524003000123' },
  { label: 'Conflicting (2 + 00)', value: '20024001000999' },
  { label: 'Too short', value: '115230' },
];

export function FssaiVerifierPanel({ fssaiNumber, onChangeFssaiNumber, referenceDate }) {
  const [submittedValue, setSubmittedValue] = useState(fssaiNumber || '');
  const result = useMemo(
    () => (submittedValue ? inspectFssaiNumber(submittedValue, referenceDate) : null),
    [submittedValue, referenceDate]
  );

  function handleSubmit(event) {
    event.preventDefault();
    setSubmittedValue(fssaiNumber);
  }

  function handleUseExample(value) {
    onChangeFssaiNumber(value);
    setSubmittedValue(value);
  }

  return (
    <section className="fsc-panel" aria-labelledby="fsc-verify-heading">
      <h2 id="fsc-verify-heading">14-Digit FSSAI Licence / Registration Structural Check</h2>
      <p className="fsc-lead">
        Inspect the structure of a publicly displayed 14-digit FSSAI number offline. This helper
        explains likely grant type, state/central code, year digits, and sub-division structure —
        it <strong>does not</strong> connect to FoSCoS or prove that a licence is active or genuine.
      </p>

      <form className="fsc-form" onSubmit={handleSubmit} noValidate>
        <div className="fsc-field">
          <label htmlFor="fsc-fssai-input">14-digit public FSSAI number</label>
          <input
            id="fsc-fssai-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={fssaiNumber}
            onChange={(e) => onChangeFssaiNumber(e.target.value)}
            placeholder="e.g. 11523012000789"
            aria-describedby="fsc-fssai-hint"
          />
          <small id="fsc-fssai-hint" className="fsc-muted">
            Business identifier only — never enter Aadhaar, PAN, bank account, or phone numbers here.
          </small>
        </div>
        <div className="fsc-actions">
          <button type="submit" className="fsc-btn fsc-btn--primary">
            Inspect format locally
          </button>
          <button
            type="button"
            className="fsc-btn fsc-btn--secondary"
            onClick={() => {
              onChangeFssaiNumber('');
              setSubmittedValue('');
            }}
          >
            Clear number
          </button>
        </div>
      </form>

      <div className="fsc-example-row" aria-label="Illustrative example numbers">
        <span className="fsc-muted">Try synthetic examples:</span>
        {SAMPLE_FSSAI_EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            className="fsc-chip-btn"
            onClick={() => handleUseExample(ex.value)}
          >
            {ex.label}
          </button>
        ))}
      </div>

      {!result ? (
        <EmptyState
          compact
          title="Enter a 14-digit number to inspect"
          message="No number submitted yet. Choose a synthetic example above or enter a number from a food label or signboard."
          provenanceNote="Offline check only — official status always requires FoSCoS FBO Search."
        />
      ) : (
        <div className={`fsc-verify-result fsc-verify-result--${result.formatValid ? 'ok' : 'warn'}`} role="status" aria-live="polite">
          <div className="fsc-source-card__top">
            <h3>{result.categoryLabel}</h3>
            <span className={`fsc-badge ${result.formatValid ? 'fsc-badge--fresh' : 'fsc-badge--stale'}`}>
              <span aria-hidden="true">{result.formatValid ? 'ℹ' : '⚠'}</span>{' '}
              {result.formatValid ? 'FORMAT PLAUSIBLE (UNVERIFIED)' : 'CHECK WARNING'}
            </span>
          </div>
          <p className="fsc-disclaimer-inline">{result.disclaimer}</p>
          {result.strippedSeparators && (
            <p className="fsc-muted">Spaces or hyphens were removed for local structural inspection.</p>
          )}
          {result.warnings.length > 0 && (
            <ul className="fsc-warning-list">
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
          {result.segments && (
            <div className="fsc-table-wrap">
              <table className="fsc-table">
                <caption>Offline structural breakdown of <code>{result.normalized}</code></caption>
                <thead>
                  <tr>
                    <th scope="col">Position</th>
                    <th scope="col">Digits</th>
                    <th scope="col">General meaning</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Digit 1</td>
                    <td><code>{result.segments.typeDigit.value}</code></td>
                    <td>{result.segments.typeDigit.meaning}</td>
                  </tr>
                  <tr>
                    <td>Digits 2–3</td>
                    <td><code>{result.segments.stateCode.value}</code></td>
                    <td>{result.segments.stateCode.meaning}</td>
                  </tr>
                  <tr>
                    <td>Digits 4–5</td>
                    <td><code>{result.segments.yearCode.value}</code></td>
                    <td>{result.segments.yearCode.meaning}</td>
                  </tr>
                  <tr>
                    <td>Digits 6–8</td>
                    <td><code>{result.segments.authorityCode.value}</code></td>
                    <td>{result.segments.authorityCode.meaning}</td>
                  </tr>
                  <tr>
                    <td>Digits 9–14</td>
                    <td><code>{result.segments.serialNumber.value}</code></td>
                    <td>{result.segments.serialNumber.meaning}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <div className="fsc-source-card__footer">
            <a
              href={safeShareableHttpsUrl(result.officialVerifyUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="fsc-link-btn"
            >
              Verify live status on official FoSCoS portal
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

export function InvestigationStagesPanel({ referenceDate }) {
  const fssaSource = OFFICIAL_SOURCES.find((s) => s.id === 'src-fssa-2006');
  return (
    <section className="fsc-panel" aria-labelledby="fsc-stages-heading">
      <h2 id="fsc-stages-heading">Complaint Investigation & Statutory Process Stages</h2>
      <p className="fsc-lead">
        General lifecycle of a food safety complaint under the Food Safety and Standards Act, 2006.
        Timelines, lab capacity, and outcomes vary by authority — this guide never predicts deadlines or rulings.
      </p>
      <ol className="fsc-stage-list">
        {INVESTIGATION_STAGES.map((item) => (
          <li key={item.id} className="fsc-stage-card">
            <div className="fsc-stage-card__num" aria-hidden="true">{item.stage}</div>
            <div className="fsc-stage-card__body">
              <h3>{item.title}</h3>
              <p className="fsc-muted"><strong>Responsible:</strong> {item.owner}</p>
              <p>{item.explanation}</p>
              <p className="fsc-note-small"><strong>Fees / timelines:</strong> {item.officialFeeNote}</p>
            </div>
          </li>
        ))}
      </ol>
      <SourceLinkCard source={fssaSource} referenceDate={referenceDate} />
    </section>
  );
}

export function EvidenceChecklistAndDraftPanel({
  stateId,
  issueCategory,
  businessScope,
  fssaiNumber,
  checkedChecklistIds,
  onToggleChecklist,
  referenceDate,
}) {
  const [establishmentName, setEstablishmentName] = useState('');
  const [areaHint, setAreaHint] = useState('');
  const [observedDate, setObservedDate] = useState(referenceDate);
  const [observationNotes, setObservationNotes] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const sensitiveFindings = useMemo(
    () => detectSensitivePatterns(`${establishmentName} ${areaHint} ${observationNotes}`),
    [establishmentName, areaHint, observationNotes]
  );

  const draftText = useMemo(
    () =>
      buildPrivacySafeComplaintDraft({
        stateId,
        issueCategory,
        businessScope,
        fssaiNumber,
        establishmentName,
        areaHint,
        observedDate,
        observationNotes,
        checkedChecklistIds,
        referenceDate,
      }),
    [stateId, issueCategory, businessScope, fssaiNumber, establishmentName, areaHint, observedDate, observationNotes, checkedChecklistIds, referenceDate]
  );

  async function handleCopyDraft() {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(draftText);
        setCopyStatus('Redacted draft copied to clipboard.');
      } else {
        setCopyStatus('Clipboard API unavailable — select and copy the draft box below.');
      }
    } catch {
      setCopyStatus('Could not copy automatically — select and copy the draft text manually.');
    }
  }

  return (
    <section className="fsc-panel" aria-labelledby="fsc-checklist-heading">
      <h2 id="fsc-checklist-heading">Evidence Preparation & Privacy-Safe Draft Builder</h2>
      <p className="fsc-lead">
        Check off what you have ready before opening the official portal. Personal identifiers
        (phone, email, Aadhaar, PAN, UPI, IFSC, OTP, bank account, house numbers, GPS coordinates,
        and order/complaint IDs) are automatically redacted from the draft below.
      </p>

      <fieldset className="fsc-fieldset">
        <legend>Non-sensitive evidence checklist ({checkedChecklistIds.length}/{EVIDENCE_CHECKLIST.length} checked)</legend>
        <ul className="fsc-check-list">
          {EVIDENCE_CHECKLIST.map((item) => (
            <li key={item.id} className="fsc-check-item">
              <label>
                <input
                  type="checkbox"
                  checked={checkedChecklistIds.includes(item.id)}
                  onChange={() => onToggleChecklist(item.id)}
                />
                <span>
                  <strong>{item.label}</strong>
                  {item.required ? ' (Recommended)' : ' (Optional)'}
                  <small className="fsc-block-muted">{item.privacyTip}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <div className="fsc-grid-2">
        <div className="fsc-field">
          <label htmlFor="fsc-draft-establishment">Public establishment name</label>
          <input
            id="fsc-draft-establishment"
            type="text"
            value={establishmentName}
            onChange={(e) => setEstablishmentName(e.target.value)}
            placeholder="Business name on signboard or bill"
          />
        </div>
        <div className="fsc-field">
          <label htmlFor="fsc-draft-area">Locality / ward / district</label>
          <input
            id="fsc-draft-area"
            type="text"
            value={areaHint}
            onChange={(e) => setAreaHint(e.target.value)}
            placeholder="General area (avoid exact home address)"
          />
        </div>
        <div className="fsc-field">
          <label htmlFor="fsc-draft-date">Observation / purchase date</label>
          <input
            id="fsc-draft-date"
            type="date"
            value={observedDate}
            onChange={(e) => setObservedDate(e.target.value)}
          />
        </div>
      </div>

      <div className="fsc-field">
        <label htmlFor="fsc-draft-notes">Factual observation notes (auto-redacted)</label>
        <textarea
          id="fsc-draft-notes"
          rows={3}
          value={observationNotes}
          onChange={(e) => setObservationNotes(e.target.value)}
          placeholder="Example: Sealed juice pack showed swollen cap and past best-before date. No personal phone/email/medical records."
        />
      </div>

      {sensitiveFindings.length > 0 && (
        <div className="fsc-banner fsc-banner--offline" role="alert">
          <strong>Privacy shield active:</strong> Sensitive pattern(s) detected and masked in the
          generated draft: {sensitiveFindings.join(', ')}. Do not share personal IDs or medical details here.
        </div>
      )}

      <div className="fsc-field">
        <label htmlFor="fsc-draft-output">Generated redacted draft (local only — NOT submitted)</label>
        <textarea
          id="fsc-draft-output"
          className="fsc-code-textarea"
          rows={12}
          readOnly
          value={draftText}
        />
      </div>

      <div className="fsc-actions">
        <button type="button" className="fsc-btn fsc-btn--primary" onClick={handleCopyDraft}>
          Copy redacted draft
        </button>
        <button
          type="button"
          className="fsc-btn fsc-btn--secondary"
          onClick={() => triggerDownload('food-safety-complaint-draft.txt', draftText, 'text/plain;charset=utf-8')}
        >
          Download draft (.txt)
        </button>
        {copyStatus && <span className="fsc-muted" role="status">{copyStatus}</span>}
      </div>
    </section>
  );
}

export function FollowUpLogPanel({
  entries,
  onAddEntry,
  onUpdateStage,
  onDeleteEntry,
  stateId,
  issueCategory,
  businessScope,
  fssaiNumber,
  referenceDate,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [areaHint, setAreaHint] = useState('');
  const [observedDate, setObservedDate] = useState(referenceDate);
  const [nextReviewDate, setNextReviewDate] = useState('');
  const [stage, setStage] = useState('draft_prepared');
  const [notes, setNotes] = useState('');
  const [sealedSamplePreserved, setSealedSamplePreserved] = useState(false);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateFollowUpDraft({ shortLabel, observedDate, nextReviewDate, stage });
    if (!validation.valid) {
      setErrors(validation.errors);
      setStatusMessage('');
      return;
    }
    setErrors({});
    const entry = sanitizeFollowUpForStorage({
      id: `fsc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      shortLabel,
      areaHint,
      stateId,
      issueCategory,
      businessScope,
      fssaiNumber: sanitizePublicFssaiNumber(fssaiNumber),
      stage,
      observedDate,
      nextReviewDate,
      publicObservationNotes: redactFoodSafetyNote(notes, { max: 600, multiline: true }),
      sealedSamplePreserved,
      anonymousPreference: true,
      updatedAt: referenceDate,
    });
    onAddEntry(entry);
    setShortLabel('');
    setAreaHint('');
    setNextReviewDate('');
    setNotes('');
    setSealedSamplePreserved(false);
    setStatusMessage('Saved locally in this browser (unverified draft — nothing sent to any server).');
  }

  return (
    <section className="fsc-panel" aria-labelledby="fsc-followup-heading">
      <h2 id="fsc-followup-heading">Private Browser Follow-Up Log</h2>
      <p className="fsc-lead">
        Track your own preparation and official check-back reminders locally. Data stays inside this
        browser and is auto-redacted before saving.
      </p>

      <form className="fsc-form" onSubmit={handleSubmit} noValidate>
        <div className="fsc-grid-2">
          <div className="fsc-field">
            <label htmlFor="fsc-log-label">Short non-personal label *</label>
            <input
              id="fsc-log-label"
              type="text"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
              placeholder="e.g. Packaged dairy check — market road"
              aria-invalid={Boolean(errors.shortLabel)}
              aria-describedby={errors.shortLabel ? 'fsc-log-label-err' : undefined}
            />
            {errors.shortLabel && (
              <p id="fsc-log-label-err" className="fsc-error-text" role="alert">{errors.shortLabel}</p>
            )}
          </div>
          <div className="fsc-field">
            <label htmlFor="fsc-log-area">General locality / ward</label>
            <input
              id="fsc-log-area"
              type="text"
              value={areaHint}
              onChange={(e) => setAreaHint(e.target.value)}
              placeholder="Ward or city area"
            />
          </div>
          <div className="fsc-field">
            <label htmlFor="fsc-log-observed">Observation date</label>
            <input
              id="fsc-log-observed"
              type="date"
              value={observedDate}
              onChange={(e) => setObservedDate(e.target.value)}
              aria-invalid={Boolean(errors.observedDate)}
            />
            {errors.observedDate && <p className="fsc-error-text" role="alert">{errors.observedDate}</p>}
          </div>
          <div className="fsc-field">
            <label htmlFor="fsc-log-next">Next check-back date (optional)</label>
            <input
              id="fsc-log-next"
              type="date"
              value={nextReviewDate}
              onChange={(e) => setNextReviewDate(e.target.value)}
              aria-invalid={Boolean(errors.nextReviewDate)}
            />
            {errors.nextReviewDate && <p className="fsc-error-text" role="alert">{errors.nextReviewDate}</p>}
          </div>
          <div className="fsc-field">
            <label htmlFor="fsc-log-stage">Current stage</label>
            <select id="fsc-log-stage" value={stage} onChange={(e) => setStage(e.target.value)}>
              {ALLOWED_FOLLOWUP_STAGES.map((st) => (
                <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="fsc-field fsc-checkbox-field">
            <label>
              <input
                type="checkbox"
                checked={sealedSamplePreserved}
                onChange={(e) => setSealedSamplePreserved(e.target.checked)}
              />
              <span>Sealed counterpart pack preserved privately</span>
            </label>
          </div>
        </div>
        <div className="fsc-field">
          <label htmlFor="fsc-log-notes">Public observation notes (auto-redacted)</label>
          <textarea
            id="fsc-log-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Factual notes without personal IDs, phones, emails, or complaint reference numbers."
          />
        </div>
        <div className="fsc-actions">
          <button type="submit" className="fsc-btn fsc-btn--primary">Save local entry</button>
          <button
            type="button"
            className="fsc-btn fsc-btn--secondary"
            disabled={entries.length === 0}
            onClick={() => triggerDownload('food-safety-followup-log.json', exportFollowUpJson(entries, referenceDate), 'application/json')}
          >
            Export JSON
          </button>
          <button
            type="button"
            className="fsc-btn fsc-btn--secondary"
            disabled={entries.length === 0}
            onClick={() => triggerDownload('food-safety-followup-log.csv', exportFollowUpCsv(entries), 'text/csv;charset=utf-8')}
          >
            Export CSV
          </button>
        </div>
        {statusMessage && <p className="fsc-banner fsc-banner--success" role="status">{statusMessage}</p>}
      </form>

      {entries.length === 0 ? (
        <EmptyState
          title="No local follow-up entries yet"
          message="Add a non-personal reminder above to track your preparation and official portal check-backs inside this browser."
          provenanceNote="Stored strictly locally — Civic Help Setu does not sync or transmit entries."
        />
      ) : (
        <ul className="fsc-entry-list">
          {entries.map((item) => (
            <li key={item.id} className="fsc-entry-card">
              <div className="fsc-source-card__top">
                <h3>{item.shortLabel}</h3>
                <span className="fsc-badge fsc-badge--neutral">local draft</span>
              </div>
              <p className="fsc-muted">
                {item.stateId} {item.areaHint ? `· ${item.areaHint}` : ''} · Observed: {item.observedDate || 'N/A'}
                {item.nextReviewDate ? ` · Next review: ${item.nextReviewDate}` : ''}
                {item.fssaiNumber ? ` · FSSAI ID: ${item.fssaiNumber}` : ''}
              </p>
              {item.publicObservationNotes && <p>{item.publicObservationNotes}</p>}
              <div className="fsc-actions">
                <label className="fsc-control-inline">
                  <span>Stage</span>
                  <select
                    value={item.stage}
                    onChange={(e) => onUpdateStage(item.id, e.target.value)}
                  >
                    {ALLOWED_FOLLOWUP_STAGES.map((st) => (
                      <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="fsc-btn fsc-btn--danger"
                  onClick={() => onDeleteEntry(item.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function EscalationPanel({ referenceDate }) {
  const sourceById = (id) => OFFICIAL_SOURCES.find((s) => s.id === id) || null;
  return (
    <section className="fsc-panel" aria-labelledby="fsc-escalation-heading">
      <h2 id="fsc-escalation-heading">Safe Escalation Ladder</h2>
      <p className="fsc-lead">
        Follow these safe, proportionate options depending on urgency and whether an earlier official
        channel remains unresolved.
      </p>
      <ol className="fsc-stage-list">
        {ESCALATION_LADDER.map((step) => (
          <li key={step.step} className="fsc-stage-card">
            <div className="fsc-stage-card__num" aria-hidden="true">{step.step}</div>
            <div className="fsc-stage-card__body">
              <h3>{step.level}</h3>
              <p className="fsc-muted"><strong>Authority:</strong> {step.authority}</p>
              <p><strong>When to use:</strong> {step.when}</p>
              <p className="fsc-note-small">{step.note}</p>
              {step.sourceId && (
                <SourceLinkCard source={sourceById(step.sourceId)} referenceDate={referenceDate} />
              )}
              {step.secondarySourceId && (
                <SourceLinkCard source={sourceById(step.secondarySourceId)} referenceDate={referenceDate} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function SourcesDirectoryPanel({ referenceDate }) {
  const [statusFilter, setStatusFilter] = useState('all');

  const evaluated = useMemo(
    () =>
      OFFICIAL_SOURCES.map((source) => ({
        source,
        freshness: evaluateSourceFreshness(source, referenceDate),
      })),
    [referenceDate]
  );

  const filtered = useMemo(
    () =>
      statusFilter === 'all'
        ? evaluated
        : evaluated.filter((item) => item.freshness.status === statusFilter),
    [evaluated, statusFilter]
  );

  return (
    <section className="fsc-panel" aria-labelledby="fsc-sources-heading">
      <h2 id="fsc-sources-heading">Official Sources & Freshness Register</h2>
      <p className="fsc-lead">
        Rule version <code>{GUIDE_META.ruleVersion}</code> · Reference date <code>{referenceDate}</code> ·
        Sources older than <strong>{GUIDE_META.staleAfterDays} days</strong> are automatically flagged stale.
        Incomplete, unavailable, and conflicting records remain visibly marked instead of hidden.
      </p>

      <div className="fsc-filter-bar">
        <label className="fsc-control-inline" htmlFor="fsc-source-filter">
          <span>Filter by status</span>
          <select
            id="fsc-source-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All ({evaluated.length})</option>
            <option value="fresh">Fresh</option>
            <option value="stale">Stale (&gt;180 days)</option>
            <option value="unavailable">Unavailable / pending</option>
            <option value="conflicting">Conflicting</option>
          </select>
        </label>
        <span className="fsc-muted" role="status">Showing {filtered.length} of {evaluated.length} sources</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          compact
          title="No sources match this filter"
          message="Try switching the status filter back to All to inspect every recorded reference."
          actionLabel="Show all sources"
          onAction={() => setStatusFilter('all')}
        />
      ) : (
        <div className="fsc-source-grid">
          {filtered.map(({ source }) => (
            <SourceLinkCard key={source.id} source={source} referenceDate={referenceDate} />
          ))}
        </div>
      )}
    </section>
  );
}

export function CorrectionReportPanel() {
  const [correctionType, setCorrectionType] = useState('broken_or_moved_link');
  const [sourceId, setSourceId] = useState('');
  const [stateId, setStateId] = useState('');
  const [suggestedUrl, setSuggestedUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [errors, setErrors] = useState({});
  const [reportDraft, setReportDraft] = useState('');

  const sensitiveFindings = useMemo(
    () => detectSensitivePatterns(`${summary} ${suggestedUrl}`),
    [summary, suggestedUrl]
  );

  function handleGenerate(event) {
    event.preventDefault();
    const validation = validateCorrectionDraft({ correctionType, summary, suggestedUrl });
    if (!validation.valid) {
      setErrors(validation.errors);
      setReportDraft('');
      return;
    }
    setErrors({});
    setReportDraft(
      buildSourceCorrectionDraft({ correctionType, sourceId, stateId, summary, suggestedUrl })
    );
  }

  return (
    <section className="fsc-panel" aria-labelledby="fsc-correction-heading">
      <h2 id="fsc-correction-heading">Report Broken Link, Outdated State Rule, or Gap</h2>
      <p className="fsc-lead">
        Generate a sanitized correction summary you can paste into a maintainer issue. Nothing is
        submitted automatically, and personal identifiers are scrubbed from the output.
      </p>

      <form className="fsc-form" onSubmit={handleGenerate} noValidate>
        <div className="fsc-grid-2">
          <div className="fsc-field">
            <label htmlFor="fsc-corr-type">Issue type</label>
            <select
              id="fsc-corr-type"
              value={correctionType}
              onChange={(e) => setCorrectionType(e.target.value)}
            >
              {ALLOWED_CORRECTION_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="fsc-field">
            <label htmlFor="fsc-corr-source">Affected source (optional)</label>
            <select id="fsc-corr-source" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
              <option value="">General / unspecified</option>
              {OFFICIAL_SOURCES.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
          </div>
          <div className="fsc-field">
            <label htmlFor="fsc-corr-state">State / UT (optional)</label>
            <select id="fsc-corr-state" value={stateId} onChange={(e) => setStateId(e.target.value)}>
              <option value="">All / unspecified</option>
              {STATE_PROFILES.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="fsc-field">
            <label htmlFor="fsc-corr-url">Suggested official HTTPS URL (optional)</label>
            <input
              id="fsc-corr-url"
              type="url"
              value={suggestedUrl}
              onChange={(e) => setSuggestedUrl(e.target.value)}
              placeholder="https://..."
              aria-invalid={Boolean(errors.suggestedUrl)}
            />
            {errors.suggestedUrl && <p className="fsc-error-text" role="alert">{errors.suggestedUrl}</p>}
          </div>
        </div>
        <div className="fsc-field">
          <label htmlFor="fsc-corr-summary">What changed or is missing? *</label>
          <textarea
            id="fsc-corr-summary"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe the outdated link, conflicting circular, or missing state authority info (no personal data)."
            aria-invalid={Boolean(errors.summary)}
          />
          {errors.summary && <p className="fsc-error-text" role="alert">{errors.summary}</p>}
        </div>

        {sensitiveFindings.length > 0 && (
          <div className="fsc-banner fsc-banner--offline" role="alert">
            <strong>Privacy notice:</strong> Sensitive data detected ({sensitiveFindings.join(', ')}) and will be redacted from the generated report.
          </div>
        )}

        <button type="submit" className="fsc-btn fsc-btn--primary">
          Generate sanitized report draft
        </button>
      </form>

      {reportDraft && (
        <div className="fsc-field" style={{ marginTop: '1rem' }}>
          <label htmlFor="fsc-corr-output">Sanitized correction report draft</label>
          <textarea id="fsc-corr-output" className="fsc-code-textarea" rows={9} readOnly value={reportDraft} />
        </div>
      )}
    </section>
  );
}

export function GlossaryPanel({ copy }) {
  return (
    <section className="fsc-panel" aria-labelledby="fsc-glossary-heading">
      <h2 id="fsc-glossary-heading">{copy.glossaryTitle}</h2>
      <p className="fsc-lead">{copy.glossaryIntro}</p>
      <dl className="fsc-glossary-list">
        {GLOSSARY_TERMS.map((item) => (
          <div key={item.term} className="fsc-glossary-item">
            <dt>{item.term}</dt>
            <dd>{item.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
