import { useState } from 'react';
import { Copy, Download, Printer } from 'lucide-react';
import {
  DEFAULT_POND_REFERENCE_DATE,
  buildPrintableSummary,
} from '../../services/communityPondEncroachmentService.js';
import { PETITION_PRINT_BODY_STYLE, fillTextPrintWindow } from '../../utils/printHtml.js';

export default function PrintableSummaryPanel({ draft, officialRecords }) {
  const [copyStatus, setCopyStatus] = useState('');
  const summaryText = buildPrintableSummary(draft, officialRecords, DEFAULT_POND_REFERENCE_DATE);

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
        setCopyStatus('Redacted summary copied to clipboard.');
      } else {
        setCopyStatus('Clipboard API unavailable in this browser; select text manually.');
      }
    } catch {
      setCopyStatus('Could not copy automatically; select the text box to copy.');
    }
  };

  const handlePrint = () => {
    if (typeof window === 'undefined') return;
    const printWin = window.open('', '_blank', 'noopener,noreferrer');
    if (printWin) {
      fillTextPrintWindow(
        printWin,
        'Community Pond Encroachment Follow-Up Packet',
        summaryText,
        PETITION_PRINT_BODY_STYLE
      );
      if (typeof printWin.print === 'function') printWin.print();
    } else if (typeof window.print === 'function') {
      window.print();
    }
  };

  const handleExportJson = () => {
    if (typeof window === 'undefined' || typeof Blob === 'undefined') return;
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer:
        'Independent Civic Help Setu preparation export — NOT an official filing or case status.',
      selectedJurisdiction: draft.selectedJurisdiction,
      pondLabel: draft.pondLabel,
      checklistState: draft.checklistState,
      observations: draft.observations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'community-pond-followup-packet.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-labelledby="pond-summary-heading" className="chs-pond-section">
      <div className="chs-pond-section-head">
        <h2 id="pond-summary-heading">Printable Follow-Up Summary</h2>
        <p>
          Generates a redacted, plain-text preparation packet distinguishing verified official sources, stale/conflicting warnings, authority-scoped checklist progress, and user-entered observations.
        </p>
      </div>

      <div className="chs-pond-toolbar">
        <button type="button" className="chs-pond-btn chs-pond-btn-primary" onClick={handlePrint}>
          <Printer size={16} aria-hidden="true" /> Print summary
        </button>
        <button type="button" className="chs-pond-btn chs-pond-btn-secondary" onClick={handleCopy}>
          <Copy size={16} aria-hidden="true" /> Copy plain text
        </button>
        <button type="button" className="chs-pond-btn chs-pond-btn-secondary" onClick={handleExportJson}>
          <Download size={16} aria-hidden="true" /> Export redacted JSON
        </button>
      </div>

      {copyStatus && (
        <p className="chs-pond-feedback" role="status" aria-live="polite">
          {copyStatus}
        </p>
      )}

      <pre className="chs-pond-print-preview" tabIndex={0} aria-label="Printable follow-up packet preview">
        {summaryText}
      </pre>
    </section>
  );
}
