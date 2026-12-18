/**
 * src/pages/BusStopAmenityDefectWorkspace.jsx
 *
 * Public Bus Stop Amenity Defect Reporter (#3607)
 *
 * - Quick report for missing or damaged bus-stop seating, shelter, route display,
 *   lighting, or accessible boarding space.
 * - Verified stop lookup + explicit unlisted/unverified stop support.
 * - Responsible-authority lookup that never guesses ownership when unverified.
 * - Optional privacy-safe photo attachment (client-side EXIF stripping + face/plate redaction confirmation).
 * - Complaint-reference tracking with data minimisation, inline correction, and deletion.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BUS_STOP_AMENITY_TYPES,
  COMPLAINT_STATUSES,
  DEFECT_CONDITIONS,
  MAX_NOTE_LENGTH,
  lookupResponsibleAuthority,
  validateDefectReportInput,
} from '../services/busStopAmenityDefectService.js';
import {
  busStopAmenityDefectApi,
  createLocalDefectStore,
  stripPhotoExif,
} from '../services/busStopAmenityDefectApi.js';
import './BusStopAmenityDefectWorkspace.css';

const STATUS_LABELS = {
  reported: 'Recorded Locally / Ready to Track',
  portal_submitted: 'Submitted to Official Portal',
  acknowledged: 'Acknowledged by Authority',
  repaired: 'Repaired / Resolved',
  withdrawn: 'Withdrawn',
};

function formatShortDate(value) {
  if (!value) return 'Unknown / Unverified';
  return String(value).slice(0, 10);
}

function toggleDefectMap(prevMap, amenityCode) {
  const next = { ...prevMap };
  if (next[amenityCode]) {
    delete next[amenityCode];
  } else {
    next[amenityCode] = 'damaged';
  }
  return next;
}

function defectMapToArray(defectMap) {
  return Object.entries(defectMap).map(([amenity, condition]) => ({ amenity, condition }));
}

export default function BusStopAmenityDefectWorkspace() {
  const [activeTab, setActiveTab] = useState('report');
  const [storageMode, setStorageMode] = useState('api'); // 'api' | 'local'
  const localStoreRef = useRef(null);

  const getLocalStore = useCallback(() => {
    if (!localStoreRef.current) {
      localStoreRef.current = createLocalDefectStore();
    }
    return localStoreRef.current;
  }, []);

  // Stop lookup state
  const [stopQuery, setStopQuery] = useState('');
  const [stopVerificationFilter, setStopVerificationFilter] = useState('all');
  const [stopsState, setStopsState] = useState({ key: '', status: 'ready', stops: [], error: '' });
  const [stopNonce, setStopNonce] = useState(0);

  // Selected stop / unlisted stop state
  const [stopMode, setStopMode] = useState('verified');
  const [selectedStopId, setSelectedStopId] = useState('');
  const [unlistedStopName, setUnlistedStopName] = useState('');
  const [unlistedJurisdiction, setUnlistedJurisdiction] = useState('');
  const [unlistedCorridor, setUnlistedCorridor] = useState('');

  // Report form state
  const [defectMap, setDefectMap] = useState({});
  const [note, setNote] = useState('');
  const [externalComplaintRef, setExternalComplaintRef] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [formErrors, setFormErrors] = useState([]);
  const [submitState, setSubmitState] = useState({ status: 'idle', message: '', createdRef: '' });

  // Tracking state
  const [trackQuery, setTrackQuery] = useState('');
  const [trackStatusFilter, setTrackStatusFilter] = useState('all');
  const [reportsState, setReportsState] = useState({ key: '', status: 'ready', reports: [], error: '' });
  const [reportsNonce, setReportsNonce] = useState(0);

  // Correction & deletion state
  const [editingRef, setEditingRef] = useState('');
  const [editDraft, setEditDraft] = useState(null);
  const [editErrors, setEditErrors] = useState([]);
  const [trackFeedback, setTrackFeedback] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const formAlertRef = useRef(null);
  const submitBannerRef = useRef(null);
  const trackFeedbackRef = useRef(null);

  const stopsKey = `${storageMode}|${stopQuery}|${stopVerificationFilter}|${stopNonce}`;
  const stopsLoading = stopsState.key !== stopsKey;
  const reportsKey = `${storageMode}|${trackQuery}|${trackStatusFilter}|${reportsNonce}`;
  const reportsLoading = reportsState.key !== reportsKey;

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      if (storageMode === 'local') {
        const localRes = getLocalStore().listStops({
          query: stopQuery,
          verificationStatus: stopVerificationFilter,
        });
        setStopsState({ key: stopsKey, status: 'ready', stops: localRes.stops, error: '' });
        setSelectedStopId((prev) => prev || localRes.stops[0]?.stopId || '');
        return;
      }

      try {
        const data = await busStopAmenityDefectApi.lookupStops(
          { query: stopQuery, verificationStatus: stopVerificationFilter },
          { signal: controller.signal }
        );
        const stops = Array.isArray(data.stops) ? data.stops : [];
        setStopsState({ key: stopsKey, status: 'ready', stops, error: '' });
        setSelectedStopId((prev) => (prev && stops.some((s) => s.stopId === prev) ? prev : stops[0]?.stopId || ''));
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        setStopsState({
          key: stopsKey,
          status: 'error',
          stops: [],
          error: err?.message || 'Could not load verified bus stops.',
        });
      }
    };
    run();
    return () => controller.abort();
  }, [storageMode, stopQuery, stopVerificationFilter, stopsKey, getLocalStore]);

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      if (storageMode === 'local') {
        const localRes = getLocalStore().listReports({
          query: trackQuery,
          status: trackStatusFilter,
        });
        setReportsState({ key: reportsKey, status: 'ready', reports: localRes.reports, error: '' });
        return;
      }

      try {
        const data = await busStopAmenityDefectApi.listReports(
          { query: trackQuery, status: trackStatusFilter },
          { signal: controller.signal }
        );
        setReportsState({
          key: reportsKey,
          status: 'ready',
          reports: Array.isArray(data.reports) ? data.reports : [],
          error: '',
        });
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        setReportsState({
          key: reportsKey,
          status: 'error',
          reports: [],
          error: err?.message || 'Could not load tracked complaint references.',
        });
      }
    };
    run();
    return () => controller.abort();
  }, [storageMode, trackQuery, trackStatusFilter, reportsKey, getLocalStore]);

  const selectedStop = stopsState.stops.find((s) => s.stopId === selectedStopId) || null;
  const activeAuthority =
    stopMode === 'verified'
      ? selectedStop?.authority || lookupResponsibleAuthority(null)
      : {
          ...lookupResponsibleAuthority(null),
          jurisdiction: unlistedJurisdiction.trim() || 'Unknown / Unverified',
        };

  const handlePhotoFileChange = async (event) => {
    const file = event.target.files?.[0];
    setPhotoError('');
    if (!file) return;
    setPhotoBusy(true);
    try {
      const stripped = await stripPhotoExif(file);
      setPhoto(stripped);
    } catch (err) {
      setPhoto(null);
      setPhotoError(err?.message || 'Could not process the selected photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmitReport = async (event) => {
    event.preventDefault();
    setFormErrors([]);
    setSubmitState({ status: 'idle', message: '', createdRef: '' });

    const payload = {
      stopMode,
      stopId: stopMode === 'verified' ? selectedStopId : undefined,
      stopName: stopMode === 'unlisted' ? unlistedStopName : undefined,
      jurisdiction: stopMode === 'unlisted' ? unlistedJurisdiction : undefined,
      corridor: stopMode === 'unlisted' ? unlistedCorridor : undefined,
      defects: defectMapToArray(defectMap),
      note,
      externalComplaintRef: externalComplaintRef.trim() || null,
      photo,
    };

    const validation = validateDefectReportInput(payload);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      setTimeout(() => formAlertRef.current?.focus(), 0);
      return;
    }

    setSubmitState({ status: 'submitting', message: 'Submitting defect report...', createdRef: '' });

    try {
      const res =
        storageMode === 'local'
          ? getLocalStore().createReport(payload)
          : await busStopAmenityDefectApi.createReport(payload);
      const createdRef = res.report?.complaintRef || '';
      setSubmitState({
        status: 'success',
        message: `Defect report recorded under complaint reference ${createdRef}.`,
        createdRef,
      });
      setDefectMap({});
      setNote('');
      setExternalComplaintRef('');
      setPhoto(null);
      setPhotoError('');
      setReportsNonce((n) => n + 1);
      setTimeout(() => submitBannerRef.current?.focus(), 0);
    } catch (err) {
      const nextErrors = err?.errors?.length ? err.errors : [err?.message || 'Failed to submit defect report.'];
      setFormErrors(nextErrors);
      setSubmitState({ status: 'error', message: nextErrors[0], createdRef: '' });
      setTimeout(() => formAlertRef.current?.focus(), 0);
    }
  };

  const startEditingReport = (report) => {
    const initialDefects = {};
    for (const item of report.defects || []) {
      initialDefects[item.amenity] = item.condition;
    }
    setEditingRef(report.complaintRef);
    setEditDraft({
      status: report.status,
      externalComplaintRef: report.externalComplaintRef || '',
      note: report.note || '',
      stopName: report.stop?.stopName || '',
      jurisdiction: report.stop?.jurisdiction || '',
      defectMap: initialDefects,
      removePhoto: false,
      hasPhoto: Boolean(report.photo),
      stopMode: report.stopMode,
    });
    setEditErrors([]);
    setTrackFeedback('');
  };

  const handleSaveCorrection = async (event, report) => {
    event.preventDefault();
    if (!editDraft) return;
    setEditErrors([]);
    const patch = {
      status: editDraft.status,
      externalComplaintRef: editDraft.externalComplaintRef.trim() || null,
      note: editDraft.note,
      defects: defectMapToArray(editDraft.defectMap),
    };
    if (editDraft.stopMode === 'unlisted') {
      patch.stopName = editDraft.stopName;
      patch.jurisdiction = editDraft.jurisdiction;
    }
    if (editDraft.removePhoto) {
      patch.photo = null;
    }

    try {
      if (storageMode === 'local') {
        getLocalStore().updateReport(report.complaintRef, patch);
      } else {
        await busStopAmenityDefectApi.updateReport(report.complaintRef, patch);
      }
      setEditingRef('');
      setEditDraft(null);
      setTrackFeedback(`Updated report ${report.complaintRef}.`);
      setReportsNonce((n) => n + 1);
      setTimeout(() => trackFeedbackRef.current?.focus(), 0);
    } catch (err) {
      setEditErrors(err?.errors?.length ? err.errors : [err?.message || 'Could not update report.']);
    }
  };

  const handleDeleteReport = async (complaintRef) => {
    setTrackFeedback('');
    try {
      if (storageMode === 'local') {
        getLocalStore().deleteReport(complaintRef);
      } else {
        await busStopAmenityDefectApi.deleteReport(complaintRef);
      }
      if (editingRef === complaintRef) {
        setEditingRef('');
        setEditDraft(null);
      }
      setTrackFeedback(`Deleted report ${complaintRef} and removed its stored data.`);
      setReportsNonce((n) => n + 1);
      setTimeout(() => trackFeedbackRef.current?.focus(), 0);
    } catch (err) {
      setTrackFeedback(err?.message || 'Could not delete report.');
    }
  };

  const handleClearAllReports = async () => {
    setTrackFeedback('');
    try {
      if (storageMode === 'local') {
        getLocalStore().clearReports();
      } else {
        await busStopAmenityDefectApi.clearReports();
      }
      setConfirmClearAll(false);
      setEditingRef('');
      setEditDraft(null);
      setTrackFeedback('All stored defect reports were deleted.');
      setReportsNonce((n) => n + 1);
      setTimeout(() => trackFeedbackRef.current?.focus(), 0);
    } catch (err) {
      setTrackFeedback(err?.message || 'Could not clear stored reports.');
    }
  };

  return (
    <main className="section bsad-workspace" aria-labelledby="bsad-heading">
      <div className="container">
        <header className="bsad-panel">
          <h1 id="bsad-heading">Public Bus Stop Amenity Defect Reporter</h1>
          <p>
            Report missing or damaged bus-stop seating, shelter, route display, lighting, or accessible boarding space,
            look up verified stop records and responsible authorities, and track complaint references.
          </p>
          <div className="bsad-privacy-banner" role="note">
            <strong>Privacy &amp; Verification Safeguards:</strong> Do not enter names, phone numbers, emails, Aadhaar,
            PAN, or personal IDs. Optional photos have EXIF stripped before submission and must not show faces or
            license plates. Unknown or unverified stop/authority data is explicitly labelled and never guessed. Fees,
            deadlines, direct contacts, and legal rules are never fabricated.
          </div>
          {storageMode === 'local' && (
            <div className="bsad-status-banner" role="status">
              Running in offline browser-local mode (stored locally in this browser; you can correct or delete reports
              at any time).{' '}
              <button
                type="button"
                className="bsad-btn"
                onClick={() => {
                  setStorageMode('api');
                  setStopNonce((n) => n + 1);
                  setReportsNonce((n) => n + 1);
                }}
              >
                Reconnect to live API
              </button>
            </div>
          )}
        </header>

        <div className="bsad-tabs" role="group" aria-label="Workspace views">
          <button
            type="button"
            className="bsad-tab"
            aria-pressed={activeTab === 'report'}
            onClick={() => setActiveTab('report')}
          >
            Report Amenity Defect
          </button>
          <button
            type="button"
            className="bsad-tab"
            aria-pressed={activeTab === 'track'}
            onClick={() => setActiveTab('track')}
          >
            Track, Correct &amp; Delete ({reportsState.reports.length})
          </button>
        </div>

        {activeTab === 'report' && (
          <div className="bsad-grid bsad-grid-2">
            {/* Left column: Verified Stop Lookup + Responsible Authority Lookup */}
            <section className="bsad-panel" aria-labelledby="bsad-lookup-heading">
              <h2 id="bsad-lookup-heading">1. Verified Stop &amp; Authority Lookup</h2>

              <div className="bsad-field">
                <label htmlFor="bsad-stop-mode">Stop selection mode</label>
                <select
                  id="bsad-stop-mode"
                  value={stopMode}
                  onChange={(e) => setStopMode(e.target.value)}
                >
                  <option value="verified">Look up verified stop directory</option>
                  <option value="unlisted">Report unlisted / unverified bus stop</option>
                </select>
              </div>

              {stopMode === 'verified' ? (
                <>
                  <div className="bsad-field">
                    <label htmlFor="bsad-stop-search">Search verified stops (ID, name, corridor, city, operator)</label>
                    <input
                      id="bsad-stop-search"
                      type="search"
                      value={stopQuery}
                      onChange={(e) => setStopQuery(e.target.value)}
                      placeholder="e.g., BMTC_1042, AIIMS, Mumbai"
                    />
                  </div>

                  <div className="bsad-field">
                    <label htmlFor="bsad-stop-verification-filter">Filter by verification status</label>
                    <select
                      id="bsad-stop-verification-filter"
                      value={stopVerificationFilter}
                      onChange={(e) => setStopVerificationFilter(e.target.value)}
                    >
                      <option value="all">All directory stops</option>
                      <option value="VERIFIED_OFFICIAL">Verified Official</option>
                      <option value="COMMUNITY_AUDITED">Community Audited</option>
                      <option value="PENDING_INSPECTION">Pending Inspection (Unverified)</option>
                    </select>
                  </div>

                  {stopsLoading && (
                    <div className="bsad-status-banner" role="status" aria-live="polite">
                      Loading verified bus-stop directory...
                    </div>
                  )}

                  {!stopsLoading && stopsState.status === 'error' && (
                    <div className="bsad-error-banner" role="alert">
                      <p>{stopsState.error}</p>
                      <div className="bsad-actions">
                        <button
                          type="button"
                          className="bsad-btn"
                          onClick={() => setStopNonce((n) => n + 1)}
                        >
                          Retry stop lookup
                        </button>
                        <button
                          type="button"
                          className="bsad-btn"
                          onClick={() => setStorageMode('local')}
                        >
                          Use offline directory
                        </button>
                      </div>
                    </div>
                  )}

                  {!stopsLoading && stopsState.status === 'ready' && stopsState.stops.length === 0 && (
                    <div className="bsad-empty-box" role="status">
                      <p>No verified stops matched your search filters.</p>
                      <div className="bsad-actions">
                        <button
                          type="button"
                          className="bsad-btn"
                          onClick={() => {
                            setStopQuery('');
                            setStopVerificationFilter('all');
                          }}
                        >
                          Clear search filters
                        </button>
                        <button
                          type="button"
                          className="bsad-btn"
                          onClick={() => setStopMode('unlisted')}
                        >
                          Report an unlisted stop
                        </button>
                      </div>
                    </div>
                  )}

                  {!stopsLoading && stopsState.status === 'ready' && stopsState.stops.length > 0 && (
                    <div className="bsad-stop-list" role="radiogroup" aria-label="Matching bus stops">
                      {stopsState.stops.map((stop) => {
                        const isSelected = stop.stopId === selectedStopId;
                        return (
                          <div
                            key={stop.stopId}
                            className="bsad-card"
                            data-selected={isSelected ? 'true' : 'false'}
                          >
                            <div className="bsad-card-header">
                              <label className="bsad-checkbox-label">
                                <input
                                  type="radio"
                                  name="selected-stop"
                                  value={stop.stopId}
                                  checked={isSelected}
                                  onChange={() => setSelectedStopId(stop.stopId)}
                                />
                                <span>
                                  <strong>{stop.stopName}</strong> ({stop.stopId})
                                </span>
                              </label>
                              <span
                                className={`bsad-badge ${
                                  stop.verificationStatus === 'PENDING_INSPECTION' ? 'bsad-badge-unverified' : ''
                                }`}
                              >
                                {stop.verificationLabel}
                              </span>
                            </div>
                            <ul className="bsad-meta-list">
                              <li>
                                <strong>Jurisdiction:</strong> {stop.jurisdiction}
                              </li>
                              <li>
                                <strong>Verification date:</strong> {formatShortDate(stop.verificationDate)}
                              </li>
                              <li>
                                <strong>Official source:</strong>{' '}
                                {stop.officialSourceUrl ? (
                                  <a href={stop.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                                    {stop.officialSourceUrl}
                                  </a>
                                ) : (
                                  <span>Unverified / Not available</span>
                                )}
                              </li>
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <div className="bsad-field">
                    <label htmlFor="bsad-unlisted-name">Bus stop name or nearest intersection (required)</label>
                    <input
                      id="bsad-unlisted-name"
                      type="text"
                      value={unlistedStopName}
                      onChange={(e) => setUnlistedStopName(e.target.value)}
                      placeholder="e.g., MG Road Metro Exit Gate 2 Bus Bay"
                      required
                    />
                  </div>
                  <div className="bsad-field">
                    <label htmlFor="bsad-unlisted-jurisdiction">City / Municipality / Jurisdiction (optional)</label>
                    <input
                      id="bsad-unlisted-jurisdiction"
                      type="text"
                      value={unlistedJurisdiction}
                      onChange={(e) => setUnlistedJurisdiction(e.target.value)}
                      placeholder="Leave blank if unknown"
                    />
                  </div>
                  <div className="bsad-field">
                    <label htmlFor="bsad-unlisted-corridor">Corridor or landmark (optional)</label>
                    <input
                      id="bsad-unlisted-corridor"
                      type="text"
                      value={unlistedCorridor}
                      onChange={(e) => setUnlistedCorridor(e.target.value)}
                      placeholder="e.g., Northbound lane opposite civic park"
                    />
                  </div>
                </div>
              )}

              <div className="bsad-card" style={{ marginTop: '1rem' }} aria-labelledby="bsad-authority-heading">
                <h3 id="bsad-authority-heading">Responsible-Authority Lookup</h3>
                <p>
                  <span
                    className={`bsad-badge ${
                      activeAuthority.status === 'unknown_unverified' ? 'bsad-badge-unverified' : ''
                    }`}
                  >
                    {activeAuthority.statusLabel}
                  </span>
                </p>
                <ul className="bsad-meta-list">
                  <li>
                    <strong>Authority / Operator:</strong>{' '}
                    {activeAuthority.authorityName || 'Unknown / Unverified (ownership not guessed)'}
                  </li>
                  <li>
                    <strong>Jurisdiction:</strong> {activeAuthority.jurisdiction}
                  </li>
                  <li>
                    <strong>Verification date:</strong> {formatShortDate(activeAuthority.verificationDate)}
                  </li>
                  <li>
                    <strong>Official source:</strong>{' '}
                    {activeAuthority.officialSourceUrl ? (
                      <a href={activeAuthority.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                        {activeAuthority.officialSourceUrl}
                      </a>
                    ) : (
                      <span>Unknown / Unverified</span>
                    )}
                  </li>
                  <li>
                    <strong>Fees:</strong> {activeAuthority.fees}
                  </li>
                  <li>
                    <strong>Repair deadline / SLA:</strong> {activeAuthority.deadline}
                  </li>
                  <li>
                    <strong>Direct phone / email contact:</strong> {activeAuthority.contact}
                  </li>
                  <li>
                    <strong>Legal requirements:</strong> {activeAuthority.legalRequirement}
                  </li>
                </ul>
                <p className="bsad-hint" style={{ marginTop: '0.5rem' }}>
                  {activeAuthority.disclaimer}
                </p>
              </div>
            </section>

            {/* Right column: Defect Report Form */}
            <section className="bsad-panel" aria-labelledby="bsad-form-heading">
              <h2 id="bsad-form-heading">2. Quick Amenity Defect Report</h2>

              {formErrors.length > 0 && (
                <div
                  ref={formAlertRef}
                  tabIndex={-1}
                  className="bsad-error-banner"
                  role="alert"
                  aria-live="assertive"
                >
                  <strong>Please fix the following before submitting:</strong>
                  <ul>
                    {formErrors.map((errText) => (
                      <li key={errText}>{errText}</li>
                    ))}
                  </ul>
                </div>
              )}

              {submitState.status === 'success' && (
                <div
                  ref={submitBannerRef}
                  tabIndex={-1}
                  className="bsad-status-banner bsad-result-focus"
                  role="status"
                  aria-live="polite"
                >
                  <p>
                    <strong>{submitState.message}</strong>
                  </p>
                  <div className="bsad-actions">
                    <button
                      type="button"
                      className="bsad-btn"
                      onClick={() => setActiveTab('track')}
                    >
                      View &amp; track reference
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmitReport} noValidate>
                <fieldset className="bsad-fieldset">
                  <legend>Missing or damaged amenities (select at least one)</legend>
                  {BUS_STOP_AMENITY_TYPES.map((amenity) => {
                    const checked = Boolean(defectMap[amenity.code]);
                    const condition = defectMap[amenity.code] || 'damaged';
                    return (
                      <div key={amenity.code} className="bsad-amenity-row">
                        <label className="bsad-checkbox-label">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => setDefectMap((prev) => toggleDefectMap(prev, amenity.code))}
                          />
                          <span>
                            <strong>{amenity.label}</strong>
                            <br />
                            <span className="bsad-hint">{amenity.description}</span>
                          </span>
                        </label>
                        {checked && (
                          <div>
                            <label htmlFor={`bsad-cond-${amenity.code}`} className="bsad-hint">
                              Condition for {amenity.label}
                            </label>
                            <select
                              id={`bsad-cond-${amenity.code}`}
                              value={condition}
                              onChange={(e) =>
                                setDefectMap((prev) => ({ ...prev, [amenity.code]: e.target.value }))
                              }
                            >
                              {DEFECT_CONDITIONS.map((cond) => (
                                <option key={cond} value={cond}>
                                  {cond === 'missing' ? 'Missing' : 'Damaged'}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </fieldset>

                <div className="bsad-field">
                  <label htmlFor="bsad-note">
                    Non-personal defect note (optional, max {MAX_NOTE_LENGTH} characters)
                  </label>
                  <textarea
                    id="bsad-note"
                    rows={3}
                    maxLength={MAX_NOTE_LENGTH}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    aria-describedby="bsad-note-hint"
                    placeholder="Describe physical defect only (e.g., broken bench slat at north end). Do not include names or phone numbers."
                  />
                  <span id="bsad-note-hint" className="bsad-hint">
                    {note.length}/{MAX_NOTE_LENGTH} characters. Personal details are blocked automatically.
                  </span>
                </div>

                <div className="bsad-field">
                  <label htmlFor="bsad-external-ref">
                    Official portal complaint reference (optional, if already lodged externally)
                  </label>
                  <input
                    id="bsad-external-ref"
                    type="text"
                    value={externalComplaintRef}
                    onChange={(e) => setExternalComplaintRef(e.target.value)}
                    placeholder="e.g., BMTC/2026/8841"
                  />
                </div>

                <fieldset className="bsad-fieldset">
                  <legend>Optional privacy-safe photo</legend>
                  <p className="bsad-hint">
                    Attaching a photo is optional. Uploaded JPEG, PNG, or WebP images have EXIF metadata stripped
                    automatically in your browser.
                  </p>
                  <div className="bsad-field">
                    <label htmlFor="bsad-photo-input">Attach stop infrastructure photo (optional)</label>
                    <input
                      id="bsad-photo-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoFileChange}
                    />
                  </div>
                  {photoBusy && (
                    <p className="bsad-hint" role="status">
                      Stripping EXIF metadata from photo...
                    </p>
                  )}
                  {photoError && (
                    <p className="bsad-error-text" role="alert">
                      {photoError}
                    </p>
                  )}
                  {photo && (
                    <div>
                      <p className="bsad-hint">
                        Status: EXIF metadata stripped ({photo.mimeType}, {Math.round((photo.byteSize || 0) / 1024)} KB)
                      </p>
                      {photo.previewDataUrl && (
                        <img
                          src={photo.previewDataUrl}
                          alt="EXIF-stripped bus stop infrastructure preview"
                          className="bsad-photo-preview"
                        />
                      )}
                      <div className="bsad-field">
                        <label htmlFor="bsad-photo-caption">Infrastructure-only photo caption (optional)</label>
                        <input
                          id="bsad-photo-caption"
                          type="text"
                          maxLength={120}
                          value={photo.caption || ''}
                          onChange={(e) =>
                            setPhoto((prev) => (prev ? { ...prev, caption: e.target.value } : prev))
                          }
                        />
                      </div>
                      <label className="bsad-checkbox-label">
                        <input
                          type="checkbox"
                          checked={Boolean(photo.facesAndPlatesRedacted)}
                          onChange={(e) =>
                            setPhoto((prev) =>
                              prev ? { ...prev, facesAndPlatesRedacted: e.target.checked } : prev
                            )
                          }
                        />
                        <span>
                          I confirm no faces, vehicle license plates, or personal documents are visible in this photo.
                        </span>
                      </label>
                      <div className="bsad-actions">
                        <button type="button" className="bsad-btn" onClick={() => setPhoto(null)}>
                          Remove attached photo
                        </button>
                      </div>
                    </div>
                  )}
                </fieldset>

                <div className="bsad-actions">
                  <button
                    type="submit"
                    className="bsad-btn bsad-btn-primary"
                    disabled={submitState.status === 'submitting' || photoBusy}
                  >
                    {submitState.status === 'submitting' ? 'Submitting...' : 'Submit Amenity Defect Report'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {activeTab === 'track' && (
          <section className="bsad-panel" aria-labelledby="bsad-track-heading">
            <div className="bsad-card-header">
              <div>
                <h2 id="bsad-track-heading">Complaint-Reference Tracking, Correction &amp; Deletion</h2>
                <p>
                  Look up stored defect reports by complaint reference, update/correct details, or permanently delete
                  stored report data.
                </p>
              </div>
              {reportsState.reports.length > 0 && (
                <div>
                  {!confirmClearAll ? (
                    <button
                      type="button"
                      className="bsad-btn bsad-btn-danger"
                      onClick={() => setConfirmClearAll(true)}
                    >
                      Delete all stored reports
                    </button>
                  ) : (
                    <div className="bsad-actions" role="group" aria-label="Confirm delete all stored reports">
                      <button
                        type="button"
                        className="bsad-btn bsad-btn-danger"
                        onClick={handleClearAllReports}
                      >
                        Confirm delete all ({reportsState.reports.length})
                      </button>
                      <button
                        type="button"
                        className="bsad-btn"
                        onClick={() => setConfirmClearAll(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {trackFeedback && (
              <div
                ref={trackFeedbackRef}
                tabIndex={-1}
                className="bsad-status-banner bsad-result-focus"
                role="status"
                aria-live="polite"
              >
                {trackFeedback}
              </div>
            )}

            <div className="bsad-grid bsad-grid-2">
              <div className="bsad-field">
                <label htmlFor="bsad-track-search">Search by complaint reference, stop, or amenity</label>
                <input
                  id="bsad-track-search"
                  type="search"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="e.g., BSR-20261218-0001 or BMTC"
                />
              </div>
              <div className="bsad-field">
                <label htmlFor="bsad-track-status">Filter by tracking status</label>
                <select
                  id="bsad-track-status"
                  value={trackStatusFilter}
                  onChange={(e) => setTrackStatusFilter(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  {COMPLAINT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st] || st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {reportsLoading && (
              <div className="bsad-status-banner" role="status" aria-live="polite">
                Loading tracked complaint references...
              </div>
            )}

            {!reportsLoading && reportsState.status === 'error' && (
              <div className="bsad-error-banner" role="alert">
                <p>{reportsState.error}</p>
                <div className="bsad-actions">
                  <button
                    type="button"
                    className="bsad-btn"
                    onClick={() => setReportsNonce((n) => n + 1)}
                  >
                    Retry loading reports
                  </button>
                  <button
                    type="button"
                    className="bsad-btn"
                    onClick={() => setStorageMode('local')}
                  >
                    Switch to local browser storage
                  </button>
                </div>
              </div>
            )}

            {!reportsLoading && reportsState.status === 'ready' && reportsState.reports.length === 0 && (
              <div className="bsad-empty-box" role="status">
                <p>No complaint references match your current filter.</p>
                <div className="bsad-actions">
                  {(trackQuery || trackStatusFilter !== 'all') && (
                    <button
                      type="button"
                      className="bsad-btn"
                      onClick={() => {
                        setTrackQuery('');
                        setTrackStatusFilter('all');
                      }}
                    >
                      Reset filters
                    </button>
                  )}
                  <button type="button" className="bsad-btn" onClick={() => setActiveTab('report')}>
                    Create a new defect report
                  </button>
                </div>
              </div>
            )}

            {!reportsLoading && reportsState.status === 'ready' && reportsState.reports.length > 0 && (
              <div className="bsad-report-list">
                {reportsState.reports.map((report) => {
                  const isEditing = editingRef === report.complaintRef && editDraft;
                  return (
                    <article key={report.complaintRef} className="bsad-card">
                      <div className="bsad-card-header">
                        <div>
                          <h3>
                            Reference: {report.complaintRef}{' '}
                            {report.externalComplaintRef ? `(Portal Ref: ${report.externalComplaintRef})` : ''}
                          </h3>
                          <p>
                            {report.stop?.stopName}
                            {report.stop?.stopId ? ` (${report.stop.stopId})` : ' (Unlisted / Unverified Stop)'}
                          </p>
                        </div>
                        <span className="bsad-badge">{STATUS_LABELS[report.status] || report.status}</span>
                      </div>

                      <ul className="bsad-meta-list">
                        <li>
                          <strong>Jurisdiction:</strong> {report.stop?.jurisdiction || 'Unknown / Unverified'}
                        </li>
                        <li>
                          <strong>Verification status:</strong> {report.stop?.verificationLabel || 'Unverified'} |{' '}
                          <strong>Verification date:</strong> {formatShortDate(report.stop?.verificationDate)}
                        </li>
                        <li>
                          <strong>Official source:</strong>{' '}
                          {report.stop?.officialSourceUrl ? (
                            <a href={report.stop.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                              {report.stop.officialSourceUrl}
                            </a>
                          ) : (
                            <span>Unverified / Not available</span>
                          )}
                        </li>
                        <li>
                          <strong>Responsible authority:</strong>{' '}
                          {report.authority?.authorityName || 'Unknown / Unverified (not guessed)'}
                        </li>
                        <li>
                          <strong>Reported defects:</strong>{' '}
                          {(report.defects || []).map((d) => `${d.label} (${d.condition})`).join(', ')}
                        </li>
                        {report.note && (
                          <li>
                            <strong>Note:</strong> {report.note}
                          </li>
                        )}
                        <li>
                          <strong>Submitted:</strong> {formatShortDate(report.createdAt)} | <strong>Updated:</strong>{' '}
                          {formatShortDate(report.updatedAt)}
                        </li>
                      </ul>

                      {report.photo && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <span className="bsad-badge">
                            Privacy-safe photo attached (EXIF stripped, faces/plates confirmed redacted)
                          </span>
                          {report.photo.previewDataUrl && (
                            <div>
                              <img
                                src={report.photo.previewDataUrl}
                                alt={report.photo.caption || 'Attached bus-stop defect photo'}
                                className="bsad-photo-preview"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {!isEditing ? (
                        <div className="bsad-actions">
                          <button
                            type="button"
                            className="bsad-btn"
                            onClick={() => startEditingReport(report)}
                          >
                            Correct / Update {report.complaintRef}
                          </button>
                          <button
                            type="button"
                            className="bsad-btn bsad-btn-danger"
                            onClick={() => handleDeleteReport(report.complaintRef)}
                          >
                            Delete {report.complaintRef}
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={(e) => handleSaveCorrection(e, report)}
                          style={{ marginTop: '0.85rem', borderTop: '1px solid var(--border-main)', paddingTop: '0.85rem' }}
                        >
                          <h4>Correct / Update Report {report.complaintRef}</h4>
                          {editErrors.length > 0 && (
                            <div className="bsad-error-banner" role="alert">
                              {editErrors.map((errMsg) => (
                                <p key={errMsg}>{errMsg}</p>
                              ))}
                            </div>
                          )}

                          <div className="bsad-grid bsad-grid-2">
                            <div className="bsad-field">
                              <label htmlFor={`edit-status-${report.complaintRef}`}>Tracking status</label>
                              <select
                                id={`edit-status-${report.complaintRef}`}
                                value={editDraft.status}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({ ...prev, status: e.target.value }))
                                }
                              >
                                {COMPLAINT_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {STATUS_LABELS[st] || st}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="bsad-field">
                              <label htmlFor={`edit-extref-${report.complaintRef}`}>
                                External official complaint reference
                              </label>
                              <input
                                id={`edit-extref-${report.complaintRef}`}
                                type="text"
                                value={editDraft.externalComplaintRef}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({ ...prev, externalComplaintRef: e.target.value }))
                                }
                              />
                            </div>
                          </div>

                          {editDraft.stopMode === 'unlisted' && (
                            <div className="bsad-grid bsad-grid-2">
                              <div className="bsad-field">
                                <label htmlFor={`edit-stopname-${report.complaintRef}`}>Unlisted stop name</label>
                                <input
                                  id={`edit-stopname-${report.complaintRef}`}
                                  type="text"
                                  value={editDraft.stopName}
                                  onChange={(e) =>
                                    setEditDraft((prev) => ({ ...prev, stopName: e.target.value }))
                                  }
                                />
                              </div>
                              <div className="bsad-field">
                                <label htmlFor={`edit-jur-${report.complaintRef}`}>Jurisdiction</label>
                                <input
                                  id={`edit-jur-${report.complaintRef}`}
                                  type="text"
                                  value={editDraft.jurisdiction}
                                  onChange={(e) =>
                                    setEditDraft((prev) => ({ ...prev, jurisdiction: e.target.value }))
                                  }
                                />
                              </div>
                            </div>
                          )}

                          <fieldset className="bsad-fieldset">
                            <legend>Update reported amenities</legend>
                            {BUS_STOP_AMENITY_TYPES.map((amenity) => {
                              const checked = Boolean(editDraft.defectMap[amenity.code]);
                              return (
                                <div key={amenity.code} className="bsad-amenity-row">
                                  <label className="bsad-checkbox-label">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        setEditDraft((prev) => ({
                                          ...prev,
                                          defectMap: toggleDefectMap(prev.defectMap, amenity.code),
                                        }))
                                      }
                                    />
                                    <span>{amenity.label}</span>
                                  </label>
                                  {checked && (
                                    <select
                                      aria-label={`Condition for ${amenity.label}`}
                                      value={editDraft.defectMap[amenity.code]}
                                      onChange={(e) =>
                                        setEditDraft((prev) => ({
                                          ...prev,
                                          defectMap: { ...prev.defectMap, [amenity.code]: e.target.value },
                                        }))
                                      }
                                    >
                                      {DEFECT_CONDITIONS.map((cond) => (
                                        <option key={cond} value={cond}>
                                          {cond === 'missing' ? 'Missing' : 'Damaged'}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </div>
                              );
                            })}
                          </fieldset>

                          <div className="bsad-field">
                            <label htmlFor={`edit-note-${report.complaintRef}`}>Correction note</label>
                            <textarea
                              id={`edit-note-${report.complaintRef}`}
                              rows={2}
                              maxLength={MAX_NOTE_LENGTH}
                              value={editDraft.note}
                              onChange={(e) =>
                                setEditDraft((prev) => ({ ...prev, note: e.target.value }))
                              }
                            />
                          </div>

                          {editDraft.hasPhoto && (
                            <label className="bsad-checkbox-label">
                              <input
                                type="checkbox"
                                checked={editDraft.removePhoto}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({ ...prev, removePhoto: e.target.checked }))
                                }
                              />
                              <span>Delete attached photo from this report</span>
                            </label>
                          )}

                          <div className="bsad-actions">
                            <button type="submit" className="bsad-btn bsad-btn-primary">
                              Save correction
                            </button>
                            <button
                              type="button"
                              className="bsad-btn"
                              onClick={() => {
                                setEditingRef('');
                                setEditDraft(null);
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
