import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, FileSearch, ShieldAlert } from 'lucide-react';
import {
  buildRedactedPreview,
  evaluateRedactions,
} from '../../services/evidenceRedactionService';

const ACTION_OPTIONS = [
  { id: 'preserve', label: 'Preserve', plainLabel: 'Keep visible' },
  { id: 'mask', label: 'Mask / Generalize', plainLabel: 'Make general' },
  { id: 'redact', label: 'Redact', plainLabel: 'Hide completely' },
];

export default function RedactionDocumentEditor({
  scenario,
  session,
  isPlainLanguage = false,
  onSegmentActionChange,
}) {
  const [previewMode, setPreviewMode] = useState(false);
  const [scanTriggered, setScanTriggered] = useState(false);
  const [openReasoningIds, setOpenReasoningIds] = useState({});

  const doc = scenario?.document;
  if (!doc) return null;

  const evaluation = evaluateRedactions(scenario, session?.segmentActions);
  const { scan } = evaluation;
  const previewRows = buildRedactedPreview(scenario, session?.segmentActions);

  const toggleReasoning = (segId) => {
    setOpenReasoningIds((prev) => ({ ...prev, [segId]: !prev[segId] }));
  };

  return (
    <section aria-labelledby="redaction-workbench-heading" className="redaction-puzzle__card">
      <div className="redaction-puzzle__header-row">
        <div>
          <span className="redaction-puzzle__badge">
            <FileSearch size={14} aria-hidden="true" />
            Step 1 · Synthetic Record Redaction Workbench
          </span>
          <h2 id="redaction-workbench-heading" style={{ margin: '0.45rem 0 0.2rem', fontSize: '1.18rem' }}>
            {doc.recordTitle}
          </h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            <strong>Issuing Office:</strong> {doc.issuingOffice} &middot; <strong>Record Date:</strong> {doc.recordDate}
          </p>
        </div>

        <div className="redaction-puzzle__controls-row" style={{ margin: 0 }}>
          <button
            type="button"
            className="btn btn-secondary redaction-puzzle__btn-sm"
            aria-pressed={previewMode}
            onClick={() => setPreviewMode((p) => !p)}
          >
            {previewMode ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            {previewMode ? 'Back to Clause Editor' : 'Preview Redacted Output'}
          </button>

          <button
            type="button"
            className="btn btn-primary redaction-puzzle__btn-sm"
            onClick={() => setScanTriggered(true)}
          >
            <ShieldAlert size={15} aria-hidden="true" />
            Run PII &amp; Accountability Scan
          </button>
        </div>
      </div>

      <div className="redaction-puzzle__banner" role="note">
        <strong>How to redact:</strong>{' '}
        {isPlainLanguage
          ? 'Hide personal details (names, phones, addresses, IDs, bank codes). Make indirect clues general. Keep dates, fines, and official orders visible.'
          : 'Choose Redact for direct PII, Mask / Generalize for indirect quasi-identifiers, and Preserve for dates, orders, and public-interest accountability facts.'}
      </div>

      {previewMode ? (
        <div className="redaction-puzzle__preview-box" aria-label="Redacted publication preview">
          <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Proposed Public Record Preview</h3>
          {previewRows.map((row) => (
            <div key={row.id} className="redaction-puzzle__preview-line">
              <span className="redaction-puzzle__badge" style={{ marginRight: '0.5rem' }}>
                {row.label}
              </span>
              <span
                className={
                  row.action === 'redact'
                    ? 'redaction-puzzle__token--redacted'
                    : row.action === 'mask'
                      ? 'redaction-puzzle__token--masked'
                      : 'redaction-puzzle__token--preserved'
                }
              >
                {row.displayText}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="redaction-puzzle__segments">
          {doc.segments.map((seg) => {
            const currentAction = session?.segmentActions?.[seg.id] || 'preserve';
            const evalItem = evaluation.items.find((i) => i.segmentId === seg.id);
            const showReasoning = Boolean(openReasoningIds[seg.id]);

            return (
              <fieldset key={seg.id} className="redaction-puzzle__segment-card">
                <legend className="redaction-puzzle__segment-legend">
                  {seg.label}
                </legend>

                <p className="redaction-puzzle__excerpt">
                  {currentAction === 'redact'
                    ? `[REDACTED: ${seg.redactionTag || 'PERSONAL DATA'}]`
                    : currentAction === 'mask'
                      ? seg.maskedText || '[GENERALIZED]'
                      : seg.rawText}
                </p>

                <div className="redaction-puzzle__controls-row" role="group" aria-label={`Action for ${seg.label}`}>
                  {ACTION_OPTIONS.map((opt) => {
                    const isDisabled = opt.id === 'mask' && !seg.maskedText;
                    const isActive = currentAction === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isDisabled}
                        aria-pressed={isActive}
                        className={`redaction-puzzle__action-pill ${
                          isActive ? `redaction-puzzle__action-pill--${opt.id}` : ''
                        }`}
                        onClick={() => onSegmentActionChange(seg.id, opt.id)}
                      >
                        {isPlainLanguage ? opt.plainLabel : opt.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    className="btn btn-secondary redaction-puzzle__btn-sm"
                    aria-expanded={showReasoning}
                    onClick={() => toggleReasoning(seg.id)}
                  >
                    {showReasoning ? 'Hide Evidence Note' : 'Check Evidence Note'}
                  </button>
                </div>

                {showReasoning && evalItem && (
                  <div className="redaction-puzzle__reasoning-box" role="status" aria-live="polite">
                    <p style={{ margin: '0 0 0.25rem' }}>
                      <strong>Assessment:</strong>{' '}
                      {evalItem.isExact
                        ? 'Matches recommended disclosure practice.'
                        : evalItem.isAcceptable
                          ? 'Acceptable protective action (generalization is preferred).'
                          : `Recommended action is "${evalItem.expectedAction}".`}
                    </p>
                    <p style={{ margin: '0 0 0.2rem', fontSize: '0.9rem' }}>
                      {isPlainLanguage ? evalItem.plainLanguageExplanation : evalItem.explanation}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      <strong>Reference:</strong> {evalItem.citation}
                    </p>
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>
      )}

      {scanTriggered && (
        <div
          className={`redaction-puzzle__banner ${
            scan.isSafeToExport && scan.preservesPublicInterest
              ? 'redaction-puzzle__banner--ok'
              : 'redaction-puzzle__banner--warn'
          }`}
          role="status"
          aria-live="polite"
        >
          <h3 style={{ margin: '0 0 0.4rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            {scan.isSafeToExport && scan.preservesPublicInterest ? (
              <CheckCircle2 size={17} aria-hidden="true" />
            ) : (
              <AlertTriangle size={17} aria-hidden="true" />
            )}
            Automated PII &amp; Public-Interest Scan Results
          </h3>

          {scan.exposedPii.length === 0 &&
          scan.quasiLinkageRisks.length === 0 &&
          scan.overRedactedPublic.length === 0 ? (
            <p style={{ margin: 0 }}>
              Pass: Zero direct PII or quasi-identifier linkage risks detected, and all public-interest dates and decisions remain intact.
            </p>
          ) : (
            <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.25rem' }}>
              {scan.exposedPii.map((hit) => (
                <li key={hit.segmentId}>
                  <strong>Exposed PII ({hit.label}):</strong>{' '}
                  {isPlainLanguage ? hit.plainLanguageReason : hit.reason}
                </li>
              ))}
              {scan.quasiLinkageRisks.map((risk) => (
                <li key={risk.quasiIdGroup}>
                  <strong>Quasi-Identifier Risk:</strong>{' '}
                  {isPlainLanguage ? risk.plainLanguageReason : risk.reason}
                </li>
              ))}
              {scan.overRedactedPublic.map((over) => (
                <li key={over.segmentId}>
                  <strong>Over-Redaction Warning ({over.label}):</strong>{' '}
                  {isPlainLanguage ? over.plainLanguageReason : over.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
