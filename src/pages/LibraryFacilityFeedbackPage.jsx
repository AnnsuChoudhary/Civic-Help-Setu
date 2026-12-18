import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader.jsx';
import {
  ALLOWED_STATUS_TRANSITIONS,
  CUSTOM_LIBRARY_ID,
  FACILITY_CATEGORIES,
  FACILITY_CATEGORY_MAP,
  LibraryFeedbackError,
  NON_FABRICATION_NOTICE,
  OFFICIAL_ACCESSIBILITY_REFERENCES,
  PRIVACY_PLEDGE_TEXT,
  REPORT_STATUSES,
  SEVERITY_LEVELS,
  STATUS_LABELS,
  UNKNOWN_LABEL,
  VISITOR_CONTEXT_ROLES,
  buildLibraryDirectory,
  correctFacilityFeedbackReport,
  createFacilityFeedbackReport,
  filterLibraryDirectory,
  formatAuthorityFeedbackSlip,
  transitionFeedbackStatus,
} from '../services/libraryFacilityFeedbackService.js';
import {
  clearAllLibraryFeedbackReports,
  deleteLibraryFeedbackReport,
  loadLibraryFeedbackReports,
  setLibraryFeedbackConsent,
  upsertLibraryFeedbackReport,
} from '../services/libraryFacilityFeedbackStorage.js';
import { safeHttpUrl, safeMailtoHref, safeTelHref } from '../utils/safeContent.js';
import './LibraryFacilityFeedbackPage.css';

function createInitialForm(defaultLibraryId = '') {
  return {
    libraryId: defaultLibraryId,
    customLibraryName: '',
    customJurisdiction: '',
    facilityCategory: 'lighting',
    locationZone: '',
    severity: 'medium',
    description: '',
    isAnonymous: true,
    visitorRole: 'anonymous_resident',
    communicatedAckRef: '',
    communicatedScheduledDate: '',
  };
}

function renderBaselineLabel(status) {
  if (status === 'available') return 'Available (Verified)';
  if (status === 'not_available') return 'Reported Absent';
  return 'Unknown (not recorded)';
}

function renderBaselineClass(status) {
  if (status === 'available') return 'library-fb-badge library-fb-badge--ok';
  if (status === 'not_available') return 'library-fb-badge library-fb-badge--warn';
  return 'library-fb-badge library-fb-badge--unknown';
}

export default function LibraryFacilityFeedbackPage({
  libraries: injectedLibraries = null,
  initialLoading = false,
  initialError = '',
  storage = undefined,
}) {
  const allLibraries = useMemo(() => buildLibraryDirectory(injectedLibraries ?? undefined), [injectedLibraries]);
  const [isLoading, setIsLoading] = useState(Boolean(initialLoading));
  const [loadError, setLoadError] = useState(initialError || '');

  const [initialStorageState] = useState(() => loadLibraryFeedbackReports(storage));
  const [storageReadError, setStorageReadError] = useState(
    initialStorageState.ok ? '' : initialStorageState.error,
  );
  const [storageConsent, setStorageConsentState] = useState(initialStorageState.consentGranted);
  const [reports, setReports] = useState(initialStorageState.reports);

  const [stateFilter, setStateFilter] = useState('');
  const [libraryQuery, setLibraryQuery] = useState('');

  const [form, setForm] = useState(() =>
    createInitialForm(allLibraries[0]?.id || CUSTOM_LIBRARY_ID),
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedbackBanner, setFeedbackBanner] = useState({ kind: '', text: '' });
  const [latestSlip, setLatestSlip] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [editErrors, setEditErrors] = useState({});

  const [transitionOpenId, setTransitionOpenId] = useState(null);
  const [transitionDraft, setTransitionDraft] = useState({
    nextStatus: '',
    ackRef: '',
    scheduledDate: '',
    note: '',
  });
  const [transitionError, setTransitionError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmWithdrawConsent, setConfirmWithdrawConsent] = useState(false);

  const errorSummaryRef = useRef(null);

  const availableStates = useMemo(
    () => [...new Set(allLibraries.map((lib) => lib.state).filter(Boolean))].sort(),
    [allLibraries],
  );

  const filteredLibraries = useMemo(
    () => filterLibraryDirectory(allLibraries, { state: stateFilter, query: libraryQuery }),
    [allLibraries, stateFilter, libraryQuery],
  );

  const selectedLibrary = useMemo(
    () => allLibraries.find((lib) => lib.id === form.libraryId) || null,
    [allLibraries, form.libraryId],
  );

  const visibleReports = useMemo(() => {
    if (statusFilter === 'all') return reports;
    return reports.filter((r) => r.status === statusFilter);
  }, [reports, statusFilter]);

  const handleRetryDirectoryLoad = () => {
    setIsLoading(true);
    setLoadError('');
    setTimeout(() => {
      setIsLoading(false);
    }, 0);
  };

  const handleResetFilters = () => {
    setStateFilter('');
    setLibraryQuery('');
  };

  const handleClearCorruptStorage = () => {
    const res = clearAllLibraryFeedbackReports(storage);
    if (res.ok) {
      setStorageReadError('');
      setReports([]);
      setStorageConsentState(false);
      setFeedbackBanner({ kind: 'info', text: 'Corrupt local feedback cache cleared.' });
    } else {
      setStorageReadError(res.error);
    }
  };

  const handleToggleConsent = (nextGranted) => {
    if (!nextGranted) {
      const res = setLibraryFeedbackConsent(false, storage);
      setStorageConsentState(false);
      setReports([]);
      setConfirmWithdrawConsent(false);
      setFeedbackBanner({
        kind: 'info',
        text: res.persisted
          ? 'Local storage consent withdrawn and all stored feedback records deleted from this device.'
          : 'Consent withdrawn and session records cleared.',
      });
      return;
    }

    const res = setLibraryFeedbackConsent(true, storage);
    setStorageConsentState(res.consentGranted);
    if (res.consentGranted && reports.length > 0) {
      // Persist any session-only reports created prior to consent
      let latestReports = reports;
      for (const item of [...reports].reverse()) {
        const saved = upsertLibraryFeedbackReport(item, latestReports, storage);
        if (saved.ok) latestReports = saved.reports;
      }
      setReports(latestReports);
    }
    setFeedbackBanner({
      kind: res.consentGranted ? 'success' : 'error',
      text: res.consentGranted
        ? 'On-device storage consent enabled. Future and session feedback records can be corrected or deleted anytime.'
        : res.error || 'Could not enable on-device storage.',
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFieldErrors({});
    setFeedbackBanner({ kind: '', text: '' });

    try {
      const created = createFacilityFeedbackReport(form, allLibraries);
      const slip = formatAuthorityFeedbackSlip(created);
      setLatestSlip(slip);

      if (storageConsent) {
        const saved = upsertLibraryFeedbackReport(created, reports, storage);
        if (!saved.ok) {
          setFeedbackBanner({ kind: 'error', text: saved.error });
          return;
        }
        setReports(saved.reports);
      } else {
        setReports((prev) => [created, ...prev]);
      }

      setForm((prev) => ({
        ...createInitialForm(prev.libraryId),
        isAnonymous: prev.isAnonymous,
      }));

      setFeedbackBanner({
        kind: 'success',
        text: storageConsent
          ? `Feedback ${created.trackingCode} recorded and saved on this device.`
          : `Feedback ${created.trackingCode} prepared for this session. Enable device storage consent below if you want to save it across reloads.`,
      });
    } catch (err) {
      if (err instanceof LibraryFeedbackError) {
        setFieldErrors(err.fieldErrors || {});
        setFeedbackBanner({ kind: 'error', text: err.message });
        setTimeout(() => errorSummaryRef.current?.focus(), 0);
      } else {
        setFeedbackBanner({ kind: 'error', text: 'Unable to record feedback. Please try again.' });
      }
    }
  };

  const handleCopySlip = async (slipText, code) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(slipText);
        setFeedbackBanner({
          kind: 'success',
          text: `Copied privacy-minimised authority feedback slip (${code}).`,
        });
      } else {
        setFeedbackBanner({
          kind: 'info',
          text: 'Clipboard API unavailable in this browser; copy the slip from the preview box.',
        });
      }
    } catch {
      setFeedbackBanner({ kind: 'error', text: 'Clipboard copy was blocked by browser permissions.' });
    }
  };

  const startEditReport = (report) => {
    setEditingId(report.id);
    setEditErrors({});
    setEditDraft({
      libraryId: report.libraryId,
      customLibraryName: report.customLibraryName || '',
      customJurisdiction: report.customJurisdiction || '',
      facilityCategory: report.facilityCategory,
      locationZone: report.locationZone,
      severity: report.severity,
      description: report.description,
      isAnonymous: report.isAnonymous,
      visitorRole: report.visitorRole,
      communicatedAckRef: report.acknowledgement?.ackRef || '',
      communicatedScheduledDate: report.repairTracking?.scheduledDate || '',
    });
  };

  const handleSaveEdit = (report) => {
    setEditErrors({});
    try {
      const updated = correctFacilityFeedbackReport(report, editDraft, allLibraries);
      if (storageConsent) {
        const saved = upsertLibraryFeedbackReport(updated, reports, storage);
        if (!saved.ok) {
          setEditErrors({ description: saved.error });
          return;
        }
        setReports(saved.reports);
      } else {
        setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      }
      setEditingId(null);
      setEditDraft(null);
      setFeedbackBanner({
        kind: 'success',
        text: `Updated feedback record ${updated.trackingCode}.`,
      });
    } catch (err) {
      if (err instanceof LibraryFeedbackError) {
        setEditErrors(err.fieldErrors || { description: err.message });
      } else {
        setEditErrors({ description: 'Could not save correction.' });
      }
    }
  };

  const openTransition = (report) => {
    const allowed = ALLOWED_STATUS_TRANSITIONS[report.status] || [];
    setTransitionOpenId(report.id);
    setTransitionError('');
    setTransitionDraft({
      nextStatus: allowed[0] || '',
      ackRef: report.acknowledgement?.ackRef || '',
      scheduledDate: report.repairTracking?.scheduledDate || '',
      note: '',
    });
  };

  const handleApplyTransition = (report) => {
    setTransitionError('');
    try {
      const updated = transitionFeedbackStatus(report, transitionDraft.nextStatus, {
        ackRef: transitionDraft.ackRef,
        scheduledDate: transitionDraft.scheduledDate,
        note: transitionDraft.note,
      });
      if (storageConsent) {
        const saved = upsertLibraryFeedbackReport(updated, reports, storage);
        if (!saved.ok) {
          setTransitionError(saved.error);
          return;
        }
        setReports(saved.reports);
      } else {
        setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      }
      setTransitionOpenId(null);
      setFeedbackBanner({
        kind: 'success',
        text: `Updated ${updated.trackingCode} status to ${STATUS_LABELS[updated.status]}.`,
      });
    } catch (err) {
      setTransitionError(err?.message || 'Could not update status.');
    }
  };

  const handleDeleteReport = (reportId) => {
    if (storageConsent) {
      const res = deleteLibraryFeedbackReport(reportId, reports, storage);
      if (!res.ok) {
        setFeedbackBanner({ kind: 'error', text: res.error });
        return;
      }
      setReports(res.reports);
    } else {
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    }
    setConfirmDeleteId(null);
    setFeedbackBanner({ kind: 'info', text: 'Feedback record deleted.' });
  };

  if (isLoading) {
    return (
      <div className="library-fb-page">
        <div className="library-fb-container">
          <div className="library-fb-loading" role="status" aria-busy="true">
            <Loader2 size={28} aria-hidden="true" />
            <p>Loading public library directory and verified authority channels...</p>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="library-fb-page">
        <div className="library-fb-container">
          <div className="library-fb-banner library-fb-banner--error" role="alert">
            <AlertTriangle size={20} className="library-fb-banner-icon" aria-hidden="true" />
            <div>
              <strong>Unable to load public library directory</strong>
              <p style={{ margin: '0.35rem 0 0.75rem' }}>{loadError}</p>
              <button
                type="button"
                className="library-fb-btn"
                onClick={handleRetryDirectoryLoad}
              >
                <RefreshCw size={16} aria-hidden="true" />
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="library-fb-page">
      <div className="library-fb-container">
        <StandardPageHeader
          eyebrow="Public Library Civic Maintenance"
          eyebrowIcon={<BookOpen size={15} />}
          title="Public Library Facility Repair & Accessible-Service Feedback"
          subtitle="Report lighting, drinking water, toilet, ramp, lift, seating, or reading-room access barriers to verified library authorities—anonymously and without ever collecting borrowing history or reading preferences."
          badgeText="Privacy-First • Verified Sources"
          badgeType="accent"
        />

        <div className="library-fb-banner library-fb-banner--privacy" role="note" aria-label="Privacy guarantee">
          <Lock size={20} className="library-fb-banner-icon" style={{ color: '#10b981' }} aria-hidden="true" />
          <div>
            <strong>Zero Reading-History &amp; Minimal-Data Guarantee:</strong> {PRIVACY_PLEDGE_TEXT}
          </div>
        </div>

        <div className="library-fb-banner library-fb-banner--warning" role="note" aria-label="Non-fabrication notice">
          <Info size={20} className="library-fb-banner-icon" style={{ color: '#f59e0b' }} aria-hidden="true" />
          <div>
            <strong>Verified Data &amp; Unknowns Policy:</strong> {NON_FABRICATION_NOTICE}
          </div>
        </div>

        {storageReadError && (
          <div className="library-fb-banner library-fb-banner--error" role="alert">
            <AlertTriangle size={20} className="library-fb-banner-icon" aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <strong>Device Storage Warning:</strong> {storageReadError}
              <div style={{ marginTop: '0.6rem' }}>
                <button
                  type="button"
                  className="library-fb-btn library-fb-btn--danger"
                  onClick={handleClearCorruptStorage}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Clear Corrupt Local Data
                </button>
              </div>
            </div>
          </div>
        )}

        {feedbackBanner.text && (
          <div
            className={`library-fb-banner ${
              feedbackBanner.kind === 'error'
                ? 'library-fb-banner--error'
                : feedbackBanner.kind === 'success'
                  ? 'library-fb-banner--privacy'
                  : ''
            }`}
            role={feedbackBanner.kind === 'error' ? 'alert' : 'status'}
          >
            {feedbackBanner.kind === 'error' ? (
              <AlertTriangle size={18} className="library-fb-banner-icon" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} className="library-fb-banner-icon" aria-hidden="true" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
        )}

        <div className="library-fb-grid">
          {/* Step 1: Verified Library & Authority Channel Selector */}
          <section className="library-fb-card" aria-labelledby="library-directory-heading">
            <h2 id="library-directory-heading" className="library-fb-card-title">
              <Building2 size={20} aria-hidden="true" />
              1. Choose Public Library &amp; Authority Channel
            </h2>

            <div className="library-fb-filters">
              <div className="library-fb-field">
                <label htmlFor="lib-state-filter" className="library-fb-label">
                  State / Jurisdiction
                </label>
                <select
                  id="lib-state-filter"
                  className="library-fb-select"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                >
                  <option value="">All Verified Jurisdictions</option>
                  {availableStates.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="library-fb-field">
                <label htmlFor="lib-search-input" className="library-fb-label">
                  Search Library or District
                </label>
                <input
                  id="lib-search-input"
                  type="search"
                  className="library-fb-input"
                  placeholder="e.g. Delhi, Chennai, Cubbon Park"
                  value={libraryQuery}
                  onChange={(e) => setLibraryQuery(e.target.value)}
                />
              </div>
            </div>

            {filteredLibraries.length === 0 ? (
              <div className="library-fb-empty" role="status">
                <strong>No verified libraries match your filter.</strong>
                <p className="library-fb-hint" style={{ margin: 0 }}>
                  Reset filters or report an unlisted local public library without fabricating authority contacts.
                </p>
                <div className="library-fb-actions">
                  <button type="button" className="library-fb-btn" onClick={handleResetFilters}>
                    Reset Library Filters
                  </button>
                  <button
                    type="button"
                    className="library-fb-btn"
                    onClick={() => setForm((prev) => ({ ...prev, libraryId: CUSTOM_LIBRARY_ID }))}
                  >
                    Use Unlisted Library
                  </button>
                </div>
              </div>
            ) : (
              <div className="library-fb-library-list" role="radiogroup" aria-label="Verified public libraries">
                {filteredLibraries.map((lib) => {
                  const selected = form.libraryId === lib.id;
                  return (
                    <button
                      key={lib.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`library-fb-library-option ${
                        selected ? 'library-fb-library-option--selected' : ''
                      }`}
                      onClick={() => setForm((prev) => ({ ...prev, libraryId: lib.id }))}
                    >
                      <span className="library-fb-library-option-title">{lib.name}</span>
                      <span className="library-fb-library-option-meta">
                        {lib.jurisdictionLabel} • Verified: {lib.officialSource.formattedLastVerified}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.libraryId === CUSTOM_LIBRARY_ID}
                  className={`library-fb-library-option ${
                    form.libraryId === CUSTOM_LIBRARY_ID ? 'library-fb-library-option--selected' : ''
                  }`}
                  onClick={() => setForm((prev) => ({ ...prev, libraryId: CUSTOM_LIBRARY_ID }))}
                >
                  <span className="library-fb-library-option-title">
                    Custom / Unlisted Public Library
                  </span>
                  <span className="library-fb-library-option-meta">
                    Authority contacts marked {UNKNOWN_LABEL}
                  </span>
                </button>
              </div>
            )}

            {/* Selected Library Provenance, Official Source, Verification Date & Unknowns */}
            {selectedLibrary ? (
              <div className="library-fb-meta-box" aria-label="Selected library verified metadata">
                <div className="library-fb-meta-row">
                  <span className="library-fb-badge library-fb-badge--info">
                    Jurisdiction: {selectedLibrary.jurisdictionLabel}
                  </span>
                  <span
                    className={`library-fb-badge ${
                      selectedLibrary.officialSource.freshness?.status === 'overdue'
                        ? 'library-fb-badge--warn'
                        : 'library-fb-badge--ok'
                    }`}
                  >
                    {selectedLibrary.officialSource.freshness?.label || 'Verified'} •{' '}
                    {selectedLibrary.officialSource.formattedLastVerified}
                  </span>
                </div>

                <div>
                  <strong>Managing Authority:</strong>{' '}
                  {selectedLibrary.managingAuthority || UNKNOWN_LABEL}
                </div>

                <div>
                  <strong>Verified Authority Channels:</strong>
                  <div className="library-fb-meta-row" style={{ marginTop: '0.35rem' }}>
                    {safeHttpUrl(selectedLibrary.authorityChannels.portalUrl) ? (
                      <a
                        href={safeHttpUrl(selectedLibrary.authorityChannels.portalUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="library-fb-link"
                      >
                        Official Portal <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <span>Portal: {UNKNOWN_LABEL}</span>
                    )}
                    {safeMailtoHref(selectedLibrary.authorityChannels.email) ? (
                      <a
                        href={safeMailtoHref(selectedLibrary.authorityChannels.email)}
                        className="library-fb-link"
                      >
                        {selectedLibrary.authorityChannels.email}
                      </a>
                    ) : (
                      <span>Email: {UNKNOWN_LABEL}</span>
                    )}
                    {selectedLibrary.authorityChannels.phones.length > 0 ? (
                      selectedLibrary.authorityChannels.phones.map((phone) => (
                        <a key={phone} href={safeTelHref(phone)} className="library-fb-link">
                          {phone}
                        </a>
                      ))
                    ) : (
                      <span>Phone: {UNKNOWN_LABEL}</span>
                    )}
                  </div>
                </div>

                <div>
                  <strong>Official Source:</strong>{' '}
                  {safeHttpUrl(selectedLibrary.officialSource.sourceUrl) ? (
                    <a
                      href={safeHttpUrl(selectedLibrary.officialSource.sourceUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="library-fb-link"
                    >
                      {selectedLibrary.officialSource.verifiedBy || 'Verified Official Notice'}{' '}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ) : (
                    UNKNOWN_LABEL
                  )}
                </div>

                <div>
                  <strong>Published Accessibility &amp; Facility Baseline:</strong>
                  <div className="library-fb-meta-row" style={{ marginTop: '0.35rem' }}>
                    <span className={renderBaselineClass(selectedLibrary.accessibilityBaseline.wheelchairAccessible)}>
                      Ramps/Wheelchair: {renderBaselineLabel(selectedLibrary.accessibilityBaseline.wheelchairAccessible)}
                    </span>
                    <span className={renderBaselineClass(selectedLibrary.accessibilityBaseline.accessibleRestrooms)}>
                      Accessible Toilets: {renderBaselineLabel(selectedLibrary.accessibilityBaseline.accessibleRestrooms)}
                    </span>
                    <span className={renderBaselineClass(selectedLibrary.accessibilityBaseline.brailleSection)}>
                      Braille Section: {renderBaselineLabel(selectedLibrary.accessibilityBaseline.brailleSection)}
                    </span>
                    <span className={renderBaselineClass(selectedLibrary.accessibilityBaseline.drinkingWaterStatus)}>
                      Drinking Water Status: {renderBaselineLabel(selectedLibrary.accessibilityBaseline.drinkingWaterStatus)}
                    </span>
                    <span className={renderBaselineClass(selectedLibrary.accessibilityBaseline.liftStatus)}>
                      Lift Status: {renderBaselineLabel(selectedLibrary.accessibilityBaseline.liftStatus)}
                    </span>
                  </div>
                </div>

                <div className="library-fb-hint">
                  <strong>Repair Turnaround SLA:</strong> {UNKNOWN_LABEL} •{' '}
                  <strong>Feedback Filing Fee:</strong> {UNKNOWN_LABEL}
                </div>
              </div>
            ) : (
              <div className="library-fb-meta-box" aria-label="Unlisted library metadata">
                <span className="library-fb-badge library-fb-badge--unknown">
                  Unlisted Library — Authority Contact: {UNKNOWN_LABEL}
                </span>
                <p className="library-fb-hint" style={{ margin: 0 }}>
                  Official portal, desk phone, repair SLA, and verification date are not recorded for custom entries. You can still generate an anonymous facility slip and submit it at the library desk or via CPGRAMS.
                </p>
              </div>
            )}
          </section>

          {/* Step 2: Facility & Accessible-Service Feedback Form */}
          <section className="library-fb-card" aria-labelledby="feedback-form-heading">
            <h2 id="feedback-form-heading" className="library-fb-card-title">
              <ClipboardCheck size={20} aria-hidden="true" />
              2. Report Facility Repair or Accessibility Barrier
            </h2>

            {Object.keys(fieldErrors).length > 0 && (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                role="alert"
                className="library-fb-error-summary"
              >
                <strong>Please review the following fields before submitting:</strong>
                <ul>
                  {Object.entries(fieldErrors).map(([key, msg]) => (
                    <li key={key}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {form.libraryId === CUSTOM_LIBRARY_ID && (
                <div className="library-fb-filters">
                  <div className="library-fb-field">
                    <label htmlFor="fb-custom-name" className="library-fb-label">
                      Public Library Name *
                    </label>
                    <input
                      id="fb-custom-name"
                      type="text"
                      className={`library-fb-input ${
                        fieldErrors.customLibraryName ? 'library-fb-input--error' : ''
                      }`}
                      value={form.customLibraryName}
                      onChange={(e) => setForm({ ...form, customLibraryName: e.target.value })}
                      aria-invalid={Boolean(fieldErrors.customLibraryName)}
                      aria-describedby={fieldErrors.customLibraryName ? 'err-custom-name' : undefined}
                      placeholder="e.g. Ward 14 Municipal Reading Room"
                    />
                    {fieldErrors.customLibraryName && (
                      <span id="err-custom-name" className="library-fb-field-error">
                        {fieldErrors.customLibraryName}
                      </span>
                    )}
                  </div>

                  <div className="library-fb-field">
                    <label htmlFor="fb-custom-jurisdiction" className="library-fb-label">
                      City / District / State *
                    </label>
                    <input
                      id="fb-custom-jurisdiction"
                      type="text"
                      className={`library-fb-input ${
                        fieldErrors.customJurisdiction ? 'library-fb-input--error' : ''
                      }`}
                      value={form.customJurisdiction}
                      onChange={(e) => setForm({ ...form, customJurisdiction: e.target.value })}
                      aria-invalid={Boolean(fieldErrors.customJurisdiction)}
                      aria-describedby={fieldErrors.customJurisdiction ? 'err-custom-jur' : undefined}
                      placeholder="e.g. Pune, Maharashtra"
                    />
                    {fieldErrors.customJurisdiction && (
                      <span id="err-custom-jur" className="library-fb-field-error">
                        {fieldErrors.customJurisdiction}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="library-fb-filters">
                <div className="library-fb-field">
                  <label htmlFor="fb-category" className="library-fb-label">
                    Facility / Accessible Service *
                  </label>
                  <select
                    id="fb-category"
                    className={`library-fb-select ${
                      fieldErrors.facilityCategory ? 'library-fb-select--error' : ''
                    }`}
                    value={form.facilityCategory}
                    onChange={(e) => setForm({ ...form, facilityCategory: e.target.value })}
                    aria-invalid={Boolean(fieldErrors.facilityCategory)}
                  >
                    {FACILITY_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  <span className="library-fb-hint">
                    Examples: {FACILITY_CATEGORY_MAP[form.facilityCategory]?.examples}
                  </span>
                </div>

                <div className="library-fb-field">
                  <label htmlFor="fb-severity" className="library-fb-label">
                    Impact / Severity
                  </label>
                  <select
                    id="fb-severity"
                    className="library-fb-select"
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  >
                    {SEVERITY_LEVELS.map((sev) => (
                      <option key={sev.id} value={sev.id}>
                        {sev.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="library-fb-field">
                <label htmlFor="fb-location-zone" className="library-fb-label">
                  Floor / Reading Zone / Access Point *
                </label>
                <input
                  id="fb-location-zone"
                  type="text"
                  className={`library-fb-input ${
                    fieldErrors.locationZone ? 'library-fb-input--error' : ''
                  }`}
                  value={form.locationZone}
                  onChange={(e) => setForm({ ...form, locationZone: e.target.value })}
                  aria-invalid={Boolean(fieldErrors.locationZone)}
                  aria-describedby={fieldErrors.locationZone ? 'err-location-zone' : undefined}
                  placeholder="e.g. Ground floor entrance ramp, 2nd floor reading hall"
                />
                {fieldErrors.locationZone && (
                  <span id="err-location-zone" className="library-fb-field-error">
                    {fieldErrors.locationZone}
                  </span>
                )}
              </div>

              <div className="library-fb-field">
                <label htmlFor="fb-description" className="library-fb-label">
                  Factual Facility Issue Description *
                </label>
                <textarea
                  id="fb-description"
                  className={`library-fb-textarea ${
                    fieldErrors.description ? 'library-fb-textarea--error' : ''
                  }`}
                  maxLength={400}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby="hint-description err-description"
                  placeholder="Describe the broken fixture, missing ramp/lift access, water outage, or reading-room barrier (10-400 chars)."
                />
                <span id="hint-description" className="library-fb-hint">
                  {form.description.length}/400 characters. Do not include personal details, library card IDs, or any book titles/borrowing history.
                </span>
                {fieldErrors.description && (
                  <span id="err-description" className="library-fb-field-error">
                    {fieldErrors.description}
                  </span>
                )}
              </div>

              <div className="library-fb-checkbox-row">
                <input
                  id="fb-anonymous-toggle"
                  type="checkbox"
                  checked={form.isAnonymous}
                  onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                />
                <div>
                  <label htmlFor="fb-anonymous-toggle" className="library-fb-label">
                    Submit Anonymously (Recommended)
                  </label>
                  <p className="library-fb-hint" style={{ margin: '0.2rem 0 0' }}>
                    Even if unchecked, no name, phone number, email, or borrowing history is ever requested.
                  </p>
                </div>
              </div>

              {!form.isAnonymous && (
                <div className="library-fb-field">
                  <label htmlFor="fb-visitor-role" className="library-fb-label">
                    Optional Accessibility / Visitor Context (Non-Identifying)
                  </label>
                  <select
                    id="fb-visitor-role"
                    className="library-fb-select"
                    value={form.visitorRole}
                    onChange={(e) => setForm({ ...form, visitorRole: e.target.value })}
                  >
                    {VISITOR_CONTEXT_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="library-fb-filters">
                <div className="library-fb-field">
                  <label htmlFor="fb-ack-ref" className="library-fb-label">
                    Authority Ack Ref (Optional)
                  </label>
                  <input
                    id="fb-ack-ref"
                    type="text"
                    className="library-fb-input"
                    value={form.communicatedAckRef}
                    onChange={(e) => setForm({ ...form, communicatedAckRef: e.target.value })}
                    placeholder="Leave blank if unknown"
                  />
                </div>
                <div className="library-fb-field">
                  <label htmlFor="fb-sched-date" className="library-fb-label">
                    Published Repair Date (Optional)
                  </label>
                  <input
                    id="fb-sched-date"
                    type="date"
                    className={`library-fb-input ${
                      fieldErrors.communicatedScheduledDate ? 'library-fb-input--error' : ''
                    }`}
                    value={form.communicatedScheduledDate}
                    onChange={(e) => setForm({ ...form, communicatedScheduledDate: e.target.value })}
                  />
                  {fieldErrors.communicatedScheduledDate && (
                    <span className="library-fb-field-error">
                      {fieldErrors.communicatedScheduledDate}
                    </span>
                  )}
                </div>
              </div>

              <div className="library-fb-actions">
                <button type="submit" className="library-fb-btn library-fb-btn--primary">
                  <Send size={16} aria-hidden="true" />
                  Record Feedback &amp; Generate Authority Slip
                </button>
              </div>
            </form>

            {latestSlip && (
              <div className="library-fb-meta-box" aria-label="Latest generated authority slip">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong>Latest Privacy-Minimised Feedback Slip</strong>
                  <button
                    type="button"
                    className="library-fb-btn"
                    onClick={() => handleCopySlip(latestSlip, 'latest')}
                  >
                    <Copy size={15} aria-hidden="true" />
                    Copy Slip
                  </button>
                </div>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '0.78rem', lineHeight: 1.45 }}>
                  {latestSlip}
                </pre>
              </div>
            )}
          </section>
        </div>

        {/* Step 3: Acknowledgement & Repair Tracker + Consent-Gated Storage */}
        <section className="library-fb-card" aria-labelledby="tracker-heading">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <h2 id="tracker-heading" className="library-fb-card-title">
              <ShieldCheck size={20} aria-hidden="true" />
              3. Acknowledgement &amp; Repair Tracker ({reports.length})
            </h2>

            <div className="library-fb-actions">
              {!storageConsent ? (
                <button
                  type="button"
                  className="library-fb-btn library-fb-btn--primary"
                  onClick={() => handleToggleConsent(true)}
                >
                  Enable On-Device Save Consent
                </button>
              ) : confirmWithdrawConsent ? (
                <div className="library-fb-actions">
                  <button
                    type="button"
                    className="library-fb-btn library-fb-btn--danger"
                    onClick={() => handleToggleConsent(false)}
                  >
                    Confirm Withdraw Consent &amp; Delete All
                  </button>
                  <button
                    type="button"
                    className="library-fb-btn"
                    onClick={() => setConfirmWithdrawConsent(false)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="library-fb-btn library-fb-btn--danger"
                  onClick={() => setConfirmWithdrawConsent(true)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Withdraw Consent &amp; Delete All
                </button>
              )}
            </div>
          </div>

          <p className="library-fb-hint" style={{ margin: 0 }}>
            {storageConsent
              ? 'On-device storage consent is active. Stored records contain zero personal identifiers or reading history and can be corrected or deleted anytime.'
              : 'On-device persistence is currently OFF. Reports exist for this session only until you enable consent.'}
          </p>

          <div className="library-fb-chip-group" role="tablist" aria-label="Filter feedback by repair status">
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'all'}
              className={`library-fb-chip ${statusFilter === 'all' ? 'library-fb-chip--active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All ({reports.length})
            </button>
            {REPORT_STATUSES.map((st) => {
              const count = reports.filter((r) => r.status === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === st}
                  className={`library-fb-chip ${statusFilter === st ? 'library-fb-chip--active' : ''}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {STATUS_LABELS[st]} ({count})
                </button>
              );
            })}
          </div>

          {visibleReports.length === 0 ? (
            <div className="library-fb-empty" role="status">
              <strong>No facility feedback records to display.</strong>
              <p className="library-fb-hint" style={{ margin: 0 }}>
                Submit an anonymous facility or accessibility report above to link verified library channels and track acknowledgement and repair.
              </p>
            </div>
          ) : (
            <div className="library-fb-report-list">
              {visibleReports.map((report) => {
                const isEditing = editingId === report.id && editDraft;
                const isTransitioning = transitionOpenId === report.id;
                const allowedNext = ALLOWED_STATUS_TRANSITIONS[report.status] || [];
                const categoryInfo = FACILITY_CATEGORY_MAP[report.facilityCategory];

                return (
                  <article key={report.id} className="library-fb-report-item">
                    <div className="library-fb-report-header">
                      <div className="library-fb-meta-row">
                        <strong>{report.trackingCode}</strong>
                        <span className="library-fb-badge library-fb-badge--info">
                          {categoryInfo?.label || report.facilityCategory}
                        </span>
                        <span className="library-fb-badge">
                          {STATUS_LABELS[report.status] || report.status}
                        </span>
                        <span className="library-fb-badge">
                          {report.isAnonymous ? 'Anonymous' : report.visitorRole}
                        </span>
                      </div>
                      <span className="library-fb-hint">
                        Severity: <strong>{report.severity}</strong>
                      </span>
                    </div>

                    <div>
                      <strong>{report.libraryName}</strong> — {report.locationZone}
                      <div className="library-fb-hint">
                        Jurisdiction: {report.jurisdictionLabel} • Verified:{' '}
                        {report.authorityRouting?.formattedLastVerified || UNKNOWN_LABEL}
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>{report.description}</p>

                    <div className="library-fb-meta-row" style={{ fontSize: '0.82rem' }}>
                      <span>
                        <strong>Acknowledgement Ref:</strong>{' '}
                        {report.acknowledgement?.ackRef || UNKNOWN_LABEL}
                      </span>
                      <span>
                        <strong>Scheduled Repair:</strong>{' '}
                        {report.repairTracking?.scheduledDate || UNKNOWN_LABEL}
                      </span>
                    </div>

                    {isEditing && (
                      <div className="library-fb-meta-box" aria-label={`Edit feedback ${report.trackingCode}`}>
                        <strong>Correct Stored Feedback Record</strong>
                        {editErrors.description && (
                          <div role="alert" className="library-fb-field-error">
                            {editErrors.description}
                          </div>
                        )}
                        <div className="library-fb-filters">
                          <div className="library-fb-field">
                            <label htmlFor={`edit-cat-${report.id}`} className="library-fb-label">
                              Facility Category
                            </label>
                            <select
                              id={`edit-cat-${report.id}`}
                              className="library-fb-select"
                              value={editDraft.facilityCategory}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, facilityCategory: e.target.value })
                              }
                            >
                              {FACILITY_CATEGORIES.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="library-fb-field">
                            <label htmlFor={`edit-zone-${report.id}`} className="library-fb-label">
                              Floor / Zone
                            </label>
                            <input
                              id={`edit-zone-${report.id}`}
                              type="text"
                              className="library-fb-input"
                              value={editDraft.locationZone}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, locationZone: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="library-fb-field">
                          <label htmlFor={`edit-desc-${report.id}`} className="library-fb-label">
                            Corrected Description
                          </label>
                          <textarea
                            id={`edit-desc-${report.id}`}
                            className="library-fb-textarea"
                            value={editDraft.description}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, description: e.target.value })
                            }
                          />
                        </div>
                        <div className="library-fb-actions">
                          <button
                            type="button"
                            className="library-fb-btn library-fb-btn--primary"
                            onClick={() => handleSaveEdit(report)}
                          >
                            Save Correction
                          </button>
                          <button
                            type="button"
                            className="library-fb-btn"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {isTransitioning && allowedNext.length > 0 && (
                      <div className="library-fb-meta-box" aria-label={`Update status for ${report.trackingCode}`}>
                        <strong>Update Acknowledgement / Repair Status</strong>
                        {transitionError && (
                          <div role="alert" className="library-fb-field-error">
                            {transitionError}
                          </div>
                        )}
                        <div className="library-fb-filters">
                          <div className="library-fb-field">
                            <label htmlFor={`tr-status-${report.id}`} className="library-fb-label">
                              Next Status
                            </label>
                            <select
                              id={`tr-status-${report.id}`}
                              className="library-fb-select"
                              value={transitionDraft.nextStatus}
                              onChange={(e) =>
                                setTransitionDraft({ ...transitionDraft, nextStatus: e.target.value })
                              }
                            >
                              {allowedNext.map((st) => (
                                <option key={st} value={st}>
                                  {STATUS_LABELS[st]}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="library-fb-field">
                            <label htmlFor={`tr-ack-${report.id}`} className="library-fb-label">
                              Acknowledgement Ref (Optional)
                            </label>
                            <input
                              id={`tr-ack-${report.id}`}
                              type="text"
                              className="library-fb-input"
                              value={transitionDraft.ackRef}
                              onChange={(e) =>
                                setTransitionDraft({ ...transitionDraft, ackRef: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="library-fb-filters">
                          <div className="library-fb-field">
                            <label htmlFor={`tr-date-${report.id}`} className="library-fb-label">
                              Scheduled Repair Date (YYYY-MM-DD, Optional)
                            </label>
                            <input
                              id={`tr-date-${report.id}`}
                              type="date"
                              className="library-fb-input"
                              value={transitionDraft.scheduledDate}
                              onChange={(e) =>
                                setTransitionDraft({
                                  ...transitionDraft,
                                  scheduledDate: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="library-fb-field">
                            <label htmlFor={`tr-note-${report.id}`} className="library-fb-label">
                              Repair / Authority Note (Optional)
                            </label>
                            <input
                              id={`tr-note-${report.id}`}
                              type="text"
                              className="library-fb-input"
                              value={transitionDraft.note}
                              onChange={(e) =>
                                setTransitionDraft({ ...transitionDraft, note: e.target.value })
                              }
                              placeholder="No personal info or reading history"
                            />
                          </div>
                        </div>
                        <div className="library-fb-actions">
                          <button
                            type="button"
                            className="library-fb-btn library-fb-btn--primary"
                            onClick={() => handleApplyTransition(report)}
                          >
                            Apply Status Update
                          </button>
                          <button
                            type="button"
                            className="library-fb-btn"
                            onClick={() => setTransitionOpenId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="library-fb-actions">
                      <button
                        type="button"
                        className="library-fb-btn"
                        onClick={() => handleCopySlip(formatAuthorityFeedbackSlip(report), report.trackingCode)}
                      >
                        <Copy size={15} aria-hidden="true" />
                        Copy Slip
                      </button>

                      {allowedNext.length > 0 && (
                        <button
                          type="button"
                          className="library-fb-btn"
                          onClick={() => openTransition(report)}
                        >
                          Update Status
                        </button>
                      )}

                      <button
                        type="button"
                        className="library-fb-btn"
                        onClick={() => startEditReport(report)}
                      >
                        <Edit3 size={15} aria-hidden="true" />
                        Correct
                      </button>

                      {confirmDeleteId === report.id ? (
                        <>
                          <button
                            type="button"
                            className="library-fb-btn library-fb-btn--danger"
                            onClick={() => handleDeleteReport(report.id)}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            className="library-fb-btn"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="library-fb-btn library-fb-btn--danger"
                          onClick={() => setConfirmDeleteId(report.id)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>

                    {Array.isArray(report.history) && report.history.length > 0 && (
                      <ul className="library-fb-history" aria-label={`Audit history for ${report.trackingCode}`}>
                        {report.history.map((entry, idx) => (
                          <li key={`${entry.at}-${idx}`}>
                            <strong>{STATUS_LABELS[entry.status] || entry.status}</strong> ({entry.at.slice(0, 10)}):{' '}
                            {entry.note}
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Verified Statutory & Accessibility References */}
        <section className="library-fb-card" aria-labelledby="official-refs-heading">
          <h2 id="official-refs-heading" className="library-fb-card-title">
            <BookOpen size={20} aria-hidden="true" />
            Verified Library Authority &amp; Accessibility References
          </h2>
          <div className="library-fb-ref-grid">
            {OFFICIAL_ACCESSIBILITY_REFERENCES.map((ref) => {
              const safeUrl = safeHttpUrl(ref.sourceUrl);
              return (
                <div key={ref.id} className="library-fb-ref-card">
                  <strong>{ref.title}</strong>
                  <span className="library-fb-hint">
                    Jurisdiction: {ref.jurisdiction} • Verified: {ref.verificationDate}
                  </span>
                  <span className="library-fb-hint">{ref.authority}</span>
                  <p style={{ margin: '0.2rem 0', fontSize: '0.82rem', lineHeight: 1.45 }}>{ref.note}</p>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="library-fb-link"
                    >
                      Visit Official Source <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ) : (
                    <span>{UNKNOWN_LABEL}</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
