import { useState } from 'react';
import { CheckSquare, Download, Printer, Shield, Trash2 } from 'lucide-react';
import { PASSENGER_CHECKLIST_ITEMS } from '../../data/fareRevisionRecords';
import { buildPrintableCaseSummary, compareFareSlabs, evaluateConcessionRules } from '../../services/fareRevisionExplainerService';

export default function PassengerEvidenceChecklistPanel({
  record,
  health,
  consentGranted,
  caseEntry,
  storageError,
  onToggleConsent,
  onSaveCaseEntry,
  onDeleteCaseEntry,
  onClearAll,
  onExportJson,
  nowMs,
}) {
  const [showPrintable, setShowPrintable] = useState(false);
  const [printStatus, setPrintStatus] = useState('');

  const completed = caseEntry?.completed || {};
  const travelDate = caseEntry?.travelDate || '';
  const notes = caseEntry?.notes || '';

  const summary = buildPrintableCaseSummary({
    record,
    health,
    slabs: record ? compareFareSlabs(record, nowMs) : [],
    concessions: record ? evaluateConcessionRules(record, 'all', nowMs) : [],
    checklistCompleted: completed,
    checklistItems: PASSENGER_CHECKLIST_ITEMS,
    privateNotes: notes,
  });

  const handlePrint = () => {
    setShowPrintable(true);
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
      setPrintStatus('Print dialog opened for your privacy-minimised case summary.');
    } else {
      setPrintStatus('Print is unavailable in this environment; use Download Summary (.txt) below.');
    }
  };

  const handleDownloadTxt = () => {
    if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setShowPrintable(true);
      setPrintStatus('File download is unavailable; copy the summary preview below.');
      return;
    }
    const blob = new Blob([summary.plainText], { type: 'text/plain;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `fare-case-summary-${record?.id || 'general'}.txt`;
    link.click();
    URL.revokeObjectURL(href);
    setPrintStatus('Downloaded privacy-minimised text case summary.');
  };

  return (
    <section className="fre-panel" aria-labelledby="fre-checklist-heading">
      <div className="fre-panel-header">
        <h3 id="fre-checklist-heading" className="fre-panel-title-inline">
          <CheckSquare size={18} aria-hidden="true" />
          <span>Verification Checklist, Private Evidence Notes &amp; Case Summary</span>
        </h3>
      </div>

      <div className="fre-consent-bar" role="region" aria-label="Device-only storage consent">
        <div>
          <p className="fre-consent-title">
            <Shield size={15} aria-hidden="true" /> Local Device Storage Consent
          </p>
          <p className="fre-panel-desc">
            Checklists and private notes never leave this browser. Enable saving only on a personal device; withdraw consent anytime to wipe all saved notes.
          </p>
        </div>
        <div className="fre-btn-row">
          <button
            type="button"
            className="fre-btn fre-btn-primary"
            aria-pressed={consentGranted}
            onClick={() => onToggleConsent(!consentGranted)}
          >
            {consentGranted ? 'Disable & Wipe Local Storage' : 'Allow Local Saving'}
          </button>
          {consentGranted && (
            <>
              <button type="button" className="fre-btn" onClick={onExportJson}>
                <Download size={14} aria-hidden="true" /> Export Notes (JSON)
              </button>
              <button type="button" className="fre-btn fre-btn-danger" onClick={onClearAll}>
                <Trash2 size={14} aria-hidden="true" /> Clear All Saved Notes
              </button>
            </>
          )}
        </div>
      </div>

      {storageError && (
        <p className="fre-error-banner" role="alert">
          {storageError}
        </p>
      )}

      {record ? (
        <div className="fre-checklist-form">
          <label className="fre-field">
            <span>Travel / Ticket Date (optional)</span>
            <input
              type="date"
              value={travelDate}
              disabled={!consentGranted}
              onChange={(e) => onSaveCaseEntry({ travelDate: e.target.value, completed, notes })}
            />
          </label>

          <fieldset className="fre-fieldset">
            <legend>Passenger Verification Steps</legend>
            {PASSENGER_CHECKLIST_ITEMS.map(([key, label]) => (
              <label key={key} className="fre-checkbox-row">
                <input
                  type="checkbox"
                  disabled={!consentGranted}
                  checked={completed[key] === true}
                  onChange={(e) =>
                    onSaveCaseEntry({
                      travelDate,
                      completed: { ...completed, [key]: e.target.checked },
                      notes,
                    })
                  }
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <label className="fre-field" htmlFor="fre-private-notes">
            <span>Private Evidence Notes (device-only — do not enter phone, Aadhaar, OTP, or pass serials)</span>
            <textarea
              id="fre-private-notes"
              rows={3}
              maxLength={500}
              disabled={!consentGranted}
              value={notes}
              placeholder={
                consentGranted
                  ? 'Example: Boarded 500D Ordinary at Stage 3; ETIM ticket printed Rs 20 instead of Rs 17.'
                  : 'Enable local saving above to record private checklist notes.'
              }
              onChange={(e) => onSaveCaseEntry({ travelDate, completed, notes: e.target.value })}
            />
          </label>

          <div className="fre-btn-row">
            {consentGranted && (
              <button type="button" className="fre-btn" onClick={onDeleteCaseEntry}>
                <Trash2 size={14} aria-hidden="true" /> Delete This Case Note
              </button>
            )}
            <button type="button" className="fre-btn" onClick={() => setShowPrintable((v) => !v)}>
              {showPrintable ? 'Hide Case Summary' : 'Preview Printable Case Summary'}
            </button>
            <button type="button" className="fre-btn fre-btn-primary" onClick={handlePrint}>
              <Printer size={14} aria-hidden="true" /> Print Case Summary
            </button>
            <button type="button" className="fre-btn" onClick={handleDownloadTxt}>
              <Download size={14} aria-hidden="true" /> Download Summary (.txt)
            </button>
          </div>
        </div>
      ) : (
        <p className="fre-empty-inline">Select a transport notice in Step 1 to build a case checklist and printable summary.</p>
      )}

      {printStatus && (
        <p className="fre-status-note" role="status">
          {printStatus}
        </p>
      )}

      {showPrintable && (
        <article className="fre-printable-summary" aria-label="Printable case summary">
          <h4>Printable Case Summary ({summary.generatedDate})</h4>
          <pre className="fre-summary-pre">{summary.plainText}</pre>
        </article>
      )}
    </section>
  );
}
