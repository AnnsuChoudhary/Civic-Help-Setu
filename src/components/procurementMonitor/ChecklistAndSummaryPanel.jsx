import { useState } from 'react';
import { ClipboardCheck, Copy, Printer, RotateCcw, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { buildPrintableCaseSummary, buildSupplierChecklist } from '../../services/procurementMonitorService.js';

export default function ChecklistAndSummaryPanel({
  notice,
  storageState,
  observations = [],
  referenceDate,
  onGrantConsent,
  onRevokeConsent,
  onSaveNoticeDraft,
  onResetNoticeDraft,
  onPrintSummary,
}) {
  const savedNoticeData = storageState?.byNotice?.[notice?.id] || {};
  const [checklistItems, setChecklistItems] = useState(() => savedNoticeData.items || {});
  const [privateNotes, setPrivateNotes] = useState(() => savedNoticeData.privateNotes || '');
  const [saveFeedback, setSaveFeedback] = useState(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  if (!notice) return null;

  const checklist = buildSupplierChecklist(notice, checklistItems);
  const summary = buildPrintableCaseSummary({
    notice,
    checklist,
    privateNotes,
    observations,
    referenceDate,
  });

  const handleStatusChange = (itemId, nextStatus) => {
    setChecklistItems((prev) => ({
      ...prev,
      [itemId]: { ...(prev[itemId] || {}), status: nextStatus },
    }));
  };

  const handleSave = () => {
    const res = onSaveNoticeDraft?.(notice.id, {
      items: checklistItems,
      privateNotes,
    });
    if (res?.ok) {
      setSaveFeedback({ type: 'success', text: 'Checklist and private notes saved locally in this browser.' });
    } else {
      setSaveFeedback({ type: 'error', text: res?.error || 'Could not save locally.' });
    }
  };

  const handleReset = () => {
    setChecklistItems({});
    setPrivateNotes('');
    onResetNoticeDraft?.(notice.id);
    setSaveFeedback({ type: 'success', text: 'Cleared checklist and private notes for this tender.' });
  };

  const handleCopySummary = async () => {
    try {
      if (navigator?.clipboard?.writeText && summary?.formattedText) {
        await navigator.clipboard.writeText(summary.formattedText);
        setSaveFeedback({ type: 'success', text: 'Printable case summary copied to clipboard.' });
      }
    } catch {
      setSaveFeedback({ type: 'error', text: 'Clipboard copy unavailable; use the Print Summary button.' });
    }
  };

  const handlePrint = () => {
    setShowPrintPreview(true);
    if (typeof onPrintSummary === 'function') {
      onPrintSummary(summary);
    } else if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <section aria-labelledby="pm-checklist-heading" className="pm-section">
      <div className="pm-section__header">
        <h2 id="pm-checklist-heading" className="pm-h2">
          <ClipboardCheck size={20} aria-hidden="true" /> Readiness Checklist, Private Evidence Notes &amp; Printable Case Summary
        </h2>
        <p className="pm-muted">
          Prepare tender documents privately in your browser. Never enter Aadhaar, PAN, passwords, OTPs, bank account numbers, or bid quotes.
        </p>
      </div>

      {/* Consent bar */}
      <div className="pm-consent-bar" role="region" aria-label="Local browser storage consent">
        <div className="pm-consent-bar__info">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>
            {storageState?.consent
              ? 'Local browser saving enabled (private to this browser, zero server upload).'
              : 'Local saving is OFF by default. Enable consent to persist checklists and private notes.'}
          </span>
        </div>
        <div className="pm-consent-bar__actions">
          {!storageState?.consent ? (
            <button type="button" className="pm-btn pm-btn--primary pm-btn--sm" onClick={onGrantConsent}>
              Allow Local Saving
            </button>
          ) : (
            <button type="button" className="pm-btn pm-btn--danger pm-btn--sm" onClick={onRevokeConsent}>
              <Trash2 size={14} aria-hidden="true" />
              <span>Revoke Consent &amp; Purge All</span>
            </button>
          )}
        </div>
      </div>

      <div className="pm-two-col">
        {/* Checklist */}
        <div className="pm-card">
          <h3 className="pm-h3">Supplier Readiness Checklist</h3>
          {checklist.length === 0 ? (
            <p className="pm-muted">
              No checklist prompts generated because official clauses are incomplete or superseded. Verify directly on the official portal.
            </p>
          ) : (
            <ul className="pm-checklist">
              {checklist.map((item) => (
                <li key={item.id} className="pm-checklist__item">
                  <div className="pm-checklist__label">
                    <span>{item.label}</span>
                    <span className="pm-pill">{item.clauseStatus}</span>
                  </div>
                  <label htmlFor={`chk-status-${item.id}`} className="pm-sr-only">
                    Status for {item.label}
                  </label>
                  <select
                    id={`chk-status-${item.id}`}
                    className="pm-select"
                    value={item.status}
                    onChange={(e) => handleStatusChange(item.id, e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="ready">Document Ready</option>
                    <option value="not_applicable">Exempt / N/A</option>
                  </select>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Private Evidence Notes */}
        <div className="pm-card">
          <h3 className="pm-h3">Private Evidence Notes (Local-Only)</h3>
          <label htmlFor="pm-private-notes" className="pm-label">
            Record non-sensitive file locations or clarification dates (no Aadhaar/PAN/passwords/bid prices)
          </label>
          <textarea
            id="pm-private-notes"
            rows={5}
            className="pm-textarea"
            value={privateNotes}
            onChange={(e) => setPrivateNotes(e.target.value)}
            placeholder="e.g. UDYAM NIC code verified in office binder; pre-bid query emailed to helpdesk on 2026-12-10."
          />

          <div className="pm-btn-row">
            <button type="button" className="pm-btn pm-btn--primary" onClick={handleSave}>
              <Save size={15} aria-hidden="true" />
              <span>Save Locally</span>
            </button>
            <button type="button" className="pm-btn pm-btn--secondary" onClick={handleReset}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reset This Tender</span>
            </button>
          </div>

          {saveFeedback && (
            <div
              role={saveFeedback.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`pm-alert pm-alert--${saveFeedback.type === 'error' ? 'error' : 'success'}`}
            >
              {saveFeedback.text}
            </div>
          )}
        </div>
      </div>

      {/* Printable Case Summary */}
      <div className="pm-card pm-print-card">
        <div className="pm-print-card__header">
          <div>
            <h3 className="pm-h3">Printable Case Summary</h3>
            <p className="pm-muted">{summary?.disclaimer}</p>
          </div>
          <div className="pm-btn-row no-print">
            <button type="button" className="pm-btn pm-btn--secondary" onClick={() => setShowPrintPreview((v) => !v)}>
              {showPrintPreview ? 'Hide Preview' : 'Preview Case Summary'}
            </button>
            <button type="button" className="pm-btn pm-btn--secondary" onClick={handleCopySummary}>
              <Copy size={15} aria-hidden="true" />
              <span>Copy Text</span>
            </button>
            <button type="button" className="pm-btn pm-btn--primary" onClick={handlePrint}>
              <Printer size={15} aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {showPrintPreview && summary && (
          <pre className="pm-print-preview" aria-label="Printable tender case summary">
            {summary.formattedText}
          </pre>
        )}
      </div>
    </section>
  );
}
