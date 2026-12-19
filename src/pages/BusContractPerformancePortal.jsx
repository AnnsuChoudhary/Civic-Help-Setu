import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  Bus,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  History,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LanguageContext } from '../context/LanguageContext.jsx';
import { getCurrentActor } from '../services/accessControl.js';
import {
  BUS_CONTRACT_GLOSSARY,
  BUS_CONTRACT_RECORDS,
  EVIDENCE_PREPARATION_CHECKLIST,
  PORTAL_REFERENCE_DATE_ISO,
} from '../data/busContractFixtures.js';
import {
  NON_INFERENCE_POLICY,
  OBSERVATION_CATEGORIES,
  REVIEW_ITEM_TYPES,
  REVIEW_QUEUE_STATUSES,
} from '../data/busContractModels.js';
import {
  buildAnonymisedServiceGapSummary,
  buildPrintableCaseSummary,
  decideHumanReviewItem,
  detectProhibitedBusPortalData,
  inspectContractProvenance,
  lookupJurisdictionSchedules,
  recordMissedTripObservation,
  submitHumanReviewItem,
} from '../services/busContractService.js';
import {
  exportAnonymisedBusContractJson,
  grantBusContractStorageConsent,
  loadBusContractStorageEnvelope,
  saveBusContractState,
  withdrawBusContractStorageConsent,
} from '../services/busContractStorage.js';
import './BusContractPerformancePortal.css';

const STEPS = [
  { id: 'jurisdiction', number: 1, key: 'stepJurisdiction', fallback: '1. Jurisdiction & Official Source' },
  { id: 'checklist', number: 2, key: 'stepChecklist', fallback: '2. Rules, Checklist & Notes' },
  { id: 'observe', number: 3, key: 'stepObserve', fallback: '3. Log Missed Trip' },
  { id: 'summary', number: 4, key: 'stepSummary', fallback: '4. Anonymised Gap Summary & Print' },
  { id: 'review', number: 5, key: 'stepReview', fallback: '5. Human Review & Audit' },
];

const BADGE_CLASS_MAP = {
  verified: 'bcp-badge bcp-badge--verified',
  amended: 'bcp-badge bcp-badge--amended',
  stale: 'bcp-badge bcp-badge--stale',
  conflict: 'bcp-badge bcp-badge--conflict',
  unverified: 'bcp-badge bcp-badge--unverified',
};

function formatDateOrUnavailable(value, unavailableText = 'Unavailable in official source') {
  return value ? String(value) : unavailableText;
}

export default function BusContractPerformancePortal({
  initialRecords = BUS_CONTRACT_RECORDS,
  storage,
  todayIso = PORTAL_REFERENCE_DATE_ISO,
  initialSimulateLookupFailure = false,
  initialActor,
  onPrint,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const currentActor = useMemo(() => getCurrentActor(), []);

  const language = langCtx?.language || 'en';
  const t = langCtx?.t || ((_path, fallback) => fallback || _path);
  const globalPlainLanguage = Boolean(langCtx?.isPlainLanguage);

  const loadedEnvelope = useMemo(
    () => (storage !== undefined ? loadBusContractStorageEnvelope(storage) : loadBusContractStorageEnvelope()),
    [storage]
  );

  const [activeStep, setActiveStep] = useState('jurisdiction');
  const [plainMode, setPlainMode] = useState(globalPlainLanguage);
  const [lowBandwidthMode, setLowBandwidthMode] = useState(false);

  const [contracts, setContracts] = useState(() => initialRecords);
  const [observations, setObservations] = useState(() => loadedEnvelope.observations);
  const [reviewQueue, setReviewQueue] = useState(() => loadedEnvelope.reviewQueue);
  const [auditHistory, setAuditHistory] = useState(() => loadedEnvelope.auditHistory);
  const [checklistState, setChecklistState] = useState(() => loadedEnvelope.checklistState);
  const [privateNotes, setPrivateNotes] = useState(() => loadedEnvelope.privateNotes);
  const [storageConsent, setStorageConsent] = useState(() => loadedEnvelope.consent);
  const [persistenceMsg, setPersistenceMsg] = useState('');
  const [notesError, setNotesError] = useState('');

  // Jurisdiction lookup state
  const [stateFilter, setStateFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [authorityFilter, setAuthorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [simulateLookupFailure, setSimulateLookupFailure] = useState(initialSimulateLookupFailure);

  const lookupResult = useMemo(
    () =>
      lookupJurisdictionSchedules({
        records: contracts,
        state: stateFilter,
        city: cityFilter,
        authorityId: authorityFilter,
        status: statusFilter,
        query: searchQuery,
        simulateLookupFailure,
        referenceDateIso: todayIso,
      }),
    [contracts, stateFilter, cityFilter, authorityFilter, statusFilter, searchQuery, simulateLookupFailure, todayIso]
  );

  const [selectedContractId, setSelectedContractId] = useState(
    () => loadedEnvelope.selectedContractId || initialRecords[0]?.id || ''
  );

  const selectedContract = useMemo(() => {
    const pool = lookupResult.ok ? lookupResult.records : contracts;
    return (
      pool.find((c) => c.id === selectedContractId) ||
      pool[0] ||
      contracts.find((c) => c.id === selectedContractId) ||
      null
    );
  }, [lookupResult, contracts, selectedContractId]);

  const provenance = useMemo(
    () => inspectContractProvenance(selectedContract, todayIso),
    [selectedContract, todayIso]
  );

  // Contextual Glossary state
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [activeGlossaryId, setActiveGlossaryId] = useState(BUS_CONTRACT_GLOSSARY[0].id);
  const glossaryCloseRef = useRef(null);

  useEffect(() => {
    if (!glossaryOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setGlossaryOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [glossaryOpen]);

  // Observation logging state
  const [obsDraft, setObsDraft] = useState({
    stopNameOrCluster: '',
    observedDate: todayIso,
    scheduledWindowTime: '08:40',
    actualWaitMinutes: '25',
    categoryId: OBSERVATION_CATEGORIES[0].id,
    note: '',
  });
  const [distinctReason, setDistinctReason] = useState('');
  const [obsErrors, setObsErrors] = useState([]);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [obsSuccessMsg, setObsSuccessMsg] = useState('');

  // Human review submission state
  const [reviewDraft, setReviewDraft] = useState({
    itemType: REVIEW_ITEM_TYPES.SOURCE_CORRECTION,
    title: '',
    summary: '',
    officialSourceUrl: '',
    sourcePublishedAt: todayIso,
    effectiveFrom: todayIso,
    extractedClauseText: '',
    website_trap: '',
  });
  const [reviewErrors, setReviewErrors] = useState([]);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewerMode, setReviewerMode] = useState(() =>
    initialActor?.role === 'admin' || currentActor?.role === 'admin'
  );
  const [decisionNotesMap, setDecisionNotesMap] = useState({});
  const [decisionFeedback, setDecisionFeedback] = useState('');

  // Printable summary state
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');

  const effectiveActor = useMemo(() => {
    if (initialActor) return initialActor;
    if (reviewerMode) return { id: 'local-reviewer', role: 'admin' };
    return currentActor || { id: 'citizen-guest', role: 'citizen' };
  }, [initialActor, reviewerMode, currentActor]);

  const gapSummary = useMemo(
    () =>
      buildAnonymisedServiceGapSummary({
        contracts,
        observations,
        referenceDateIso: todayIso,
      }),
    [contracts, observations, todayIso]
  );

  const printableCase = useMemo(
    () =>
      buildPrintableCaseSummary({
        contract: selectedContract,
        observations,
        checklistState,
        privateNotes,
        auditHistory,
        referenceDateIso: todayIso,
      }),
    [selectedContract, observations, checklistState, privateNotes, auditHistory, todayIso]
  );

  const persistIfConsented = (overrides = {}) => {
    if (!storageConsent) return;
    const nextPayload = {
      selectedContractId,
      checklistState,
      privateNotes,
      observations,
      reviewQueue,
      auditHistory,
      ...overrides,
    };
    const res =
      storage !== undefined
        ? saveBusContractState(nextPayload, storage)
        : saveBusContractState(nextPayload);
    if (!res.saved) {
      setPersistenceMsg(res.errors?.join(' ') || 'Unable to save locally.');
    } else {
      setPersistenceMsg(`Saved locally on this device (${todayIso}). No credentials or personal identifiers stored.`);
    }
  };

  const handleGrantConsent = () => {
    const payload = {
      selectedContractId,
      checklistState,
      privateNotes,
      observations,
      reviewQueue,
      auditHistory,
    };
    const res =
      storage !== undefined
        ? grantBusContractStorageConsent(payload, storage)
        : grantBusContractStorageConsent(payload);
    if (res.saved) {
      setStorageConsent(true);
      setPersistenceMsg('Local browser storage consent granted. Your checklist, notes, and logs are saved on this device only.');
    } else {
      setPersistenceMsg(res.errors?.join(' ') || 'Could not enable local storage.');
    }
  };

  const handleWithdrawConsent = () => {
    const empty =
      storage !== undefined
        ? withdrawBusContractStorageConsent(storage)
        : withdrawBusContractStorageConsent();
    setStorageConsent(false);
    setChecklistState(empty.checklistState);
    setPrivateNotes(empty.privateNotes);
    setPersistenceMsg('Local storage consent withdrawn and device data cleared.');
  };

  const handlePrivateNotesChange = (nextVal) => {
    const check = detectProhibitedBusPortalData(nextVal);
    if (check.hasProhibited) {
      setNotesError(check.messages[0]);
      return;
    }
    setNotesError('');
    setPrivateNotes(nextVal);
    persistIfConsented({ privateNotes: nextVal });
  };

  const handleToggleChecklist = (itemId) => {
    const nextChecklist = { ...checklistState, [itemId]: !checklistState[itemId] };
    setChecklistState(nextChecklist);
    persistIfConsented({ checklistState: nextChecklist });
  };

  const openGlossaryTerm = (termId) => {
    if (termId) setActiveGlossaryId(termId);
    setGlossaryOpen(true);
  };

  const submitObservation = (resolutionMode = 'warn') => {
    setObsErrors([]);
    setObsSuccessMsg('');
    const result = recordMissedTripObservation({
      input: {
        ...obsDraft,
        contractId: selectedContract?.id || '',
      },
      contract: selectedContract,
      existingObservations: observations,
      resolutionMode,
      distinctReason,
      nowIso: `${todayIso}T12:00:00.000Z`,
    });

    if (!result.ok) {
      if (result.outcome === 'duplicate_warning') {
        setDuplicateWarning(result.duplicateCheck);
      } else {
        setDuplicateWarning(null);
      }
      setObsErrors(result.errors || ['Could not log observation.']);
      return;
    }

    const nextAudit = result.auditEvent ? [result.auditEvent, ...auditHistory] : auditHistory;
    setObservations(result.observations);
    setAuditHistory(nextAudit);
    setDuplicateWarning(null);
    setDistinctReason('');
    setObsDraft((prev) => ({ ...prev, note: '' }));
    setObsSuccessMsg(
      result.outcome === 'corroborated'
        ? 'Corroborated existing observation cluster (+1) without creating a duplicate record.'
        : 'Logged non-personal missed-trip observation. Marked as preliminary user observation.'
    );
    persistIfConsented({ observations: result.observations, auditHistory: nextAudit });
  };

  const handleReviewSubmit = (event) => {
    event.preventDefault();
    setReviewErrors([]);
    setReviewSuccess('');
    const result = submitHumanReviewItem({
      input: {
        ...reviewDraft,
        contractId: selectedContract?.id || 'unlisted',
        routeCode: selectedContract?.routeCode || 'UNLISTED',
      },
      existingQueue: reviewQueue,
      actor: effectiveActor,
      nowIso: `${todayIso}T12:30:00.000Z`,
    });

    if (!result.ok) {
      setReviewErrors(result.errors || ['Unable to queue item for human review.']);
      return;
    }

    const nextAudit = result.auditEvent ? [result.auditEvent, ...auditHistory] : auditHistory;
    setReviewQueue(result.queue);
    setAuditHistory(nextAudit);
    setReviewDraft({
      itemType: REVIEW_ITEM_TYPES.SOURCE_CORRECTION,
      title: '',
      summary: '',
      officialSourceUrl: '',
      sourcePublishedAt: todayIso,
      effectiveFrom: todayIso,
      extractedClauseText: '',
      website_trap: '',
    });
    setReviewSuccess('Submitted to human review queue. Official rules do not change until verified by a reviewer.');
    persistIfConsented({ reviewQueue: result.queue, auditHistory: nextAudit });
  };

  const handleReviewDecision = (itemId, decision) => {
    setDecisionFeedback('');
    const notes = decisionNotesMap[itemId] || '';
    const result = decideHumanReviewItem({
      itemId,
      decision,
      reviewerNotes: notes,
      queue: reviewQueue,
      contracts,
      actor: effectiveActor,
      nowIso: `${todayIso}T13:00:00.000Z`,
    });

    if (!result.ok) {
      setDecisionFeedback(result.errors?.join(' ') || 'Review action denied.');
      return;
    }

    const nextAudit = result.auditEvent ? [result.auditEvent, ...auditHistory] : auditHistory;
    setReviewQueue(result.queue);
    setContracts(result.contracts);
    setAuditHistory(nextAudit);
    setDecisionFeedback(`Recorded human review decision (${decision}) and updated audit trail.`);
    persistIfConsented({ reviewQueue: result.queue, auditHistory: nextAudit });
  };

  const handlePrintSummary = () => {
    setShowPrintPreview(true);
    if (typeof onPrint === 'function') {
      onPrint(printableCase.plainText);
    } else if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const handleCopySummary = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(printableCase.plainText);
        setCopyFeedback('Copied anonymised case summary text.');
      } else {
        setCopyFeedback('Summary preview opened below for manual copy.');
        setShowPrintPreview(true);
      }
    } catch {
      setCopyFeedback('Unable to access clipboard; summary preview shown below.');
      setShowPrintPreview(true);
    }
  };

  const handleDownloadJson = () => {
    const json = exportAnonymisedBusContractJson({
      selectedContractId,
      checklistState,
      observations,
      reviewQueue,
      auditHistory,
    });
    if (typeof document === 'undefined') return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bus-contract-evidence-${todayIso}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const completedChecklistCount = EVIDENCE_PREPARATION_CHECKLIST.filter(
    (item) => checklistState[item.id] === true
  ).length;

  return (
    <div className={`bcp-portal section ${lowBandwidthMode ? 'bcp-low-bandwidth' : ''}`}>
      <div className="container">
        <StandardPageHeader
          eyebrow={t('busContractPortal.eyebrow', 'Public Transport Accountability')}
          eyebrowIcon={<Bus size={16} />}
          title={
            plainMode
              ? t('busContractPortal.plainTitle', 'Check Bus Schedules & Log Missed Buses')
              : t('busContractPortal.title', 'Public Bus Service Contract Performance & Missed-Trip Evidence Portal')
          }
          subtitle={
            plainMode
              ? t(
                  'busContractPortal.plainSubtitle',
                  'Compare official bus timetables with rider observations, avoid duplicate logs, and print an anonymised report without sharing personal details.'
                )
              : t(
                  'busContractPortal.subtitle',
                  'Jurisdiction-aware workflow comparing dated official bus schedules against duplicate-resistant citizen observations, with human review and anonymised reporting.'
                )
          }
          badgeText={t('busContractPortal.badge', 'Official Sources Separate from Observations')}
          badgeType="accent"
        />

        {language !== 'en' && (
          <div className="bcp-banner bcp-banner--info" role="note">
            <strong>{t('busContractPortal.langNoticeTitle', 'Multilingual interface note:')}</strong>{' '}
            {t(
              'busContractPortal.langNoticeBody',
              'Interface labels follow your selected language. Official transport circulars and timetable titles stay in their original published language so wording is never altered.'
            )}
          </div>
        )}

        <div className="bcp-toolbar" role="region" aria-label="Portal accessibility and bandwidth controls">
          <div className="bcp-toolbar-group">
            <button
              type="button"
              className="bcp-toggle-btn"
              aria-pressed={plainMode}
              onClick={() => setPlainMode((v) => !v)}
            >
              {plainMode ? 'Plain Language: ON' : 'Plain Language Mode'}
            </button>
            <button
              type="button"
              className="bcp-toggle-btn"
              aria-pressed={lowBandwidthMode}
              onClick={() => setLowBandwidthMode((v) => !v)}
            >
              {lowBandwidthMode ? 'Low-Bandwidth Lite: ON' : 'Low-Bandwidth Mode'}
            </button>
            <button
              type="button"
              className="bcp-toggle-btn"
              aria-expanded={glossaryOpen}
              onClick={() => openGlossaryTerm(activeGlossaryId)}
            >
              <BookOpen size={15} aria-hidden="true" /> {t('busContractPortal.glossaryBtn', 'Contextual Glossary')}
            </button>
          </div>
          <div className="bcp-toolbar-group">
            <button
              type="button"
              className="bcp-toggle-btn bcp-toggle-btn--subtle"
              aria-pressed={simulateLookupFailure}
              onClick={() => setSimulateLookupFailure((v) => !v)}
            >
              <WifiOff size={15} aria-hidden="true" />{' '}
              {simulateLookupFailure ? 'Restore Schedule Lookup' : 'Simulate Lookup Failure'}
            </button>
          </div>
        </div>

        <div className="bcp-banner bcp-banner--policy" role="note">
          <ShieldCheck size={18} aria-hidden="true" />
          <div>
            <strong>Non-Inference & Privacy Policy:</strong> {NON_INFERENCE_POLICY.statement}
          </div>
        </div>

        {/* Consent-gated browser storage bar */}
        <section className="bcp-consent-bar" aria-label="Local browser storage consent">
          <div>
            <strong>Local Browser Storage:</strong>{' '}
            {storageConsent
              ? 'Enabled on this device (consent granted). No credentials or personal identifiers allowed.'
              : 'Not saving yet. Grant consent to keep checklists, private notes, and logs in this browser.'}
          </div>
          <div className="bcp-toolbar-group">
            {!storageConsent ? (
              <button type="button" className="bcp-btn bcp-btn--primary" onClick={handleGrantConsent}>
                Allow Local Save
              </button>
            ) : (
              <button type="button" className="bcp-btn bcp-btn--danger" onClick={handleWithdrawConsent}>
                <Trash2 size={14} aria-hidden="true" /> Withdraw Consent & Clear
              </button>
            )}
          </div>
        </section>

        <div aria-live="polite" className="bcp-live-region">
          {persistenceMsg && <p className="bcp-status-msg">{persistenceMsg}</p>}
        </div>

        {/* Contextual Glossary Drawer/Panel */}
        {glossaryOpen && (
          <section
            className="bcp-glossary-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="bcp-glossary-heading"
          >
            <div className="bcp-panel-header">
              <h2 id="bcp-glossary-heading">Contextual Glossary (Plain & Technical Terms)</h2>
              <button
                ref={glossaryCloseRef}
                type="button"
                className="bcp-icon-btn"
                aria-label="Close glossary"
                onClick={() => setGlossaryOpen(false)}
              >
                <X size={18} aria-hidden="true" /> Close
              </button>
            </div>
            <div className="bcp-glossary-tabs" role="tablist" aria-label="Glossary terms">
              {BUS_CONTRACT_GLOSSARY.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={activeGlossaryId === item.id}
                  className={`bcp-glossary-tab ${activeGlossaryId === item.id ? 'is-active' : ''}`}
                  onClick={() => setActiveGlossaryId(item.id)}
                >
                  {item.term}
                </button>
              ))}
            </div>
            {(() => {
              const entry =
                BUS_CONTRACT_GLOSSARY.find((g) => g.id === activeGlossaryId) || BUS_CONTRACT_GLOSSARY[0];
              return (
                <div className="bcp-glossary-body" role="tabpanel">
                  <h3>{entry.term}</h3>
                  <p>
                    <strong>Plain language:</strong> {entry.plainDefinition}
                  </p>
                  {!lowBandwidthMode && (
                    <>
                      <p>
                        <strong>Technical context:</strong> {entry.technicalDefinition}
                      </p>
                      <p className="bcp-muted">
                        <strong>Example:</strong> {entry.example}
                      </p>
                    </>
                  )}
                </div>
              );
            })()}
          </section>
        )}

        {/* Step-by-Step Navigation */}
        <nav className="bcp-stepper" aria-label="Guided workflow steps">
          {STEPS.map((step) => (
            <button
              key={step.id}
              type="button"
              className={`bcp-step-btn ${activeStep === step.id ? 'is-active' : ''}`}
              aria-current={activeStep === step.id ? 'step' : undefined}
              onClick={() => setActiveStep(step.id)}
            >
              {t(`busContractPortal.${step.key}`, step.fallback)}
            </button>
          ))}
        </nav>

        {/* STEP 1: Jurisdiction & Official Schedule Lookup */}
        {activeStep === 'jurisdiction' && (
          <section className="bcp-panel" aria-labelledby="bcp-step1-heading">
            <h2 id="bcp-step1-heading">
              {plainMode ? 'Step 1: Choose your city, bus agency, and route' : 'Step 1: Jurisdiction & Official Schedule Verification'}
            </h2>

            <div className="bcp-filter-grid">
              <label htmlFor="bcp-state-select">
                State / Union Territory
                <select
                  id="bcp-state-select"
                  value={stateFilter}
                  onChange={(e) => {
                    setStateFilter(e.target.value);
                    setCityFilter('all');
                  }}
                >
                  <option value="all">All States / UTs</option>
                  {lookupResult.facets.states.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="bcp-city-select">
                City
                <select
                  id="bcp-city-select"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                >
                  <option value="all">All Cities</option>
                  {lookupResult.facets.cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="bcp-authority-select">
                Transport Authority
                <select
                  id="bcp-authority-select"
                  value={authorityFilter}
                  onChange={(e) => setAuthorityFilter(e.target.value)}
                >
                  <option value="all">All Authorities</option>
                  {lookupResult.facets.authorities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.shortCode} — {a.name}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="bcp-status-select">
                Source Verification Status
                <select
                  id="bcp-status-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Records</option>
                  <option value="verified">Fresh & Verified Only</option>
                  <option value="stale">Stale (&gt;180 Days)</option>
                  <option value="conflict">Conflicting Sources</option>
                  <option value="incomplete">Incomplete / Unverified</option>
                </select>
              </label>

              <label htmlFor="bcp-route-search">
                Search Route or Corridor
                <input
                  id="bcp-route-search"
                  type="search"
                  placeholder="e.g. 534, 500-D, BMTC"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </label>
            </div>

            {!lookupResult.ok && (
              <div className="bcp-banner bcp-banner--error" role="alert">
                <AlertOctagon size={18} aria-hidden="true" />
                <div>
                  <strong>Lookup Failed ({lookupResult.errorCode}):</strong> {lookupResult.message}{' '}
                  <button
                    type="button"
                    className="bcp-inline-link-btn"
                    onClick={() => setSimulateLookupFailure(false)}
                  >
                    <RefreshCw size={14} aria-hidden="true" /> Retry Lookup
                  </button>
                </div>
              </div>
            )}

            {lookupResult.ok && lookupResult.records.length === 0 && (
              <p className="bcp-empty" role="status">
                {lookupResult.message}
              </p>
            )}

            {lookupResult.ok && lookupResult.records.length > 0 && (
              <div className="bcp-route-list" role="radiogroup" aria-label="Available bus route records">
                {lookupResult.records.map((rec) => {
                  const recProv = inspectContractProvenance(rec, todayIso);
                  const isSelected = selectedContract?.id === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`bcp-route-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => {
                        setSelectedContractId(rec.id);
                        persistIfConsented({ selectedContractId: rec.id });
                      }}
                    >
                      <div className="bcp-route-card-top">
                        <strong>{rec.routeCode}</strong>
                        <span className={BADGE_CLASS_MAP[recProv.badgeType] || BADGE_CLASS_MAP.unverified}>
                          {recProv.badgeLabel}
                        </span>
                      </div>
                      <div className="bcp-route-card-name">{rec.routeName}</div>
                      <div className="bcp-route-card-meta">
                        {rec.geography.label} · {rec.authority.shortCode}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedContract && (
              <article className="bcp-official-card" aria-labelledby="bcp-official-record-heading">
                <div className="bcp-panel-header">
                  <div>
                    <span className={BADGE_CLASS_MAP[provenance.badgeType]}>{provenance.badgeLabel}</span>
                    <h3 id="bcp-official-record-heading">
                      Official Published Record: {selectedContract.routeCode} — {selectedContract.routeName}
                    </h3>
                  </div>
                  {provenance.canShowOfficialRules ? (
                    <ShieldCheck size={22} aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={22} aria-hidden="true" />
                  )}
                </div>

                {provenance.uncertaintyReasons.length > 0 && (
                  <div className="bcp-banner bcp-banner--warning" role="status">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <div>
                      <strong>Uncertainty & Source Completeness Notices:</strong>
                      <ul>
                        {provenance.uncertaintyReasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <dl className="bcp-dl-grid">
                  <div>
                    <dt>Authority</dt>
                    <dd>{selectedContract.authority.name}</dd>
                  </div>
                  <div>
                    <dt>Jurisdiction</dt>
                    <dd>{selectedContract.geography.label} ({selectedContract.geography.zoneOrWard || 'Zone unlisted'})</dd>
                  </div>
                  <div>
                    <dt>Official Source</dt>
                    <dd>
                      {provenance.safeSourceUrl ? (
                        <a href={provenance.safeSourceUrl} target="_blank" rel="noopener noreferrer">
                          {selectedContract.officialSource.title || 'Open official document'}{' '}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      ) : (
                        'Unavailable — no verified official source URL'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Publication Date</dt>
                    <dd>{formatDateOrUnavailable(selectedContract.officialSource.publishedAt)}</dd>
                  </div>
                  <div>
                    <dt>Verification Date</dt>
                    <dd>{formatDateOrUnavailable(selectedContract.officialSource.verifiedAt, 'Not verified yet')}</dd>
                  </div>
                  <div>
                    <dt>Effective From</dt>
                    <dd>{formatDateOrUnavailable(selectedContract.effectiveDates.effectiveFrom, 'Effective date unknown')}</dd>
                  </div>
                </dl>

                {/* Supersession history */}
                {selectedContract.officialSource.supersessionHistory.length > 0 && (
                  <div className="bcp-supersession-box">
                    <h4>
                      <GitBranch size={15} aria-hidden="true" /> Supersession & Amendment History{' '}
                      <button
                        type="button"
                        className="bcp-term-chip"
                        onClick={() => openGlossaryTerm('supersession')}
                      >
                        Explain
                      </button>
                    </h4>
                    <ul>
                      {selectedContract.officialSource.supersessionHistory.map((item) => (
                        <li key={`${item.version}-${item.documentRef}`}>
                          <strong>v{item.version}</strong> ({item.documentRef || 'Prior notice'}) · Effective{' '}
                          {item.effectiveFrom || '?'} to {item.effectiveTo || 'Present'} — {item.changeSummary}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="bcp-step-actions">
                  <button type="button" className="bcp-btn bcp-btn--primary" onClick={() => setActiveStep('checklist')}>
                    Continue to Rules & Checklist
                  </button>
                </div>
              </article>
            )}
          </section>
        )}

        {/* STEP 2: Official Rules, Checklists & Private Evidence Notes */}
        {activeStep === 'checklist' && selectedContract && (
          <section className="bcp-panel" aria-labelledby="bcp-step2-heading">
            <h2 id="bcp-step2-heading">Step 2: Official Rules, Preparation Checklist & Private Notes</h2>

            <div className="bcp-split-grid">
              <div className="bcp-subcard">
                <h3>
                  Published Schedule & Contract Obligations{' '}
                  <button type="button" className="bcp-term-chip" onClick={() => openGlossaryTerm('headway')}>
                    Headway?
                  </button>
                </h3>
                {!provenance.canShowOfficialRules ? (
                  <p className="bcp-unavailable" role="status">
                    Official schedule rules and contract obligations are unavailable because this record lacks a complete, dated official source. No headway, fee, deadline, or entitlement has been inferred.
                  </p>
                ) : (
                  <dl className="bcp-dl-list">
                    <div>
                      <dt>Published Peak Headway</dt>
                      <dd>
                        {selectedContract.publishedHeadwayPeakMins !== null
                          ? `${selectedContract.publishedHeadwayPeakMins} minutes`
                          : 'Not stated in verified source'}
                      </dd>
                    </div>
                    <div>
                      <dt>Published Off-Peak Headway</dt>
                      <dd>
                        {selectedContract.publishedHeadwayOffPeakMins !== null
                          ? `${selectedContract.publishedHeadwayOffPeakMins} minutes`
                          : 'Not stated in verified source'}
                      </dd>
                    </div>
                    <div>
                      <dt>First / Last Scheduled Trip</dt>
                      <dd>
                        {selectedContract.firstTripTime && selectedContract.lastTripTime
                          ? `${selectedContract.firstTripTime} to ${selectedContract.lastTripTime}`
                          : 'Not stated in verified source'}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        Contract Model{' '}
                        <button type="button" className="bcp-term-chip" onClick={() => openGlossaryTerm('gcc_contract')}>
                          GCC?
                        </button>
                      </dt>
                      <dd>{selectedContract.contractModelType || 'Not stated in verified source'}</dd>
                    </div>
                    <div>
                      <dt>SLA / Penalty / Fee Clause</dt>
                      <dd>
                        {selectedContract.penaltyOrFeeClause ||
                          'Not stated in verified public source — never inferred'}
                      </dd>
                    </div>
                    <div>
                      <dt>Grievance Response Deadline</dt>
                      <dd>
                        {selectedContract.passengerRedressDeadline ||
                          selectedContract.authority.grievanceResponseDeadline ||
                          'Not stated in verified source — never inferred'}
                      </dd>
                    </div>
                    <div>
                      <dt>Passenger Entitlement / Compensation</dt>
                      <dd>
                        {selectedContract.passengerEntitlementNote ||
                          'Not stated in verified source — no entitlement assumed'}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              <div className="bcp-subcard">
                <h3>
                  <ClipboardCheck size={17} aria-hidden="true" /> Evidence Preparation Checklist (
                  {completedChecklistCount}/{EVIDENCE_PREPARATION_CHECKLIST.length})
                </h3>
                <div className="bcp-checklist">
                  {EVIDENCE_PREPARATION_CHECKLIST.map((item) => (
                    <label key={item.id} htmlFor={`chk-${item.id}`} className="bcp-check-item">
                      <input
                        id={`chk-${item.id}`}
                        type="checkbox"
                        checked={checklistState[item.id] === true}
                        onChange={() => handleToggleChecklist(item.id)}
                      />
                      <span>{plainMode ? item.plainLabel : item.label}</span>
                    </label>
                  ))}
                </div>

                <label htmlFor="bcp-private-notes" className="bcp-notes-label">
                  Private Evidence Notes (stored only on this device; do not enter phone numbers, IDs, or passwords)
                  <textarea
                    id="bcp-private-notes"
                    rows={4}
                    maxLength={800}
                    value={privateNotes}
                    onChange={(e) => handlePrivateNotesChange(e.target.value)}
                    placeholder="Example: 08:40 bus skipped AIIMS Gate 1 stop; display board showed 'Arriving' then disappeared."
                  />
                </label>
                {notesError && (
                  <p className="bcp-error" role="alert">
                    {notesError}
                  </p>
                )}
              </div>
            </div>

            <div className="bcp-step-actions">
              <button type="button" className="bcp-btn bcp-btn--primary" onClick={() => setActiveStep('observe')}>
                Continue to Log Missed Trip
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Duplicate-Resistant Observation Log */}
        {activeStep === 'observe' && (
          <section className="bcp-panel" aria-labelledby="bcp-step3-heading">
            <h2 id="bcp-step3-heading">Step 3: Log Missed-Trip Observation (Duplicate-Resistant)</h2>
            <p className="bcp-muted">
              Rider observations are kept strictly separate from official transport records and marked as preliminary.
              Never include credentials, phone numbers, Aadhaar/PAN, pass numbers, or staff names.
            </p>

            <form
              className="bcp-form"
              onSubmit={(e) => {
                e.preventDefault();
                submitObservation('warn');
              }}
            >
              <div className="bcp-filter-grid">
                <label htmlFor="bcp-obs-stop">
                  Stop Name or Corridor Landmark
                  <input
                    id="bcp-obs-stop"
                    type="text"
                    required
                    value={obsDraft.stopNameOrCluster}
                    onChange={(e) => setObsDraft((p) => ({ ...p, stopNameOrCluster: e.target.value }))}
                    placeholder="e.g. AIIMS Gate 1 Stop (Southbound)"
                  />
                </label>

                <label htmlFor="bcp-obs-date">
                  Observation Date
                  <input
                    id="bcp-obs-date"
                    type="date"
                    required
                    value={obsDraft.observedDate}
                    onChange={(e) => setObsDraft((p) => ({ ...p, observedDate: e.target.value }))}
                  />
                </label>

                <label htmlFor="bcp-obs-time">
                  Scheduled Window (HH:MM)
                  <input
                    id="bcp-obs-time"
                    type="time"
                    required
                    value={obsDraft.scheduledWindowTime}
                    onChange={(e) => setObsDraft((p) => ({ ...p, scheduledWindowTime: e.target.value }))}
                  />
                </label>

                <label htmlFor="bcp-obs-wait">
                  Observed Wait (minutes)
                  <input
                    id="bcp-obs-wait"
                    type="number"
                    min="1"
                    max="360"
                    required
                    value={obsDraft.actualWaitMinutes}
                    onChange={(e) => setObsDraft((p) => ({ ...p, actualWaitMinutes: e.target.value }))}
                  />
                </label>

                <label htmlFor="bcp-obs-category">
                  Service-Gap Category{' '}
                  <button type="button" className="bcp-term-chip" onClick={() => openGlossaryTerm('ghost_trip')}>
                    Ghost Trip?
                  </button>
                  <select
                    id="bcp-obs-category"
                    value={obsDraft.categoryId}
                    onChange={(e) => setObsDraft((p) => ({ ...p, categoryId: e.target.value }))}
                  >
                    {OBSERVATION_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {plainMode ? cat.plainLabel : cat.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label htmlFor="bcp-obs-note" className="bcp-notes-label">
                Factual Observation Note (optional, max 280 chars, no personal data)
                <textarea
                  id="bcp-obs-note"
                  rows={2}
                  maxLength={280}
                  value={obsDraft.note}
                  onChange={(e) => setObsDraft((p) => ({ ...p, note: e.target.value }))}
                />
              </label>

              {obsErrors.length > 0 && (
                <div className="bcp-banner bcp-banner--error" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <ul>
                    {obsErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {duplicateWarning && (
                <div className="bcp-duplicate-box" role="region" aria-label="Duplicate observation options">
                  <p>
                    <strong>Duplicate Protection Triggered ({duplicateWarning.matchType}):</strong>{' '}
                    {duplicateWarning.reason}
                  </p>
                  <div className="bcp-toolbar-group">
                    <button
                      type="button"
                      className="bcp-btn bcp-btn--primary"
                      onClick={() => submitObservation('corroborate')}
                    >
                      Corroborate Existing Observation (+1)
                    </button>
                  </div>
                  <label htmlFor="bcp-distinct-reason" className="bcp-notes-label">
                    Or explain why this is a separate trip (min 10 chars):
                    <input
                      id="bcp-distinct-reason"
                      type="text"
                      value={distinctReason}
                      onChange={(e) => setDistinctReason(e.target.value)}
                      placeholder="e.g. Opposite direction platform or express sub-route"
                    />
                  </label>
                  <button
                    type="button"
                    className="bcp-btn"
                    onClick={() => submitObservation('new_distinct')}
                  >
                    Save as Separate Observation
                  </button>
                </div>
              )}

              <div className="bcp-step-actions">
                <button type="submit" className="bcp-btn bcp-btn--primary">
                  Log Observation
                </button>
                <button type="button" className="bcp-btn" onClick={() => setActiveStep('summary')}>
                  View Anonymised Gap Summary
                </button>
              </div>
            </form>

            <div aria-live="polite">
              {obsSuccessMsg && (
                <p className="bcp-banner bcp-banner--success">
                  <CheckCircle2 size={16} aria-hidden="true" /> {obsSuccessMsg}
                </p>
              )}
            </div>
          </section>
        )}

        {/* STEP 4: Anonymised Service-Gap Summaries & Printable Case Summary */}
        {activeStep === 'summary' && (
          <section className="bcp-panel" aria-labelledby="bcp-step4-heading">
            <h2 id="bcp-step4-heading">Step 4: Anonymised Service-Gap Summary & Printable Case Dossier</h2>

            <div className="bcp-split-grid">
              <div className="bcp-subcard bcp-subcard--official">
                <h3>Official Published Data (Dated Sources)</h3>
                <p className="bcp-muted">
                  Only verified, dated official schedules appear here. Fields absent in official circulars remain marked unavailable.
                </p>
                <p>
                  <strong>Selected Route:</strong> {selectedContract?.routeCode || 'None'} —{' '}
                  {provenance.badgeLabel}
                </p>
                <p>
                  <strong>Official Peak Headway:</strong>{' '}
                  {provenance.canShowOfficialRules && selectedContract?.publishedHeadwayPeakMins !== null
                    ? `${selectedContract.publishedHeadwayPeakMins} mins`
                    : 'Unavailable / Not verified'}
                </p>
              </div>

              <div className="bcp-subcard bcp-subcard--observed">
                <h3>Citizen Observations (Preliminary & Unverified)</h3>
                <p className="bcp-muted">
                  Aggregated without personal data. Does not constitute an authority audit or legal breach determination.
                </p>
                <p>
                  <strong>Clustered Events:</strong> {gapSummary.totalClusters} ·{' '}
                  <strong>Corroborated Rider Logs:</strong> {gapSummary.totalCorroboratedLogs}
                </p>
              </div>
            </div>

            <div className="bcp-table-wrap">
              <table className="bcp-table">
                <caption>Anonymised Route Service-Gap Summary (Official vs Observed Kept Separate)</caption>
                <thead>
                  <tr>
                    <th scope="col">Route</th>
                    <th scope="col">Official Source Status</th>
                    <th scope="col">Official Peak Headway</th>
                    <th scope="col">Clustered Events</th>
                    <th scope="col">Corroborated Logs</th>
                    <th scope="col">Avg Wait (Observed)</th>
                  </tr>
                </thead>
                <tbody>
                  {gapSummary.routeSummaries.map((row) => (
                    <tr key={row.contractId}>
                      <td>
                        <strong>{row.routeCode}</strong>
                        <div className="bcp-muted">{row.jurisdictionLabel}</div>
                      </td>
                      <td>{row.officialDataStatus}</td>
                      <td>
                        {row.officialPeakHeadwayMins !== null
                          ? `${row.officialPeakHeadwayMins} min`
                          : 'Unavailable'}
                      </td>
                      <td>{row.observationEventsCount}</td>
                      <td>{row.totalCorroboratedReports}</td>
                      <td>{row.averageObservedWaitMins !== null ? `${row.averageObservedWaitMins} min` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bcp-toolbar-group bcp-print-controls">
              <button type="button" className="bcp-btn bcp-btn--primary" onClick={handlePrintSummary}>
                <Printer size={15} aria-hidden="true" /> Print Case Summary
              </button>
              <button type="button" className="bcp-btn" onClick={handleCopySummary}>
                <Copy size={15} aria-hidden="true" /> Copy Case Summary Text
              </button>
              <button type="button" className="bcp-btn" onClick={handleDownloadJson}>
                <Download size={15} aria-hidden="true" /> Export Anonymised JSON
              </button>
              <button
                type="button"
                className="bcp-btn"
                onClick={() => setShowPrintPreview((v) => !v)}
              >
                {showPrintPreview ? 'Hide Printable Preview' : 'Show Printable Preview'}
              </button>
            </div>

            <div aria-live="polite">{copyFeedback && <p className="bcp-status-msg">{copyFeedback}</p>}</div>

            {showPrintPreview && (
              <section className="bcp-print-preview" aria-label="Printable case summary preview">
                <h3>Printable Case Summary & Authority Dossier</h3>
                <pre className="bcp-print-pre">{printableCase.plainText}</pre>
              </section>
            )}
          </section>
        )}

        {/* STEP 5: Human Review Queue & Audit History */}
        {activeStep === 'review' && (
          <section className="bcp-panel" aria-labelledby="bcp-step5-heading">
            <div className="bcp-panel-header">
              <h2 id="bcp-step5-heading">Step 5: Human Review Queue & Audit History</h2>
              <button
                type="button"
                className="bcp-toggle-btn"
                aria-pressed={reviewerMode}
                onClick={() => setReviewerMode((v) => !v)}
              >
                {reviewerMode ? 'Reviewer Mode: ADMIN' : 'Switch to Human Reviewer Role'}
              </button>
            </div>

            <p className="bcp-muted">
              Corrections, conflicting notices, extracted SLA clauses, and sensitive submissions require human review
              before updating published records.
            </p>

            <form className="bcp-form" onSubmit={handleReviewSubmit}>
              <h3>Submit Correction, Conflict, Extracted Clause, or Sensitive Flag</h3>
              <div className="bcp-filter-grid">
                <label htmlFor="bcp-rev-type">
                  Review Category
                  <select
                    id="bcp-rev-type"
                    value={reviewDraft.itemType}
                    onChange={(e) => setReviewDraft((p) => ({ ...p, itemType: e.target.value }))}
                  >
                    <option value={REVIEW_ITEM_TYPES.SOURCE_CORRECTION}>Source Correction</option>
                    <option value={REVIEW_ITEM_TYPES.SOURCE_CONFLICT}>Source Conflict</option>
                    <option value={REVIEW_ITEM_TYPES.EXTRACTED_CLAUSE}>Extracted Contract Clause</option>
                    <option value={REVIEW_ITEM_TYPES.SENSITIVE_SUBMISSION}>Sensitive Submission Redaction</option>
                  </select>
                </label>

                <label htmlFor="bcp-rev-title">
                  Summary Title
                  <input
                    id="bcp-rev-title"
                    type="text"
                    required
                    value={reviewDraft.title}
                    onChange={(e) => setReviewDraft((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Updated winter timetable headway notice"
                  />
                </label>

                <label htmlFor="bcp-rev-url">
                  Official Source URL
                  <input
                    id="bcp-rev-url"
                    type="url"
                    value={reviewDraft.officialSourceUrl}
                    onChange={(e) => setReviewDraft((p) => ({ ...p, officialSourceUrl: e.target.value }))}
                    placeholder="https://..."
                  />
                </label>

                <label htmlFor="bcp-rev-date">
                  Source Publication Date
                  <input
                    id="bcp-rev-date"
                    type="date"
                    value={reviewDraft.sourcePublishedAt}
                    onChange={(e) => setReviewDraft((p) => ({ ...p, sourcePublishedAt: e.target.value }))}
                  />
                </label>
              </div>

              <label htmlFor="bcp-rev-summary" className="bcp-notes-label">
                Details for Human Reviewer
                <textarea
                  id="bcp-rev-summary"
                  rows={2}
                  required
                  value={reviewDraft.summary}
                  onChange={(e) => setReviewDraft((p) => ({ ...p, summary: e.target.value }))}
                />
              </label>

              {reviewDraft.itemType === REVIEW_ITEM_TYPES.EXTRACTED_CLAUSE && (
                <label htmlFor="bcp-rev-clause" className="bcp-notes-label">
                  Exact Extracted Clause Quote
                  <textarea
                    id="bcp-rev-clause"
                    rows={2}
                    value={reviewDraft.extractedClauseText}
                    onChange={(e) => setReviewDraft((p) => ({ ...p, extractedClauseText: e.target.value }))}
                  />
                </label>
              )}

              <label className="bcp-honeypot" aria-hidden="true">
                Leave blank
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={reviewDraft.website_trap}
                  onChange={(e) => setReviewDraft((p) => ({ ...p, website_trap: e.target.value }))}
                />
              </label>

              {reviewErrors.length > 0 && (
                <div className="bcp-banner bcp-banner--error" role="alert">
                  <ul>
                    {reviewErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {reviewSuccess && <p className="bcp-banner bcp-banner--success">{reviewSuccess}</p>}

              <button type="submit" className="bcp-btn bcp-btn--primary">
                Queue for Human Review
              </button>
            </form>

            {decisionFeedback && (
              <p className="bcp-banner bcp-banner--info" role="status">
                {decisionFeedback}
              </p>
            )}

            <div className="bcp-review-list">
              <h3>Pending & Reviewed Items ({reviewQueue.length})</h3>
              {reviewQueue.map((item) => (
                <article key={item.id} className="bcp-review-card">
                  <div className="bcp-route-card-top">
                    <strong>
                      [{item.itemType}] {item.routeCode}: {item.title}
                    </strong>
                    <span className="bcp-badge bcp-badge--amended">{item.status}</span>
                  </div>
                  <p>{item.summary}</p>
                  {item.extractedClauseText && (
                    <blockquote className="bcp-quote">"{item.extractedClauseText}"</blockquote>
                  )}
                  <p className="bcp-muted">
                    Source Date: {item.sourcePublishedAt || 'N/A'} ·{' '}
                    {item.officialSourceUrl ? (
                      <a href={item.officialSourceUrl} target="_blank" rel="noopener noreferrer">
                        Source Link
                      </a>
                    ) : (
                      'No URL attached'
                    )}
                  </p>
                  {item.reviewerNotes && (
                    <p className="bcp-muted">
                      <strong>Reviewer Rationale:</strong> {item.reviewerNotes}
                    </p>
                  )}

                  {item.status === REVIEW_QUEUE_STATUSES.PENDING_REVIEW && (
                    <div className="bcp-review-actions">
                      <label htmlFor={`dec-note-${item.id}`}>
                        Reviewer Rationale (min 5 chars)
                        <input
                          id={`dec-note-${item.id}`}
                          type="text"
                          value={decisionNotesMap[item.id] || ''}
                          onChange={(e) =>
                            setDecisionNotesMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="Verified against dated circular..."
                        />
                      </label>
                      <div className="bcp-toolbar-group">
                        <button
                          type="button"
                          className="bcp-btn bcp-btn--primary"
                          onClick={() =>
                            handleReviewDecision(
                              item.id,
                              item.itemType === REVIEW_ITEM_TYPES.SOURCE_CONFLICT
                                ? 'resolve_conflict'
                                : item.itemType === REVIEW_ITEM_TYPES.SENSITIVE_SUBMISSION
                                  ? 'redact_and_approve'
                                  : 'approve'
                            )
                          }
                        >
                          Approve & Record Supersession
                        </button>
                        <button
                          type="button"
                          className="bcp-btn"
                          onClick={() => handleReviewDecision(item.id, 'clarify')}
                        >
                          Needs Clarification
                        </button>
                        <button
                          type="button"
                          className="bcp-btn bcp-btn--danger"
                          onClick={() => handleReviewDecision(item.id, 'reject')}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <div className="bcp-audit-box">
              <h3>
                <History size={16} aria-hidden="true" /> Append-Only Audit History ({auditHistory.length})
              </h3>
              {auditHistory.length === 0 ? (
                <p className="bcp-muted">No actions logged yet in this session.</p>
              ) : (
                <ul>
                  {auditHistory.map((ev) => (
                    <li key={ev.id}>
                      <strong>{ev.action}</strong> ({ev.actorRole}) · {ev.timestamp} — {ev.summary}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
