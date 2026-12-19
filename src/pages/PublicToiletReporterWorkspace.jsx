/**
 * Public Toilet Cleanliness and Essential-Amenities Reporter Workspace (#3586)
 *
 * Quick, anonymous civic reporting flow for dirty, locked, waterless, unlit,
 * unsafe, or inaccessible public toilets:
 *  - Works without account creation or login
 *  - Select a mapped public toilet OR enter a location manually
 *  - Capture 6 issue types: cleanliness, water, lighting, lock, accessibility, safety
 *  - Optional photo evidence with automatic metadata (EXIF/GPS/XMP) removal
 *  - Route to verified local authority contacts with freshness warnings
 *  - Issue a reference number and provide a simple follow-up log
 */

import { useMemo, useState } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ClipboardList,
  Droplets,
  ExternalLink,
  Lightbulb,
  Lock,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Accessibility,
  Trash2,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { useNetwork } from '../context/NetworkContext';
import { useToast } from '../context/ToastContext';
import { loadFacilities } from '../services/publicToiletStorage';
import { safeHttpUrl, safeMailtoHref, safeTelHref } from '../utils/safeContent';
import { stripImageMetadata, METADATA_REMOVAL_STATUS } from '../utils/imageMetadataStripper';
import {
  FOLLOW_UP_OUTCOMES,
  LOCATION_MODES,
  REPORT_STATUS_LABELS,
  REPORTER_ISSUE_TYPES,
  REPORTER_SEVERITY_LEVELS,
  addFollowUpLogEntry,
  canTransitionReportStatus,
  getReportByReference,
  loadSubmittedReports,
  resolveVerifiedAuthorityContact,
  submitToiletIncidentReport,
  validateReporterSubmission,
} from '../services/publicToiletReporterService';

const ISSUE_ICONS = {
  cleanliness: Sparkles,
  water: Droplets,
  lighting: Lightbulb,
  lock: Lock,
  accessibility: Accessibility,
  safety: ShieldAlert,
};

const EMPTY_MANUAL_LOCATION = {
  placeOrLandmark: '',
  streetOrArea: '',
  ward: '',
  cityOrDistrict: '',
  state: '',
};

async function postMappedToiletReportToApi(payload) {
  const key = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `ptr-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const response = await fetch('/api/public-toilets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok || !data?.receiptSeal) {
    throw new Error('Server receipt unavailable');
  }
  return data;
}

function SafeRouterLink({ to, className, children }) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return (
      <Link to={to} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={to} className={className}>
      {children}
    </a>
  );
}

export default function PublicToiletReporterWorkspace({
  facilitiesOverride = null,
  apiSubmitOverride = null,
  photoStripperOverride = null,
}) {
  const { isOnline } = useNetwork?.() || { isOnline: true };
  const { toast } = useToast?.() || {};

  const facilities = useMemo(() => {
    if (Array.isArray(facilitiesOverride)) return facilitiesOverride;
    try {
      return loadFacilities();
    } catch {
      return [];
    }
  }, [facilitiesOverride]);

  const [locationMode, setLocationMode] = useState(
    facilities.length > 0 ? LOCATION_MODES.MAPPED : LOCATION_MODES.MANUAL,
  );
  const [facilityFilter, setFacilityFilter] = useState('');
  const [facilityId, setFacilityId] = useState(facilities[0]?.id || '');
  const [manualLocation, setManualLocation] = useState(EMPTY_MANUAL_LOCATION);
  const [issueType, setIssueType] = useState('cleanliness');
  const [severity, setSeverity] = useState('medium');
  const [description, setDescription] = useState('');

  const [photoEvidence, setPhotoEvidence] = useState(null);
  const [photoStatusMsg, setPhotoStatusMsg] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  const [reports, setReports] = useState(() => loadSubmittedReports());
  const [lookupQuery, setLookupQuery] = useState('');
  const [activeRefNumber, setActiveRefNumber] = useState(() => loadSubmittedReports()[0]?.referenceNumber || '');
  const [followUpOutcomeId, setFollowUpOutcomeId] = useState('still_unresolved');
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpError, setFollowUpError] = useState('');
  const [followUpSuccess, setFollowUpSuccess] = useState('');

  const filteredFacilities = useMemo(() => {
    const q = facilityFilter.trim().toLowerCase();
    if (!q) return facilities;
    return facilities.filter((f) => {
      const hay = [
        f.name,
        f.jurisdiction?.ward,
        f.jurisdiction?.district,
        f.location?.address,
        f.location?.landmark,
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [facilities, facilityFilter]);

  const selectedFacility = useMemo(
    () => facilities.find((f) => f.id === facilityId) || null,
    [facilities, facilityId],
  );

  const routingPreview = useMemo(() => (
    resolveVerifiedAuthorityContact({
      facility: locationMode === LOCATION_MODES.MAPPED ? selectedFacility : null,
      manualLocation: locationMode === LOCATION_MODES.MANUAL ? manualLocation : null,
    })
  ), [locationMode, selectedFacility, manualLocation]);

  const activeReport = useMemo(() => {
    if (!activeRefNumber) return null;
    return reports.find((r) => r.referenceNumber === activeRefNumber) || getReportByReference(activeRefNumber);
  }, [reports, activeRefNumber]);

  const availableOutcomes = useMemo(() => {
    if (!activeReport) return [];
    return FOLLOW_UP_OUTCOMES.filter((o) => canTransitionReportStatus(activeReport.status, o.targetStatus));
  }, [activeReport]);

  const handleIssueTypeChange = (nextType) => {
    setIssueType(nextType);
    const meta = REPORTER_ISSUE_TYPES.find((item) => item.id === nextType);
    if (meta?.defaultSeverity) {
      setSeverity(meta.defaultSeverity);
    }
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    setPhotoError('');
    setPhotoStatusMsg('');

    if (!file) {
      setPhotoEvidence(null);
      return;
    }

    setProcessingPhoto(true);
    try {
      const stripper = photoStripperOverride || stripImageMetadata;
      const result = await stripper(file);
      if (!result.ok) {
        setPhotoEvidence(null);
        setPhotoError(result.reason || 'Metadata could not be stripped from this image.');
        return;
      }

      if (result.status === METADATA_REMOVAL_STATUS.NONE) {
        setPhotoEvidence(null);
        return;
      }

      setPhotoEvidence({
        sanitizedFilename: result.sanitizedFilename,
        mimeType: result.mimeType,
        byteLength: result.byteLength,
        metadataStatus: result.status,
        removedSegments: result.removedSegments || [],
      });
      setPhotoStatusMsg(result.notice || 'Photo metadata automatically removed.');
    } catch {
      setPhotoEvidence(null);
      setPhotoError('Unable to process photo safely. You can still submit your report without a photo.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoEvidence(null);
    setPhotoStatusMsg('');
    setPhotoError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFieldErrors({});

    if (photoError) {
      setFormError('Remove or replace the rejected photo before submitting.');
      return;
    }

    const payload = {
      locationMode,
      facilityId: locationMode === LOCATION_MODES.MAPPED ? facilityId : undefined,
      manualLocation: locationMode === LOCATION_MODES.MANUAL ? manualLocation : undefined,
      issueType,
      severity,
      description,
      photoEvidence: photoEvidence || undefined,
    };

    const precheck = validateReporterSubmission(payload, { facilities });
    if (!precheck.valid) {
      setFieldErrors(precheck.fieldErrors);
      setFormError(precheck.errors[0] || 'Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const apiSubmit = apiSubmitOverride || postMappedToiletReportToApi;
      const result = await submitToiletIncidentReport(payload, {
        facilities,
        isOnline,
        apiSubmit,
      });

      if (!result.ok) {
        setFieldErrors(result.fieldErrors || {});
        setFormError(result.errors?.[0] || 'Could not submit report.');
        return;
      }

      const updatedReports = loadSubmittedReports();
      setReports(updatedReports);
      setSubmittedResult(result);
      setActiveRefNumber(result.referenceNumber);
      const nextValidOutcomes = FOLLOW_UP_OUTCOMES.filter((o) => (
        canTransitionReportStatus(result.report.status, o.targetStatus)
      ));
      if (nextValidOutcomes.length > 0) {
        setFollowUpOutcomeId(nextValidOutcomes[0].id);
      }
      toast?.success?.(`Report recorded with reference ${result.referenceNumber}.`);
    } catch {
      setFormError('Unexpected error while saving your report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForNewReport = () => {
    setSubmittedResult(null);
    setDescription('');
    setManualLocation(EMPTY_MANUAL_LOCATION);
    setPhotoEvidence(null);
    setPhotoStatusMsg('');
    setPhotoError('');
    setFieldErrors({});
    setFormError('');
  };

  const handleLookupSubmit = (event) => {
    event.preventDefault();
    setFollowUpError('');
    setFollowUpSuccess('');
    const trimmed = lookupQuery.trim();
    if (!trimmed) {
      setFollowUpError('Enter a reference number (for example, PTR-20261218-XXXXXX).');
      return;
    }
    const found = getReportByReference(trimmed);
    if (!found) {
      setFollowUpError(`No saved report found for reference "${trimmed}" on this device.`);
      return;
    }
    setActiveRefNumber(found.referenceNumber);
    const valid = FOLLOW_UP_OUTCOMES.filter((o) => canTransitionReportStatus(found.status, o.targetStatus));
    if (valid.length > 0) setFollowUpOutcomeId(valid[0].id);
  };

  const handleFollowUpSubmit = (event) => {
    event.preventDefault();
    setFollowUpError('');
    setFollowUpSuccess('');
    if (!activeReport) {
      setFollowUpError('Select or look up a report first.');
      return;
    }

    const res = addFollowUpLogEntry(activeReport.referenceNumber, {
      outcomeId: followUpOutcomeId,
      note: followUpNote,
    });
    if (!res.ok) {
      setFollowUpError(res.error);
      return;
    }

    const refreshed = loadSubmittedReports();
    setReports(refreshed);
    setFollowUpNote('');
    setFollowUpSuccess(`Follow-up log updated for ${res.report.referenceNumber}.`);
    const validNext = FOLLOW_UP_OUTCOMES.filter((o) => canTransitionReportStatus(res.report.status, o.targetStatus));
    if (validNext.length > 0) setFollowUpOutcomeId(validNext[0].id);
  };

  return (
    <main
      className="section toilet-reporter-page"
      aria-label="Public Toilet Cleanliness and Essential-Amenities Reporter"
    >
      <div className="container toilet-reporter-container">
        <div className="toilet-reporter-topbar">
          <SafeRouterLink to="/public-toilets" className="btn btn-outline toilet-reporter-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Public Toilet Directory</span>
          </SafeRouterLink>
        </div>

        <StandardPageHeader
          eyebrow="Quick Civic Sanitation Reporter"
          eyebrowIcon={<MapPin size={16} style={{ color: 'var(--accent-main)' }} />}
          title="Public Toilet Cleanliness & Essential-Amenities Reporter"
          subtitle="Report dirty, waterless, dark, locked, inaccessible, or unsafe public toilets in under a minute. No account needed."
          badgeText="No Account Required • Zero-PII"
          badgeType="accent"
        />

        {!isOnline && (
          <div role="status" className="toilet-reporter-banner toilet-reporter-banner-warn">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              <strong>Offline mode:</strong> Reports are saved locally with a reference number and local authority contact so you can follow up once connected.
            </span>
          </div>
        )}

        <section
          aria-label="Privacy and anonymous reporting guarantees"
          className="toilet-reporter-banner toilet-reporter-banner-privacy"
        >
          <ShieldCheck size={18} aria-hidden="true" style={{ color: 'var(--accent-main)', flexShrink: 0 }} />
          <div>
            <strong>Anonymous by design:</strong> Reporting works without account creation. We block phone numbers, emails, Aadhaar, and PAN in descriptions, never store your location history, and automatically strip EXIF/GPS metadata from optional photos.
          </div>
        </section>

        <div className="toilet-reporter-grid">
          <section className="glass-panel toilet-reporter-card" aria-labelledby="ptr-form-heading">
            <h2 id="ptr-form-heading" className="toilet-reporter-section-title">
              1. Report a Public Toilet Issue
            </h2>

            {submittedResult ? (
              <div
                role="status"
                aria-live="polite"
                className="toilet-reporter-receipt"
                data-testid="ptr-receipt-card"
              >
                <div className="toilet-reporter-receipt-head">
                  <CheckCircle2 size={28} aria-hidden="true" style={{ color: 'var(--success, #10b981)' }} />
                  <div>
                    <h3 style={{ margin: 0 }}>Report Submitted Anonymously</h3>
                    <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      Status: {REPORT_STATUS_LABELS[submittedResult.report.status] || submittedResult.report.status}
                    </p>
                  </div>
                </div>

                <div className="toilet-reporter-ref-box">
                  <span className="toilet-reporter-ref-label">Reference Number</span>
                  <code className="toilet-reporter-ref-code" data-testid="ptr-reference-number">
                    {submittedResult.referenceNumber}
                  </code>
                  {submittedResult.serverReceiptSeal && (
                    <span className="toilet-reporter-help">
                      Server receipt seal: <code>{submittedResult.serverReceiptSeal}</code>
                    </span>
                  )}
                </div>

                {submittedResult.failureNotice && (
                  <div role="status" className="toilet-reporter-inline-warn">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <span>{submittedResult.failureNotice}</span>
                  </div>
                )}

                <div className="toilet-reporter-routing-summary">
                  <strong>Routed Authority:</strong> {submittedResult.routing.contact.authorityName}
                  <div className="toilet-reporter-help">
                    {submittedResult.routing.verificationLabel} • {submittedResult.routing.contact.department}
                  </div>
                </div>

                <div className="toilet-reporter-actions">
                  <button
                    type="button"
                    onClick={handleResetForNewReport}
                    className="btn btn-primary toilet-reporter-btn"
                  >
                    Report Another Issue
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate aria-label="Public toilet cleanliness and amenities report form">
                {formError && (
                  <div role="alert" className="toilet-reporter-alert" data-testid="ptr-form-error">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Location mode fieldset */}
                <fieldset className="toilet-reporter-fieldset">
                  <legend className="toilet-reporter-legend">Location of the public toilet</legend>
                  <div className="toilet-reporter-mode-row">
                    <label className={`toilet-reporter-radio-pill ${locationMode === LOCATION_MODES.MAPPED ? 'is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="locationMode"
                        value={LOCATION_MODES.MAPPED}
                        checked={locationMode === LOCATION_MODES.MAPPED}
                        onChange={() => setLocationMode(LOCATION_MODES.MAPPED)}
                      />
                      <span>Select mapped facility</span>
                    </label>
                    <label className={`toilet-reporter-radio-pill ${locationMode === LOCATION_MODES.MANUAL ? 'is-selected' : ''}`}>
                      <input
                        type="radio"
                        name="locationMode"
                        value={LOCATION_MODES.MANUAL}
                        checked={locationMode === LOCATION_MODES.MANUAL}
                        onChange={() => setLocationMode(LOCATION_MODES.MANUAL)}
                      />
                      <span>Enter location manually</span>
                    </label>
                  </div>

                  {locationMode === LOCATION_MODES.MAPPED ? (
                    <div className="toilet-reporter-stack">
                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-facility-filter">Filter mapped toilets (optional)</label>
                        <input
                          id="ptr-facility-filter"
                          type="search"
                          value={facilityFilter}
                          onChange={(e) => setFacilityFilter(e.target.value)}
                          placeholder="Search by area, ward, city, or landmark"
                          className="toilet-reporter-input"
                        />
                      </div>

                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-facility-select">Mapped public toilet (required)</label>
                        <select
                          id="ptr-facility-select"
                          value={facilityId}
                          onChange={(e) => setFacilityId(e.target.value)}
                          aria-invalid={fieldErrors.facilityId ? 'true' : undefined}
                          aria-describedby={fieldErrors.facilityId ? 'ptr-err-facility' : undefined}
                          className="toilet-reporter-input"
                        >
                          <option value="">-- Choose a mapped facility --</option>
                          {filteredFacilities.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name} — {f.jurisdiction?.ward}, {f.jurisdiction?.district}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.facilityId && (
                          <p id="ptr-err-facility" role="alert" className="toilet-reporter-field-error">
                            {fieldErrors.facilityId}
                          </p>
                        )}
                      </div>

                      {selectedFacility && (
                        <div className="toilet-reporter-facility-note">
                          <strong>{selectedFacility.name}</strong>
                          <div>{selectedFacility.location?.address}</div>
                          <div className="toilet-reporter-help">
                            Managing authority: {selectedFacility.managingAuthority}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="toilet-reporter-manual-grid">
                      <div className="toilet-reporter-field toilet-reporter-span-2">
                        <label htmlFor="ptr-manual-place">Toilet name or nearby landmark (required)</label>
                        <input
                          id="ptr-manual-place"
                          type="text"
                          value={manualLocation.placeOrLandmark}
                          onChange={(e) => setManualLocation((prev) => ({ ...prev, placeOrLandmark: e.target.value }))}
                          placeholder="e.g. Bus Stand Gate 2 Public Toilet"
                          aria-invalid={fieldErrors.placeOrLandmark ? 'true' : undefined}
                          aria-describedby={fieldErrors.placeOrLandmark ? 'ptr-err-place' : undefined}
                          className="toilet-reporter-input"
                        />
                        {fieldErrors.placeOrLandmark && (
                          <p id="ptr-err-place" role="alert" className="toilet-reporter-field-error">
                            {fieldErrors.placeOrLandmark}
                          </p>
                        )}
                      </div>

                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-manual-city">City or district (required)</label>
                        <input
                          id="ptr-manual-city"
                          type="text"
                          value={manualLocation.cityOrDistrict}
                          onChange={(e) => setManualLocation((prev) => ({ ...prev, cityOrDistrict: e.target.value }))}
                          placeholder="e.g. Bengaluru, Mumbai, New Delhi"
                          aria-invalid={fieldErrors.cityOrDistrict ? 'true' : undefined}
                          aria-describedby={fieldErrors.cityOrDistrict ? 'ptr-err-city' : undefined}
                          className="toilet-reporter-input"
                        />
                        {fieldErrors.cityOrDistrict && (
                          <p id="ptr-err-city" role="alert" className="toilet-reporter-field-error">
                            {fieldErrors.cityOrDistrict}
                          </p>
                        )}
                      </div>

                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-manual-ward">Ward or zone (optional)</label>
                        <input
                          id="ptr-manual-ward"
                          type="text"
                          value={manualLocation.ward}
                          onChange={(e) => setManualLocation((prev) => ({ ...prev, ward: e.target.value }))}
                          placeholder="e.g. Ward 150"
                          className="toilet-reporter-input"
                        />
                      </div>

                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-manual-area">Street or locality (optional)</label>
                        <input
                          id="ptr-manual-area"
                          type="text"
                          value={manualLocation.streetOrArea}
                          onChange={(e) => setManualLocation((prev) => ({ ...prev, streetOrArea: e.target.value }))}
                          placeholder="e.g. Station Road near East Exit"
                          className="toilet-reporter-input"
                        />
                      </div>

                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-manual-state">State or UT (optional)</label>
                        <input
                          id="ptr-manual-state"
                          type="text"
                          value={manualLocation.state}
                          onChange={(e) => setManualLocation((prev) => ({ ...prev, state: e.target.value }))}
                          placeholder="e.g. Karnataka"
                          className="toilet-reporter-input"
                        />
                      </div>

                      {fieldErrors.manualLocation && (
                        <p role="alert" className="toilet-reporter-field-error toilet-reporter-span-2">
                          {fieldErrors.manualLocation}
                        </p>
                      )}
                    </div>
                  )}
                </fieldset>

                {/* Issue type fieldset */}
                <fieldset className="toilet-reporter-fieldset">
                  <legend className="toilet-reporter-legend">What is the issue? (required)</legend>
                  <div className="toilet-reporter-issue-grid">
                    {REPORTER_ISSUE_TYPES.map((item) => {
                      const Icon = ISSUE_ICONS[item.id] || AlertTriangle;
                      const selected = issueType === item.id;
                      return (
                        <label
                          key={item.id}
                          className={`toilet-reporter-issue-card ${selected ? 'is-selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="issueType"
                            value={item.id}
                            checked={selected}
                            onChange={() => handleIssueTypeChange(item.id)}
                          />
                          <div className="toilet-reporter-issue-content">
                            <span className="toilet-reporter-issue-title">
                              <Icon size={16} aria-hidden="true" />
                              <span>{item.label}</span>
                            </span>
                            <span className="toilet-reporter-issue-desc">{item.description}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {fieldErrors.issueType && (
                    <p role="alert" className="toilet-reporter-field-error">{fieldErrors.issueType}</p>
                  )}
                </fieldset>

                <div className="toilet-reporter-field">
                  <label htmlFor="ptr-severity-select">Urgency / severity</label>
                  <select
                    id="ptr-severity-select"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="toilet-reporter-input"
                  >
                    {REPORTER_SEVERITY_LEVELS.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>{lvl.label}</option>
                    ))}
                  </select>
                </div>

                <div className="toilet-reporter-field">
                  <label htmlFor="ptr-description-input">Describe what you observed (required, no personal info)</label>
                  <textarea
                    id="ptr-description-input"
                    rows={3}
                    maxLength={600}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Women's stall latch is broken and corridor light is off."
                    aria-invalid={fieldErrors.description ? 'true' : undefined}
                    aria-describedby={
                      fieldErrors.description
                        ? 'ptr-description-help ptr-err-description'
                        : 'ptr-description-help'
                    }
                    className="toilet-reporter-input toilet-reporter-textarea"
                  />
                  <span id="ptr-description-help" className="toilet-reporter-help">
                    {description.trim().length}/600 characters • Do not enter your name, phone number, email, Aadhaar, or PAN.
                  </span>
                  {fieldErrors.description && (
                    <p id="ptr-err-description" role="alert" className="toilet-reporter-field-error">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>

                {/* Optional photo evidence with automatic metadata removal */}
                <fieldset className="toilet-reporter-fieldset">
                  <legend className="toilet-reporter-legend">Optional photo evidence (metadata auto-stripped)</legend>
                  <div className="toilet-reporter-field">
                    <label htmlFor="ptr-photo-input" className="toilet-reporter-photo-label">
                      <Camera size={16} aria-hidden="true" />
                      <span>Attach JPEG, PNG, or WebP photo (max 5 MB, optional)</span>
                    </label>
                    <input
                      id="ptr-photo-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      aria-describedby="ptr-photo-help"
                      className="toilet-reporter-file-input"
                    />
                    <span id="ptr-photo-help" className="toilet-reporter-help">
                      EXIF, GPS coordinates, camera tags, and comments are automatically removed on your device before attachment.
                    </span>
                  </div>

                  {processingPhoto && (
                    <p role="status" className="toilet-reporter-help">Removing image metadata...</p>
                  )}

                  {photoError && (
                    <div role="alert" className="toilet-reporter-alert" data-testid="ptr-photo-error">
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>{photoError}</span>
                    </div>
                  )}

                  {photoEvidence && (
                    <div role="status" aria-live="polite" className="toilet-reporter-photo-status" data-testid="ptr-photo-status">
                      <div>
                        <strong>{photoEvidence.sanitizedFilename}</strong> ({Math.max(1, Math.round(photoEvidence.byteLength / 1024))} KB)
                        <div className="toilet-reporter-help">{photoStatusMsg}</div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        aria-label="Remove attached photo"
                        className="btn btn-outline toilet-reporter-remove-btn"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </fieldset>

                <div className="toilet-reporter-actions">
                  <button
                    type="submit"
                    disabled={submitting || processingPhoto}
                    className="btn btn-primary toilet-reporter-btn"
                  >
                    {submitting ? 'Submitting Report...' : 'Submit Anonymous Report'}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Right column: Verified authority routing + simple follow-up log */}
          <div className="toilet-reporter-sidebar">
            <section className="glass-panel toilet-reporter-card" aria-labelledby="ptr-routing-heading">
              <h2 id="ptr-routing-heading" className="toilet-reporter-section-title">
                2. Verified Local Authority Routing
              </h2>
              <p className="toilet-reporter-help" style={{ marginTop: 0 }}>
                Automatically matched from the selected facility or manual city/ward.
              </p>

              <div className="toilet-reporter-routing-box" data-testid="ptr-routing-preview">
                <div className="toilet-reporter-badges">
                  <span className={`toilet-reporter-badge ${routingPreview.verificationStatus === 'verified' ? 'is-ok' : 'is-warn'}`}>
                    {routingPreview.verificationStatus === 'verified' ? 'Verified Contact' : 'Needs Re-Verification'}
                  </span>
                  {!routingPreview.matched && (
                    <span className="toilet-reporter-badge is-neutral">National Fallback</span>
                  )}
                  {routingPreview.contact.synthetic && (
                    <span className="toilet-reporter-badge is-neutral">Sample Desk Info</span>
                  )}
                </div>

                <h3 className="toilet-reporter-authority-name">
                  {routingPreview.contact.authorityName}
                </h3>
                <p className="toilet-reporter-help" style={{ margin: '0.2rem 0 0.75rem' }}>
                  {routingPreview.contact.department} • {routingPreview.contact.district}, {routingPreview.contact.state}
                </p>

                {routingPreview.stalenessWarning && (
                  <div role="status" className="toilet-reporter-inline-warn">
                    <AlertTriangle size={15} aria-hidden="true" />
                    <span>{routingPreview.stalenessWarning}</span>
                  </div>
                )}

                <ul className="toilet-reporter-contact-list">
                  {routingPreview.contact.helpline && (
                    <li>
                      <Phone size={14} aria-hidden="true" />
                      <span>Helpline: </span>
                      {safeTelHref(routingPreview.contact.helpline) ? (
                        <a href={safeTelHref(routingPreview.contact.helpline)}>{routingPreview.contact.helpline}</a>
                      ) : (
                        <span>{routingPreview.contact.helpline}</span>
                      )}
                    </li>
                  )}
                  {routingPreview.contact.email && (
                    <li>
                      <span>Desk Email: </span>
                      {safeMailtoHref(routingPreview.contact.email) ? (
                        <a href={safeMailtoHref(routingPreview.contact.email)}>{routingPreview.contact.email}</a>
                      ) : (
                        <span>{routingPreview.contact.email}</span>
                      )}
                    </li>
                  )}
                  {routingPreview.contact.portalUrl && (
                    <li>
                      <ExternalLink size={14} aria-hidden="true" />
                      <span>Official Portal: </span>
                      <a href={safeHttpUrl(routingPreview.contact.portalUrl)} target="_blank" rel="noopener noreferrer">
                        {routingPreview.contact.sourceName}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </li>
                  )}
                  <li>
                    <span>Hours: {routingPreview.contact.hours}</span>
                  </li>
                  <li>
                    <span>{routingPreview.verificationLabel}</span>
                  </li>
                </ul>
              </div>
            </section>

            <section className="glass-panel toilet-reporter-card" aria-labelledby="ptr-followup-heading">
              <h2 id="ptr-followup-heading" className="toilet-reporter-section-title">
                <ClipboardList size={18} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
                3. Reference Lookup & Follow-Up Log
              </h2>

              <form onSubmit={handleLookupSubmit} className="toilet-reporter-lookup-form">
                <label htmlFor="ptr-lookup-input" className="sr-only">Look up by reference number</label>
                <input
                  id="ptr-lookup-input"
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Enter reference (e.g. PTR-...)"
                  className="toilet-reporter-input"
                />
                <button type="submit" className="btn btn-outline toilet-reporter-btn">
                  Find
                </button>
              </form>

              {reports.length > 0 && (
                <div className="toilet-reporter-recent-row">
                  <label htmlFor="ptr-recent-select">Saved reports on this device ({reports.length})</label>
                  <select
                    id="ptr-recent-select"
                    value={activeReport?.referenceNumber || ''}
                    onChange={(e) => {
                      setActiveRefNumber(e.target.value);
                      setFollowUpError('');
                      setFollowUpSuccess('');
                    }}
                    className="toilet-reporter-input"
                  >
                    {reports.map((r) => (
                      <option key={r.referenceNumber} value={r.referenceNumber}>
                        {r.referenceNumber} — {r.issueLabel} ({REPORT_STATUS_LABELS[r.status] || r.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeReport ? (
                <div className="toilet-reporter-log-panel" data-testid="ptr-followup-log">
                  <div className="toilet-reporter-log-meta">
                    <div>
                      <strong>{activeReport.referenceNumber}</strong> • {activeReport.issueLabel}
                    </div>
                    <div className="toilet-reporter-help">{activeReport.locationSummary}</div>
                    <div className="toilet-reporter-badge is-neutral" style={{ marginTop: '0.35rem' }}>
                      {REPORT_STATUS_LABELS[activeReport.status] || activeReport.status}
                    </div>
                  </div>

                  <ol className="toilet-reporter-timeline" aria-label="Report follow-up log">
                    {(activeReport.followUpLog || []).map((entry) => (
                      <li key={entry.id} className="toilet-reporter-timeline-item">
                        <div className="toilet-reporter-timeline-head">
                          <strong>{entry.summary}</strong>
                          <span>{new Date(entry.at).toLocaleString()}</span>
                        </div>
                        <div className="toilet-reporter-help">
                          {entry.actor} — {entry.details}
                        </div>
                      </li>
                    ))}
                  </ol>

                  {availableOutcomes.length > 0 ? (
                    <form onSubmit={handleFollowUpSubmit} className="toilet-reporter-followup-form">
                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-followup-outcome">Add follow-up status</label>
                        <select
                          id="ptr-followup-outcome"
                          value={followUpOutcomeId}
                          onChange={(e) => setFollowUpOutcomeId(e.target.value)}
                          className="toilet-reporter-input"
                        >
                          {availableOutcomes.map((o) => (
                            <option key={o.id} value={o.id}>{o.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="toilet-reporter-field">
                        <label htmlFor="ptr-followup-note">Follow-up observation (optional, zero PII)</label>
                        <input
                          id="ptr-followup-note"
                          type="text"
                          maxLength={300}
                          value={followUpNote}
                          onChange={(e) => setFollowUpNote(e.target.value)}
                          placeholder="e.g. Checked again at 5 PM, water still off"
                          className="toilet-reporter-input"
                        />
                      </div>
                      <button type="submit" className="btn btn-primary toilet-reporter-btn">
                        Update Follow-Up Log
                      </button>
                    </form>
                  ) : (
                    <p className="toilet-reporter-help">This report is in a closed state.</p>
                  )}
                </div>
              ) : (
                <p className="toilet-reporter-help">
                  Submit a report or enter a reference number above to inspect its follow-up log.
                </p>
              )}

              {followUpError && (
                <p role="alert" className="toilet-reporter-field-error">{followUpError}</p>
              )}
              {followUpSuccess && (
                <p role="status" className="toilet-reporter-inline-ok">{followUpSuccess}</p>
              )}
            </section>
          </div>
        </div>

        <section className="glass-panel toilet-reporter-card toilet-reporter-transparency" aria-labelledby="ptr-transparency-heading">
          <h2 id="ptr-transparency-heading" className="toilet-reporter-section-title">
            Data Sources, Privacy Boundaries & Failure States
          </h2>
          <div className="toilet-reporter-disclosure-grid">
            <div>
              <h3>Data Sources</h3>
              <p>
                Mapped facilities load from the verified municipal public-toilet registry. Authority routing uses official portal links with verification timestamps; sample desk emails/numbers are labelled clearly.
              </p>
            </div>
            <div>
              <h3>Privacy Boundaries</h3>
              <p>
                No account creation is required. Reporter identity, IP, and GPS history are never requested or published. Text fields reject Aadhaar, PAN, phone, and email patterns, and optional photos strip EXIF/XMP/comment metadata client-side.
              </p>
            </div>
            <div>
              <h3>Failure States</h3>
              <p>
                If photo metadata cannot be stripped (e.g. SVG or unsupported format), attachment is refused rather than leaking raw metadata. When offline or if server sync fails, reports are saved locally with a reference number and retryable status.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
