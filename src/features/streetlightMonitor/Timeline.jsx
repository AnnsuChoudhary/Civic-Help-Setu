import { useEffect, useRef, useState } from 'react';
import {
  ACCESSIBILITY_CONCERNS,
  ACCESSIBILITY_CONCERN_LABELS,
  EVIDENCE_ITEM_LABELS,
  EVIDENCE_ITEM_TYPES,
  EVIDENCE_POLICY,
  PRIVACY_AND_BOUNDARY_NOTICES,
  STREETLIGHT_ISSUE_LABELS,
  STREETLIGHT_ISSUE_TYPES,
  TIMELINE_EVENT_KINDS,
  TIMELINE_EVENT_LABELS,
  WARD_GRID_CELLS,
} from '../../constants/streetlightMonitor';
import {
  currentIstDateTime,
  evaluateWardSiteTimeline,
  scanSensitiveInput,
  validateTimelineEntries,
  validateWardCode,
} from '../../services/streetlightMonitorEngine';
import {
  buildJsonChecklistExport,
  parseChecklistImport,
  revokeEvidencePreviewUrls,
  triggerSafeDownload,
  validateAndPrepareEvidenceFile,
} from '../../services/streetlightMonitorEvidenceService';

const BLANK_EVENT = () => ({
  date: currentIstDateTime(),
  kind: TIMELINE_EVENT_KINDS[0],
  category: STREETLIGHT_ISSUE_TYPES[0],
  impact: ACCESSIBILITY_CONCERNS[0],
  proof: EVIDENCE_ITEM_TYPES[0],
  poleOrStretch: '',
});

export default function Timeline({
  draft,
  onDraftChange,
  onSaveLocal,
  onClearLocal,
  onAppealClassification,
  catalogRows = [],
  bmcPoleTargetVerified = false,
  persistenceEnabled = true,
  onTogglePersistence,
  storageStatus = '',
}) {
  const [form, setForm] = useState(BLANK_EVENT);
  const [editingIndex, setEditingIndex] = useState(-1);
  const [eventMessage, setEventMessage] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadNotice, setUploadNotice] = useState('');
  const [previews, setPreviews] = useState({});
  const [nowMs, setNowMs] = useState(Date.now);
  const dateInputRef = useRef(null);
  const importInputRef = useRef(null);
  const previewsRef = useRef({});

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    previewsRef.current = previews;
  }, [previews]);

  useEffect(
    () => () => {
      revokeEvidencePreviewUrls(Object.values(previewsRef.current).map((url) => ({ previewUrl: url })));
    },
    [],
  );

  const wardValid = !draft.ward || validateWardCode(draft.ward);
  const evaluation = evaluateWardSiteTimeline(draft.entries || [], {
    bmcPoleTargetVerified,
    nowMs,
  });

  function updateDraft(patch) {
    onDraftChange({
      ...draft,
      ...patch,
      reviewedConfirmed: false,
    });
  }

  function handleCommitEvent(e) {
    e.preventDefault();
    setEventMessage('');
    const poleScan = scanSensitiveInput(form.poleOrStretch);
    if (!poleScan.clean) {
      setEventMessage('Remove phone numbers, emails, Aadhaar, or passwords from the landmark note.');
      return;
    }
    try {
      const nextEntries = validateTimelineEntries(
        [...(draft.entries || []).filter((_, i) => i !== editingIndex), form],
        { nowMs },
      );
      updateDraft({ entries: nextEntries });
      setEventMessage(
        editingIndex >= 0 ? 'Timeline event updated locally.' : 'Observation recorded privately.',
      );
      setEditingIndex(-1);
      setForm(BLANK_EVENT());
    } catch (err) {
      setEventMessage(err?.message || 'Unable to record event.');
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setUploadNotice('');
    if ((draft.evidenceInventory || []).length >= EVIDENCE_POLICY.maxFilesPerCase) {
      setUploadError(`Maximum ${EVIDENCE_POLICY.maxFilesPerCase} evidence items per draft.`);
      return;
    }
    const result = await validateAndPrepareEvidenceFile(file);
    if (!result.ok) {
      setUploadError(result.error);
      return;
    }
    const { item } = result;
    if (item.previewUrl) {
      setPreviews((prev) => ({ ...prev, [item.id]: item.previewUrl }));
    }
    updateDraft({
      evidenceInventory: [
        ...(draft.evidenceInventory || []),
        {
          id: item.id,
          name: item.name,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          metadataStripped: item.metadataStripped,
          note: item.note,
        },
      ],
    });
    setUploadNotice(item.note);
  }

  function removeEvidence(id) {
    if (previews[id]) {
      revokeEvidencePreviewUrls([{ previewUrl: previews[id] }]);
      setPreviews((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    }
    updateDraft({
      evidenceInventory: (draft.evidenceInventory || []).filter((ev) => ev.id !== id),
    });
  }

  async function handleImportJson(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEventMessage('');
    try {
      if (file.size > 64 * 1024) throw new Error('Backup JSON must be 64 KB or smaller.');
      const text = await file.text();
      const restored = parseChecklistImport(text);
      onDraftChange(restored);
      setEventMessage('Saved draft restored on this device. Review summary before exporting.');
    } catch (err) {
      setEventMessage(err?.message || 'Unable to restore draft JSON.');
    }
  }

  const noteScan = scanSensitiveInput(draft.note || '');

  return (
    <section className="slm-panel" aria-labelledby="slm-ward-heading">
      <h2 id="slm-ward-heading">Ward Failure Mapping, Chronology &amp; Private Evidence</h2>
      <p className="slm-muted">
        {PRIVACY_AND_BOUNDARY_NOTICES.privateByDefault} {PRIVACY_AND_BOUNDARY_NOTICES.dataMinimisation}
      </p>

      <div className="slm-subpanel">
        <div className="slm-grid-two">
          <label className="slm-field">
            <span>Public ward code (max 12 alphanumeric/hyphen characters)</span>
            <input
              type="text"
              maxLength={12}
              value={draft.ward || ''}
              onChange={(e) => updateDraft({ ward: e.target.value.toUpperCase() })}
              placeholder="e.g. WARD-12 or K-WEST"
            />
          </label>
          <label className="slm-field">
            <span>Local authority / municipality name (optional)</span>
            <input
              type="text"
              maxLength={100}
              value={draft.municipality || ''}
              onChange={(e) => updateDraft({ municipality: e.target.value })}
              placeholder="e.g. Greater Chennai Corporation"
            />
          </label>
        </div>

        {!wardValid && (
          <p role="alert" className="slm-alert slm-alert-error">
            Enter only a public ward code (start with letter/digit; no 5+ consecutive digits or phone numbers).
          </p>
        )}

        <div>
          <p id="slm-grid-label" className="slm-label-strong">
            Schematic ward cell grid (North at top; select one corridor cell per draft)
          </p>
          <div className="slm-ward-grid" role="group" aria-labelledby="slm-grid-label">
            {WARD_GRID_CELLS.map((cell) => (
              <button
                key={cell}
                type="button"
                className="slm-cell-btn"
                aria-pressed={draft.site === cell}
                onClick={() => updateDraft({ site: cell })}
              >
                <span>{cell}</span>
                <small>{draft.site === cell ? `${(draft.entries || []).length} events` : 'Select'}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="slm-subpanel" style={{ marginTop: '1rem' }}>
        <div className="slm-row-between">
          <div>
            <h3>Automated Follow-Up &amp; Service-Level Status</h3>
            <p role="status" aria-live="polite">
              <strong>{evaluation.status}</strong> · {evaluation.outageDays} outage day(s) · {evaluation.advice}
            </p>
            <p className="slm-muted">{evaluation.clockText}</p>
          </div>
          {onAppealClassification && (
            <button
              type="button"
              className="slm-btn slm-btn-secondary"
              onClick={() =>
                onAppealClassification(
                  evaluation.hasConflict
                    ? 'conflict_detection'
                    : evaluation.isRepeat
                      ? 'repeat_outage_flag'
                      : 'sla_clock_evaluation',
                )
              }
            >
              Appeal automated classification
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleCommitEvent} className="slm-subpanel" style={{ marginTop: '1rem' }}>
        <h3>{editingIndex >= 0 ? 'Correct Timeline Entry' : 'Record Observation or Official Update'}</h3>
        <div className="slm-grid-three">
          <label className="slm-field">
            <span>Date &amp; time (IST)</span>
            <input
              ref={dateInputRef}
              type="datetime-local"
              max={currentIstDateTime(nowMs)}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
          <label className="slm-field">
            <span>Event type (observation vs official check)</span>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              {TIMELINE_EVENT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {TIMELINE_EVENT_LABELS[kind]}
                </option>
              ))}
            </select>
          </label>
          <label className="slm-field">
            <span>Issue category</span>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {STREETLIGHT_ISSUE_TYPES.map((cat) => (
                <option key={cat} value={cat}>
                  {STREETLIGHT_ISSUE_LABELS[cat]}
                </option>
              ))}
            </select>
          </label>
          <label className="slm-field">
            <span>Accessibility concern</span>
            <select value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })}>
              {ACCESSIBILITY_CONCERNS.map((imp) => (
                <option key={imp} value={imp}>
                  {ACCESSIBILITY_CONCERN_LABELS[imp]}
                </option>
              ))}
            </select>
          </label>
          <label className="slm-field">
            <span>Private evidence held</span>
            <select value={form.proof} onChange={(e) => setForm({ ...form, proof: e.target.value })}>
              {EVIDENCE_ITEM_TYPES.map((ev) => (
                <option key={ev} value={ev}>
                  {EVIDENCE_ITEM_LABELS[ev]}
                </option>
              ))}
            </select>
          </label>
          <label className="slm-field">
            <span>Public landmark / pole tag (no address)</span>
            <input
              type="text"
              maxLength={80}
              value={form.poleOrStretch}
              onChange={(e) => setForm({ ...form, poleOrStretch: e.target.value })}
              placeholder="e.g. Bus bay crossing corner"
            />
          </label>
        </div>
        <div className="slm-actions">
          <button type="submit" className="slm-btn">
            {editingIndex >= 0 ? 'Save event edit' : 'Add timeline event'}
          </button>
          {editingIndex >= 0 && (
            <button
              type="button"
              className="slm-btn slm-btn-secondary"
              onClick={() => {
                setEditingIndex(-1);
                setForm(BLANK_EVENT());
              }}
            >
              Cancel edit
            </button>
          )}
        </div>
        {eventMessage && (
          <p role="status" aria-live="polite" className="slm-muted">
            {eventMessage}
          </p>
        )}
      </form>

      <div className="slm-subpanel" style={{ marginTop: '1rem' }}>
        <h3>Chronology ({(draft.entries || []).length} events)</h3>
        {(draft.entries || []).length === 0 ? (
          <p className="slm-muted">No timeline entries yet. Add your first observation or receipt above.</p>
        ) : (
          <ol className="slm-timeline-list">
            {(draft.entries || []).map((item, idx) => (
              <li key={`${item.date}-${item.kind}`}>
                <div>
                  <strong>
                    {item.date} IST · {TIMELINE_EVENT_LABELS[item.kind] || item.kind}
                  </strong>
                  <div className="slm-muted">
                    {STREETLIGHT_ISSUE_LABELS[item.category] || item.category} · Access:{' '}
                    {ACCESSIBILITY_CONCERN_LABELS[item.impact] || item.impact} · Proof:{' '}
                    {EVIDENCE_ITEM_LABELS[item.proof] || item.proof}
                    {item.poleOrStretch ? ` · Landmark: ${item.poleOrStretch}` : ''}
                  </div>
                </div>
                <div className="slm-actions">
                  <button
                    type="button"
                    className="slm-btn slm-btn-secondary"
                    aria-label={`Edit event ${idx + 1}`}
                    onClick={() => {
                      setEditingIndex(idx);
                      setForm(item);
                      dateInputRef.current?.focus();
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="slm-btn slm-btn-danger"
                    aria-label={`Remove event ${idx + 1}`}
                    onClick={() => {
                      updateDraft({
                        entries: (draft.entries || []).filter((_, i) => i !== idx),
                      });
                      setEditingIndex(-1);
                    }}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="slm-subpanel" style={{ marginTop: '1rem' }}>
        <h3>Private Evidence Check (Metadata Stripped Locally)</h3>
        <div className="slm-alert slm-alert-info">
          <strong>Retention &amp; Privacy Disclosure:</strong>{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.retentionAndSharing}{' '}
          {PRIVACY_AND_BOUNDARY_NOTICES.metadataResidualRisk}
        </div>
        <label className="slm-field">
          <span>Attach JPEG, PNG, WebP, or PDF (max 2 MB, never uploaded to server)</span>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileUpload}
          />
        </label>
        {uploadError && (
          <p role="alert" className="slm-alert slm-alert-error">
            {uploadError}
          </p>
        )}
        {uploadNotice && (
          <p role="status" aria-live="polite" className="slm-alert slm-alert-info">
            {uploadNotice}
          </p>
        )}
        {(draft.evidenceInventory || []).length > 0 && (
          <ul className="slm-evidence-list">
            {draft.evidenceInventory.map((ev) => (
              <li key={ev.id}>
                <div>
                  <strong>{ev.name}</strong> ({ev.mimeType}, {ev.sizeBytes} B) ·{' '}
                  <span>
                    {ev.metadataStripped
                      ? 'EXIF/metadata stripped locally'
                      : 'Metadata not stripped (manual review required)'}
                  </span>
                  {ev.note && <div className="slm-muted">{ev.note}</div>}
                  {previews[ev.id] && (
                    <img
                      src={previews[ev.id]}
                      alt={`Redacted preview of ${ev.name}`}
                      className="slm-evidence-preview"
                    />
                  )}
                </div>
                <button
                  type="button"
                  className="slm-btn slm-btn-danger"
                  onClick={() => removeEvidence(ev.id)}
                >
                  Remove file
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="slm-subpanel" style={{ marginTop: '1rem' }}>
        <h3>Private Follow-Up Note &amp; Account-Free Draft Controls</h3>
        <label className="slm-field">
          <span>Non-personal follow-up note (max 800 characters)</span>
          <textarea
            rows={3}
            maxLength={800}
            value={draft.note || ''}
            onChange={(e) => updateDraft({ note: e.target.value })}
          />
        </label>
        {!noteScan.clean && (
          <p role="alert" className="slm-alert slm-alert-error">
            Remove personal identifiers, emails, phone numbers, Aadhaar, or credentials from your note.
          </p>
        )}
        {onTogglePersistence && (
          <label className="slm-checkbox">
            <input
              type="checkbox"
              checked={persistenceEnabled}
              onChange={(e) => onTogglePersistence(e.target.checked)}
            />
            Save sanitized draft locally in this browser (no account required; isolated per user)
          </label>
        )}
        <div className="slm-actions">
          <button type="button" className="slm-btn" onClick={onSaveLocal} disabled={!noteScan.clean}>
            Save draft locally
          </button>
          <button
            type="button"
            className="slm-btn slm-btn-secondary"
            onClick={() => {
              const content = buildJsonChecklistExport(draft, catalogRows);
              triggerSafeDownload('streetlight-checklist-draft.json', content, 'application/json');
            }}
          >
            Export JSON backup
          </button>
          <button
            type="button"
            className="slm-btn slm-btn-secondary"
            onClick={() => importInputRef.current?.click()}
          >
            Restore JSON draft
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            aria-label="Restore JSON draft file"
            onChange={handleImportJson}
          />
          <button type="button" className="slm-btn slm-btn-danger" onClick={onClearLocal}>
            Clear local draft
          </button>
        </div>
        {storageStatus && (
          <p role="status" aria-live="polite" className="slm-muted">
            {storageStatus}
          </p>
        )}
      </div>
    </section>
  );
}
