import { useRef } from 'react';
import { FileCheck2, RotateCcw, Save, ShieldAlert, Trash2, Upload } from 'lucide-react';
import {
  DEFAULT_CHECKLIST_ITEMS,
  EVIDENCE_POLICY,
  PRIVACY_AND_BOUNDARY_NOTICES,
} from '../../constants/footpathResolution';

export default function Checklist({
  caseForm,
  checkedIds,
  onToggleCheck,
  evidenceItems,
  evidenceError,
  onSelectEvidenceFile,
  onRemoveEvidenceItem,
  onSaveDraft,
  onDownloadJson,
  onImportJson,
  onClearDraft,
  statusNotice,
  lowBandwidth = false,
}) {
  const fileInputRef = useRef(null);
  const importInputRef = useRef(null);

  const completedCount = DEFAULT_CHECKLIST_ITEMS.filter((item) => Boolean(checkedIds[item.id])).length;

  return (
    <section className="fpr-stack" aria-labelledby="fpr-evidence-heading">
      <div className="fpr-card">
        <h2 id="fpr-evidence-heading">Private checklist &amp; evidence preparation</h2>
        <p className="fpr-muted">{PRIVACY_AND_BOUNDARY_NOTICES.evidenceRetention}</p>
        <p className="fpr-muted" role="status" aria-live="polite">
          Checklist progress: {completedCount} of {DEFAULT_CHECKLIST_ITEMS.length} verified by you
          (stored locally only when you click Save Local Draft).
        </p>

        <fieldset className="fpr-fieldset">
          <legend>Preparation items for {caseForm.state || 'your location'}</legend>
          <ul className="fpr-check-list">
            {DEFAULT_CHECKLIST_ITEMS.map((item) => {
              const inputId = `fpr-chk-${item.id}`;
              return (
                <li key={item.id}>
                  <label htmlFor={inputId} className="fpr-check-label">
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={Boolean(checkedIds[item.id])}
                      onChange={() => onToggleCheck(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      </div>

      <div className="fpr-card">
        <h3>Local evidence check &amp; EXIF metadata stripping</h3>
        <p className="fpr-muted">
          Allowed files: {EVIDENCE_POLICY.allowedExtensions.join(', ')} up to 2 MB (max{' '}
          {EVIDENCE_POLICY.maxImageDimensionPx}×{EVIDENCE_POLICY.maxImageDimensionPx} px).
          Executables, HTML, and SVG files are rejected automatically.
        </p>

        <div className="fpr-banner fpr-banner-info" role="note">
          <ShieldAlert size={16} aria-hidden="true" />{' '}
          <strong>Before sharing externally:</strong> Raster images (JPG, PNG, WEBP) have EXIF/GPS
          and comment metadata stripped in your browser when supported. Faces, number plates, house
          numbers, shop signs, and PDF properties remain visible unless manually redacted.
        </div>

        <div className="fpr-upload-row">
          <label htmlFor="fpr-evidence-file">Add redacted photo or reference PDF (browser only)</label>
          <input
            ref={fileInputRef}
            id="fpr-evidence-file"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onSelectEvidenceFile(file);
            }}
          />
        </div>

        {evidenceError && (
          <p role="alert" className="fpr-banner fpr-banner-danger">
            {evidenceError}
          </p>
        )}

        {evidenceItems.length === 0 ? (
          <p className="fpr-muted">
            No local evidence files added yet. Adding files is optional; raw bytes never leave your
            device.
          </p>
        ) : (
          <ul className="fpr-evidence-list">
            {evidenceItems.map((item) => (
              <li key={item.id} className="fpr-evidence-item">
                <div className="fpr-row-between">
                  <div>
                    <FileCheck2 size={16} aria-hidden="true" />{' '}
                    <strong>{item.fileName}</strong> ({item.mimeType} · {item.sizeLabel})
                    {item.width && item.height ? ` · ${item.width}×${item.height}px` : ''}
                  </div>
                  <button
                    type="button"
                    className="fpr-btn fpr-btn-ghost"
                    onClick={() => onRemoveEvidenceItem(item.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Remove
                  </button>
                </div>
                <p className="fpr-muted">
                  Metadata status:{' '}
                  <strong>
                    {item.metadataStripped
                      ? `EXIF/GPS stripped (${item.strippedVia === 'canvas_redraw' ? 'canvas redraw' : 'binary removal'})`
                      : 'Metadata not stripped automatically (manual check required)'}
                  </strong>
                  . {item.remainingExposureNote}
                </p>
                {!lowBandwidth && item.previewUrl && (
                  <img
                    src={item.previewUrl}
                    alt={`Redacted local preview for ${item.fileName}`}
                    className="fpr-preview-img"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="fpr-card">
        <h3>Local draft persistence &amp; backup (no account required)</h3>
        <p className="fpr-muted">
          Save a sanitized JSON draft on this device (scoped separately per signed-in user or guest)
          or download a JSON checklist backup for later restoration.
        </p>

        <div className="fpr-btn-row">
          <button type="button" className="fpr-btn fpr-btn-primary" onClick={onSaveDraft}>
            <Save size={15} aria-hidden="true" /> Save local draft
          </button>
          <button type="button" className="fpr-btn fpr-btn-secondary" onClick={onDownloadJson}>
            <Upload size={15} aria-hidden="true" /> Export JSON checklist
          </button>
          <button type="button" className="fpr-btn fpr-btn-ghost" onClick={onClearDraft}>
            <RotateCcw size={15} aria-hidden="true" /> Clear my draft
          </button>
        </div>

        <div className="fpr-upload-row">
          <label htmlFor="fpr-import-json">Restore saved JSON checklist</label>
          <input
            ref={importInputRef}
            id="fpr-import-json"
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onImportJson(file);
            }}
          />
        </div>

        {statusNotice && <p className="fpr-muted">{statusNotice}</p>}
      </div>
    </section>
  );
}
