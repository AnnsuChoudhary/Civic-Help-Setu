import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  Eye,
  Languages,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  CHECK_STATUS_LABELS,
  CORRECTION_STATUSES,
  CORRECTION_STATUS_LABELS,
  CORRECTION_TRANSITIONS,
  FLOOR_OPTIONS,
  NON_FABRICATION_NOTICE,
  OFFICIAL_SIGNAGE_REFERENCES,
  SIGNAGE_CHECK_GROUPS,
  SIGNAGE_ISSUE_TYPES,
  SignageReporterError,
  buildBuildingDirectory,
  correctSignageReport,
  createDefaultChecks,
  createSignageReport,
  evaluateWcagContrast,
  formatAdminRoutingSummaryText,
  summarizeChecks,
  transitionCorrectionStatus,
} from '../services/signageClarityReporterService.js';
import {
  clearAllSignageReports,
  deleteSignageReport,
  loadSignageReports,
  upsertSignageReport,
} from '../services/signageClarityReporterStorage.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import './SignageClarityReporterPage.css';

function createInitialForm(defaultBuildingId = '') {
  return {
    buildingId: defaultBuildingId,
    customBuildingName: '',
    customJurisdiction: '',
    floor: 'Ground Floor',
    counterOrZone: '',
    issueType: 'missing',
    description: '',
    signLanguageObserved: '',
    expectedLanguage: '',
    checks: createDefaultChecks(),
    foregroundHex: '',
    backgroundHex: '',
  };
}

function unknownLabel(value, fallback = 'Unknown (not recorded)') {
  return value ? String(value) : fallback;
}

export default function SignageClarityReporterPage({
  buildings: injectedBuildings = null,
  initialLoading = false,
  initialError = '',
  storage = null,
}) {
  const allBuildings = useMemo(() => injectedBuildings ?? buildBuildingDirectory(), [injectedBuildings]);
  const [isLoading, setIsLoading] = useState(Boolean(initialLoading));
  const [loadError, setLoadError] = useState(initialError || '');

  const [storageState, setStorageState] = useState(() => loadSignageReports(storage));
  const [reports, setReports] = useState(() => storageState.reports);

  const [buildingSearch, setBuildingSearch] = useState('');
  const [jurisdictionFilter, setJurisdictionFilter] = useState('');

  const [form, setForm] = useState(() => createInitialForm(allBuildings[0]?.id || 'custom'));
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState({ kind: '', text: '' });

  const [reportFilterStatus, setReportFilterStatus] = useState('all');
  const [reportSearch, setReportSearch] = useState('');
  const [editingReportId, setEditingReportId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [adminMode, setAdminMode] = useState(false);
  const [adminDrafts, setAdminDrafts] = useState({});

  const errorSummaryRef = useRef(null);

  const jurisdictions = useMemo(
    () => [...new Set(allBuildings.map((b) => b.state).filter(Boolean))].sort(),
    [allBuildings],
  );

  const filteredBuildings = useMemo(() => {
    const q = buildingSearch.trim().toLowerCase();
    return allBuildings.filter((b) => {
      if (jurisdictionFilter && b.state !== jurisdictionFilter) return false;
      if (!q) return true;
      return [b.name, b.jurisdiction, b.officeType, b.address].some((val) =>
        String(val || '')
          .toLowerCase()
          .includes(q),
      );
    });
  }, [allBuildings, buildingSearch, jurisdictionFilter]);

  const selectedBuilding = useMemo(
    () => allBuildings.find((b) => b.id === form.buildingId) || null,
    [allBuildings, form.buildingId],
  );

  const contrastPreview = useMemo(() => {
    if (!form.foregroundHex && !form.backgroundHex) return null;
    return evaluateWcagContrast(form.foregroundHex, form.backgroundHex);
  }, [form.foregroundHex, form.backgroundHex]);

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return reports.filter((r) => {
      if (reportFilterStatus !== 'all' && r.status !== reportFilterStatus) return false;
      if (!q) return true;
      return [r.trackingCode, r.buildingName, r.floor, r.counterOrZone, r.description].some((val) =>
        String(val || '')
          .toLowerCase()
          .includes(q),
      );
    });
  }, [reports, reportFilterStatus, reportSearch]);

  const handleRetryLoad = () => {
    setIsLoading(false);
    setLoadError('');
    const reloaded = loadSignageReports(storage);
    setStorageState(reloaded);
    setReports(reloaded.reports);
    setStatusMessage({ kind: '', text: '' });
  };

  const updateCheck = (groupId, itemId, value) => {
    setForm((prev) => ({
      ...prev,
      checks: {
        ...prev.checks,
        [groupId]: {
          ...prev.checks[groupId],
          [itemId]: value,
        },
      },
    }));
  };

  const handleSubmitReport = (event) => {
    event.preventDefault();
    setFieldErrors({});
    setStatusMessage({ kind: '', text: '' });
    try {
      const building = allBuildings.find((b) => b.id === form.buildingId) || null;
      const created = createSignageReport(form, { building });
      const saved = upsertSignageReport(created, reports, storage);
      setReports(saved.reports);
      setStorageState(saved);
      setForm(createInitialForm(form.buildingId || 'custom'));
      setStatusMessage({
        kind: saved.ok ? 'success' : 'warn',
        text: saved.ok
          ? `Report ${created.trackingCode} recorded and prepared for ${created.routing.targetUnit}. No visitor case details were stored.`
          : saved.error,
      });
    } catch (err) {
      if (err instanceof SignageReporterError) {
        setFieldErrors(err.fieldErrors || {});
        setStatusMessage({ kind: 'error', text: err.message });
        errorSummaryRef.current?.focus?.();
      } else {
        setStatusMessage({ kind: 'error', text: 'Could not save signage report. Please check your entries.' });
      }
    }
  };

  const startEditing = (report) => {
    setEditingReportId(report.id);
    setEditErrors({});
    setEditDraft({
      floor: report.floor,
      counterOrZone: report.counterOrZone,
      issueType: report.issueType,
      description: report.description,
      signLanguageObserved: report.signLanguageObserved === 'Unknown' ? '' : report.signLanguageObserved,
      expectedLanguage: report.expectedLanguage === 'Unknown' ? '' : report.expectedLanguage,
      checks: report.checks,
    });
  };

  const saveCorrection = (report) => {
    try {
      const building = allBuildings.find((b) => b.id === report.buildingId) || null;
      const updated = correctSignageReport(report, editDraft, { building });
      const saved = upsertSignageReport(updated, reports, storage);
      setReports(saved.reports);
      setStorageState(saved);
      setEditingReportId(null);
      setEditDraft(null);
      setEditErrors({});
      setStatusMessage({
        kind: 'success',
        text: `Updated stored report ${updated.trackingCode}.`,
      });
    } catch (err) {
      if (err instanceof SignageReporterError) {
        setEditErrors(err.fieldErrors || {});
        setStatusMessage({ kind: 'error', text: err.message });
      }
    }
  };

  const handleDeleteReport = (reportId) => {
    const saved = deleteSignageReport(reportId, reports, storage);
    setReports(saved.reports);
    setStorageState(saved);
    setConfirmDeleteId(null);
    if (editingReportId === reportId) {
      setEditingReportId(null);
      setEditDraft(null);
    }
    setStatusMessage({ kind: 'success', text: 'Stored signage report deleted from this device.' });
  };

  const handleClearAll = () => {
    const cleared = clearAllSignageReports(storage);
    setReports(cleared.reports);
    setStorageState(cleared);
    setConfirmClearAll(false);
    setEditingReportId(null);
    setStatusMessage({
      kind: cleared.ok ? 'success' : 'error',
      text: cleared.ok ? 'All stored signage reports have been deleted from this device.' : cleared.error,
    });
  };

  const handleStatusTransition = (report) => {
    const draft = adminDrafts[report.id] || {};
    const nextStatus = draft.status || (CORRECTION_TRANSITIONS[report.status] || [])[0] || '';
    try {
      const updated = transitionCorrectionStatus(report, nextStatus, {
        actorRole: 'building_admin',
        note: draft.note || '',
        verificationDate: draft.verificationDate || '',
      });
      const saved = upsertSignageReport(updated, reports, storage);
      setReports(saved.reports);
      setStorageState(saved);
      setAdminDrafts((prev) => ({ ...prev, [report.id]: { status: '', note: '', verificationDate: '' } }));
      setStatusMessage({
        kind: 'success',
        text: `Report ${updated.trackingCode} updated to "${CORRECTION_STATUS_LABELS[updated.status]}".`,
      });
    } catch (err) {
      setStatusMessage({ kind: 'error', text: err.message || 'Could not update correction status.' });
    }
  };

  const copyRoutingSlip = async (report) => {
    const text = formatAdminRoutingSummaryText(report);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setStatusMessage({
          kind: 'success',
          text: `Copied privacy-safe routing summary for ${report.trackingCode}.`,
        });
      } else {
        setStatusMessage({ kind: 'warn', text: 'Clipboard is unavailable in this browser; use Download (.txt) instead.' });
      }
    } catch {
      setStatusMessage({ kind: 'warn', text: 'Could not copy automatically; use Download (.txt) instead.' });
    }
  };

  const downloadRoutingSlip = (report) => {
    const text = formatAdminRoutingSummaryText(report);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${report.trackingCode.toLowerCase()}-signage-routing.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const errorEntries = Object.entries(fieldErrors);

  return (
    <div className="section scr-page">
      <div className="container scr-container">
        <header className="scr-header">
          <h1 className="scr-title">
            <Building2 size={28} aria-hidden="true" />
            Public Office Signage &amp; Counter-Direction Clarity Reporter
          </h1>
          <p className="scr-subtitle">
            Report missing, contradictory, unreadable, or inaccessible wayfinding in public service buildings, run
            multilingual and contrast checks, route to building administration, and track corrections without sharing
            visitor case details.
          </p>
        </header>

        <div className="scr-banner scr-banner--privacy" role="note">
          <ShieldCheck size={20} aria-hidden="true" />
          <div>
            <strong>Privacy &amp; Data Minimization:</strong> Do not enter your name, phone number, email, Aadhaar/PAN,
            or application/token/case ID. Reports stay on your device unless you export or hand-deliver the routing slip.{' '}
            {NON_FABRICATION_NOTICE}
          </div>
        </div>

        {isLoading && (
          <div className="scr-card" role="status" aria-live="polite">
            Loading public office signage directory and saved correction records...
          </div>
        )}

        {(loadError || !storageState.ok) && (
          <div className="scr-banner scr-banner--error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <p style={{ margin: '0 0 0.5rem' }}>{loadError || storageState.error}</p>
              <button type="button" className="scr-btn" onClick={handleRetryLoad}>
                <RefreshCw size={16} aria-hidden="true" />
                Retry loading
              </button>
            </div>
          </div>
        )}

        {statusMessage.text && (
          <div
            className={`scr-banner scr-banner--${statusMessage.kind === 'error' ? 'error' : statusMessage.kind === 'warn' ? 'warn' : 'success'}`}
            role={statusMessage.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {statusMessage.kind === 'error' ? (
              <AlertTriangle size={18} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} aria-hidden="true" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {!isLoading && !loadError && (
          <div className="scr-grid">
            {/* LEFT COLUMN: REPORT FORM */}
            <section aria-labelledby="scr-report-heading">
              <div className="scr-card">
                <div className="scr-section-heading">
                  <h2 id="scr-report-heading">
                    <ClipboardCheck size={20} aria-hidden="true" />
                    Report a Signage or Counter-Direction Issue
                  </h2>
                </div>

                <div className="scr-row-2">
                  <div className="scr-field">
                    <label htmlFor="scr-building-search">Filter directory buildings</label>
                    <input
                      id="scr-building-search"
                      type="search"
                      className="scr-input"
                      value={buildingSearch}
                      onChange={(e) => setBuildingSearch(e.target.value)}
                      placeholder="Office name, city, or type"
                    />
                  </div>
                  <div className="scr-field">
                    <label htmlFor="scr-jurisdiction-filter">Jurisdiction (State)</label>
                    <select
                      id="scr-jurisdiction-filter"
                      className="scr-select"
                      value={jurisdictionFilter}
                      onChange={(e) => setJurisdictionFilter(e.target.value)}
                    >
                      <option value="">All jurisdictions</option>
                      {jurisdictions.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {filteredBuildings.length === 0 && (
                  <div className="scr-banner scr-banner--warn" role="status">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <div>
                      No directory buildings matched your search. You can clear filters or select &ldquo;Other unlisted
                      public building&rdquo; below.{' '}
                      <button
                        type="button"
                        className="scr-btn"
                        style={{ marginTop: '0.4rem' }}
                        onClick={() => {
                          setBuildingSearch('');
                          setJurisdictionFilter('');
                        }}
                      >
                        Clear directory filters
                      </button>
                    </div>
                  </div>
                )}

                {errorEntries.length > 0 && (
                  <div
                    ref={errorSummaryRef}
                    tabIndex={-1}
                    className="scr-error-summary"
                    role="alert"
                    aria-labelledby="scr-error-summary-title"
                  >
                    <strong id="scr-error-summary-title">Please fix {errorEntries.length} validation issue(s):</strong>
                    <ul>
                      {errorEntries.map(([key, msg]) => (
                        <li key={key}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <form onSubmit={handleSubmitReport} noValidate>
                  <div className="scr-field">
                    <label htmlFor="scr-building">Public Service Building</label>
                    <select
                      id="scr-building"
                      className="scr-select"
                      value={form.buildingId}
                      onChange={(e) => setForm((prev) => ({ ...prev, buildingId: e.target.value }))}
                      aria-invalid={Boolean(fieldErrors.buildingId)}
                      aria-describedby={fieldErrors.buildingId ? 'scr-err-building' : undefined}
                    >
                      <option value="">Select a building...</option>
                      {filteredBuildings.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.jurisdiction})
                        </option>
                      ))}
                      <option value="custom">Other unlisted public building (manual verification)</option>
                    </select>
                    {fieldErrors.buildingId && (
                      <p id="scr-err-building" className="scr-field-error">
                        {fieldErrors.buildingId}
                      </p>
                    )}
                  </div>

                  {form.buildingId === 'custom' && (
                    <div className="scr-row-2">
                      <div className="scr-field">
                        <label htmlFor="scr-custom-name">Building Name</label>
                        <input
                          id="scr-custom-name"
                          type="text"
                          className="scr-input"
                          value={form.customBuildingName}
                          onChange={(e) => setForm((prev) => ({ ...prev, customBuildingName: e.target.value }))}
                          placeholder="e.g. Municipal Ward Office, Zone 3"
                          aria-invalid={Boolean(fieldErrors.customBuildingName)}
                        />
                        {fieldErrors.customBuildingName && (
                          <p className="scr-field-error">{fieldErrors.customBuildingName}</p>
                        )}
                      </div>
                      <div className="scr-field">
                        <label htmlFor="scr-custom-jurisdiction">Jurisdiction (optional)</label>
                        <input
                          id="scr-custom-jurisdiction"
                          type="text"
                          className="scr-input"
                          value={form.customJurisdiction}
                          onChange={(e) => setForm((prev) => ({ ...prev, customJurisdiction: e.target.value }))}
                          placeholder="City / District / State (or leave blank if unknown)"
                        />
                        {fieldErrors.customJurisdiction && (
                          <p className="scr-field-error">{fieldErrors.customJurisdiction}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="scr-row-2">
                    <div className="scr-field">
                      <label htmlFor="scr-floor">Floor / Area</label>
                      <select
                        id="scr-floor"
                        className="scr-select"
                        value={form.floor}
                        onChange={(e) => setForm((prev) => ({ ...prev, floor: e.target.value }))}
                        aria-invalid={Boolean(fieldErrors.floor)}
                      >
                        {FLOOR_OPTIONS.map((fl) => (
                          <option key={fl} value={fl}>
                            {fl}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.floor && <p className="scr-field-error">{fieldErrors.floor}</p>}
                    </div>
                    <div className="scr-field">
                      <label htmlFor="scr-counter">Counter / Corridor / Zone</label>
                      <input
                        id="scr-counter"
                        type="text"
                        className="scr-input"
                        value={form.counterOrZone}
                        onChange={(e) => setForm((prev) => ({ ...prev, counterOrZone: e.target.value }))}
                        placeholder="e.g. Counter 4, Lift Lobby, Main Gate"
                        aria-invalid={Boolean(fieldErrors.counterOrZone)}
                      />
                      {fieldErrors.counterOrZone && <p className="scr-field-error">{fieldErrors.counterOrZone}</p>}
                    </div>
                  </div>

                  <div className="scr-field">
                    <label htmlFor="scr-issue-type">Signage / Direction Issue Type</label>
                    <select
                      id="scr-issue-type"
                      className="scr-select"
                      value={form.issueType}
                      onChange={(e) => setForm((prev) => ({ ...prev, issueType: e.target.value }))}
                      aria-invalid={Boolean(fieldErrors.issueType)}
                    >
                      {SIGNAGE_ISSUE_TYPES.map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    <p className="scr-hint">
                      {SIGNAGE_ISSUE_TYPES.find((t) => t.id === form.issueType)?.description}
                    </p>
                    {fieldErrors.issueType && <p className="scr-field-error">{fieldErrors.issueType}</p>}
                  </div>

                  <div className="scr-row-2">
                    <div className="scr-field">
                      <label htmlFor="scr-lang-observed">Languages visible on sign (optional)</label>
                      <input
                        id="scr-lang-observed"
                        type="text"
                        className="scr-input"
                        value={form.signLanguageObserved}
                        onChange={(e) => setForm((prev) => ({ ...prev, signLanguageObserved: e.target.value }))}
                        placeholder="e.g. English only (leave blank if unknown)"
                      />
                      {fieldErrors.signLanguageObserved && (
                        <p className="scr-field-error">{fieldErrors.signLanguageObserved}</p>
                      )}
                    </div>
                    <div className="scr-field">
                      <label htmlFor="scr-lang-expected">Missing or needed language (optional)</label>
                      <input
                        id="scr-lang-expected"
                        type="text"
                        className="scr-input"
                        value={form.expectedLanguage}
                        onChange={(e) => setForm((prev) => ({ ...prev, expectedLanguage: e.target.value }))}
                        placeholder="e.g. Hindi / Regional state language"
                      />
                      {fieldErrors.expectedLanguage && <p className="scr-field-error">{fieldErrors.expectedLanguage}</p>}
                    </div>
                  </div>

                  <div className="scr-field">
                    <label htmlFor="scr-description">Factual Signage &amp; Wayfinding Description</label>
                    <textarea
                      id="scr-description"
                      className="scr-textarea"
                      value={form.description}
                      onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                      placeholder="Example: Stairwell sign points left for Counters 1-4, but Counter 3 is on the right corridor with faded lettering."
                      aria-invalid={Boolean(fieldErrors.description)}
                    />
                    <p className="scr-hint">
                      10 to 400 characters. Describe only the sign, arrow, or route — never personal or case details.
                    </p>
                    {fieldErrors.description && <p className="scr-field-error">{fieldErrors.description}</p>}
                  </div>

                  {/* STRUCTURED SIGNAGE CHECKS */}
                  {SIGNAGE_CHECK_GROUPS.map((group) => (
                    <fieldset key={group.groupId} className="scr-fieldset">
                      <legend>{group.title}</legend>
                      {group.items.map((item) => (
                        <div key={item.id} className="scr-check-item">
                          <span className="scr-check-label">{item.label}</span>
                          <div className="scr-radio-row">
                            {Object.entries(CHECK_STATUS_LABELS).map(([val, label]) => (
                              <label key={val} className="scr-radio-option">
                                <input
                                  type="radio"
                                  name={`${group.groupId}-${item.id}`}
                                  value={val}
                                  checked={form.checks[group.groupId][item.id] === val}
                                  onChange={() => updateCheck(group.groupId, item.id, val)}
                                />
                                <span>{label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </fieldset>
                  ))}

                  {/* OPTIONAL WCAG CONTRAST CHECKER */}
                  <div className="scr-contrast-box">
                    <h3 style={{ margin: '0 0 0.45rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Eye size={17} aria-hidden="true" />
                      Optional Sign Colour Contrast Check (WCAG Luminance)
                    </h3>
                    <div className="scr-row-2">
                      <div className="scr-field" style={{ marginBottom: 0 }}>
                        <label htmlFor="scr-fg-hex">Text colour hex</label>
                        <input
                          id="scr-fg-hex"
                          type="text"
                          className="scr-input"
                          value={form.foregroundHex}
                          onChange={(e) => setForm((prev) => ({ ...prev, foregroundHex: e.target.value }))}
                          placeholder="#1F2937"
                        />
                      </div>
                      <div className="scr-field" style={{ marginBottom: 0 }}>
                        <label htmlFor="scr-bg-hex">Background colour hex</label>
                        <input
                          id="scr-bg-hex"
                          type="text"
                          className="scr-input"
                          value={form.backgroundHex}
                          onChange={(e) => setForm((prev) => ({ ...prev, backgroundHex: e.target.value }))}
                          placeholder="#FFFFFF"
                        />
                      </div>
                    </div>
                    {fieldErrors.contrastSample && <p className="scr-field-error">{fieldErrors.contrastSample}</p>}
                    {contrastPreview && (
                      <div style={{ marginTop: '0.6rem' }} aria-live="polite">
                        <strong>{contrastPreview.rating}:</strong> {contrastPreview.summary}
                        {contrastPreview.ratio !== null && (
                          <div
                            className="scr-contrast-preview"
                            style={{
                              color: form.foregroundHex,
                              backgroundColor: form.backgroundHex,
                            }}
                          >
                            Sample Counter Sign →
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="scr-btn-row">
                    <button type="submit" className="scr-btn scr-btn--primary">
                      <Send size={16} aria-hidden="true" />
                      Submit &amp; Route to Building Admin
                    </button>
                    <button
                      type="button"
                      className="scr-btn"
                      onClick={() => {
                        setForm(createInitialForm(allBuildings[0]?.id || 'custom'));
                        setFieldErrors({});
                      }}
                    >
                      Reset Form
                    </button>
                  </div>
                </form>
              </div>
            </section>

            {/* RIGHT COLUMN: BUILDING PROVENANCE + REFERENCES + CORRECTION TRACKER */}
            <aside aria-label="Building metadata and correction tracking">
              {/* SELECTED BUILDING PROVENANCE */}
              <div className="scr-card">
                <div className="scr-section-heading">
                  <h2>
                    <Languages size={20} aria-hidden="true" />
                    Building Routing &amp; Source Verification
                  </h2>
                </div>
                {selectedBuilding ? (
                  <>
                    <p style={{ marginTop: 0, fontWeight: 700 }}>{selectedBuilding.name}</p>
                    <dl className="scr-meta-list">
                      <div className="scr-meta-item">
                        <dt>Jurisdiction:</dt>
                        <dd>{selectedBuilding.jurisdiction}</dd>
                      </div>
                      <div className="scr-meta-item">
                        <dt>Administration Desk:</dt>
                        <dd>{selectedBuilding.adminOffice.unitName}</dd>
                      </div>
                      <div className="scr-meta-item">
                        <dt>Admin Email / Phone:</dt>
                        <dd>
                          {selectedBuilding.adminOffice.email || selectedBuilding.adminOffice.phone
                            ? [selectedBuilding.adminOffice.email, selectedBuilding.adminOffice.phone]
                                .filter(Boolean)
                                .join(' · ')
                            : 'Unknown (not recorded)'}
                        </dd>
                      </div>
                      <div className="scr-meta-item">
                        <dt>Recorded Languages:</dt>
                        <dd>
                          {selectedBuilding.signageBaseline.supportedLanguages?.length
                            ? selectedBuilding.signageBaseline.supportedLanguages.join(', ')
                            : 'Unknown'}
                        </dd>
                      </div>
                      <div className="scr-meta-item">
                        <dt>Braille Signage Baseline:</dt>
                        <dd>
                          {selectedBuilding.signageBaseline.brailleSignage === 'present'
                            ? 'Recorded as present'
                            : selectedBuilding.signageBaseline.brailleSignage === 'absent'
                              ? 'Recorded as absent'
                              : 'Unknown'}
                        </dd>
                      </div>
                      <div className="scr-meta-item">
                        <dt>Verified By:</dt>
                        <dd>{unknownLabel(selectedBuilding.officialSource.verifiedBy)}</dd>
                      </div>
                      <div className="scr-meta-item">
                        <dt>Verification Date:</dt>
                        <dd>
                          {unknownLabel(selectedBuilding.officialSource.verificationDate, 'Unknown')}{' '}
                          {selectedBuilding.officialSource.isStale && (
                            <span className="scr-badge scr-badge--unknown">Needs re-verification</span>
                          )}
                        </dd>
                      </div>
                      <div className="scr-meta-item">
                        <dt>Official Source:</dt>
                        <dd>
                          {safeHttpUrl(selectedBuilding.officialSource.sourceUrl) ? (
                            <a
                              href={safeHttpUrl(selectedBuilding.officialSource.sourceUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {selectedBuilding.officialSource.sourceUrl}
                            </a>
                          ) : (
                            'Unknown (no official URL recorded)'
                          )}
                        </dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <p style={{ margin: 0 }}>
                    <strong>Unlisted building selected.</strong> Jurisdiction, official source, verification date, and
                    building administration contact are <strong>Unknown</strong> until verified locally.
                  </p>
                )}
              </div>

              {/* OFFICIAL SIGNAGE & ACCESSIBILITY REFERENCES */}
              <div className="scr-card">
                <h2 style={{ fontSize: '1.1rem' }}>Official Signage &amp; Accessibility References</h2>
                {OFFICIAL_SIGNAGE_REFERENCES.map((ref) => (
                  <div key={ref.id} style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
                    <strong>{ref.title}</strong>
                    <div>
                      Jurisdiction: {ref.jurisdiction} · Verified: {ref.verificationDate}
                    </div>
                    <div>
                      Source:{' '}
                      {safeHttpUrl(ref.url) ? (
                        <a href={safeHttpUrl(ref.url)} target="_blank" rel="noopener noreferrer">
                          {ref.publisher}
                        </a>
                      ) : (
                        'Unknown'
                      )}
                    </div>
                    <p className="scr-hint">{ref.note}</p>
                  </div>
                ))}
              </div>

              {/* STORED REPORTS & CORRECTION TRACKER */}
              <div className="scr-card">
                <div className="scr-section-heading">
                  <h2>Stored Reports &amp; Correction Tracker ({reports.length})</h2>
                  <button
                    type="button"
                    className="scr-btn"
                    onClick={() => setAdminMode((v) => !v)}
                    aria-pressed={adminMode}
                  >
                    {adminMode ? 'Hide Admin Status Controls' : 'Building Admin Review Mode'}
                  </button>
                </div>

                <div className="scr-row-2">
                  <div className="scr-field">
                    <label htmlFor="scr-report-search">Search stored reports</label>
                    <input
                      id="scr-report-search"
                      type="search"
                      className="scr-input"
                      value={reportSearch}
                      onChange={(e) => setReportSearch(e.target.value)}
                      placeholder="Tracking ID, building, or floor"
                    />
                  </div>
                  <div className="scr-field">
                    <label htmlFor="scr-report-status">Filter by status</label>
                    <select
                      id="scr-report-status"
                      className="scr-select"
                      value={reportFilterStatus}
                      onChange={(e) => setReportFilterStatus(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      {CORRECTION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {CORRECTION_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {reports.length > 0 && (
                  <div className="scr-btn-row" style={{ marginBottom: '0.85rem' }}>
                    {!confirmClearAll ? (
                      <button
                        type="button"
                        className="scr-btn scr-btn--danger"
                        onClick={() => setConfirmClearAll(true)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Delete All My Stored Records
                      </button>
                    ) : (
                      <>
                        <button type="button" className="scr-btn scr-btn--danger" onClick={handleClearAll}>
                          Confirm Delete All ({reports.length})
                        </button>
                        <button type="button" className="scr-btn" onClick={() => setConfirmClearAll(false)}>
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                )}

                {filteredReports.length === 0 ? (
                  <div className="scr-banner" role="status">
                    <div>
                      {reports.length === 0
                        ? 'No signage clarity reports stored on this device yet. Submit a report to route it to building administration and track its correction.'
                        : 'No stored reports match your current filter.'}
                    </div>
                  </div>
                ) : (
                  filteredReports.map((report) => {
                    const checkTotals = summarizeChecks(report.checks);
                    const allowedNext = CORRECTION_TRANSITIONS[report.status] || [];
                    const adminDraft = adminDrafts[report.id] || { status: allowedNext[0] || '', note: '', verificationDate: '' };
                    const isEditing = editingReportId === report.id;

                    return (
                      <article key={report.id} className="scr-report-card">
                        <div className="scr-section-heading">
                          <strong>
                            {report.trackingCode} · {report.buildingName}
                          </strong>
                          <span className={`scr-badge scr-badge--${report.severity?.priority || 'low'}`}>
                            Priority: {report.severity?.priority || 'unknown'}
                          </span>
                        </div>
                        <p style={{ margin: '0.25rem 0', fontSize: '0.92rem' }}>
                          <strong>Location:</strong> {report.floor} — {report.counterOrZone}
                        </p>
                        <p style={{ margin: '0.25rem 0', fontSize: '0.92rem' }}>
                          <strong>Status:</strong> {CORRECTION_STATUS_LABELS[report.status] || report.status}
                        </p>
                        <p style={{ margin: '0.25rem 0', fontSize: '0.92rem' }}>
                          <strong>Routed to:</strong> {report.routing?.targetUnit || 'Unknown'}
                        </p>
                        <p style={{ margin: '0.25rem 0', fontSize: '0.92rem' }}>
                          <strong>Signage Checks:</strong> {checkTotals.pass} pass · {checkTotals.fail} fail ·{' '}
                          {checkTotals.unknown} unknown
                        </p>
                        {report.correctionVerificationDate && (
                          <p style={{ margin: '0.25rem 0', fontSize: '0.92rem' }}>
                            <strong>Correction Verified Date:</strong> {report.correctionVerificationDate}
                          </p>
                        )}
                        <p style={{ margin: '0.35rem 0', fontSize: '0.92rem' }}>{report.description}</p>

                        {isEditing && editDraft ? (
                          <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-main)' }}>
                            <h3 style={{ fontSize: '0.98rem', marginBottom: '0.5rem' }}>Correct Stored Report</h3>
                            <div className="scr-row-2">
                              <div className="scr-field">
                                <label htmlFor={`edit-floor-${report.id}`}>Floor</label>
                                <select
                                  id={`edit-floor-${report.id}`}
                                  className="scr-select"
                                  value={editDraft.floor}
                                  onChange={(e) => setEditDraft((d) => ({ ...d, floor: e.target.value }))}
                                >
                                  {FLOOR_OPTIONS.map((fl) => (
                                    <option key={fl} value={fl}>
                                      {fl}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="scr-field">
                                <label htmlFor={`edit-counter-${report.id}`}>Counter / Zone</label>
                                <input
                                  id={`edit-counter-${report.id}`}
                                  type="text"
                                  className="scr-input"
                                  value={editDraft.counterOrZone}
                                  onChange={(e) => setEditDraft((d) => ({ ...d, counterOrZone: e.target.value }))}
                                />
                                {editErrors.counterOrZone && (
                                  <p className="scr-field-error">{editErrors.counterOrZone}</p>
                                )}
                              </div>
                            </div>
                            <div className="scr-field">
                              <label htmlFor={`edit-desc-${report.id}`}>Description</label>
                              <textarea
                                id={`edit-desc-${report.id}`}
                                className="scr-textarea"
                                value={editDraft.description}
                                onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))}
                              />
                              {editErrors.description && <p className="scr-field-error">{editErrors.description}</p>}
                            </div>
                            <div className="scr-btn-row">
                              <button
                                type="button"
                                className="scr-btn scr-btn--primary"
                                onClick={() => saveCorrection(report)}
                              >
                                Save Correction
                              </button>
                              <button
                                type="button"
                                className="scr-btn"
                                onClick={() => {
                                  setEditingReportId(null);
                                  setEditDraft(null);
                                  setEditErrors({});
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="scr-btn-row" style={{ marginTop: '0.65rem' }}>
                            <button type="button" className="scr-btn" onClick={() => copyRoutingSlip(report)}>
                              <Copy size={15} aria-hidden="true" />
                              Copy Routing Slip
                            </button>
                            <button type="button" className="scr-btn" onClick={() => downloadRoutingSlip(report)}>
                              <Download size={15} aria-hidden="true" />
                              Download (.txt)
                            </button>
                            <button type="button" className="scr-btn" onClick={() => startEditing(report)}>
                              <Edit3 size={15} aria-hidden="true" />
                              Correct Report
                            </button>
                            {confirmDeleteId !== report.id ? (
                              <button
                                type="button"
                                className="scr-btn scr-btn--danger"
                                onClick={() => setConfirmDeleteId(report.id)}
                              >
                                <Trash2 size={15} aria-hidden="true" />
                                Delete
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="scr-btn scr-btn--danger"
                                  onClick={() => handleDeleteReport(report.id)}
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  className="scr-btn"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                          </div>
                        )}

                        {adminMode && allowedNext.length > 0 && (
                          <div
                            style={{
                              marginTop: '0.75rem',
                              paddingTop: '0.75rem',
                              borderTop: '1px dashed var(--border-main)',
                            }}
                          >
                            <h3 style={{ fontSize: '0.95rem', marginBottom: '0.4rem' }}>
                              Building Administration Correction Update
                            </h3>
                            <div className="scr-row-2">
                              <div className="scr-field">
                                <label htmlFor={`admin-status-${report.id}`}>Next status</label>
                                <select
                                  id={`admin-status-${report.id}`}
                                  className="scr-select"
                                  value={adminDraft.status || allowedNext[0]}
                                  onChange={(e) =>
                                    setAdminDrafts((prev) => ({
                                      ...prev,
                                      [report.id]: { ...adminDraft, status: e.target.value },
                                    }))
                                  }
                                >
                                  {allowedNext.map((st) => (
                                    <option key={st} value={st}>
                                      {CORRECTION_STATUS_LABELS[st]}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="scr-field">
                                <label htmlFor={`admin-date-${report.id}`}>Verification date (YYYY-MM-DD)</label>
                                <input
                                  id={`admin-date-${report.id}`}
                                  type="text"
                                  className="scr-input"
                                  value={adminDraft.verificationDate}
                                  onChange={(e) =>
                                    setAdminDrafts((prev) => ({
                                      ...prev,
                                      [report.id]: { ...adminDraft, verificationDate: e.target.value },
                                    }))
                                  }
                                  placeholder="2026-12-18"
                                />
                              </div>
                            </div>
                            <div className="scr-field">
                              <label htmlFor={`admin-note-${report.id}`}>Factual correction note</label>
                              <input
                                id={`admin-note-${report.id}`}
                                type="text"
                                className="scr-input"
                                value={adminDraft.note}
                                onChange={(e) =>
                                  setAdminDrafts((prev) => ({
                                    ...prev,
                                    [report.id]: { ...adminDraft, note: e.target.value },
                                  }))
                                }
                                placeholder="e.g. Installed bilingual high-contrast directional board at Lift Lobby"
                              />
                            </div>
                            <button
                              type="button"
                              className="scr-btn scr-btn--primary"
                              onClick={() => handleStatusTransition(report)}
                            >
                              Update Correction Status
                            </button>
                          </div>
                        )}

                        {Array.isArray(report.history) && report.history.length > 0 && (
                          <ul className="scr-history-list" aria-label={`Status history for ${report.trackingCode}`}>
                            {report.history.map((entry, idx) => (
                              <li key={`${report.id}-h-${idx}`}>
                                {String(entry.at || '').slice(0, 10)} · {CORRECTION_STATUS_LABELS[entry.status] || entry.status}:{' '}
                                {entry.note}
                              </li>
                            ))}
                          </ul>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
