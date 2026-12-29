import { useRef } from 'react';
import { FileCheck2, RotateCcw, Save, ShieldAlert, Trash2, Upload } from 'lucide-react';
import {
  DEFAULT_CHECKLIST_ITEMS,
  EVIDENCE_POLICY,
  PRIVACY_AND_BOUNDARY_NOTICES,
} from '../../constants/medicineStockoutDirectory';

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
    <section className="hms-stack" aria-labelledby="hms-evidence-heading">
      <div className="hms-card">
        <h2 id="hms-evidence-heading">Private counter checklist &amp; evidence preparation</h2>
        <p className="hms-muted">{PRIVACY_AND_BOUNDARY_NOTICES.evidenceRetention}</p>
        <p className="hms-muted" role="status" aria-live="polite">
          Checklist progress: {completedCount} of {DEFAULT_CHECKLIST_ITEMS.length} verified by you
          (stored locally in your browser only when you click Save local draft).
        </p>

        <fieldset className="hms-fieldset">
          <legend>Counter &amp; safety checks for {caseForm.state || 'your state'}</legend>
          <ul className="hms-check-list">
            {DEFAULT_CHECKLIST_ITEMS.map((item) => {
              const inputId = `hms-chk-${item.id}`;
              return (
                <li key={item.id}>
                  <label htmlFor={inputId} className="hms-check-label">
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

      <div className="hms-card">
        <h3>Local evidence validation &amp; EXIF metadata stripping</h3>
        <p className="hms-muted">
          Allowed formats: {EVIDENCE_POLICY.allowedExtensions.join(', ')} up to 5 MB (max{' '}
          {EVIDENCE_POLICY.maxImageDimensionPx}×{EVIDENCE_POLICY.maxImageDimensionPx} px).
          Executables, HTML, scripts, and SVG files are rejected automatically.
        </p>

        <div className="hms-banner hms-banner-info" role="note">
          <ShieldAlert size={16} aria-hidden="true" />{' '}
          <strong>Before sharing with a hospital GRO or official portal:</strong> Raster photos
          (JPG, PNG, WEBP) have EXIF/GPS and comment metadata stripped locally in your browser.
          Patient names, UHID/MRN numbers, QR codes, faces, and PDF document properties remain
          visible unless redacted beforehand.
        </div>

        <div className="hms-upload-row">
          <label htmlFor="hms-evidence-file">
            Add redacted NA-stamp photo or pharmacy counter notice PDF (browser-local only)
          </label>
          <input
            ref={fileInputRef}
            id="hms-evidence-file"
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
          <p role="alert" className="hms-banner hms-banner-danger">
            {evidenceError}
          </p>
        )}

        {evidenceItems.length === 0 ? (
          <p className="hms-muted">
            No local evidence files added yet. Attaching files is optional; raw bytes never leave
            your device.
          </p>
        ) : (
          <ul className="hms-evidence-list">
            {evidenceItems.map((item) => (
              <li key={item.id} className="hms-evidence-item">
                <div className="hms-row-between">
                  <div>
                    <FileCheck2 size={16} aria-hidden="true" />{' '}
                    <strong>{item.fileName}</strong> ({item.mimeType} · {item.sizeLabel})
                    {item.width && item.height ? ` · ${item.width}×${item.height}px` : ''}
                  </div>
                  <button
                    type="button"
                    className="hms-btn hms-btn-ghost"
                    onClick={() => onRemoveEvidenceItem(item.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Remove
                  </button>
                </div>
                <p className="hms-muted">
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
                    className="hms-preview-img"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="hms-card">
        <h3>Local draft persistence &amp; backup (no account required)</h3>
        <p className="hms-muted">
          Save a sanitized JSON draft on this device (isolated per signed-in user or guest) or
          download a JSON checklist backup for offline restoration.
        </p>

        <div className="hms-btn-row">
          <button type="button" className="hms-btn hms-btn-primary" onClick={onSaveDraft}>
            <Save size={15} aria-hidden="true" /> Save local draft
          </button>
          <button type="button" className="hms-btn hms-btn-secondary" onClick={onDownloadJson}>
            <Upload size={15} aria-hidden="true" /> Export JSON checklist
          </button>
          <button type="button" className="hms-btn hms-btn-ghost" onClick={onClearDraft}>
            <RotateCcw size={15} aria-hidden="true" /> Clear my draft
          </button>
        </div>

        <div className="hms-upload-row">
          <label htmlFor="hms-import-json">Restore saved JSON checklist</label>
          <input
            ref={importInputRef}
            id="hms-import-json"
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onImportJson(file);
            }}
          />
        </div>

        {statusNotice && <p className="hms-muted">{statusNotice}</p>}
      </div>
    </section>
  );
}
