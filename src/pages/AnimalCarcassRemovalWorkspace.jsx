import { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  FileCheck2,
  PhoneCall,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import {
  CARCASS_ANIMAL_CATEGORIES,
  CARCASS_REQUEST_STAGES,
  NON_CONTACT_HYGIENE_PRECAUTIONS,
  PUBLIC_SPACE_TYPES,
  ROAD_SAFETY_RISK_LEVELS,
  STATUTORY_SANITATION_BASELINE,
  UNVERIFIED_AUTHORITY_ID,
  VERIFIED_CARCASS_REMOVAL_AUTHORITIES,
} from '../data/animalCarcassAuthorities.js';
import {
  CARCASS_STATUSES,
  DISPOSAL_CONFIRMATION_METHODS,
  buildCompletionReceiptText,
  confirmCarcassRemoval,
  correctCarcassRemovalRequest,
  createCarcassRemovalRequest,
  evaluateAuthorityVerification,
  filterCarcassRequests,
  getAuthorityById,
  recordCarcassAcknowledgement,
  recordRemovalDispatch,
  reopenCarcassRequest,
  summarizeCarcassRequests,
} from '../services/animalCarcassRemovalService.js';
import {
  deleteCarcassRequestFromStorage,
  exportCarcassRequestsJson,
  grantCarcassStorageConsent,
  loadCarcassStorageEnvelope,
  upsertCarcassRequestInStorage,
  withdrawCarcassStorageConsent,
} from '../services/animalCarcassRemovalStorage.js';
import { safeHttpUrl, safeTelHref } from '../utils/safeContent.js';
import './AnimalCarcassRemovalWorkspace.css';

const TABS = [
  { id: 'report', label: 'Report Carcass & Safety' },
  { id: 'track', label: 'Track & Completion Receipt' },
  { id: 'authorities', label: 'Verified Municipal Contacts' },
];

const DEFAULT_FILTERS = {
  query: '',
  stage: 'all',
  roadSafetyRisk: 'all',
};

function currentLocalDateTime() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function formatDateTime(iso) {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  try {
    return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return d.toISOString();
  }
}

function labelForAnimal(id) {
  return CARCASS_ANIMAL_CATEGORIES.find((c) => c.id === id)?.label || id;
}

function labelForRisk(id) {
  return ROAD_SAFETY_RISK_LEVELS.find((r) => r.id === id)?.label || id;
}

function labelForSpace(id) {
  return PUBLIC_SPACE_TYPES.find((s) => s.id === id)?.label || id;
}

function labelForStage(id) {
  return CARCASS_REQUEST_STAGES.find((s) => s.id === id)?.label || id;
}

function buildInitialForm() {
  return {
    jurisdictionId: VERIFIED_CARCASS_REMOVAL_AUTHORITIES[0].id,
    customJurisdiction: '',
    wardOrLocality: '',
    publicLandmark: '',
    spaceType: PUBLIC_SPACE_TYPES[0].id,
    animalCategory: CARCASS_ANIMAL_CATEGORIES[0].id,
    roadSafetyRisk: ROAD_SAFETY_RISK_LEVELS[0].id,
    observedAt: currentLocalDateTime(),
    observationNotes: '',
    nonContactAcknowledged: false,
  };
}

function AuthorityContactPanel({ authority }) {
  const verification = evaluateAuthorityVerification(authority);
  const sourceHref = safeHttpUrl(authority.officialSource?.url || '');
  const isUnverified = verification.status === 'unverified';
  const badgeClass =
    verification.status === 'verified'
      ? 'acr-badge acr-badge--verified'
      : verification.status === 'needs_reverification'
        ? 'acr-badge acr-badge--warn'
        : 'acr-badge acr-badge--unverified';

  return (
    <section className="acr-card" aria-label={`Response contact for ${authority.name}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div>
          <h3>{authority.name}</h3>
          <p className="acr-help">{authority.jurisdiction}</p>
        </div>
        <span className={badgeClass}>{verification.label}</span>
      </div>

      {isUnverified ? (
        <div className="acr-alert" role="note">
          <strong>Unverified Municipal Authority:</strong> This repository does not have a verified local
          carcass-removal circular for this municipality. Verify official helplines on your municipal
          corporation&apos;s <code>.gov.in</code> or <code>.nic.in</code> portal, or call Swachhata Helpline 1969 (urban areas).
        </div>
      ) : null}

      <ul className="acr-channel-list">
        {(authority.channels || []).map((ch) => {
          const telHref = safeTelHref(ch.phone || '');
          const portalHref = safeHttpUrl(ch.url || '');
          return (
            <li key={`${authority.id}-${ch.name}`} className="acr-channel-item">
              <strong>{ch.name}</strong>
              <span className="acr-help">{ch.notes}</span>
              <div className="acr-channel-actions">
                {telHref ? (
                  <a className="acr-btn acr-btn--primary acr-link" href={telHref}>
                    <PhoneCall size={16} aria-hidden="true" />
                    Call {ch.phone}
                  </a>
                ) : null}
                {portalHref ? (
                  <a className="acr-btn acr-link" href={portalHref} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={16} aria-hidden="true" />
                    Official Portal
                  </a>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="acr-help" style={{ display: 'grid', gap: '0.35rem' }}>
        <div>
          <strong>Source:</strong>{' '}
          {sourceHref ? (
            <a className="acr-link" href={sourceHref} target="_blank" rel="noopener noreferrer">
              {authority.officialSource?.name || sourceHref}
            </a>
          ) : (
            <span>{authority.officialSource?.name || 'Not verified'}</span>
          )}
          {authority.officialSource?.lastVerified ? (
            <span> (Verified: {authority.officialSource.lastVerified})</span>
          ) : null}
        </div>
        <div>
          <strong>Turnaround SLA:</strong> {authority.slaDisclosure}
        </div>
        <div>
          <strong>Fee Disclosure:</strong> {authority.feeDisclosure}
        </div>
      </div>
    </section>
  );
}

export default function AnimalCarcassRemovalWorkspace({
  authorities = VERIFIED_CARCASS_REMOVAL_AUTHORITIES,
  storage,
  onPrint,
} = {}) {
  const initialEnvelope = useMemo(() => loadCarcassStorageEnvelope(storage), [storage]);

  const [activeTab, setActiveTab] = useState('report');
  const [requests, setRequests] = useState(() => initialEnvelope.requests || []);
  const [storageConsent, setStorageConsent] = useState(() => initialEnvelope.consent === true);
  const [statusMessage, setStatusMessage] = useState('');
  const [form, setForm] = useState(() => buildInitialForm());
  const [formErrors, setFormErrors] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const [activeAction, setActiveAction] = useState(null);
  const [actionErrors, setActionErrors] = useState([]);
  const [printablePreview, setPrintablePreview] = useState('');

  const [ackForm, setAckForm] = useState({ docketReference: '', channelUsed: '', note: '' });
  const [dispatchForm, setDispatchForm] = useState({ crewReference: '', dispatchNote: '' });
  const [confirmForm, setConfirmForm] = useState({
    removalVerified: false,
    sanitizationConfirmed: false,
    crewOrUnitRef: '',
    disposalMethod: DISPOSAL_CONFIRMATION_METHODS[0].id,
    confirmationNotes: '',
  });
  const [reopenReason, setReopenReason] = useState('');
  const [editForm, setEditForm] = useState({
    wardOrLocality: '',
    publicLandmark: '',
    spaceType: PUBLIC_SPACE_TYPES[0].id,
    animalCategory: CARCASS_ANIMAL_CATEGORIES[0].id,
    roadSafetyRisk: ROAD_SAFETY_RISK_LEVELS[0].id,
    observationNotes: '',
  });

  const tabRefs = useRef([]);

  const selectedAuthority = useMemo(
    () => getAuthorityById(form.jurisdictionId, authorities),
    [form.jurisdictionId, authorities]
  );

  const selectedAnimal = useMemo(
    () => CARCASS_ANIMAL_CATEGORIES.find((c) => c.id === form.animalCategory) || CARCASS_ANIMAL_CATEGORIES[0],
    [form.animalCategory]
  );

  const selectedRisk = useMemo(
    () => ROAD_SAFETY_RISK_LEVELS.find((r) => r.id === form.roadSafetyRisk) || ROAD_SAFETY_RISK_LEVELS[0],
    [form.roadSafetyRisk]
  );

  const summary = useMemo(() => summarizeCarcassRequests(requests), [requests]);
  const filteredRequests = useMemo(() => filterCarcassRequests(requests, filters), [requests, filters]);

  const persistRequestIfConsented = (nextRequest) => {
    if (!storageConsent) return { persisted: false, reason: 'IN_MEMORY_ONLY' };
    const result = upsertCarcassRequestInStorage(nextRequest, storage);
    return { persisted: result.saved, reason: result.reason };
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleEnableStorageConsent = () => {
    const result = grantCarcassStorageConsent(requests, storage);
    if (result.saved) {
      setStorageConsent(true);
      setStatusMessage('Device storage enabled. Sanitized requests and completion receipts are saved locally.');
    } else {
      setStatusMessage('Could not enable local browser storage; requests remain active in memory for this session.');
    }
  };

  const handleWithdrawConsent = () => {
    withdrawCarcassStorageConsent(storage);
    setStorageConsent(false);
    setRequests([]);
    setPrintablePreview('');
    setActiveAction(null);
    setStatusMessage('Local storage consent withdrawn and all stored requests cleared from this device.');
  };

  const handleCreateRequest = (event) => {
    event.preventDefault();
    setFormErrors([]);

    const result = createCarcassRemovalRequest(form, { authorities });
    if (!result.ok) {
      setFormErrors(result.errors);
      return;
    }

    const nextList = [result.request, ...requests];
    setRequests(nextList);
    const saveState = persistRequestIfConsented(result.request);
    setForm(buildInitialForm());
    setActiveTab('track');
    setStatusMessage(
      saveState.persisted
        ? `Request ${result.request.trackingCode} logged without sign-in and saved on this device. Contact the municipal helpline below to obtain your docket number.`
        : `Request ${result.request.trackingCode} logged for this session without sign-in (precise location omitted). Enable device storage if you want to save it across reloads.`
    );
  };

  const openActionPanel = (requestId, type, reqObj) => {
    setActionErrors([]);
    setActiveAction({ requestId, type });
    if (type === 'acknowledge') {
      setAckForm({
        docketReference: '',
        channelUsed: reqObj.authoritySnapshot?.primaryHelpline ? `Helpline ${reqObj.authoritySnapshot.primaryHelpline}` : '',
        note: '',
      });
    } else if (type === 'dispatch') {
      setDispatchForm({ crewReference: '', dispatchNote: '' });
    } else if (type === 'confirm') {
      setConfirmForm({
        removalVerified: false,
        sanitizationConfirmed: false,
        crewOrUnitRef: reqObj.milestones?.removalDispatched?.crewReference || '',
        disposalMethod: DISPOSAL_CONFIRMATION_METHODS[0].id,
        confirmationNotes: '',
      });
    } else if (type === 'reopen') {
      setReopenReason('');
    } else if (type === 'edit') {
      setEditForm({
        wardOrLocality: reqObj.approximateLocation?.wardOrLocality || '',
        publicLandmark: reqObj.approximateLocation?.publicLandmark || '',
        spaceType: reqObj.approximateLocation?.spaceType || PUBLIC_SPACE_TYPES[0].id,
        animalCategory: reqObj.animalCategory || CARCASS_ANIMAL_CATEGORIES[0].id,
        roadSafetyRisk: reqObj.roadSafetyRisk || ROAD_SAFETY_RISK_LEVELS[0].id,
        observationNotes: reqObj.observationNotes || '',
      });
    }
  };

  const applyRequestUpdate = (updatedRequest, successText) => {
    setRequests((prev) => prev.map((item) => (item.id === updatedRequest.id ? updatedRequest : item)));
    persistRequestIfConsented(updatedRequest);
    setActiveAction(null);
    setActionErrors([]);
    setStatusMessage(successText);
  };

  const handleSubmitAcknowledge = (reqObj) => {
    const res = recordCarcassAcknowledgement(reqObj, ackForm);
    if (!res.ok) {
      setActionErrors(res.errors);
      return;
    }
    applyRequestUpdate(res.request, `Acknowledgement recorded for ${res.request.trackingCode} (Docket ${res.request.milestones.acknowledged.docketReference}).`);
  };

  const handleSubmitDispatch = (reqObj) => {
    const res = recordRemovalDispatch(reqObj, dispatchForm);
    if (!res.ok) {
      setActionErrors(res.errors);
      return;
    }
    applyRequestUpdate(res.request, `Removal crew dispatch recorded for ${res.request.trackingCode}.`);
  };

  const handleSubmitConfirm = (reqObj) => {
    const res = confirmCarcassRemoval(reqObj, confirmForm);
    if (!res.ok) {
      setActionErrors(res.errors);
      return;
    }
    setPrintablePreview(buildCompletionReceiptText(res.request));
    applyRequestUpdate(
      res.request,
      `Removal confirmed for ${res.request.trackingCode}. Completion Receipt ${res.request.completionReceipt.receiptId} issued.`
    );
  };

  const handleSubmitReopen = (reqObj) => {
    const res = reopenCarcassRequest(reqObj, { reason: reopenReason });
    if (!res.ok) {
      setActionErrors(res.errors);
      return;
    }
    applyRequestUpdate(res.request, `Request ${res.request.trackingCode} reopened for municipal follow-up.`);
  };

  const handleSubmitEdit = (reqObj) => {
    const res = correctCarcassRemovalRequest(reqObj, editForm);
    if (!res.ok) {
      setActionErrors(res.errors);
      return;
    }
    applyRequestUpdate(res.request, `Approximate public details updated for ${res.request.trackingCode}.`);
  };

  const handleDeleteRequest = (requestId, trackingCode) => {
    setRequests((prev) => prev.filter((item) => item.id !== requestId));
    if (storageConsent) {
      deleteCarcassRequestFromStorage(requestId, storage);
    }
    if (activeAction?.requestId === requestId) {
      setActiveAction(null);
    }
    setStatusMessage(`Request ${trackingCode} deleted from this session.`);
  };

  const handleCopyReceipt = async (reqObj) => {
    const text = buildCompletionReceiptText(reqObj);
    setPrintablePreview(text);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setStatusMessage(`Receipt summary for ${reqObj.trackingCode} copied to clipboard.`);
      } else {
        setStatusMessage(`Clipboard unavailable; plain-text receipt displayed below for ${reqObj.trackingCode}.`);
      }
    } catch {
      setStatusMessage(`Clipboard unavailable; plain-text receipt displayed below for ${reqObj.trackingCode}.`);
    }
  };

  const handlePrintReceipt = (reqObj) => {
    const text = buildCompletionReceiptText(reqObj);
    setPrintablePreview(text);
    try {
      if (typeof onPrint === 'function') {
        onPrint(text, reqObj);
        return;
      }
      if (typeof window !== 'undefined' && typeof window.print === 'function') {
        window.print();
        return;
      }
      setStatusMessage(`Print dialog unavailable; plain-text receipt is shown below for ${reqObj.trackingCode}.`);
    } catch {
      setStatusMessage(`Print dialog unavailable; plain-text receipt is shown below for ${reqObj.trackingCode}.`);
    }
  };

  const handleExportJson = () => {
    const json = exportCarcassRequestsJson(requests);
    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'animal-carcass-removal-receipts.json';
      anchor.click();
      URL.revokeObjectURL(url);
      setStatusMessage('Exported sanitized carcass removal requests and completion receipts as JSON.');
    } catch {
      setStatusMessage('Could not trigger JSON download in this browser environment.');
    }
  };

  const officialBaselineUrl = safeHttpUrl(STATUTORY_SANITATION_BASELINE.sourceUrl);

  return (
    <main className="acr-workspace">
      <div className="acr-container">
        <StandardPageHeader
          eyebrow="Municipal Sanitation & Road Safety"
          eyebrowIcon={<ShieldAlert size={16} aria-hidden="true" />}
          badgeText="No Sign-In Required"
          badgeType="accent"
          title="Municipal Animal Carcass Removal Request & Completion Receipt"
          subtitle="Report a deceased animal on a public road or space using only an approximate location, reach the verified municipal response desk, follow non-contact hygiene precautions, and track removal through a completion receipt."
        />

        {/* Mandatory Non-Contact Safety Warning */}
        <section className="acr-banner acr-banner--danger" aria-label="Critical non-contact safety warning">
          <AlertOctagon size={24} color="#dc2626" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>DO NOT TOUCH, LIFT, DRAG, OR MOVE THE CARCASS.</strong>{' '}
            Residents are never required to handle or move a deceased animal. Leave removal strictly to trained municipal
            sanitation or veterinary crews. Keep children, pedestrians, and pets away; if the carcass blocks moving
            traffic, stay off the carriageway and alert Emergency <strong>112</strong> alongside the municipal control room.
          </div>
        </section>

        {/* Privacy & No-Login Guarantee */}
        <section className="acr-banner acr-banner--privacy" aria-label="Privacy and no-login boundary">
          <ShieldCheck size={22} color="var(--accent-main, #2563eb)" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Privacy &amp; Access Boundary:</strong> You can log and track a request{' '}
            <strong>without signing in</strong>. Never enter your residential flat/house number, exact GPS coordinates,
            phone number, email, or Aadhaar/PAN—no precise reporter location is collected or shared publicly.
          </div>
        </section>

        {/* Consent-Gated Local Storage Bar */}
        <section className="acr-banner acr-banner--consent" aria-label="Device storage controls">
          <div>
            <strong>Device Storage:</strong>{' '}
            {storageConsent
              ? 'Enabled (sanitized approximate location, docket refs, and completion receipts stay on this device).'
              : 'Session-only by default (nothing is written to browser storage unless you opt in).'}
          </div>
          <div className="acr-banner__actions">
            {!storageConsent ? (
              <button type="button" className="acr-btn acr-btn--primary" onClick={handleEnableStorageConsent}>
                Save Requests on This Device
              </button>
            ) : (
              <>
                <button type="button" className="acr-btn" onClick={handleExportJson} disabled={requests.length === 0}>
                  <Download size={16} aria-hidden="true" />
                  Export JSON
                </button>
                <button type="button" className="acr-btn acr-btn--danger" onClick={handleWithdrawConsent}>
                  <Trash2 size={16} aria-hidden="true" />
                  Delete All &amp; Withdraw Consent
                </button>
              </>
            )}
          </div>
        </section>

        {statusMessage ? (
          <div className="acr-status-notice" role="status" aria-live="polite">
            {statusMessage}
          </div>
        ) : null}

        {/* Summary Strip */}
        <section className="acr-summary-strip" aria-label="Request summary">
          <div className="acr-stat-card">
            <span className="acr-stat-card__label">Logged Requests</span>
            <span className="acr-stat-card__value">{summary.total}</span>
          </div>
          <div className="acr-stat-card">
            <span className="acr-stat-card__label">Active Traffic Hazards</span>
            <span className="acr-stat-card__value">{summary.criticalHazards}</span>
          </div>
          <div className="acr-stat-card">
            <span className="acr-stat-card__label">Awaiting Removal</span>
            <span className="acr-stat-card__value">{summary.awaitingRemoval}</span>
          </div>
          <div className="acr-stat-card">
            <span className="acr-stat-card__label">Completion Receipts Issued</span>
            <span className="acr-stat-card__value">{summary.receiptsIssued}</span>
          </div>
        </section>

        {/* Accessible Tabs */}
        <div className="acr-tablist" role="tablist" aria-label="Carcass removal workflow sections">
          {TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`acr-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`acr-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                className="acr-tab"
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {tab.label}
                {tab.id === 'track' ? ` (${requests.length})` : ''}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Report Form + Non-Contact Precautions + Selected Authority Contact */}
        {activeTab === 'report' ? (
          <div
            id="acr-panel-report"
            role="tabpanel"
            aria-labelledby="acr-tab-report"
            className="acr-grid-layout"
          >
            <form className="acr-card" onSubmit={handleCreateRequest} noValidate>
              <h2>Log Public-Space Carcass Removal Request</h2>
              <p className="acr-help">
                No sign-in needed. Provide only an approximate public location so sanitation crews can reach the spot
                without exposing your home address or contact details.
              </p>

              {formErrors.length > 0 ? (
                <div className="acr-alert" role="alert">
                  <strong>Please fix the following before logging the request:</strong>
                  <ul>
                    {formErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="acr-form-grid">
                <div className="acr-field acr-field--full">
                  <label htmlFor="acr-jurisdiction">Municipal Authority / Urban Local Body</label>
                  <select
                    id="acr-jurisdiction"
                    value={form.jurisdictionId}
                    onChange={(e) => setForm((prev) => ({ ...prev, jurisdictionId: e.target.value }))}
                  >
                    {authorities.map((auth) => (
                      <option key={auth.id} value={auth.id}>
                        {auth.name}
                      </option>
                    ))}
                  </select>
                </div>

                {form.jurisdictionId === UNVERIFIED_AUTHORITY_ID ? (
                  <div className="acr-field acr-field--full">
                    <label htmlFor="acr-custom-jurisdiction">Municipality / Panchayat Name</label>
                    <input
                      id="acr-custom-jurisdiction"
                      type="text"
                      placeholder="e.g., Lucknow Municipal Corporation"
                      value={form.customJurisdiction}
                      onChange={(e) => setForm((prev) => ({ ...prev, customJurisdiction: e.target.value }))}
                    />
                  </div>
                ) : null}

                <div className="acr-field">
                  <label htmlFor="acr-ward">Approximate Ward / Zone / Locality</label>
                  <input
                    id="acr-ward"
                    type="text"
                    placeholder="e.g., Ward 42 / Indiranagar Stage 2"
                    value={form.wardOrLocality}
                    onChange={(e) => setForm((prev) => ({ ...prev, wardOrLocality: e.target.value }))}
                  />
                  <span className="acr-help">Approximate area only — do not enter house or flat numbers.</span>
                </div>

                <div className="acr-field">
                  <label htmlFor="acr-space-type">Public Space Type</label>
                  <select
                    id="acr-space-type"
                    value={form.spaceType}
                    onChange={(e) => setForm((prev) => ({ ...prev, spaceType: e.target.value }))}
                  >
                    {PUBLIC_SPACE_TYPES.map((space) => (
                      <option key={space.id} value={space.id}>
                        {space.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="acr-field acr-field--full">
                  <label htmlFor="acr-landmark">Approximate Public Road / Civic Landmark</label>
                  <input
                    id="acr-landmark"
                    type="text"
                    placeholder="e.g., 100 Feet Road near metro pillar 84 (westbound side)"
                    value={form.publicLandmark}
                    onChange={(e) => setForm((prev) => ({ ...prev, publicLandmark: e.target.value }))}
                  />
                  <span className="acr-help">
                    Use a street name, junction, bus stop, or park gate. GPS coordinates and house/door numbers are blocked.
                  </span>
                </div>

                <div className="acr-field">
                  <label htmlFor="acr-animal-category">Animal Category</label>
                  <select
                    id="acr-animal-category"
                    value={form.animalCategory}
                    onChange={(e) => setForm((prev) => ({ ...prev, animalCategory: e.target.value }))}
                  >
                    {CARCASS_ANIMAL_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  <span className="acr-help">{selectedAnimal.specialAdvisory}</span>
                </div>

                <div className="acr-field">
                  <label htmlFor="acr-road-risk">Immediate Road-Safety Risk</label>
                  <select
                    id="acr-road-risk"
                    value={form.roadSafetyRisk}
                    onChange={(e) => setForm((prev) => ({ ...prev, roadSafetyRisk: e.target.value }))}
                  >
                    {ROAD_SAFETY_RISK_LEVELS.map((risk) => (
                      <option key={risk.id} value={risk.id}>
                        {risk.label}
                      </option>
                    ))}
                  </select>
                  <span className="acr-help">{selectedRisk.immediateGuidance}</span>
                </div>

                <div className="acr-field">
                  <label htmlFor="acr-observed-at">Time First Observed</label>
                  <input
                    id="acr-observed-at"
                    type="datetime-local"
                    value={form.observedAt}
                    onChange={(e) => setForm((prev) => ({ ...prev, observedAt: e.target.value }))}
                  />
                </div>

                <div className="acr-field acr-field--full">
                  <label htmlFor="acr-notes">Public Condition / Access Notes (Optional)</label>
                  <textarea
                    id="acr-notes"
                    placeholder="e.g., Left edge of service road near pedestrian footbridge; visible from main turn."
                    value={form.observationNotes}
                    onChange={(e) => setForm((prev) => ({ ...prev, observationNotes: e.target.value }))}
                  />
                  <span className="acr-help">
                    Do not include phone numbers, emails, Aadhaar, PAN, or personal addresses.
                  </span>
                </div>

                <div className="acr-field acr-field--full">
                  <div className="acr-checkbox-row">
                    <input
                      id="acr-non-contact-pledge"
                      type="checkbox"
                      checked={form.nonContactAcknowledged}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, nonContactAcknowledged: e.target.checked }))
                      }
                    />
                    <label htmlFor="acr-non-contact-pledge">
                      <strong>Safety confirmation:</strong> I understand I must <strong>NOT touch, lift, drag, or move</strong>{' '}
                      the carcass, and I have entered only an approximate public location.
                    </label>
                  </div>
                </div>
              </div>

              <div className="acr-actions-row">
                <button type="submit" className="acr-btn acr-btn--primary">
                  <ClipboardCheck size={18} aria-hidden="true" />
                  Log Removal Request (No Sign-In)
                </button>
              </div>
            </form>

            <div style={{ display: 'grid', gap: '1.25rem' }}>
              <AuthorityContactPanel authority={selectedAuthority} />

              <section className="acr-card" aria-label="Non-contact hygiene precautions">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertTriangle size={20} color="#b45309" aria-hidden="true" />
                  <h2>Non-Contact Hygiene &amp; Safety Precautions</h2>
                </div>
                <p className="acr-help">
                  Follow these precautions without touching or moving the animal:
                </p>
                <ul className="acr-precaution-list">
                  {NON_CONTACT_HYGIENE_PRECAUTIONS.map((item) => (
                    <li key={item.id} className="acr-precaution-item">
                      <strong>{item.title}</strong>
                      <span className="acr-help">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        ) : null}

        {/* Tab 2: Track Acknowledgement, Removal Confirmation & Completion Receipt */}
        {activeTab === 'track' ? (
          <div
            id="acr-panel-track"
            role="tabpanel"
            aria-labelledby="acr-tab-track"
            style={{ display: 'grid', gap: '1rem' }}
          >
            <section className="acr-card" aria-label="Filter logged requests">
              <h2>Track Acknowledgement, Removal &amp; Completion Receipts</h2>
              <div className="acr-filter-bar">
                <div className="acr-field">
                  <label htmlFor="acr-filter-query">Search Tracking Code, Ward, Landmark, or Receipt ID</label>
                  <input
                    id="acr-filter-query"
                    type="search"
                    placeholder="Search ACR-..., docket, ward, or RCP-..."
                    value={filters.query}
                    onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                  />
                </div>
                <div className="acr-field">
                  <label htmlFor="acr-filter-stage">Stage</label>
                  <select
                    id="acr-filter-stage"
                    value={filters.stage}
                    onChange={(e) => setFilters((prev) => ({ ...prev, stage: e.target.value }))}
                  >
                    <option value="all">All stages</option>
                    {CARCASS_REQUEST_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="acr-field">
                  <label htmlFor="acr-filter-risk">Road-Safety Risk</label>
                  <select
                    id="acr-filter-risk"
                    value={filters.roadSafetyRisk}
                    onChange={(e) => setFilters((prev) => ({ ...prev, roadSafetyRisk: e.target.value }))}
                  >
                    <option value="all">All risk levels</option>
                    {ROAD_SAFETY_RISK_LEVELS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {filteredRequests.length === 0 ? (
              <section className="acr-card">
                <p style={{ margin: 0 }}>
                  {requests.length === 0
                    ? 'No carcass removal requests logged yet. Use the "Report Carcass & Safety" tab to log an approximate public location without signing in.'
                    : 'No logged requests match your current filters.'}
                </p>
              </section>
            ) : (
              <ul className="acr-report-list">
                {filteredRequests.map((reqObj) => {
                  const isCritical = reqObj.roadSafetyRisk === 'active_traffic_obstruction';
                  const currentAction =
                    activeAction?.requestId === reqObj.id ? activeAction.type : null;
                  const canAcknowledge =
                    reqObj.stage === CARCASS_STATUSES.SUBMITTED ||
                    reqObj.stage === CARCASS_STATUSES.REOPENED;
                  const canDispatch =
                    reqObj.stage === CARCASS_STATUSES.SUBMITTED ||
                    reqObj.stage === CARCASS_STATUSES.ACKNOWLEDGED ||
                    reqObj.stage === CARCASS_STATUSES.REOPENED;
                  const canConfirm =
                    reqObj.stage === CARCASS_STATUSES.ACKNOWLEDGED ||
                    reqObj.stage === CARCASS_STATUSES.REMOVAL_DISPATCHED ||
                    reqObj.stage === CARCASS_STATUSES.REOPENED;
                  const canReopen = reqObj.stage !== CARCASS_STATUSES.SUBMITTED;

                  return (
                    <li key={reqObj.id} className="acr-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <strong>{reqObj.trackingCode}</strong>
                            <span className="acr-badge acr-badge--stage">{labelForStage(reqObj.stage)}</span>
                            {isCritical ? (
                              <span className="acr-badge acr-badge--critical">Critical Road Hazard</span>
                            ) : null}
                            <span className="acr-badge acr-badge--verified">Precise Location Omitted</span>
                          </div>
                          <h3 style={{ marginTop: '0.45rem' }}>
                            {reqObj.approximateLocation?.wardOrLocality} — {reqObj.approximateLocation?.publicLandmark}
                          </h3>
                          <p className="acr-help">
                            {reqObj.jurisdictionName} • {labelForSpace(reqObj.approximateLocation?.spaceType)} •{' '}
                            {labelForAnimal(reqObj.animalCategory)}
                          </p>
                          <p className="acr-help">
                            <strong>Road-safety risk:</strong> {labelForRisk(reqObj.roadSafetyRisk)} • Observed:{' '}
                            {formatDateTime(reqObj.observedAt)}
                          </p>
                        </div>
                      </div>

                      {/* 4-Step Milestone Strip */}
                      <div className="acr-milestone-strip" aria-label="Removal status milestones">
                        <div className="acr-milestone acr-milestone--done">
                          <strong>1. Logged</strong>
                          <div>{formatDateTime(reqObj.milestones?.submittedAt)}</div>
                        </div>
                        <div className={`acr-milestone ${reqObj.milestones?.acknowledged ? 'acr-milestone--done' : ''}`}>
                          <strong>2. Acknowledged</strong>
                          <div>
                            {reqObj.milestones?.acknowledged
                              ? `Docket ${reqObj.milestones.acknowledged.docketReference}`
                              : 'Awaiting docket'}
                          </div>
                        </div>
                        <div className={`acr-milestone ${reqObj.milestones?.removalDispatched ? 'acr-milestone--done' : ''}`}>
                          <strong>3. Crew Dispatched</strong>
                          <div>
                            {reqObj.milestones?.removalDispatched
                              ? reqObj.milestones.removalDispatched.crewReference
                              : 'Optional / pending'}
                          </div>
                        </div>
                        <div className={`acr-milestone ${reqObj.completionReceipt && !reqObj.completionReceipt.supersededAt ? 'acr-milestone--done' : ''}`}>
                          <strong>4. Completion Receipt</strong>
                          <div>
                            {reqObj.completionReceipt
                              ? reqObj.completionReceipt.supersededAt
                                ? 'Superseded (Reopened)'
                                : reqObj.completionReceipt.receiptId
                              : 'Pending removal'}
                          </div>
                        </div>
                      </div>

                      {/* Formal Completion Receipt Panel */}
                      {reqObj.completionReceipt ? (
                        <section className="acr-receipt-box" aria-label={`Completion receipt ${reqObj.completionReceipt.receiptId}`}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <FileCheck2 size={20} color="#047857" aria-hidden="true" />
                              <strong>
                                Completion Receipt: {reqObj.completionReceipt.receiptId}
                                {reqObj.completionReceipt.supersededAt ? ' (SUPERSEDED)' : ''}
                              </strong>
                            </div>
                            <span className="acr-help">
                              Issued: {formatDateTime(reqObj.completionReceipt.issuedAt)}
                            </span>
                          </div>
                          <div className="acr-receipt-grid">
                            <div>
                              <strong>Approximate Location:</strong>{' '}
                              {reqObj.completionReceipt.approximateLocationSummary}
                            </div>
                            <div>
                              <strong>Docket Reference:</strong> {reqObj.completionReceipt.docketReference}
                            </div>
                            <div>
                              <strong>Removal Unit:</strong> {reqObj.completionReceipt.crewOrUnitRef}
                            </div>
                            <div>
                              <strong>Disposal Channel:</strong> {reqObj.completionReceipt.disposalMethod}
                            </div>
                            <div>
                              <strong>Removal Confirmed:</strong>{' '}
                              {formatDateTime(reqObj.completionReceipt.confirmedAt)}
                            </div>
                            <div>
                              <strong>Spot Sanitization:</strong>{' '}
                              {reqObj.completionReceipt.sanitizationConfirmed
                                ? 'Confirmed (washed / disinfected)'
                                : 'Not yet confirmed'}
                            </div>
                          </div>
                          <p className="acr-help">{reqObj.completionReceipt.privacyNotice}</p>
                        </section>
                      ) : null}

                      {/* Workflow Action Buttons */}
                      <div className="acr-actions-row">
                        {canAcknowledge ? (
                          <button
                            type="button"
                            className="acr-btn acr-btn--primary"
                            onClick={() => openActionPanel(reqObj.id, 'acknowledge', reqObj)}
                          >
                            <CheckCircle2 size={16} aria-hidden="true" />
                            Record Acknowledgement
                          </button>
                        ) : null}

                        {canDispatch ? (
                          <button
                            type="button"
                            className="acr-btn"
                            onClick={() => openActionPanel(reqObj.id, 'dispatch', reqObj)}
                          >
                            <Truck size={16} aria-hidden="true" />
                            Log Crew Dispatch
                          </button>
                        ) : null}

                        {canConfirm ? (
                          <button
                            type="button"
                            className="acr-btn acr-btn--primary"
                            onClick={() => openActionPanel(reqObj.id, 'confirm', reqObj)}
                          >
                            <FileCheck2 size={16} aria-hidden="true" />
                            Confirm Removal &amp; Issue Receipt
                          </button>
                        ) : null}

                        {canReopen ? (
                          <button
                            type="button"
                            className="acr-btn"
                            onClick={() => openActionPanel(reqObj.id, 'reopen', reqObj)}
                          >
                            <RefreshCw size={16} aria-hidden="true" />
                            Reopen
                          </button>
                        ) : null}

                        <button
                          type="button"
                          className="acr-btn"
                          onClick={() => openActionPanel(reqObj.id, 'edit', reqObj)}
                        >
                          <Edit2 size={16} aria-hidden="true" />
                          Correct Details
                        </button>

                        <button
                          type="button"
                          className="acr-btn"
                          onClick={() => handleCopyReceipt(reqObj)}
                        >
                          <Copy size={16} aria-hidden="true" />
                          Copy Receipt
                        </button>

                        <button
                          type="button"
                          className="acr-btn"
                          onClick={() => handlePrintReceipt(reqObj)}
                        >
                          <Printer size={16} aria-hidden="true" />
                          Print Receipt
                        </button>

                        <button
                          type="button"
                          className="acr-btn acr-btn--danger"
                          onClick={() => handleDeleteRequest(reqObj.id, reqObj.trackingCode)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                          Delete
                        </button>
                      </div>

                      {/* Inline Action Panels */}
                      {currentAction ? (
                        <div className="acr-inline-panel">
                          {actionErrors.length > 0 ? (
                            <div className="acr-alert" role="alert">
                              <ul>
                                {actionErrors.map((err) => (
                                  <li key={err}>{err}</li>
                                ))}
                              </ul>
                            </div>
                          ) : null}

                          {currentAction === 'acknowledge' ? (
                            <>
                              <h3>Record Authority Acknowledgement</h3>
                              <div className="acr-form-grid">
                                <div className="acr-field">
                                  <label htmlFor={`ack-docket-${reqObj.id}`}>Municipal Docket / Complaint Number</label>
                                  <input
                                    id={`ack-docket-${reqObj.id}`}
                                    type="text"
                                    placeholder="e.g., MCD-2026-88412"
                                    value={ackForm.docketReference}
                                    onChange={(e) =>
                                      setAckForm((p) => ({ ...p, docketReference: e.target.value }))
                                    }
                                  />
                                </div>
                                <div className="acr-field">
                                  <label htmlFor={`ack-channel-${reqObj.id}`}>Channel Used</label>
                                  <input
                                    id={`ack-channel-${reqObj.id}`}
                                    type="text"
                                    placeholder="e.g., Helpline 155305 / Swachhata 1969"
                                    value={ackForm.channelUsed}
                                    onChange={(e) =>
                                      setAckForm((p) => ({ ...p, channelUsed: e.target.value }))
                                    }
                                  />
                                </div>
                                <div className="acr-field acr-field--full">
                                  <label htmlFor={`ack-note-${reqObj.id}`}>Control Room Note (Optional)</label>
                                  <input
                                    id={`ack-note-${reqObj.id}`}
                                    type="text"
                                    placeholder="e.g., Routed to Ward Sanitation Inspector"
                                    value={ackForm.note}
                                    onChange={(e) => setAckForm((p) => ({ ...p, note: e.target.value }))}
                                  />
                                </div>
                              </div>
                              <div className="acr-actions-row">
                                <button
                                  type="button"
                                  className="acr-btn acr-btn--primary"
                                  onClick={() => handleSubmitAcknowledge(reqObj)}
                                >
                                  Save Acknowledgement
                                </button>
                                <button type="button" className="acr-btn" onClick={() => setActiveAction(null)}>
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : null}

                          {currentAction === 'dispatch' ? (
                            <>
                              <h3>Log Removal Crew Dispatch</h3>
                              <div className="acr-form-grid">
                                <div className="acr-field">
                                  <label htmlFor={`disp-crew-${reqObj.id}`}>Sanitation / Veterinary Van Reference</label>
                                  <input
                                    id={`disp-crew-${reqObj.id}`}
                                    type="text"
                                    placeholder="e.g., Zone-4 Sanitation Van 07"
                                    value={dispatchForm.crewReference}
                                    onChange={(e) =>
                                      setDispatchForm((p) => ({ ...p, crewReference: e.target.value }))
                                    }
                                  />
                                </div>
                                <div className="acr-field">
                                  <label htmlFor={`disp-note-${reqObj.id}`}>Dispatch Status Note</label>
                                  <input
                                    id={`disp-note-${reqObj.id}`}
                                    type="text"
                                    placeholder="e.g., Crew assigned for morning clearance"
                                    value={dispatchForm.dispatchNote}
                                    onChange={(e) =>
                                      setDispatchForm((p) => ({ ...p, dispatchNote: e.target.value }))
                                    }
                                  />
                                </div>
                              </div>
                              <div className="acr-actions-row">
                                <button
                                  type="button"
                                  className="acr-btn acr-btn--primary"
                                  onClick={() => handleSubmitDispatch(reqObj)}
                                >
                                  Save Dispatch Update
                                </button>
                                <button type="button" className="acr-btn" onClick={() => setActiveAction(null)}>
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : null}

                          {currentAction === 'confirm' ? (
                            <>
                              <h3>Confirm Carcass Removal &amp; Issue Completion Receipt</h3>
                              <div className="acr-form-grid">
                                <div className="acr-field">
                                  <label htmlFor={`conf-unit-${reqObj.id}`}>Removal Unit / Crew Reference</label>
                                  <input
                                    id={`conf-unit-${reqObj.id}`}
                                    type="text"
                                    placeholder="e.g., Ward 42 Sanitation Squad"
                                    value={confirmForm.crewOrUnitRef}
                                    onChange={(e) =>
                                      setConfirmForm((p) => ({ ...p, crewOrUnitRef: e.target.value }))
                                    }
                                  />
                                </div>
                                <div className="acr-field">
                                  <label htmlFor={`conf-method-${reqObj.id}`}>Authorised Removal Method</label>
                                  <select
                                    id={`conf-method-${reqObj.id}`}
                                    value={confirmForm.disposalMethod}
                                    onChange={(e) =>
                                      setConfirmForm((p) => ({ ...p, disposalMethod: e.target.value }))
                                    }
                                  >
                                    {DISPOSAL_CONFIRMATION_METHODS.map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {m.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="acr-field acr-field--full">
                                  <label htmlFor={`conf-notes-${reqObj.id}`}>Completion Notes (Optional)</label>
                                  <input
                                    id={`conf-notes-${reqObj.id}`}
                                    type="text"
                                    placeholder="e.g., Road cleared and lime powder applied on spot"
                                    value={confirmForm.confirmationNotes}
                                    onChange={(e) =>
                                      setConfirmForm((p) => ({ ...p, confirmationNotes: e.target.value }))
                                    }
                                  />
                                </div>
                                <div className="acr-field acr-field--full">
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <input
                                      type="checkbox"
                                      checked={confirmForm.removalVerified}
                                      onChange={(e) =>
                                        setConfirmForm((p) => ({ ...p, removalVerified: e.target.checked }))
                                      }
                                      style={{ width: '20px', height: '20px', minHeight: '20px' }}
                                    />
                                    Carcass has been physically removed from the public road/space
                                  </label>
                                </div>
                                <div className="acr-field acr-field--full">
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <input
                                      type="checkbox"
                                      checked={confirmForm.sanitizationConfirmed}
                                      onChange={(e) =>
                                        setConfirmForm((p) => ({
                                          ...p,
                                          sanitizationConfirmed: e.target.checked,
                                        }))
                                      }
                                      style={{ width: '20px', height: '20px', minHeight: '20px' }}
                                    />
                                    Spot washing / lime or disinfectant sprinkling confirmed
                                  </label>
                                </div>
                              </div>
                              <div className="acr-actions-row">
                                <button
                                  type="button"
                                  className="acr-btn acr-btn--primary"
                                  onClick={() => handleSubmitConfirm(reqObj)}
                                >
                                  Issue Completion Receipt
                                </button>
                                <button type="button" className="acr-btn" onClick={() => setActiveAction(null)}>
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : null}

                          {currentAction === 'reopen' ? (
                            <>
                              <h3>Reopen Request</h3>
                              <div className="acr-field">
                                <label htmlFor={`reopen-reason-${reqObj.id}`}>Reason for Reopening</label>
                                <input
                                  id={`reopen-reason-${reqObj.id}`}
                                  type="text"
                                  placeholder="e.g., Carcass still on roadside / surface not disinfected"
                                  value={reopenReason}
                                  onChange={(e) => setReopenReason(e.target.value)}
                                />
                              </div>
                              <div className="acr-actions-row">
                                <button
                                  type="button"
                                  className="acr-btn acr-btn--primary"
                                  onClick={() => handleSubmitReopen(reqObj)}
                                >
                                  Confirm Reopen
                                </button>
                                <button type="button" className="acr-btn" onClick={() => setActiveAction(null)}>
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : null}

                          {currentAction === 'edit' ? (
                            <>
                              <h3>Correct Approximate Public Details</h3>
                              <div className="acr-form-grid">
                                <div className="acr-field">
                                  <label htmlFor={`edit-ward-${reqObj.id}`}>Ward / Locality</label>
                                  <input
                                    id={`edit-ward-${reqObj.id}`}
                                    type="text"
                                    value={editForm.wardOrLocality}
                                    onChange={(e) =>
                                      setEditForm((p) => ({ ...p, wardOrLocality: e.target.value }))
                                    }
                                  />
                                </div>
                                <div className="acr-field">
                                  <label htmlFor={`edit-landmark-${reqObj.id}`}>Public Road / Landmark</label>
                                  <input
                                    id={`edit-landmark-${reqObj.id}`}
                                    type="text"
                                    value={editForm.publicLandmark}
                                    onChange={(e) =>
                                      setEditForm((p) => ({ ...p, publicLandmark: e.target.value }))
                                    }
                                  />
                                </div>
                                <div className="acr-field">
                                  <label htmlFor={`edit-risk-${reqObj.id}`}>Road-Safety Risk</label>
                                  <select
                                    id={`edit-risk-${reqObj.id}`}
                                    value={editForm.roadSafetyRisk}
                                    onChange={(e) =>
                                      setEditForm((p) => ({ ...p, roadSafetyRisk: e.target.value }))
                                    }
                                  >
                                    {ROAD_SAFETY_RISK_LEVELS.map((r) => (
                                      <option key={r.id} value={r.id}>
                                        {r.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="acr-field">
                                  <label htmlFor={`edit-notes-${reqObj.id}`}>Public Notes</label>
                                  <input
                                    id={`edit-notes-${reqObj.id}`}
                                    type="text"
                                    value={editForm.observationNotes}
                                    onChange={(e) =>
                                      setEditForm((p) => ({ ...p, observationNotes: e.target.value }))
                                    }
                                  />
                                </div>
                              </div>
                              <div className="acr-actions-row">
                                <button
                                  type="button"
                                  className="acr-btn acr-btn--primary"
                                  onClick={() => handleSubmitEdit(reqObj)}
                                >
                                  Save Corrections
                                </button>
                                <button type="button" className="acr-btn" onClick={() => setActiveAction(null)}>
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : null}
                        </div>
                      ) : null}

                      {/* Audit Trail */}
                      <details>
                        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                          Audit History ({reqObj.history?.length || 0} events)
                        </summary>
                        <ul className="acr-timeline" style={{ marginTop: '0.6rem' }}>
                          {(reqObj.history || []).map((ev) => (
                            <li key={ev.id} className="acr-help">
                              <strong>{formatDateTime(ev.at)}:</strong> {ev.summary}
                            </li>
                          ))}
                        </ul>
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}

            {printablePreview ? (
              <section id="acr-printable-receipt" className="acr-card" aria-label="Printable completion receipt">
                <h3>Plain-Text Status &amp; Completion Receipt</h3>
                <pre className="acr-printable-text">{printablePreview}</pre>
              </section>
            ) : null}
          </div>
        ) : null}

        {/* Tab 3: Verified Municipal Contacts & Statutory Baseline */}
        {activeTab === 'authorities' ? (
          <div
            id="acr-panel-authorities"
            role="tabpanel"
            aria-labelledby="acr-tab-authorities"
            style={{ display: 'grid', gap: '1rem' }}
          >
            <section className="acr-card">
              <h2>{STATUTORY_SANITATION_BASELINE.title}</h2>
              <p className="acr-help">
                {STATUTORY_SANITATION_BASELINE.authorities}{' '}
                {officialBaselineUrl ? (
                  <a className="acr-link" href={officialBaselineUrl} target="_blank" rel="noopener noreferrer">
                    Swachh Bharat Mission (Urban) Portal
                  </a>
                ) : null}
              </p>
              <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.35rem' }}>
                {STATUTORY_SANITATION_BASELINE.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </section>

            <div className="acr-grid-layout">
              {authorities.map((auth) => (
                <AuthorityContactPanel key={auth.id} authority={auth} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
