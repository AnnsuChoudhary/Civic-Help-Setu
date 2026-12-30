import { useRef, useState } from 'react';
import { FileCheck2, RotateCcw, Save, ShieldAlert, Trash2, Upload } from 'lucide-react';
import {
  DEFAULT_CHECKLIST_ITEMS,
  EVIDENCE_CHECKLIST_TAGS,
  EVIDENCE_CHECKLIST_TAG_LABELS,
  EVIDENCE_POLICY,
  PRIVACY_AND_BOUNDARY_NOTICES,
} from '../../constants/streetVendorDispute';

export default function DisputeChecklist({
  caseForm,
  checkedIds,
  onToggleCheck,
  evidenceItems,
  evidenceError,
  onSelectEvidenceFile,
  onRemoveEvidenceItem,
  onSaveDraft,
  onLoadDraft,
  onDownloadJson,
  onImportJson,
  onClearDraft,
  statusNotice,
  lowBandwidth = false,
}) {
  const fileInputRef = useRef(null);
  const importInputRef = useRef(null);
  const [selectedTag, setSelectedTag] = useState('survey_acknowledgement_or_slip');

  const completedCount = DEFAULT_CHECKLIST_ITEMS.filter((item) => Boolean(checkedIds[item.id])).length;

  return (
    <section className="svd-stack" aria-labelledby="svd-evidence-heading">
      <div className="svd-card">
        <h2 id="svd-evidence-heading">Private checklist &amp; local draft recovery</h2>
        <p className="svd-muted">{PRIVACY_AND_BOUNDARY_NOTICES.evidenceRetention}</p>
        <p className="svd-muted" role="status" aria-live="polite">
          Checklist progress: {completedCount} of {DEFAULT_CHECKLIST_ITEMS.length} verified by you
          (stored locally only when you click Save local draft).
        </p>

        <fieldset className="svd-fieldset">
          <legend>Preparation items for {caseForm.state || 'your state'}</legend>
          <ul className="svd-check-list">
            {DEFAULT_CHECKLIST_ITEMS.map((item) => {
              const inputId = `svd-chk-${item.id}`;
              return (
                <li key={item.id}>
                  <label htmlFor={inputId} className="svd-check-label">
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

        <div className="svd-btn-row">
          <button type="button" className="svd-btn svd-btn-primary" onClick={onSaveDraft}>
            <Save size={16} aria-hidden="true" />
            Save local draft
          </button>
          <button type="button" className="svd-btn" onClick={onLoadDraft}>
            <RotateCcw size={16} aria-hidden="true" />
            Restore saved draft
          </button>
          <button type="button" className="svd-btn" onClick={onDownloadJson}>
            Export checklist JSON
          </button>
          <label htmlFor="svd-import-json" className="svd-btn" style={{ cursor: 'pointer' }}>
            <Upload size={16} aria-hidden="true" />
            Restore checklist JSON
            <input
              ref={importInputRef}
              id="svd-import-json"
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onImportJson(file);
              }}
            />
          </label>
          <button type="button" className="svd-btn" onClick={onClearDraft}>
            <Trash2 size={16} aria-hidden="true" />
            Clear saved draft
          </button>
        </div>

        {statusNotice && (
          <p role="status" aria-live="polite" className="svd-banner svd-banner-info">
            {statusNotice}
          </p>
        )}
      </div>

      <div className="svd-card">
        <h3>Local evidence inspection &amp; EXIF metadata stripping</h3>
        <p className="svd-muted">
          Allowed formats: {EVIDENCE_POLICY.allowedExtensions.join(', ')} up to 5 MB (max{' '}
          {EVIDENCE_POLICY.maxImageDimensionPx}×{EVIDENCE_POLICY.maxImageDimensionPx} px).
          Executables, HTML, XML, scripts, and SVG files are rejected automatically.
        </p>

        <div className="svd-banner svd-banner-warn" role="note">
          <ShieldAlert size={16} aria-hidden="true" />{' '}
          <strong>Retention &amp; sharing disclosure:</strong> Files remain strictly in your
          browser memory (zero server upload). Raster photos (JPG, PNG, WEBP) have EXIF/GPS and
          comment metadata stripped locally. Faces, stall signs, Aadhaar/QR codes printed on
          certificates, and PDF document properties remain visible unless manually redacted before
          sharing with an authority.
        </div>

        <div className="svd-grid-2">
          <div className="svd-field">
            <label htmlFor="svd-evidence-tag">Document category label</label>
            <select
              id="svd-evidence-tag"
              className="svd-select"
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
            >
              {EVIDENCE_CHECKLIST_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {EVIDENCE_CHECKLIST_TAG_LABELS[tag]}
                </option>
              ))}
            </select>
          </div>
          <div className="svd-field">
            <label htmlFor="svd-evidence-file">Add redacted photo or notice PDF (browser-local only)</label>
            <input
              ref={fileInputRef}
              id="svd-evidence-file"
              className="svd-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onSelectEvidenceFile(file, selectedTag);
              }}
            />
          </div>
        </div>

        {evidenceError && (
          <p role="alert" className="svd-banner svd-banner-danger">
            {evidenceError}
          </p>
        )}

        {evidenceItems.length === 0 ? (
          <p className="svd-muted">
            No local evidence files attached yet. Adding files is optional; raw bytes never leave
            your device.
          </p>
        ) : (
          <ul className="svd-evidence-list">
            {evidenceItems.map((item) => (
              <li key={item.id} className="svd-evidence-item">
                <div className="svd-row-between">
                  <div>
                    <FileCheck2 size={16} aria-hidden="true" />{' '}
                    <strong>{item.fileName}</strong> ({item.mimeType} · {item.sizeLabel})
                    {item.width && item.height ? ` · ${item.width}×${item.height}px` : ''}
                  </div>
                  <button
                    type="button"
                    className="svd-btn"
                    onClick={() => onRemoveEvidenceItem(item.id)}
                  >
                    Remove
                  </button>
                </div>
                <p className="svd-muted">
                  Category: {EVIDENCE_CHECKLIST_TAG_LABELS[item.tag] || item.tag} · Metadata status:{' '}
                  <strong>{item.metadataRemovalStatus}</strong>
                </p>
                <p className="svd-muted">{item.disclosure}</p>
                {!lowBandwidth && item.previewUrl && item.mimeType.startsWith('image/') && (
                  <img
                    src={item.previewUrl}
                    alt={`Locally stripped preview of ${item.fileName}`}
                    className="svd-preview-img"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
