import { useState } from 'react';
import { Printer, Download, X } from 'lucide-react';

export default function PublicWorksCaseSummaryModal({ summary, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!summary) return null;

  const handlePrint = () => {
    window.print?.();
  };

  const handleDownload = () => {
    const blob = new Blob([summary.textSummary], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${summary.projectId}-case-summary.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(summary.textSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="pwt-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwt-summary-modal-title"
    >
      <div className="pwt-modal">
        <div className="pwt-panel-header">
          <h2 id="pwt-summary-modal-title" className="pwt-section-title">
            Printable Neutral Case Summary ({summary.projectId})
          </h2>
          <button
            type="button"
            className="pwt-btn pwt-btn-secondary"
            onClick={onClose}
            aria-label="Close printable case summary"
          >
            <X size={16} aria-hidden="true" /> Close
          </button>
        </div>

        <p className="pwt-muted" style={{ marginTop: 0 }}>
          Separates official dated sources from citizen observations and flags uncertainty explicitly.
          Private evidence notes are excluded by default.
        </p>

        <pre className="pwt-summary-pre">{summary.textSummary}</pre>

        <div className="pwt-btn-row" style={{ marginTop: '0.85rem' }}>
          <button type="button" className="pwt-btn pwt-btn-primary" onClick={handlePrint}>
            <Printer size={15} aria-hidden="true" /> Print Summary
          </button>
          <button type="button" className="pwt-btn pwt-btn-secondary" onClick={handleDownload}>
            <Download size={15} aria-hidden="true" /> Download (.txt)
          </button>
          <button type="button" className="pwt-btn pwt-btn-secondary" onClick={handleCopy}>
            {copied ? 'Copied to clipboard' : 'Copy Text'}
          </button>
        </div>
      </div>
    </div>
  );
}
