import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APPLICANT_CHANNELS,
  CATALOG_REFERENCE_DATE,
  DISPATCH_STATUSES,
  NON_SUBMISSION_NOTICE,
  PAYMENT_SAFETY_NOTICE,
  PRIVACY_NOTICE,
  SAMPLE_TRACKER_CASES,
  SERVICE_TYPES,
  UNIVERSITIES,
} from './catalog.js';
import {
  buildFollowUpSummaryText,
  buildServiceGuide,
  buildSourceRegister,
  evaluateSourceFreshness,
  filterUniversities,
  getFilterOptions,
  validateTrackerEntry,
} from './engine.js';
import { maskReference, safeHttpUrl } from './privacy.js';
import { clearTrackerState, loadTrackerState, saveTrackerState } from './storage.js';
import './workspace.css';

const TABS = [
  { id: 'guide', label: 'University Guide' },
  { id: 'checklist', label: 'Documents & Fees' },
  { id: 'tracker', label: 'Dispatch Tracker' },
  { id: 'sources', label: 'Escalation & Sources' },
];

const EMPTY_FORM = {
  label: '',
  universityId: 'sppu',
  serviceType: 'degree_verification',
  applicantChannel: 'affiliated_college',
  departmentOrCollege: '',
  applicationRef: '',
  applicationDate: '',
  feeReceiptRef: '',
  dispatchMode: 'India Post Speed Post',
  trackingRef: '',
  status: 'submitted_pending',
  notes: '',
};

const FRESHNESS_BADGE_CLASS = {
  current: 'udvt-badge--ok',
  stale: 'udvt-badge--warn',
  unavailable: 'udvt-badge--danger',
  missing_date: 'udvt-badge--warn',
};

const LINK_SCOPE_LABELS = {
  exam_branch: 'Examination Branch / CoE Portal',
  portal_homepage: 'University Portal Homepage (check latest circular)',
  statutory_grievance_portal: 'Statutory Grievance Portal',
  digital_wallet: 'Digital Academic Award Wallet',
  national_regulator: 'National Regulator Portal',
  postal_tracking: 'Official Postal Tracking',
};

function downloadSummaryFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function UniversityDegreeVerificationTracker({
  initialUniversityId = 'sppu',
  initialServiceType = 'degree_verification',
  initialTab = 'guide',
  initialLoadState = 'ready',
  storageKey = 'default',
  referenceDate = CATALOG_REFERENCE_DATE,
} = {}) {
  const [activeTab, setActiveTab] = useState(
    TABS.some((tab) => tab.id === initialTab) ? initialTab : 'guide'
  );
  const [loadState, setLoadState] = useState(initialLoadState);
  const [selectedUniId, setSelectedUniId] = useState(
    UNIVERSITIES.some((u) => u.id === initialUniversityId) ? initialUniversityId : UNIVERSITIES[0].id
  );
  const [selectedServiceId, setSelectedServiceId] = useState(
    SERVICE_TYPES.some((s) => s.id === initialServiceType) ? initialServiceType : SERVICE_TYPES[0].id
  );
  const [applicantChannel, setApplicantChannel] = useState('affiliated_college');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [freshnessFilter, setFreshnessFilter] = useState('all');

  // Tracker & checklist persisted locally
  const [entries, setEntries] = useState(() => {
    if (typeof window === 'undefined') return [];
    const loaded = loadTrackerState(storageKey);
    return Array.isArray(loaded.state?.entries) ? loaded.state.entries : [];
  });
  const [checkedDocs, setCheckedDocs] = useState(() => {
    if (typeof window === 'undefined') return {};
    const loaded = loadTrackerState(storageKey);
    return loaded.state?.checkedDocs && typeof loaded.state.checkedDocs === 'object'
      ? loaded.state.checkedDocs
      : {};
  });
  const [storageMode, setStorageMode] = useState('localStorage');
  const [maskRefs, setMaskRefs] = useState(true);

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    universityId: initialUniversityId,
    serviceType: initialServiceType,
  }));
  const [formErrors, setFormErrors] = useState({});
  const [privacyNotice, setPrivacyNotice] = useState('');
  const [paymentNotice, setPaymentNotice] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const tabRefs = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const result = saveTrackerState(storageKey, { entries, checkedDocs });
    setStorageMode(result.storageMode);
  }, [entries, checkedDocs, storageKey]);

  const filterOptions = useMemo(() => getFilterOptions(UNIVERSITIES), []);
  const filteredUniversities = useMemo(
    () =>
      filterUniversities(UNIVERSITIES, {
        query: searchQuery,
        state: stateFilter,
        district: districtFilter,
        universityType: typeFilter,
        freshness: freshnessFilter,
        referenceDate,
      }),
    [searchQuery, stateFilter, districtFilter, typeFilter, freshnessFilter, referenceDate]
  );

  const selectedUniversity = useMemo(
    () => UNIVERSITIES.find((u) => u.id === selectedUniId) || UNIVERSITIES[0],
    [selectedUniId]
  );

  const guide = useMemo(
    () => buildServiceGuide(selectedUniversity, selectedServiceId, applicantChannel, referenceDate),
    [selectedUniversity, selectedServiceId, applicantChannel, referenceDate]
  );

  const sourceRegister = useMemo(() => buildSourceRegister(referenceDate), [referenceDate]);

  const checkedCount = guide
    ? guide.documents.filter((doc) => Boolean(checkedDocs[doc.id])).length
    : 0;
  const totalDocs = guide ? guide.documents.length : 0;
  const progressPercent = totalDocs ? Math.round((checkedCount / totalDocs) * 100) : 0;

  function resetFilters() {
    setSearchQuery('');
    setStateFilter('all');
    setDistrictFilter('all');
    setTypeFilter('all');
    setFreshnessFilter('all');
    setStatusMessage('Filters reset.');
  }

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    else return;

    event.preventDefault();
    setActiveTab(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  function selectUniversityAndOpenChecklist(uniId) {
    setSelectedUniId(uniId);
    setForm((prev) => ({ ...prev, universityId: uniId }));
    setActiveTab('checklist');
    setStatusMessage(`Selected ${UNIVERSITIES.find((u) => u.id === uniId)?.shortName || uniId}.`);
  }

  function toggleDocCheck(docId) {
    setCheckedDocs((prev) => ({
      ...prev,
      [docId]: !prev[docId],
    }));
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const validation = validateTrackerEntry(form, referenceDate);
    setFormErrors(validation.errors);

    if (validation.hadSensitiveData) {
      setPrivacyNotice(
        `Sensitive values detected and redacted before local saving: ${validation.redactedKinds.join(', ')}.`
      );
    } else {
      setPrivacyNotice('');
    }

    if (validation.hasPaymentWarning) {
      setPaymentNotice(
        `Unofficial payment warning: ${validation.paymentWarnings.join(', ')}. ${PAYMENT_SAFETY_NOTICE}`
      );
    } else {
      setPaymentNotice('');
    }

    if (!validation.valid) {
      setStatusMessage('Please fix the highlighted form errors.');
      return;
    }

    const newEntry = {
      ...validation.entry,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      isSample: false,
      lastUpdated: referenceDate,
    };

    setEntries((prev) => [newEntry, ...prev]);
    setForm({
      ...EMPTY_FORM,
      universityId: selectedUniId,
      serviceType: selectedServiceId,
    });
    setStatusMessage('Tracking entry saved locally on this device.');
  }

  function loadSampleCases() {
    setEntries((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const toAdd = SAMPLE_TRACKER_CASES.filter((sample) => !existingIds.has(sample.id));
      return [...toAdd, ...prev];
    });
    setStatusMessage('Loaded privacy-safe fictional sample cases.');
  }

  function updateEntryStatus(entryId, nextStatus) {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId ? { ...item, status: nextStatus, lastUpdated: referenceDate } : item
      )
    );
    setStatusMessage('Entry status updated locally.');
  }

  function removeEntry(entryId) {
    setEntries((prev) => prev.filter((item) => item.id !== entryId));
    setStatusMessage('Entry removed from local tracker.');
  }

  function handleClearAll() {
    clearTrackerState(storageKey);
    setEntries([]);
    setCheckedDocs({});
    setPrivacyNotice('');
    setPaymentNotice('');
    setStatusMessage('Cleared all local tracker data and checklist progress.');
  }

  function handleExportSummary() {
    const text = buildFollowUpSummaryText(entries, { maskRefs });
    downloadSummaryFile('university-degree-transcript-summary.txt', text);
    setStatusMessage('Downloaded privacy-safe follow-up summary.');
  }

  function handleRetryLoad() {
    setLoadState('loading');
    setTimeout(() => {
      setLoadState('ready');
      setStatusMessage('Reference guide restored from offline catalog.');
    }, 60);
  }

  return (
    <main className="udvt-page" aria-label="Public University Degree Verification, Duplicate Certificate and Transcript Dispatch Tracker">
      <a className="udvt-skip-link" href="#udvt-main-panel">
        Skip to main workspace
      </a>

      <header className="udvt-hero">
        <p className="udvt-eyebrow">Education &amp; Academic Records Guide · Issue #6493</p>
        <h1>Public University Degree Verification, Duplicate Certificate and Transcript Dispatch Tracker</h1>
        <p className="udvt-lead">
          Plain-language multi-university guide to identify the right examination authority, required documents,
          official fee notices, dated government/university sources, and escalation routes.
        </p>

        <div className="udvt-notices" role="region" aria-label="Important disclaimers">
          <div className="udvt-notice" role="note">
            <strong>Guidance only:</strong> {NON_SUBMISSION_NOTICE}
          </div>
          <div className="udvt-notice udvt-notice--warn" role="note">
            <strong>Payment safety:</strong> {PAYMENT_SAFETY_NOTICE}
          </div>
          <div className="udvt-notice udvt-notice--privacy" role="note">
            <strong>Privacy first:</strong> {PRIVACY_NOTICE}
          </div>
        </div>
      </header>

      <div className="udvt-toolbar udvt-no-print" aria-label="Guide status controls">
        <span className="udvt-muted">
          Catalog reference date: <strong>{referenceDate}</strong> · Local storage:{' '}
          <strong>{storageMode === 'localStorage' ? 'Browser only' : 'In-memory fallback'}</strong>
        </span>
        <div className="udvt-actions" style={{ marginTop: 0 }}>
          <button
            type="button"
            className="udvt-btn"
            onClick={() => setLoadState(loadState === 'error' ? 'ready' : 'error')}
          >
            {loadState === 'error' ? 'Restore catalog' : 'Preview unavailable state'}
          </button>
          <button
            type="button"
            className="udvt-btn"
            onClick={() => window.print()}
          >
            Print summary
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="udvt-alert udvt-alert--ok" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      {loadState === 'loading' && (
        <section className="udvt-card" role="status" aria-busy="true" aria-live="polite">
          <h2>Loading university reference catalog…</h2>
          <p className="udvt-muted">Preparing official links, source dates, and checklist templates.</p>
        </section>
      )}

      {loadState === 'error' && (
        <section className="udvt-card" role="alert">
          <h2>Reference data temporarily unavailable</h2>
          <p className="udvt-muted">
            The local catalog could not be verified or loaded right now. Check your university’s official
            Examination Branch portal or UGC e-Samadhaan directly before paying fees or mailing documents.
          </p>
          <div className="udvt-actions">
            <button type="button" className="udvt-btn udvt-btn--primary" onClick={handleRetryLoad}>
              Retry loading guide
            </button>
            <a
              className="udvt-btn"
              href={safeHttpUrl('https://samadhaan.ugc.ac.in/')}
              target="_blank"
              rel="noreferrer"
            >
              Open UGC e-Samadhaan
            </a>
          </div>
        </section>
      )}

      {loadState === 'ready' && (
        <>
          <div className="udvt-tablist udvt-no-print" role="tablist" aria-label="Workspace sections">
            {TABS.map((tab, index) => (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`udvt-tab-${tab.id}`}
                type="button"
                role="tab"
                className="udvt-tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`udvt-panel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div id="udvt-main-panel">
            {activeTab === 'guide' && (
              <section
                id="udvt-panel-guide"
                role="tabpanel"
                aria-labelledby="udvt-tab-guide"
                className="udvt-card"
              >
                <h2>Multi-University Guide &amp; Jurisdiction Filters</h2>
                <p className="udvt-muted">
                  Filter by state, district, university type, and source verification status. Select a university
                  to inspect its documents, fee rules, official links, and escalation route.
                </p>

                <div className="udvt-filters udvt-no-print">
                  <label className="udvt-field" htmlFor="udvt-search">
                    Search university or authority
                    <input
                      id="udvt-search"
                      className="udvt-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="e.g. Pune, DU, CoE, Central…"
                    />
                  </label>

                  <label className="udvt-field" htmlFor="udvt-state">
                    State / UT
                    <select
                      id="udvt-state"
                      className="udvt-select"
                      value={stateFilter}
                      onChange={(e) => setStateFilter(e.target.value)}
                    >
                      <option value="all">All states</option>
                      {filterOptions.states.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="udvt-field" htmlFor="udvt-district">
                    District / HQ region
                    <select
                      id="udvt-district"
                      className="udvt-select"
                      value={districtFilter}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                    >
                      <option value="all">All districts</option>
                      {filterOptions.districts.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="udvt-field" htmlFor="udvt-type">
                    University type
                    <select
                      id="udvt-type"
                      className="udvt-select"
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                    >
                      <option value="all">All types</option>
                      {filterOptions.types.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="udvt-field" htmlFor="udvt-freshness">
                    Source freshness
                    <select
                      id="udvt-freshness"
                      className="udvt-select"
                      value={freshnessFilter}
                      onChange={(e) => setFreshnessFilter(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      <option value="current">Current only</option>
                      <option value="needs_review">Stale / Unavailable</option>
                    </select>
                  </label>
                </div>

                <div className="udvt-stats">
                  <span className="udvt-badge udvt-badge--neutral">
                    Showing {filteredUniversities.length} of {UNIVERSITIES.length} universities
                  </span>
                </div>

                {filteredUniversities.length === 0 ? (
                  <div className="udvt-empty">
                    <h3>No matching universities found</h3>
                    <p className="udvt-muted">
                      Try clearing one or more filters or searching by city, university short name, or state.
                    </p>
                    <button type="button" className="udvt-btn udvt-btn--primary" onClick={resetFilters}>
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <div className="udvt-uni-grid">
                    {filteredUniversities.map((uni) => {
                      const freshness = evaluateSourceFreshness(uni, referenceDate);
                      const isSelected = uni.id === selectedUniId;
                      return (
                        <article
                          key={uni.id}
                          className={`udvt-uni-card ${isSelected ? 'udvt-uni-card--selected' : ''}`}
                        >
                          <div className="udvt-badges">
                            <span className={`udvt-badge ${FRESHNESS_BADGE_CLASS[freshness.status]}`}>
                              {freshness.label}
                            </span>
                            <span className="udvt-badge udvt-badge--neutral">{uni.universityTypeLabel}</span>
                          </div>
                          <h3 style={{ marginTop: '0.2rem' }}>{uni.name}</h3>
                          <p className="udvt-muted" style={{ margin: 0 }}>
                            <strong>Jurisdiction:</strong> {uni.jurisdictionLabel}
                          </p>
                          <p className="udvt-muted" style={{ margin: 0 }}>
                            <strong>District / HQ:</strong> {uni.district}, {uni.state}
                          </p>
                          <p className="udvt-muted" style={{ margin: 0 }}>
                            <strong>Authority:</strong> {uni.primaryAuthority}
                          </p>
                          <p className="udvt-muted" style={{ margin: 0 }}>
                            <strong>Last verified:</strong> {uni.lastVerifiedDate}
                          </p>
                          {freshness.needsVerification && (
                            <div className="udvt-alert udvt-alert--warn" role="note" style={{ margin: '0.25rem 0' }}>
                              {freshness.warning}
                            </div>
                          )}
                          <p style={{ margin: '0.25rem 0', fontSize: '0.9rem' }}>{uni.departmentNotes}</p>
                          <div className="udvt-actions udvt-no-print" style={{ marginTop: 'auto' }}>
                            <button
                              type="button"
                              className="udvt-btn udvt-btn--primary"
                              onClick={() => selectUniversityAndOpenChecklist(uni.id)}
                            >
                              View checklist &amp; fees
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'checklist' && guide && (
              <section
                id="udvt-panel-checklist"
                role="tabpanel"
                aria-labelledby="udvt-tab-checklist"
                className="udvt-card"
              >
                <h2>Institution-Specific Documents, Steps &amp; Fee Rules</h2>
                <p className="udvt-muted">
                  Select a university, service type, and department/college channel to tailor your plain-language
                  preparation checklist.
                </p>

                <div className="udvt-filters udvt-no-print">
                  <label className="udvt-field" htmlFor="udvt-select-uni">
                    University
                    <select
                      id="udvt-select-uni"
                      className="udvt-select"
                      value={selectedUniId}
                      onChange={(e) => setSelectedUniId(e.target.value)}
                    >
                      {UNIVERSITIES.map((uni) => (
                        <option key={uni.id} value={uni.id}>
                          {uni.name} ({uni.state})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="udvt-field" htmlFor="udvt-select-service">
                    Service type
                    <select
                      id="udvt-select-service"
                      className="udvt-select"
                      value={selectedServiceId}
                      onChange={(e) => setSelectedServiceId(e.target.value)}
                    >
                      {SERVICE_TYPES.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="udvt-field" htmlFor="udvt-select-channel">
                    Applicant / department channel
                    <select
                      id="udvt-select-channel"
                      className="udvt-select"
                      value={applicantChannel}
                      onChange={(e) => setApplicantChannel(e.target.value)}
                    >
                      {APPLICANT_CHANNELS.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="udvt-badges">
                  <span className={`udvt-badge ${FRESHNESS_BADGE_CLASS[guide.freshness.status]}`}>
                    Source status: {guide.freshness.label}
                  </span>
                  <span className="udvt-badge udvt-badge--neutral">
                    Jurisdiction: {guide.university.jurisdictionLabel}
                  </span>
                  <span className="udvt-badge udvt-badge--neutral">
                    Last verified: {guide.university.lastVerifiedDate}
                  </span>
                </div>

                {guide.freshness.needsVerification && (
                  <div className="udvt-alert udvt-alert--warn" role="alert">
                    <strong>Verify live circular first:</strong> {guide.freshness.warning}
                  </div>
                )}

                {guide.channelFallbackApplied && (
                  <div className="udvt-alert udvt-alert--warn" role="note">
                    {guide.university.shortName} does not use affiliated colleges for this route; showing direct
                    university/open-university instructions instead.
                  </div>
                )}

                <h3>{guide.service.label} — Plain-Language Overview</h3>
                <p>{guide.service.plainExplanation}</p>
                <p className="udvt-muted">
                  <strong>Who should apply:</strong> {guide.service.whoShouldApply} ·{' '}
                  <strong>Expected output:</strong> {guide.service.typicalOutput}
                </p>
                <p className="udvt-muted">
                  <strong>Routing ({guide.channel.label}):</strong> {guide.channel.routingExplanation}
                </p>

                <h3>Official Fee &amp; Payment Requirements</h3>
                <div className="udvt-notice udvt-notice--warn">
                  <p style={{ margin: '0 0 0.35rem' }}>
                    <strong>Fee rule:</strong> {guide.feeCheckHint}
                  </p>
                  <p style={{ margin: 0 }}>
                    <strong>Authorized payment channel:</strong> {guide.university.officialPaymentChannel}
                  </p>
                </div>

                <h3>Recommended Steps</h3>
                <ol>
                  {guide.steps.map((step, idx) => (
                    <li key={idx} style={{ marginBottom: '0.35rem' }}>
                      {step}
                    </li>
                  ))}
                </ol>

                <h3>Document Checklist</h3>
                <div className="udvt-muted">
                  Progress: {checkedCount} of {totalDocs} checked ({progressPercent}%)
                </div>
                <div
                  className="udvt-progress-track"
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Document checklist progress"
                >
                  <div className="udvt-progress-fill" style={{ width: `${progressPercent}%` }} />
                </div>

                <ul className="udvt-checklist">
                  {guide.documents.map((doc) => (
                    <li key={doc.id} className="udvt-checklist-item">
                      <input
                        id={doc.id}
                        type="checkbox"
                        checked={Boolean(checkedDocs[doc.id])}
                        onChange={() => toggleDocCheck(doc.id)}
                      />
                      <label htmlFor={doc.id}>
                        <strong>{doc.label}</strong>
                        <div className="udvt-muted">
                          {doc.required ? 'Typically required' : 'Conditional — confirm current notice'}
                          {doc.channelNote ? ` · ${doc.channelNote}` : ''}
                        </div>
                      </label>
                    </li>
                  ))}
                </ul>

                <h3>Official Application &amp; Notice Links</h3>
                <ul>
                  {guide.safeSources.map((src) => (
                    <li key={src.id} style={{ marginBottom: '0.45rem' }}>
                      {src.safeUrl ? (
                        <a href={src.safeUrl} target="_blank" rel="noreferrer">
                          {src.title}
                        </a>
                      ) : (
                        <span>{src.title} (URL unavailable)</span>
                      )}{' '}
                      <span className="udvt-muted">
                        — {LINK_SCOPE_LABELS[src.linkScope] || src.linkScope} · Jurisdiction:{' '}
                        {src.jurisdiction} · Last verified: {src.lastVerifiedDate}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {activeTab === 'tracker' && (
              <section
                id="udvt-panel-tracker"
                role="tabpanel"
                aria-labelledby="udvt-tab-tracker"
                className="udvt-card"
              >
                <h2>Privacy-Safe Dispatch &amp; Request Tracker (Local Only)</h2>
                <p className="udvt-muted">
                  Track your non-sensitive application, fee receipt, and India Post consignment references in this
                  browser only. Sensitive values (OTPs, passwords, UPI IDs, bank numbers, emails, phone numbers,
                  Aadhaar/PAN) are automatically redacted before saving.
                </p>

                <form className="udvt-form-grid udvt-no-print" onSubmit={handleFormSubmit} noValidate>
                  <label className="udvt-field" htmlFor="udvt-form-label">
                    Short label (required)
                    <input
                      id="udvt-form-label"
                      className="udvt-input"
                      value={form.label}
                      onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
                      placeholder="e.g. Sealed transcript set"
                      aria-invalid={Boolean(formErrors.label)}
                    />
                    {formErrors.label && <span className="udvt-error-text">{formErrors.label}</span>}
                  </label>

                  <label className="udvt-field" htmlFor="udvt-form-uni">
                    University
                    <select
                      id="udvt-form-uni"
                      className="udvt-select"
                      value={form.universityId}
                      onChange={(e) => setForm((p) => ({ ...p, universityId: e.target.value }))}
                      aria-invalid={Boolean(formErrors.universityId)}
                    >
                      {UNIVERSITIES.map((uni) => (
                        <option key={uni.id} value={uni.id}>
                          {uni.shortName} — {uni.state}
                        </option>
                      ))}
                    </select>
                    {formErrors.universityId && (
                      <span className="udvt-error-text">{formErrors.universityId}</span>
                    )}
                  </label>

                  <label className="udvt-field" htmlFor="udvt-form-service">
                    Service type
                    <select
                      id="udvt-form-service"
                      className="udvt-select"
                      value={form.serviceType}
                      onChange={(e) => setForm((p) => ({ ...p, serviceType: e.target.value }))}
                    >
                      {SERVICE_TYPES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="udvt-field" htmlFor="udvt-form-status">
                    Current status
                    <select
                      id="udvt-form-status"
                      className="udvt-select"
                      value={form.status}
                      onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    >
                      {DISPATCH_STATUSES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="udvt-field" htmlFor="udvt-form-appref">
                    Application reference (required)
                    <input
                      id="udvt-form-appref"
                      className="udvt-input"
                      value={form.applicationRef}
                      onChange={(e) => setForm((p) => ({ ...p, applicationRef: e.target.value }))}
                      placeholder="e.g. APP-2026-0042"
                      aria-invalid={Boolean(formErrors.applicationRef)}
                    />
                    {formErrors.applicationRef && (
                      <span className="udvt-error-text">{formErrors.applicationRef}</span>
                    )}
                  </label>

                  <label className="udvt-field" htmlFor="udvt-form-date">
                    Application date (YYYY-MM-DD)
                    <input
                      id="udvt-form-date"
                      type="date"
                      className="udvt-input"
                      value={form.applicationDate}
                      onChange={(e) => setForm((p) => ({ ...p, applicationDate: e.target.value }))}
                      aria-invalid={Boolean(formErrors.applicationDate)}
                    />
                    {formErrors.applicationDate && (
                      <span className="udvt-error-text">{formErrors.applicationDate}</span>
                    )}
                  </label>

                  <label className="udvt-field" htmlFor="udvt-form-fee">
                    Official fee receipt ref (optional)
                    <input
                      id="udvt-form-fee"
                      className="udvt-input"
                      value={form.feeReceiptRef}
                      onChange={(e) => setForm((p) => ({ ...p, feeReceiptRef: e.target.value }))}
                      placeholder="No bank/UPI PINs"
                    />
                  </label>

                  <label className="udvt-field" htmlFor="udvt-form-track">
                    Dispatch / postal ref (optional)
                    <input
                      id="udvt-form-track"
                      className="udvt-input"
                      value={form.trackingRef}
                      onChange={(e) => setForm((p) => ({ ...p, trackingRef: e.target.value }))}
                      placeholder="Check live on indiapost.gov.in"
                    />
                  </label>

                  <label className="udvt-field udvt-form-wide" htmlFor="udvt-form-notes">
                    Non-sensitive notes
                    <textarea
                      id="udvt-form-notes"
                      className="udvt-textarea"
                      value={form.notes}
                      onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Dated follow-up notes (do not include OTPs, passwords, phone numbers, Aadhaar, or PAN)."
                    />
                  </label>

                  <div className="udvt-actions udvt-form-wide" style={{ marginTop: 0 }}>
                    <button type="submit" className="udvt-btn udvt-btn--primary">
                      Save local entry
                    </button>
                    <button type="button" className="udvt-btn" onClick={loadSampleCases}>
                      Load privacy-safe samples
                    </button>
                    <button type="button" className="udvt-btn" onClick={() => setMaskRefs((m) => !m)}>
                      {maskRefs ? 'Show references' : 'Mask references'}
                    </button>
                    <button
                      type="button"
                      className="udvt-btn"
                      onClick={handleExportSummary}
                      disabled={entries.length === 0}
                    >
                      Download summary
                    </button>
                    <button
                      type="button"
                      className="udvt-btn udvt-btn--danger"
                      onClick={handleClearAll}
                    >
                      Clear local data
                    </button>
                  </div>
                </form>

                {privacyNotice && (
                  <div className="udvt-alert udvt-alert--warn" role="alert">
                    <strong>Privacy protection applied:</strong> {privacyNotice}
                  </div>
                )}

                {paymentNotice && (
                  <div className="udvt-alert udvt-alert--danger" role="alert">
                    <strong>Safety alert:</strong> {paymentNotice}
                  </div>
                )}

                <h3>Saved Local Entries ({entries.length})</h3>
                {entries.length === 0 ? (
                  <div className="udvt-empty">
                    <p style={{ margin: '0 0 0.5rem' }}>
                      No tracking entries yet. Add your own non-sensitive reference above or load fictional sample
                      cases to explore the workflow.
                    </p>
                    <button type="button" className="udvt-btn" onClick={loadSampleCases}>
                      Load fictional sample cases
                    </button>
                  </div>
                ) : (
                  <div className="udvt-table-wrap">
                    <table className="udvt-table">
                      <caption className="udvt-sr-only">
                        Locally saved university degree verification, duplicate certificate, transcript, and dispatch
                        tracking entries
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Request</th>
                          <th scope="col">University &amp; Service</th>
                          <th scope="col">References</th>
                          <th scope="col">Status</th>
                          <th scope="col" className="udvt-no-print">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {entries.map((entry) => {
                          const uni = UNIVERSITIES.find((u) => u.id === entry.universityId);
                          const service = SERVICE_TYPES.find((s) => s.id === entry.serviceType);
                          const dispAppRef = maskRefs
                            ? maskReference(entry.applicationRef)
                            : entry.applicationRef;
                          const dispFeeRef = entry.feeReceiptRef
                            ? maskRefs
                              ? maskReference(entry.feeReceiptRef)
                              : entry.feeReceiptRef
                            : '—';
                          const dispTrackRef = entry.trackingRef
                            ? maskRefs
                              ? maskReference(entry.trackingRef)
                              : entry.trackingRef
                            : '—';
                          return (
                            <tr key={entry.id}>
                              <td data-label="Request">
                                <strong>{entry.label}</strong>
                                {entry.isSample && (
                                  <div>
                                    <span className="udvt-badge udvt-badge--neutral">Fictional sample</span>
                                  </div>
                                )}
                                {entry.notes && (
                                  <div className="udvt-muted" style={{ marginTop: '0.25rem' }}>
                                    {entry.notes}
                                  </div>
                                )}
                              </td>
                              <td data-label="University & Service">
                                <div>{uni ? uni.name : entry.universityId}</div>
                                <div className="udvt-muted">{service ? service.label : entry.serviceType}</div>
                              </td>
                              <td data-label="References">
                                <div>App: {dispAppRef}</div>
                                <div className="udvt-muted">Fee: {dispFeeRef}</div>
                                <div className="udvt-muted">Dispatch: {dispTrackRef}</div>
                              </td>
                              <td data-label="Status">
                                <select
                                  aria-label={`Status for ${entry.label}`}
                                  className="udvt-select"
                                  value={entry.status}
                                  onChange={(e) => updateEntryStatus(entry.id, e.target.value)}
                                >
                                  {DISPATCH_STATUSES.map((st) => (
                                    <option key={st.id} value={st.id}>
                                      {st.label}
                                    </option>
                                  ))}
                                </select>
                                <div className="udvt-muted" style={{ marginTop: '0.2rem' }}>
                                  Updated: {entry.lastUpdated || referenceDate}
                                </div>
                              </td>
                              <td data-label="Action" className="udvt-no-print">
                                <button
                                  type="button"
                                  className="udvt-btn udvt-btn--danger"
                                  onClick={() => removeEntry(entry.id)}
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'sources' && (
              <section
                id="udvt-panel-sources"
                role="tabpanel"
                aria-labelledby="udvt-tab-sources"
                className="udvt-card"
              >
                <h2>Escalation Ladder &amp; Official Source Register</h2>
                <p className="udvt-muted">
                  If a degree verification, duplicate certificate, transcript, or postal dispatch remains unresolved,
                  follow the institution’s escalation ladder in order and keep dated references.
                </p>

                <h3>Escalation Ladder for {selectedUniversity.name}</h3>
                <ol className="udvt-ladder">
                  {(guide?.escalationLadder || []).map((step) => (
                    <li key={step.level} className="udvt-ladder-item">
                      <strong>
                        Level {step.level}: {step.office}
                      </strong>
                      <p style={{ margin: '0.25rem 0' }}>{step.purpose}</p>
                      {safeHttpUrl(step.url) && (
                        <a href={safeHttpUrl(step.url)} target="_blank" rel="noreferrer">
                          Open official portal
                        </a>
                      )}
                    </li>
                  ))}
                </ol>

                <h3>Source Freshness Summary</h3>
                <div className="udvt-stats">
                  <span className="udvt-badge udvt-badge--neutral">
                    Total sources: {sourceRegister.counts.total}
                  </span>
                  <span className="udvt-badge udvt-badge--ok">
                    Current: {sourceRegister.counts.current}
                  </span>
                  <span className="udvt-badge udvt-badge--warn">
                    Stale: {sourceRegister.counts.stale}
                  </span>
                  <span className="udvt-badge udvt-badge--danger">
                    Unavailable: {sourceRegister.counts.unavailable}
                  </span>
                </div>

                <div className="udvt-alert udvt-alert--warn" role="note">
                  <strong>If a source is marked Stale or Unavailable:</strong> Do not rely on cached fees or rules.
                  Visit the university’s official Examination Branch / Registrar portal directly, check the latest
                  dated notification, or verify through your affiliated college exam desk.
                </div>

                <div className="udvt-table-wrap">
                  <table className="udvt-table">
                    <caption className="udvt-sr-only">
                      Official source register showing authority, jurisdiction, URL, last verified date, and status
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Source &amp; Authority</th>
                        <th scope="col">Jurisdiction</th>
                        <th scope="col">Last Verified</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sourceRegister.all.map((src) => (
                        <tr key={src.id}>
                          <td data-label="Source & Authority">
                            <strong>{src.title}</strong>
                            <div className="udvt-muted">{src.authority}</div>
                            {src.safeUrl ? (
                              <a href={src.safeUrl} target="_blank" rel="noreferrer">
                                {src.safeUrl}
                              </a>
                            ) : (
                              <span className="udvt-muted">URL unavailable</span>
                            )}
                          </td>
                          <td data-label="Jurisdiction">
                            <div>{src.jurisdiction}</div>
                            <div className="udvt-muted">
                              {LINK_SCOPE_LABELS[src.linkScope] || src.linkScope}
                            </div>
                          </td>
                          <td data-label="Last Verified">{src.lastVerifiedDate || 'Not recorded'}</td>
                          <td data-label="Status">
                            <span className={`udvt-badge ${FRESHNESS_BADGE_CLASS[src.freshness.status]}`}>
                              {src.freshness.label}
                            </span>
                            {src.freshness.warning && (
                              <div className="udvt-muted" style={{ marginTop: '0.25rem' }}>
                                {src.freshness.warning}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </main>
  );
}
