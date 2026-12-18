import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCopy,
  Edit3,
  ExternalLink,
  FileText,
  HardHat,
  HelpCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader.jsx';
import {
  AUTHORISED_FACILITIES,
  NATIONAL_BASELINE_RULES,
  RECEIPT_CHECKLIST_ITEMS,
  UNKNOWN_FIELD_LABEL,
  VERIFIED_JURISDICTIONS,
  WASTE_STREAMS,
} from '../data/constructionDebrisRulesData.js';
import {
  DISPOSAL_MODES,
  ISSUE_TYPES,
  RECORD_STATUS_OPTIONS,
  buildComplaintGuidanceDraft,
  evaluateFacilityDirectory,
  evaluateGeneratorObligations,
  getJurisdictionOverview,
  loadDebrisDirectory,
} from '../services/constructionDebrisFinderService.js';
import {
  clearAllDebrisRecords,
  deleteDebrisRecord,
  getDebrisStorageConsent,
  listStoredDebrisRecords,
  saveDebrisRecord,
  setDebrisStorageConsent,
  updateDebrisRecord,
} from '../services/constructionDebrisStorage.js';
import './ConstructionDebrisFinderPage.css';

const TABS = [
  { id: 'rules', label: 'Rules & Scale Check' },
  { id: 'facilities', label: 'Authorised Drop-Off Finder' },
  { id: 'guidance', label: 'Receipt & Complaint Guidance' },
  { id: 'records', label: 'My Disposal & Receipt Log' },
];

const EMPTY_RECORD_FORM = {
  siteLabel: '',
  wardOrArea: '',
  wasteStream: 'concrete',
  quantityEstimate: '',
  disposalMode: 'pending_verification',
  facilityName: '',
  receiptRef: '',
  recordedDate: '2026-12-18',
  status: 'planned',
  notes: '',
};

const EMPTY_COMPLAINT_FORM = {
  issueType: 'illegal_dumping',
  wardOrLandmark: '',
  observedDate: '2026-12-18',
  wasteStream: 'concrete',
  receiptRef: '',
  summary: '',
};

export default function ConstructionDebrisFinderPage({
  loadDirectory = loadDebrisDirectory,
  initialFacilities,
  referenceDate,
}) {
  const [activeTab, setActiveTab] = useState('rules');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [directory, setDirectory] = useState(null);

  const [selectedJurisdictionId, setSelectedJurisdictionId] = useState('national-baseline');
  const [facilityQuery, setFacilityQuery] = useState('');
  const [streamFilter, setStreamFilter] = useState('all');

  // Scale & obligations checker state
  const [dailyTonnes, setDailyTonnes] = useState('1');
  const [totalProjectTonnes, setTotalProjectTonnes] = useState('5');
  const [isSegregated, setIsSegregated] = useState(true);
  const [storageLocation, setStorageLocation] = useState('within_premises');

  // Complaint & receipt draft state
  const [complaintForm, setComplaintForm] = useState(EMPTY_COMPLAINT_FORM);
  const [complaintDraft, setComplaintDraft] = useState(null);
  const [copyFeedback, setCopyFeedback] = useState('');

  // Consent-gated personal minimised disposal log state
  const [storageConsent, setStorageConsentState] = useState(() => getDebrisStorageConsent());
  const [storedRecords, setStoredRecords] = useState(() => listStoredDebrisRecords());
  const [recordForm, setRecordForm] = useState(EMPTY_RECORD_FORM);
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [recordErrors, setRecordErrors] = useState({});
  const [recordStatusMsg, setRecordStatusMsg] = useState('');

  const effectiveReferenceDate = useMemo(
    () => (referenceDate ? new Date(referenceDate) : new Date()),
    [referenceDate]
  );

  const fetchDirectory = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await loadDirectory(
        initialFacilities !== undefined
          ? { jurisdictions: VERIFIED_JURISDICTIONS, facilities: initialFacilities }
          : undefined
      );
      setDirectory(result);
    } catch (err) {
      setLoadError(err?.message || 'Unable to load municipal construction debris rules.');
    } finally {
      setLoading(false);
    }
  }, [loadDirectory, initialFacilities]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const result = await loadDirectory(
          initialFacilities !== undefined
            ? { jurisdictions: VERIFIED_JURISDICTIONS, facilities: initialFacilities }
            : undefined
        );
        if (active) {
          setDirectory(result);
          setLoadError('');
        }
      } catch (err) {
        if (active) {
          setLoadError(err?.message || 'Unable to load municipal construction debris rules.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadDirectory, initialFacilities]);

  const jurisdictions = useMemo(
    () => directory?.jurisdictions || VERIFIED_JURISDICTIONS,
    [directory]
  );

  const facilitiesSource = useMemo(
    () => directory?.facilities ?? initialFacilities ?? AUTHORISED_FACILITIES,
    [directory, initialFacilities]
  );

  const jurisdictionOverview = useMemo(
    () =>
      getJurisdictionOverview(selectedJurisdictionId, {
        jurisdictions,
        referenceDate: effectiveReferenceDate,
      }),
    [selectedJurisdictionId, jurisdictions, effectiveReferenceDate]
  );

  const facilityDirectory = useMemo(
    () =>
      evaluateFacilityDirectory(facilitiesSource, {
        jurisdictionId: selectedJurisdictionId,
        stream: streamFilter,
        query: facilityQuery,
        referenceDate: effectiveReferenceDate,
      }),
    [facilitiesSource, selectedJurisdictionId, streamFilter, facilityQuery, effectiveReferenceDate]
  );

  const scaleResult = useMemo(
    () =>
      evaluateGeneratorObligations({
        dailyTonnes,
        totalProjectTonnes,
        isSegregated,
        storageLocation,
      }),
    [dailyTonnes, totalProjectTonnes, isSegregated, storageLocation]
  );

  const handleToggleConsent = (nextConsent) => {
    const res = setDebrisStorageConsent(nextConsent);
    setStorageConsentState(res.consentGranted);
    setStoredRecords(listStoredDebrisRecords());
    setRecordErrors({});
    setEditingRecordId(null);
    setRecordForm(EMPTY_RECORD_FORM);
    setRecordStatusMsg(
      res.consentGranted
        ? 'Local storage enabled. Only minimised non-personal project logs are stored.'
        : 'Local storage disabled and all stored C&D records erased from this browser.'
    );
  };

  const handleSaveOrUpdateRecord = (event) => {
    event.preventDefault();
    setRecordErrors({});
    setRecordStatusMsg('');

    try {
      if (editingRecordId) {
        updateDebrisRecord(editingRecordId, {
          ...recordForm,
          jurisdictionId: selectedJurisdictionId,
        });
        setRecordStatusMsg('Stored record corrected.');
        setEditingRecordId(null);
      } else {
        saveDebrisRecord({
          ...recordForm,
          jurisdictionId: selectedJurisdictionId,
        });
        setRecordStatusMsg('Minimised disposal record saved locally.');
      }
      setStoredRecords(listStoredDebrisRecords());
      setRecordForm(EMPTY_RECORD_FORM);
    } catch (err) {
      if (err?.details && typeof err.details === 'object') {
        setRecordErrors(err.details);
      } else {
        setRecordErrors({ _form: err?.message || 'Could not save record.' });
      }
    }
  };

  const handleStartEditRecord = (rec) => {
    setEditingRecordId(rec.id);
    setRecordForm({
      siteLabel: rec.siteLabel,
      wardOrArea: rec.wardOrArea,
      wasteStream: rec.wasteStream,
      quantityEstimate: rec.quantityEstimate === 'Not specified' ? '' : rec.quantityEstimate,
      disposalMode: rec.disposalMode,
      facilityName: rec.facilityName === 'Unverified / Pending ULB check' ? '' : rec.facilityName,
      receiptRef: rec.receiptRef || '',
      recordedDate: rec.recordedDate,
      status: rec.status,
      notes: rec.notes || '',
    });
    setRecordErrors({});
    setRecordStatusMsg(`Editing record "${rec.siteLabel}". Submit to save your correction.`);
  };

  const handleDeleteSingleRecord = (id) => {
    if (deleteDebrisRecord(id)) {
      setStoredRecords(listStoredDebrisRecords());
      if (editingRecordId === id) {
        setEditingRecordId(null);
        setRecordForm(EMPTY_RECORD_FORM);
      }
      setRecordStatusMsg('Record deleted from local browser storage.');
    }
  };

  const handleClearAllRecords = () => {
    clearAllDebrisRecords({ revokeConsent: false });
    setStoredRecords([]);
    setEditingRecordId(null);
    setRecordForm(EMPTY_RECORD_FORM);
    setRecordStatusMsg('All stored C&D records deleted.');
  };

  const handlePrepareComplaint = (event) => {
    event.preventDefault();
    setCopyFeedback('');
    const todayIso = effectiveReferenceDate.toISOString().slice(0, 10);
    const result = buildComplaintGuidanceDraft(
      {
        ...complaintForm,
        jurisdictionId: selectedJurisdictionId,
      },
      todayIso
    );
    setComplaintDraft(result);
  };

  const handleCopyDraft = async () => {
    if (!complaintDraft?.ok || !complaintDraft.text) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(complaintDraft.text);
      }
      setCopyFeedback('Grievance note copied to clipboard.');
    } catch {
      setCopyFeedback('Copy failed — select and copy the text box manually.');
    }
  };

  return (
    <div className="section cd-finder-page">
      <div className="container cd-finder-container">
        <StandardPageHeader
          eyebrow="Municipal Solid & C&D Waste Governance"
          eyebrowIcon={<HardHat size={15} />}
          title="Municipal Construction Debris Collection Rules & Authorised Drop-Off Finder"
          subtitle="Verify segregation, storage, pickup, and drop-off rules under C&D Waste Management Rules, 2016. Only evidence-backed facilities are listed; missing local municipal data is flagged explicitly."
          badgeText="Evidence-Gated • Privacy-First"
          badgeType="accent"
        />

        {/* Jurisdiction selector + provenance */}
        <section className="cd-card" aria-labelledby="cd-jurisdiction-heading">
          <div className="cd-form-grid" style={{ alignItems: 'end' }}>
            <div className="cd-field" style={{ marginBottom: 0 }}>
              <label htmlFor="cd-jurisdiction-select">Select Jurisdiction / Municipality</label>
              <select
                id="cd-jurisdiction-select"
                className="cd-select"
                value={selectedJurisdictionId}
                onChange={(e) => setSelectedJurisdictionId(e.target.value)}
                disabled={loading}
              >
                {jurisdictions.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="cd-actions-row" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="cd-btn"
                onClick={fetchDirectory}
                disabled={loading}
              >
                <RefreshCw size={16} aria-hidden="true" />
                Refresh rules
              </button>
            </div>
          </div>

          {loading && (
            <div role="status" aria-busy="true" className="cd-banner-info" style={{ marginTop: '1rem', marginBottom: 0 }}>
              <Loader2 size={16} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
              Loading municipal C&amp;D rules and evidence-verified facilities...
            </div>
          )}

          {loadError && !loading && (
            <div role="alert" className="cd-banner-error" style={{ marginTop: '1rem', marginBottom: 0 }}>
              <p style={{ margin: '0 0 0.5rem' }}>
                <strong>Unable to load directory:</strong> {loadError}
              </p>
              <button type="button" className="cd-btn cd-btn-primary" onClick={fetchDirectory}>
                Retry loading
              </button>
            </div>
          )}

          {!loading && !loadError && (
            <>
              <h2 id="cd-jurisdiction-heading" style={{ fontSize: '1.1rem', marginTop: '1rem', marginBottom: '0.5rem' }}>
                {jurisdictionOverview.jurisdiction.name}
              </h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                {jurisdictionOverview.jurisdiction.localRulesSummary}
              </p>

              <div className="cd-provenance-grid">
                <div className="cd-meta-item">
                  <span className="cd-meta-label">Responsible Authority</span>
                  <span>{jurisdictionOverview.jurisdiction.authorityName}</span>
                </div>
                <div className="cd-meta-item">
                  <span className="cd-meta-label">Official Source</span>
                  <a
                    href={jurisdictionOverview.jurisdiction.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {jurisdictionOverview.jurisdiction.sourceName} <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
                <div className="cd-meta-item">
                  <span className="cd-meta-label">Last Verified</span>
                  <span>{jurisdictionOverview.jurisdiction.lastVerified}</span>{' '}
                  <span className="cd-badge cd-badge-verified">{jurisdictionOverview.freshness.label}</span>
                </div>
              </div>

              {jurisdictionOverview.jurisdiction.missingInformationFlags?.length > 0 && (
                <div
                  role="note"
                  aria-label="Missing local information flags"
                  className="cd-banner-warning"
                  style={{ marginTop: '1rem', marginBottom: 0 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                    <AlertTriangle size={18} aria-hidden="true" />
                    Missing or Unverified Local Information Flagged
                  </div>
                  <ul className="cd-list">
                    {jurisdictionOverview.jurisdiction.missingInformationFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>

        {/* Navigation tabs */}
        {!loading && !loadError && (
          <>
            <div role="tablist" aria-label="C&D Waste Finder Sections" className="cd-tablist">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`cd-tab-${tab.id}`}
                  aria-selected={activeTab === tab.id}
                  aria-controls={`cd-panel-${tab.id}`}
                  className="cd-tab"
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB 1: RULES & SCALE CHECK */}
            {activeTab === 'rules' && (
              <section
                id="cd-panel-rules"
                role="tabpanel"
                aria-labelledby="cd-tab-rules"
              >
                <div className="cd-card">
                  <h2 style={{ marginTop: 0 }}>1. Verified 4-Stream Segregation Rules</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Statutory source:{' '}
                    <a href={NATIONAL_BASELINE_RULES.sourceUrl} target="_blank" rel="noreferrer">
                      {NATIONAL_BASELINE_RULES.sourceName}
                    </a>{' '}
                    (Verified {NATIONAL_BASELINE_RULES.lastVerified}).
                  </p>
                  <div className="cd-stream-grid">
                    {WASTE_STREAMS.map((stream) => (
                      <article key={stream.id} className="cd-meta-item">
                        <strong style={{ display: 'block', marginBottom: '0.35rem' }}>{stream.label}</strong>
                        <p style={{ margin: '0 0 0.45rem', fontSize: '0.88rem' }}>{stream.guidance}</p>
                        <small style={{ color: 'var(--text-secondary)' }}>{stream.sourceCitation}</small>
                      </article>
                    ))}
                  </div>
                </div>

                <div className="cd-card">
                  <h2 style={{ marginTop: 0 }}>2. Storage, Pickup &amp; Drop-Off Obligations</h2>
                  <h3>On-Site Storage</h3>
                  <ul className="cd-list">
                    {NATIONAL_BASELINE_RULES.storage.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                  <h3 style={{ marginTop: '1rem' }}>Pickup &amp; Authorised Drop-Off</h3>
                  <ul className="cd-list">
                    {NATIONAL_BASELINE_RULES.pickupAndDropOff.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>

                  <h3 style={{ marginTop: '1.25rem' }}>Local Municipal Parameters (Unknowns Explicitly Labelled)</h3>
                  <div className="cd-provenance-grid">
                    <div className="cd-meta-item">
                      <span className="cd-meta-label">Local User / Tipping Fee</span>
                      <span className={`cd-badge ${jurisdictionOverview.fields.feeSchedule.isKnown ? 'cd-badge-verified' : 'cd-badge-unknown'}`}>
                        <HelpCircle size={13} aria-hidden="true" />
                        {jurisdictionOverview.fields.feeSchedule.label}
                      </span>
                    </div>
                    <div className="cd-meta-item">
                      <span className="cd-meta-label">Pickup Booking Deadline</span>
                      <span className={`cd-badge ${jurisdictionOverview.fields.pickupDeadline.isKnown ? 'cd-badge-verified' : 'cd-badge-unknown'}`}>
                        <HelpCircle size={13} aria-hidden="true" />
                        {jurisdictionOverview.fields.pickupDeadline.label}
                      </span>
                    </div>
                    <div className="cd-meta-item">
                      <span className="cd-meta-label">Official Helpline / Desk Contact</span>
                      <span className={`cd-badge ${jurisdictionOverview.fields.officialContact.isKnown ? 'cd-badge-verified' : 'cd-badge-unknown'}`}>
                        <HelpCircle size={13} aria-hidden="true" />
                        {jurisdictionOverview.fields.officialContact.label}
                      </span>
                    </div>
                    <div className="cd-meta-item">
                      <span className="cd-meta-label">Grievance Channel</span>
                      <span className={`cd-badge ${jurisdictionOverview.fields.grievanceChannel.isKnown ? 'cd-badge-verified' : 'cd-badge-unknown'}`}>
                        {jurisdictionOverview.fields.grievanceChannel.label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="cd-card">
                  <h2 style={{ marginTop: 0 }}>3. Resident / Small Contractor Scale Check</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Check whether your work triggers the C&amp;D Rules 2016 Bulk Generator Waste Management Plan requirement (&gt;20 tonnes/day or &gt;300 tonnes/project in a month).
                  </p>
                  <div className="cd-form-grid">
                    <div className="cd-field">
                      <label htmlFor="cd-daily-tonnes">Estimated daily debris (tonnes/day)</label>
                      <input
                        id="cd-daily-tonnes"
                        type="number"
                        min="0"
                        step="0.5"
                        className="cd-input"
                        value={dailyTonnes}
                        onChange={(e) => setDailyTonnes(e.target.value)}
                      />
                    </div>
                    <div className="cd-field">
                      <label htmlFor="cd-total-tonnes">Estimated project total (tonnes)</label>
                      <input
                        id="cd-total-tonnes"
                        type="number"
                        min="0"
                        step="1"
                        className="cd-input"
                        value={totalProjectTonnes}
                        onChange={(e) => setTotalProjectTonnes(e.target.value)}
                      />
                    </div>
                    <div className="cd-field">
                      <label htmlFor="cd-storage-loc">Current temporary storage location</label>
                      <select
                        id="cd-storage-loc"
                        className="cd-select"
                        value={storageLocation}
                        onChange={(e) => setStorageLocation(e.target.value)}
                      >
                        <option value="within_premises">Within private plot / premises (covered)</option>
                        <option value="road_or_footpath">On footpath, street corner, or near drain</option>
                      </select>
                    </div>
                    <div className="cd-field" style={{ justifyContent: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={isSegregated}
                          onChange={(e) => setIsSegregated(e.target.checked)}
                        />
                        Segregated into 4 C&amp;D streams
                      </label>
                    </div>
                  </div>

                  {!scaleResult.valid ? (
                    <ul role="alert" className="cd-banner-error cd-list">
                      {scaleResult.errors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  ) : (
                    <div className="cd-banner-info" style={{ marginBottom: 0 }}>
                      <strong>{scaleResult.evaluation.categoryLabel}</strong>
                      <p style={{ margin: '0.35rem 0' }}>{scaleResult.evaluation.statutoryBasis}</p>
                      <ul className="cd-list">
                        {scaleResult.evaluation.actions.map((act) => (
                          <li key={act}>{act}</li>
                        ))}
                      </ul>
                      {scaleResult.evaluation.warnings.length > 0 && (
                        <div role="alert" className="cd-banner-warning" style={{ marginTop: '0.75rem', marginBottom: 0 }}>
                          <strong>Action needed:</strong>
                          <ul className="cd-list">
                            {scaleResult.evaluation.warnings.map((w) => (
                              <li key={w}>{w}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <p style={{ margin: '0.5rem 0 0', fontSize: '0.88rem' }}>
                        <strong>Applicable municipal fee:</strong> {UNKNOWN_FIELD_LABEL}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* TAB 2: AUTHORISED DROP-OFF FINDER */}
            {activeTab === 'facilities' && (
              <section
                id="cd-panel-facilities"
                role="tabpanel"
                aria-labelledby="cd-tab-facilities"
              >
                <div className="cd-card">
                  <h2 style={{ marginTop: 0 }}>Authorised C&amp;D Drop-Off &amp; Processing Facilities</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Only facilities backed by an official <code>.gov.in</code> or <code>.nic.in</code> authorisation source, permit reference, and verification date appear here. Unverified facilities are excluded rather than guessed.
                  </p>

                  <div className="cd-form-grid">
                    <div className="cd-field">
                      <label htmlFor="cd-facility-search">Filter by ward, facility name, or permit ref</label>
                      <input
                        id="cd-facility-search"
                        type="search"
                        className="cd-input"
                        placeholder="e.g., Zone 3, processing plant, permit ID"
                        value={facilityQuery}
                        onChange={(e) => setFacilityQuery(e.target.value)}
                      />
                    </div>
                    <div className="cd-field">
                      <label htmlFor="cd-stream-filter">Filter by waste stream</label>
                      <select
                        id="cd-stream-filter"
                        className="cd-select"
                        value={streamFilter}
                        onChange={(e) => setStreamFilter(e.target.value)}
                      >
                        <option value="all">All 4 C&amp;D waste streams</option>
                        {WASTE_STREAMS.map((stream) => (
                          <option key={stream.id} value={stream.id}>
                            {stream.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {facilityDirectory.rejectedUnverified.length > 0 && (
                    <p role="status" className="cd-banner-warning">
                      {facilityDirectory.rejectedUnverified.length} unverified facility record(s) were hidden because official source URL, permit evidence, or verification date was missing or invalid.
                    </p>
                  )}

                  {facilityDirectory.authorised.length === 0 ? (
                    <div role="status" className="cd-banner-warning" style={{ marginBottom: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                        <Building2 size={18} aria-hidden="true" />
                        No Verified Authorised Facilities Recorded for This Selection
                      </div>
                      <p style={{ margin: '0.5rem 0' }}>
                        No evidence-verified municipal C&amp;D drop-off site matches <strong>{jurisdictionOverview.jurisdiction.name}</strong> in this directory. Do not dump debris on open land or hire unverified haulers without a municipal receipt.
                      </p>
                      <p style={{ margin: 0 }}>
                        Check directly with{' '}
                        <a href={jurisdictionOverview.jurisdiction.sourceUrl} target="_blank" rel="noreferrer">
                          {jurisdictionOverview.jurisdiction.sourceName}
                        </a>{' '}
                        for the latest notified C&amp;D collection points.
                      </p>
                      {(facilityQuery || streamFilter !== 'all') && (
                        <div className="cd-actions-row">
                          <button
                            type="button"
                            className="cd-btn"
                            onClick={() => {
                              setFacilityQuery('');
                              setStreamFilter('all');
                            }}
                          >
                            Reset facility filters
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="cd-stream-grid">
                      {facilityDirectory.authorised.map((fac) => (
                        <article key={fac.id} className="cd-meta-item" aria-label={`Authorised facility ${fac.name}`}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <strong>{fac.name}</strong>
                            <span className="cd-badge cd-badge-verified">
                              <ShieldCheck size={13} aria-hidden="true" /> Evidence Verified
                            </span>
                          </div>
                          <p style={{ margin: '0.45rem 0', fontSize: '0.88rem' }}>
                            <strong>Ward / Zone:</strong> {fac.wardOrZone}
                            <br />
                            <strong>Authorising Body:</strong> {fac.authorisingBody}
                            <br />
                            <strong>Permit / Evidence Ref:</strong> {fac.evidenceRef}
                            <br />
                            <strong>Address / Site:</strong> {fac.dropOffAddress.label}
                            <br />
                            <strong>Tipping Fee:</strong> {fac.feeSchedule.label}
                            <br />
                            <strong>Operating Hours:</strong> {fac.operatingHours.label}
                            <br />
                            <strong>Contact:</strong> {fac.contactChannel.label}
                          </p>
                          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            Source:{' '}
                            <a href={fac.sourceUrl} target="_blank" rel="noreferrer">
                              {fac.sourceName}
                            </a>{' '}
                            • Verified {fac.verifiedAt} ({fac.freshness.label})
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* TAB 3: RECEIPT & COMPLAINT GUIDANCE */}
            {activeTab === 'guidance' && (
              <section
                id="cd-panel-guidance"
                role="tabpanel"
                aria-labelledby="cd-tab-guidance"
              >
                <div className="cd-card">
                  <h2 style={{ marginTop: 0 }}>Receipt &amp; Weighbridge Verification Checklist</h2>
                  <ul className="cd-list">
                    {NATIONAL_BASELINE_RULES.receiptGuidance.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <h3>What Every Disposal Receipt Should Show</h3>
                  <ul className="cd-list">
                    {RECEIPT_CHECKLIST_ITEMS.map((item) => (
                      <li key={item.id}>
                        <CheckCircle2 size={14} aria-hidden="true" style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} />
                        {item.label} {item.required ? '(Required)' : '(Recommended)'}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="cd-card">
                  <h2 style={{ marginTop: 0 }}>Prepare a Privacy-Minimised Grievance / Verification Note</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Nothing is transmitted from this tool. Copy the generated text and submit it through your municipal corporation’s official portal. Do not enter Aadhaar, PAN, phone numbers, emails, or bank accounts.
                  </p>
                  <form noValidate onSubmit={handlePrepareComplaint}>
                    <div className="cd-form-grid">
                      <div className="cd-field">
                        <label htmlFor="cd-issue-type">Issue type</label>
                        <select
                          id="cd-issue-type"
                          className="cd-select"
                          value={complaintForm.issueType}
                          onChange={(e) => setComplaintForm({ ...complaintForm, issueType: e.target.value })}
                        >
                          {ISSUE_TYPES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="cd-field">
                        <label htmlFor="cd-observed-date">Date observed</label>
                        <input
                          id="cd-observed-date"
                          type="date"
                          className="cd-input"
                          value={complaintForm.observedDate}
                          onChange={(e) => setComplaintForm({ ...complaintForm, observedDate: e.target.value })}
                        />
                      </div>
                      <div className="cd-field">
                        <label htmlFor="cd-complaint-stream">Primary waste stream</label>
                        <select
                          id="cd-complaint-stream"
                          className="cd-select"
                          value={complaintForm.wasteStream}
                          onChange={(e) => setComplaintForm({ ...complaintForm, wasteStream: e.target.value })}
                        >
                          {WASTE_STREAMS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="cd-field">
                        <label htmlFor="cd-complaint-receipt">Receipt / challan ref (optional)</label>
                        <input
                          id="cd-complaint-receipt"
                          type="text"
                          className="cd-input"
                          placeholder="e.g., CHL-2026-XX"
                          value={complaintForm.receiptRef}
                          onChange={(e) => setComplaintForm({ ...complaintForm, receiptRef: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="cd-field">
                      <label htmlFor="cd-complaint-landmark">Ward / public landmark (avoid personal street address)</label>
                      <input
                        id="cd-complaint-landmark"
                        type="text"
                        className="cd-input"
                        placeholder="e.g., Ward 14, near Market Bus Stop"
                        value={complaintForm.wardOrLandmark}
                        onChange={(e) => setComplaintForm({ ...complaintForm, wardOrLandmark: e.target.value })}
                      />
                    </div>

                    <div className="cd-field">
                      <label htmlFor="cd-complaint-summary">Issue description (no phone numbers or personal IDs)</label>
                      <textarea
                        id="cd-complaint-summary"
                        className="cd-textarea"
                        placeholder="Describe uncollected debris, blocked storm drain, or missing weighbridge receipt..."
                        value={complaintForm.summary}
                        onChange={(e) => setComplaintForm({ ...complaintForm, summary: e.target.value })}
                      />
                    </div>

                    <button type="submit" className="cd-btn cd-btn-primary">
                      <FileText size={16} aria-hidden="true" />
                      Prepare grievance note
                    </button>
                  </form>

                  {complaintDraft && !complaintDraft.ok && (
                    <ul role="alert" className="cd-banner-error cd-list" style={{ marginTop: '1rem', marginBottom: 0 }}>
                      {complaintDraft.errors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  )}

                  {complaintDraft?.ok && (
                    <div style={{ marginTop: '1rem' }}>
                      <div className="cd-field">
                        <label htmlFor="cd-complaint-output">Prepared grievance note (read-only)</label>
                        <textarea
                          id="cd-complaint-output"
                          readOnly
                          rows={8}
                          className="cd-textarea"
                          value={complaintDraft.text}
                        />
                      </div>
                      <div className="cd-actions-row">
                        <button type="button" className="cd-btn" onClick={handleCopyDraft}>
                          <ClipboardCopy size={16} aria-hidden="true" />
                          Copy note
                        </button>
                        {copyFeedback && <span role="status">{copyFeedback}</span>}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* TAB 4: MINIMISED LOCAL DISPOSAL & RECEIPT LOG */}
            {activeTab === 'records' && (
              <section
                id="cd-panel-records"
                role="tabpanel"
                aria-labelledby="cd-tab-records"
              >
                <div className="cd-card">
                  <h2 style={{ marginTop: 0 }}>My Minimised Disposal &amp; Receipt Log</h2>
                  <div className="cd-banner-info">
                    <strong>Data Minimisation &amp; Control:</strong> Only save project/site labels, ward names, waste streams, and masked receipt numbers here. Never enter personal names, phone numbers, emails, Aadhaar, PAN, or bank details. You can edit (correct) or delete any record at any time.
                  </div>

                  <div className="cd-actions-row" style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={storageConsent}
                        onChange={(e) => handleToggleConsent(e.target.checked)}
                      />
                      Allow local browser storage for my C&amp;D disposal &amp; receipt logs
                    </label>
                    {storageConsent && storedRecords.length > 0 && (
                      <button
                        type="button"
                        className="cd-btn cd-btn-danger"
                        onClick={handleClearAllRecords}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Delete all records
                      </button>
                    )}
                  </div>

                  {recordStatusMsg && (
                    <p role="status" className="cd-banner-info">
                      {recordStatusMsg}
                    </p>
                  )}

                  <form noValidate onSubmit={handleSaveOrUpdateRecord}>
                    <div className="cd-form-grid">
                      <div className="cd-field">
                        <label htmlFor="cd-rec-label">Project / site label (non-personal)</label>
                        <input
                          id="cd-rec-label"
                          type="text"
                          className="cd-input"
                          placeholder="e.g., Bathroom renovation batch 1"
                          value={recordForm.siteLabel}
                          onChange={(e) => setRecordForm({ ...recordForm, siteLabel: e.target.value })}
                        />
                        {recordErrors.siteLabel && <span className="cd-error-text">{recordErrors.siteLabel}</span>}
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-ward">Ward or neighbourhood (no street address)</label>
                        <input
                          id="cd-rec-ward"
                          type="text"
                          className="cd-input"
                          placeholder="e.g., Ward 14 East"
                          value={recordForm.wardOrArea}
                          onChange={(e) => setRecordForm({ ...recordForm, wardOrArea: e.target.value })}
                        />
                        {recordErrors.wardOrArea && <span className="cd-error-text">{recordErrors.wardOrArea}</span>}
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-stream">Waste stream</label>
                        <select
                          id="cd-rec-stream"
                          className="cd-select"
                          value={recordForm.wasteStream}
                          onChange={(e) => setRecordForm({ ...recordForm, wasteStream: e.target.value })}
                        >
                          {WASTE_STREAMS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-qty">Estimated quantity</label>
                        <input
                          id="cd-rec-qty"
                          type="text"
                          className="cd-input"
                          placeholder="e.g., 12 sacks / ~0.5 tonne"
                          value={recordForm.quantityEstimate}
                          onChange={(e) => setRecordForm({ ...recordForm, quantityEstimate: e.target.value })}
                        />
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-mode">Pickup / drop-off mode</label>
                        <select
                          id="cd-rec-mode"
                          className="cd-select"
                          value={recordForm.disposalMode}
                          onChange={(e) => setRecordForm({ ...recordForm, disposalMode: e.target.value })}
                        >
                          {DISPOSAL_MODES.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-facility">Facility or ULB service name</label>
                        <input
                          id="cd-rec-facility"
                          type="text"
                          className="cd-input"
                          placeholder="e.g., Pending ULB confirmation"
                          value={recordForm.facilityName}
                          onChange={(e) => setRecordForm({ ...recordForm, facilityName: e.target.value })}
                        />
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-ref">Receipt / challan reference</label>
                        <input
                          id="cd-rec-ref"
                          type="text"
                          className="cd-input"
                          placeholder="e.g., REC-2026-091"
                          value={recordForm.receiptRef}
                          onChange={(e) => setRecordForm({ ...recordForm, receiptRef: e.target.value })}
                        />
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-date">Record date</label>
                        <input
                          id="cd-rec-date"
                          type="date"
                          className="cd-input"
                          value={recordForm.recordedDate}
                          onChange={(e) => setRecordForm({ ...recordForm, recordedDate: e.target.value })}
                        />
                        {recordErrors.recordedDate && <span className="cd-error-text">{recordErrors.recordedDate}</span>}
                      </div>

                      <div className="cd-field">
                        <label htmlFor="cd-rec-status">Status</label>
                        <select
                          id="cd-rec-status"
                          className="cd-select"
                          value={recordForm.status}
                          onChange={(e) => setRecordForm({ ...recordForm, status: e.target.value })}
                        >
                          {RECORD_STATUS_OPTIONS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="cd-field">
                      <label htmlFor="cd-rec-notes">Notes (no personal details)</label>
                      <textarea
                        id="cd-rec-notes"
                        className="cd-textarea"
                        value={recordForm.notes}
                        onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
                      />
                    </div>

                    {(recordErrors._form || recordErrors.pii) && (
                      <div role="alert" className="cd-banner-error">
                        {recordErrors.pii || recordErrors._form}
                      </div>
                    )}

                    <div className="cd-actions-row">
                      <button type="submit" className="cd-btn cd-btn-primary">
                        {editingRecordId ? 'Save correction' : 'Save local record'}
                      </button>
                      {editingRecordId && (
                        <button
                          type="button"
                          className="cd-btn"
                          onClick={() => {
                            setEditingRecordId(null);
                            setRecordForm(EMPTY_RECORD_FORM);
                            setRecordErrors({});
                          }}
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>
                  </form>

                  <h3 style={{ marginTop: '1.5rem' }}>Saved Records ({storedRecords.length})</h3>
                  {!storageConsent ? (
                    <p style={{ color: 'var(--text-secondary)' }}>
                      Local storage is turned off. Enable consent above to save, correct, or delete C&amp;D disposal records in this browser.
                    </p>
                  ) : storedRecords.length === 0 ? (
                    <p style={{ color: 'var(--text-secondary)' }}>
                      No disposal or receipt records saved yet.
                    </p>
                  ) : (
                    <div className="cd-stream-grid">
                      {storedRecords.map((rec) => (
                        <article key={rec.id} className="cd-meta-item" aria-label={`Saved record ${rec.siteLabel}`}>
                          <strong>{rec.siteLabel}</strong>
                          <p style={{ margin: '0.35rem 0', fontSize: '0.88rem' }}>
                            <strong>Ward:</strong> {rec.wardOrArea}
                            <br />
                            <strong>Stream:</strong> {WASTE_STREAMS.find((w) => w.id === rec.wasteStream)?.label || rec.wasteStream}
                            <br />
                            <strong>Quantity:</strong> {rec.quantityEstimate}
                            <br />
                            <strong>Facility / Mode:</strong> {rec.facilityName}
                            <br />
                            <strong>Receipt Ref:</strong> {rec.receiptRef || 'None recorded'}
                            <br />
                            <strong>Date:</strong> {rec.recordedDate} •{' '}
                            <strong>Status:</strong>{' '}
                            {RECORD_STATUS_OPTIONS.find((s) => s.id === rec.status)?.label || rec.status}
                          </p>
                          {rec.notes && <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem' }}>{rec.notes}</p>}
                          <div className="cd-actions-row">
                            <button
                              type="button"
                              className="cd-btn"
                              onClick={() => handleStartEditRecord(rec)}
                            >
                              <Edit3 size={15} aria-hidden="true" />
                              Correct
                            </button>
                            <button
                              type="button"
                              className="cd-btn cd-btn-danger"
                              onClick={() => handleDeleteSingleRecord(rec.id)}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )}

        <p style={{ marginTop: '1.25rem' }}>
          <Link to="/">Back to home</Link> · <Link to="/waste-collection">Waste collection notices</Link> ·{' '}
          <Link to="/solid-waste-workspace">Solid waste &amp; NGT workspace</Link>
        </p>
      </div>
    </div>
  );
}
