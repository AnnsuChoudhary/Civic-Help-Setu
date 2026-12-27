/**
 * @file ReportDiscrepancyFlow.jsx
 * @description Privacy-conscious reporting workflow for outdated or misleading
 * ITI trade affiliation, workshop equipment, or apprenticeship seat information.
 *
 * IMPORTANT: Saves ONLY local, unverified drafts in browser storage after
 * automatic sensitive-data redaction. Never claims to submit to a government
 * portal or create an official grievance number.
 */

import { useMemo, useState } from 'react';
import { DEFAULT_AS_OF_DATE, REPORT_CATEGORIES } from './catalog.js';
import {
  buildPrintableReportSummary,
  detectDuplicateReport,
  getCategoryLabel,
  resolveAuthoritiesForState,
} from './engine.js';
import { safeHttpUrl, sanitizeReportDraft, validateInstituteCodeInput } from './privacy.js';
import { validateReportDraft } from './schema.js';
import { clearReportDraft, saveReportDraft } from './storage.js';

export default function ReportDiscrepancyFlow({
  records,
  existingReports,
  draft,
  onDraftChange,
  onAddLocalReport,
  asOfDate = DEFAULT_AS_OF_DATE,
}) {
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');
  const [redactedAlert, setRedactedAlert] = useState([]);
  const [printableText, setPrintableText] = useState('');

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === draft.recordId) || null,
    [records, draft.recordId],
  );

  const duplicates = useMemo(
    () => detectDuplicateReport(draft, existingReports),
    [draft, existingReports],
  );

  const authorities = useMemo(
    () => resolveAuthoritiesForState(selectedRecord?.state || ''),
    [selectedRecord],
  );

  function updateField(field, value) {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFeedback('');
    onDraftChange({ ...draft, [field]: value });
  }

  function handleRecordSelect(recordId) {
    const rec = records.find((r) => r.id === recordId);
    setErrors((prev) => ({ ...prev, recordId: undefined }));
    setFeedback('');
    onDraftChange({
      ...draft,
      recordId,
      instituteCode: rec?.instituteCode || '',
    });
  }

  function handleSaveDraft() {
    const sanitized = sanitizeReportDraft(draft);
    const validation = validateReportDraft({
      ...sanitized.draft,
      officialStatus: 'not_submitted_local_draft',
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      setFeedback('');
      return;
    }

    const result = saveReportDraft(sanitized.draft);
    setRedactedAlert(result.redactedKinds);
    setErrors({});
    onDraftChange(result.draft);
    setFeedback(
      `Saved unverified draft locally (${result.storage}). Nothing was transmitted to any government portal.`,
    );
  }

  function handleAddToLocalLog(event) {
    event.preventDefault();
    const sanitized = sanitizeReportDraft(draft);
    const validation = validateReportDraft({
      ...sanitized.draft,
      officialStatus: 'not_submitted_local_draft',
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      setFeedback('');
      return;
    }

    const codeCheck = validateInstituteCodeInput(sanitized.draft.instituteCode);
    setRedactedAlert(sanitized.redactedKinds);
    setErrors({});
    const entry = {
      id: `local-${Date.now()}`,
      dataKind: 'illustrative_demo',
      recordId: sanitized.draft.recordId,
      instituteCode: codeCheck.normalized || selectedRecord?.instituteCode || 'UNSPECIFIED',
      categoryId: sanitized.draft.categoryId,
      observedAt: sanitized.draft.observedAt,
      summary: sanitized.draft.summary,
      evidenceDescription: sanitized.draft.evidenceDescription,
      referenceNote: sanitized.draft.referenceNote,
      officialStatus: 'not_submitted_local_draft',
      createdAt: asOfDate,
    };
    onAddLocalReport(entry);
    setPrintableText(buildPrintableReportSummary(sanitized.draft, selectedRecord, asOfDate));
    setFeedback(
      'Added to your local unverified discrepancy log. Use the official links below to file a formal complaint.',
    );
  }

  function handleGenerateSummary() {
    const sanitized = sanitizeReportDraft(draft);
    setRedactedAlert(sanitized.redactedKinds);
    setPrintableText(buildPrintableReportSummary(sanitized.draft, selectedRecord, asOfDate));
  }

  function handleClear() {
    clearReportDraft();
    setErrors({});
    setRedactedAlert([]);
    setPrintableText('');
    setFeedback('Local draft cleared.');
    onDraftChange({
      recordId: records[0]?.id || '',
      instituteCode: records[0]?.instituteCode || '',
      categoryId: REPORT_CATEGORIES[0].id,
      observedAt: asOfDate,
      summary: '',
      evidenceDescription: '',
      referenceNote: '',
      officialStatus: 'not_submitted_local_draft',
    });
  }

  return (
    <section className="iti-section" aria-labelledby="iti-report-heading">
      <div className="iti-section-head">
        <h2 id="iti-report-heading">Report Outdated or Misleading Institute Information</h2>
        <p className="iti-muted">
          Prepare a privacy-safe summary of a mismatch between a prospectus/website and official
          DGT/State records. <strong>This form does NOT submit to any government portal.</strong>
        </p>
      </div>

      <div className="iti-callout iti-callout--privacy" role="note">
        <strong>Privacy guard:</strong> Do not enter Aadhaar, PAN, phone numbers, emails, OTPs,
        bank details, or trainee roll numbers/PRNs. Any detected sensitive values are automatically
        redacted before saving locally or generating a printable summary.
      </div>

      {duplicates.length > 0 && (
        <div className="iti-callout iti-callout--warning" role="status" aria-live="polite">
          <strong>Possible duplicate:</strong> You already have {duplicates.length} existing
          local/demo note{duplicates.length > 1 ? 's' : ''} for this institute and category.
          Consider updating your notes before preparing another complaint.
        </div>
      )}

      {redactedAlert.length > 0 && (
        <div className="iti-callout iti-callout--warning" role="status" aria-live="polite">
          <strong>Sensitive data redacted:</strong> {redactedAlert.join(', ')}.
        </div>
      )}

      {feedback && (
        <div className="iti-callout iti-callout--ok" role="status" aria-live="polite">
          {feedback}
        </div>
      )}

      <form className="iti-form" onSubmit={handleAddToLocalLog} noValidate>
        <div className="iti-form-grid">
          <div className="iti-field">
            <label htmlFor="iti-report-record">Institute &amp; trade record</label>
            <select
              id="iti-report-record"
              value={draft.recordId}
              onChange={(e) => handleRecordSelect(e.target.value)}
              aria-invalid={Boolean(errors.recordId)}
              aria-describedby={errors.recordId ? 'iti-err-record' : undefined}
            >
              <option value="">Select a record...</option>
              {records.map((rec) => (
                <option key={rec.id} value={rec.id}>
                  {rec.instituteName} — {rec.tradeName} ({rec.district})
                </option>
              ))}
            </select>
            {errors.recordId && (
              <span id="iti-err-record" className="iti-error" role="alert">
                {errors.recordId}
              </span>
            )}
          </div>

          <div className="iti-field">
            <label htmlFor="iti-report-code">Public institute MIS/DGT code (optional)</label>
            <input
              id="iti-report-code"
              type="text"
              value={draft.instituteCode}
              onChange={(e) => updateField('instituteCode', e.target.value)}
              placeholder="e.g. GR27000101-DEMO"
              aria-invalid={Boolean(errors.instituteCode)}
              aria-describedby="iti-help-code"
            />
            <span id="iti-help-code" className="iti-help">
              Public institute identifier only — never a trainee ID or phone number.
            </span>
            {errors.instituteCode && (
              <span className="iti-error" role="alert">
                {errors.instituteCode}
              </span>
            )}
          </div>

          <div className="iti-field">
            <label htmlFor="iti-report-category">Issue category</label>
            <select
              id="iti-report-category"
              value={draft.categoryId}
              onChange={(e) => updateField('categoryId', e.target.value)}
              aria-invalid={Boolean(errors.categoryId)}
            >
              {REPORT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <span className="iti-error" role="alert">
                {errors.categoryId}
              </span>
            )}
          </div>

          <div className="iti-field">
            <label htmlFor="iti-report-date">Date observed (YYYY-MM-DD)</label>
            <input
              id="iti-report-date"
              type="date"
              value={draft.observedAt}
              onChange={(e) => updateField('observedAt', e.target.value)}
              aria-invalid={Boolean(errors.observedAt)}
            />
            {errors.observedAt && (
              <span className="iti-error" role="alert">
                {errors.observedAt}
              </span>
            )}
          </div>
        </div>

        <div className="iti-field">
          <label htmlFor="iti-report-summary">What mismatch did you observe?</label>
          <textarea
            id="iti-report-summary"
            rows={3}
            value={draft.summary}
            onChange={(e) => updateField('summary', e.target.value)}
            placeholder="Example: Institute brochure claims 2 NCVT units, but the official state matrix lists 1 NCVT and 1 SCVT unit."
            aria-invalid={Boolean(errors.summary)}
            aria-describedby={errors.summary ? 'iti-err-summary' : undefined}
          />
          {errors.summary && (
            <span id="iti-err-summary" className="iti-error" role="alert">
              {errors.summary}
            </span>
          )}
        </div>

        <div className="iti-field">
          <label htmlFor="iti-report-evidence">Evidence you have saved (optional)</label>
          <input
            id="iti-report-evidence"
            type="text"
            value={draft.evidenceDescription}
            onChange={(e) => updateField('evidenceDescription', e.target.value)}
            placeholder="e.g. Dated screenshot of SIDH portal, prospectus page 4, circular PDF"
          />
        </div>

        <div className="iti-field">
          <label htmlFor="iti-report-ref">Public notice or circular reference (optional)</label>
          <input
            id="iti-report-ref"
            type="text"
            value={draft.referenceNote}
            onChange={(e) => updateField('referenceNote', e.target.value)}
            placeholder="e.g. Circular no. / Apprenticeship opportunity code (no personal IDs)"
          />
        </div>

        <div className="iti-actions-row">
          <button type="submit" className="iti-btn iti-btn--primary">
            Add to local unverified log
          </button>
          <button type="button" className="iti-btn" onClick={handleSaveDraft}>
            Save redacted draft locally
          </button>
          <button type="button" className="iti-btn" onClick={handleGenerateSummary}>
            Preview printable summary
          </button>
          <button type="button" className="iti-btn iti-btn--ghost" onClick={handleClear}>
            Clear draft
          </button>
        </div>
      </form>

      {printableText && (
        <div className="iti-card iti-print-panel">
          <div className="iti-card-head">
            <h3>Redacted Summary (Ready to Print / Paste into Official Portal)</h3>
            <button
              type="button"
              className="iti-btn iti-btn--small"
              onClick={() => typeof window !== 'undefined' && window.print && window.print()}
            >
              Print summary
            </button>
          </div>
          <pre className="iti-pre">{printableText}</pre>
        </div>
      )}

      <div className="iti-card">
        <h3>Official Escalation Channels (External Government Portals)</h3>
        <ul className="iti-link-list">
          {authorities.state.map((auth) => {
            const href = safeHttpUrl(auth.primaryUrl);
            return (
              <li key={auth.id}>
                <strong>{auth.department}</strong> ({auth.state}) — {auth.grievanceChannel}{' '}
                {href && (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {href}
                  </a>
                )}
              </li>
            );
          })}
          <li>
            <strong>DGT / Skill India Digital Hub</strong> — Affiliation mismatches and institute
            records:{' '}
            <a
              href="https://affiliation-dgt.skillindiadigital.gov.in"
              target="_blank"
              rel="noopener noreferrer"
            >
              https://affiliation-dgt.skillindiadigital.gov.in
            </a>
          </li>
          <li>
            <strong>Apprenticeship India (NAPS)</strong> — Misleading apprenticeship postings:{' '}
            <a
              href="https://www.apprenticeshipindia.gov.in"
              target="_blank"
              rel="noopener noreferrer"
            >
              https://www.apprenticeshipindia.gov.in
            </a>
          </li>
          <li>
            <strong>CPGRAMS</strong> — Formal Central government grievance escalation:{' '}
            <a href="https://pgportal.gov.in" target="_blank" rel="noopener noreferrer">
              https://pgportal.gov.in
            </a>
          </li>
        </ul>
      </div>

      <div className="iti-card">
        <h3>Local &amp; Demo Discrepancy Log ({existingReports.length})</h3>
        <p className="iti-muted">
          Entries below are stored locally in this browser session only and are NOT confirmed by
          any government authority.
        </p>
        {existingReports.length === 0 ? (
          <p className="iti-muted">No discrepancy notes saved yet.</p>
        ) : (
          <ul className="iti-log-list">
            {existingReports.map((item) => (
              <li key={item.id} className="iti-log-item">
                <div className="iti-log-meta">
                  <span className="iti-badge iti-badge--warning">
                    Local / Unverified ({item.officialStatus})
                  </span>
                  <span>{item.instituteCode}</span>
                  <span>{item.observedAt}</span>
                </div>
                <strong>{getCategoryLabel(item.categoryId)}</strong>
                <p>{item.summary}</p>
                {item.evidenceDescription && (
                  <p className="iti-muted">Evidence: {item.evidenceDescription}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
