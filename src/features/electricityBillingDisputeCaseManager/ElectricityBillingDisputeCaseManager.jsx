/**
 * @file ElectricityBillingDisputeCaseManager.jsx
 * @description Guided, accessible, responsive workflow for abnormal bills,
 * defective meters, security-deposit disputes, disconnection notices, and
 * CGRF/Ombudsman escalation (#7283). Independent informational civic guide —
 * never submits applications, guarantees outcomes, or implies government
 * affiliation.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  DISPUTE_TYPE_META,
  GLOSSARY_ITEMS,
  GUIDE_META,
  STATE_PROFILES,
} from './catalog.js';
import {
  BillComparisonPanel,
  EscalationAndCaseLogPanel,
  EvidenceAndDraftPanel,
  GlossaryPanel,
  RoutingAndDeadlinesPanel,
  SourcesAndGapsPanel,
  StateComparisonPanel,
} from './CasePanels.jsx';
import {
  analyzeBillComparison,
  getStateProfile,
  resolveDisputeCaseRoute,
} from './engine.js';
import {
  CONSUMER_CATEGORIES,
  DEFAULT_REFERENCE_DATE,
  DISPUTE_TYPES,
  METER_TYPES,
  isValidIsoDate,
} from './schema.js';
import {
  clearCaseState,
  loadCaseState,
  saveCaseState,
} from './storage.js';
import { SUPPORTED_LANGUAGES, getCopy } from './translations.js';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'compare',
  'checklist',
  'escalation',
  'states',
  'sources',
  'glossary',
];

const METER_TYPE_LABELS = {
  postpaid_electronic: 'Postpaid electronic / digital',
  smart_postpaid: 'Smart meter (postpaid)',
  prepaid_smart: 'Smart / prepaid meter',
  electromechanical_or_legacy: 'Legacy / electromechanical meter',
  unknown_meter: 'Unsure / check meter faceplate',
};

const CATEGORY_LABELS = {
  domestic: 'Domestic / Residential',
  commercial_lt: 'Commercial (LT)',
  agricultural: 'Agricultural',
  industrial_lt_ht: 'Industrial (LT / HT)',
  unknown_category: 'Unsure / verify bill',
};

function createEmptyBillInput() {
  return {
    currentBillAmount: '',
    currentUnitsKwh: '',
    billingCycleDays: '30',
    readingType: 'actual',
    previousMonthlyAmounts: ['', '', '', '', '', ''],
    previousMonthlyUnits: ['', '', '', '', '', ''],
    noticeReceivedDate: '',
    proposedDisconnectionDate: '',
    arrearFirstDueDate: '',
    arrearContinuity: 'not_applicable',
  };
}

function createSyntheticBillInput() {
  return {
    currentBillAmount: '6800',
    currentUnitsKwh: '740',
    billingCycleDays: '30',
    readingType: 'estimated_or_provisional',
    previousMonthlyAmounts: ['1800', '1950', '2100', '2000', '1900', '2050'],
    previousMonthlyUnits: ['210', '220', '235', '225', '215', '230'],
    noticeReceivedDate: '2026-12-20',
    proposedDisconnectionDate: '2026-12-29',
    arrearFirstDueDate: '2024-06-01',
    arrearContinuity: 'not_continuously_shown',
  };
}

export default function ElectricityBillingDisputeCaseManager({
  initialViewState = 'ready',
  initialTab = 'route',
}) {
  const initialSaved = useMemo(() => loadCaseState(), []);

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'route'
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate, setReferenceDate] = useState(DEFAULT_REFERENCE_DATE);
  const [triggerDate, setTriggerDate] = useState('');
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [storageBackend, setStorageBackend] = useState('localStorage');
  const [statusMessage, setStatusMessage] = useState('');

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [discomId, setDiscomId] = useState(initialSaved.discomId);
  const [disputeType, setDisputeType] = useState(initialSaved.disputeType);
  const [meterType, setMeterType] = useState(initialSaved.meterType);
  const [consumerCategory, setConsumerCategory] = useState(initialSaved.consumerCategory);
  const [checkedChecklistIds, setCheckedChecklistIds] = useState(initialSaved.checkedChecklistIds);
  const [caseLogs, setCaseLogs] = useState(initialSaved.caseLogs);
  const [billInput, setBillInput] = useState(createEmptyBillInput);

  const tabRefs = useRef([]);
  const copy = getCopy(lang);
  const effectiveRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const activeStateProfile = useMemo(() => getStateProfile(stateId), [stateId]);
  const disputeOptions = useMemo(() => DISPUTE_TYPES.map((id) => DISPUTE_TYPE_META[id]), []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const result = saveCaseState({
      stateId,
      discomId,
      disputeType,
      meterType,
      consumerCategory,
      checkedChecklistIds,
      caseLogs,
    });
    setStorageBackend(result.backend);
  }, [stateId, discomId, disputeType, meterType, consumerCategory, checkedChecklistIds, caseLogs]);

  const route = useMemo(
    () =>
      resolveDisputeCaseRoute({
        stateId,
        discomId,
        disputeType,
        meterType,
        consumerCategory,
        triggerDate: triggerDate || null,
        referenceDate: effectiveRefDate,
      }),
    [stateId, discomId, disputeType, meterType, consumerCategory, triggerDate, effectiveRefDate]
  );

  const analysis = useMemo(
    () => analyzeBillComparison(billInput, effectiveRefDate),
    [billInput, effectiveRefDate]
  );

  const handleStateChange = (nextStateId) => {
    const profile = getStateProfile(nextStateId);
    setStateId(profile.id);
    setDiscomId(profile.discoms[0]?.id || '');
    setStatusMessage(`Updated jurisdiction to ${profile.name}.`);
  };

  const handleToggleChecklist = (id) => {
    setCheckedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCaseLog = (entry) => {
    setCaseLogs((prev) => [entry, ...prev]);
    setStatusMessage('Case note added locally.');
  };

  const handleUpdateStage = (id, nextStage) => {
    setCaseLogs((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, stage: nextStage, updatedAt: new Date().toISOString().slice(0, 10) }
          : item
      )
    );
    setStatusMessage('Case stage updated.');
  };

  const handleDeleteCaseLog = (id) => {
    setCaseLogs((prev) => prev.filter((item) => item.id !== id));
    setStatusMessage('Case entry removed.');
  };

  const handleResetAll = () => {
    clearCaseState();
    setStateId('maharashtra');
    setDiscomId('msedcl');
    setDisputeType('abnormal_bill');
    setMeterType('postpaid_electronic');
    setConsumerCategory('domestic');
    setCheckedChecklistIds([]);
    setCaseLogs([]);
    setBillInput(createEmptyBillInput());
    setTriggerDate('');
    setReferenceDate(DEFAULT_REFERENCE_DATE);
    setStatusMessage('Local case data cleared.');
  };

  const handleRetry = () => {
    setRetryCount((c) => c + 1);
    setViewState('ready');
    setStatusMessage('Workspace reloaded.');
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setActiveTab(TAB_KEYS[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <main className="ebdm-page" id="main-content">
      <StandardPageHeader
        eyebrow={copy.eyebrow}
        badgeText={`Snapshot ${GUIDE_META.lastReviewedDate}`}
        badgeType="accent"
        align="left"
        title={copy.title}
        subtitle={copy.subtitle}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Electricity Billing Dispute Case Manager' },
        ]}
      />

      <div className="ebdm-banner ebdm-banner--independent" role="note">
        <strong>{copy.independentBanner}</strong>
      </div>

      {isOffline && (
        <div className="ebdm-banner ebdm-banner--offline" role="status" aria-live="polite">
          {copy.offlineBanner}
        </div>
      )}

      {storageBackend === 'memory' && (
        <div className="ebdm-banner ebdm-banner--warning" role="status">
          {copy.storageMemoryNote}
        </div>
      )}

      <div className="ebdm-toolbar">
        <div className="ebdm-toolbar__group">
          <label htmlFor="ebdm-lang-select" style={{ fontWeight: 600 }}>Language:</label>
          <select
            id="ebdm-lang-select"
            className="ebdm-select"
            style={{ width: 'auto' }}
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          >
            {SUPPORTED_LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </div>

        <div className="ebdm-toolbar__group">
          <span className="ebdm-muted">Rule version: {GUIDE_META.ruleVersion}</span>
          <button type="button" className="ebdm-btn ebdm-btn--danger" onClick={handleResetAll}>
            {copy.resetButton}
          </button>
        </div>
      </div>

      {viewState === 'loading' && (
        <LoadingState
          title="Preparing Electricity Dispute Workspace"
          message="Loading statutory references, jurisdiction profiles, and local case tracker..."
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Unable to load dispute workspace"
          message="A temporary display error interrupted the workspace. Your local notes remain safe in browser storage."
          onRetry={handleRetry}
          retryLabel={copy.retryButton}
          retryCount={retryCount}
        />
      )}

      {viewState === 'ready' && (
        <>
          <section className="ebdm-card" aria-labelledby="ebdm-intake-heading">
            <h2 id="ebdm-intake-heading">{copy.intakeHeading}</h2>
            <div className="ebdm-grid">
              <div className="ebdm-field">
                <label htmlFor="ebdm-state">{copy.stateLabel}</label>
                <select
                  id="ebdm-state"
                  className="ebdm-select"
                  value={stateId}
                  onChange={(e) => handleStateChange(e.target.value)}
                >
                  {STATE_PROFILES.map((profile) => (
                    <option key={profile.id} value={profile.id}>{profile.name}</option>
                  ))}
                </select>
              </div>

              <div className="ebdm-field">
                <label htmlFor="ebdm-discom">{copy.discomLabel}</label>
                <select
                  id="ebdm-discom"
                  className="ebdm-select"
                  value={route.discom.id}
                  onChange={(e) => setDiscomId(e.target.value)}
                >
                  {activeStateProfile.discoms.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="ebdm-field">
                <label htmlFor="ebdm-dispute-type">{copy.disputeTypeLabel}</label>
                <select
                  id="ebdm-dispute-type"
                  className="ebdm-select"
                  value={disputeType}
                  onChange={(e) => setDisputeType(e.target.value)}
                >
                  {disputeOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="ebdm-field">
                <label htmlFor="ebdm-meter-type">{copy.meterTypeLabel}</label>
                <select
                  id="ebdm-meter-type"
                  className="ebdm-select"
                  value={meterType}
                  onChange={(e) => setMeterType(e.target.value)}
                >
                  {METER_TYPES.map((mt) => (
                    <option key={mt} value={mt}>{METER_TYPE_LABELS[mt]}</option>
                  ))}
                </select>
              </div>

              <div className="ebdm-field">
                <label htmlFor="ebdm-category">{copy.categoryLabel}</label>
                <select
                  id="ebdm-category"
                  className="ebdm-select"
                  value={consumerCategory}
                  onChange={(e) => setConsumerCategory(e.target.value)}
                >
                  {CONSUMER_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
                  ))}
                </select>
              </div>

              <div className="ebdm-field">
                <label htmlFor="ebdm-trigger-date">{copy.triggerDateLabel}</label>
                <input
                  id="ebdm-trigger-date"
                  className="ebdm-input"
                  type="date"
                  value={triggerDate}
                  onChange={(e) => setTriggerDate(e.target.value)}
                />
              </div>

              <div className="ebdm-field">
                <label htmlFor="ebdm-ref-date">{copy.refDateLabel}</label>
                <input
                  id="ebdm-ref-date"
                  className="ebdm-input"
                  type="date"
                  value={referenceDate}
                  onChange={(e) => setReferenceDate(e.target.value)}
                />
              </div>
            </div>
            <p className="ebdm-muted" style={{ marginTop: '0.65rem', marginBottom: 0 }}>
              {route.disputeMeta.shortDesc}
            </p>
          </section>

          {route.staleWarnings.length > 0 && (
            <div className="ebdm-banner ebdm-banner--warning" role="status">
              <strong>Source Freshness & Coverage Notice:</strong>
              <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.25rem' }}>
                {route.staleWarnings.map((warn) => (
                  <li key={warn}>{warn}</li>
                ))}
              </ul>
            </div>
          )}

          <div
            className="ebdm-tablist"
            role="tablist"
            aria-label="Case manager sections"
          >
            {TAB_KEYS.map((key, idx) => (
              <button
                key={key}
                ref={(el) => { tabRefs.current[idx] = el; }}
                id={`ebdm-tab-${key}`}
                type="button"
                role="tab"
                className="ebdm-tab"
                aria-selected={activeTab === key}
                aria-controls={`ebdm-panel-${key}`}
                tabIndex={activeTab === key ? 0 : -1}
                onClick={() => setActiveTab(key)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {copy.tabs[key]}
              </button>
            ))}
          </div>

          <div
            id={`ebdm-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`ebdm-tab-${activeTab}`}
          >
            {activeTab === 'route' && <RoutingAndDeadlinesPanel route={route} />}
            {activeTab === 'compare' && (
              <BillComparisonPanel
                billInput={billInput}
                onChangeBillInput={setBillInput}
                analysis={analysis}
                onLoadSample={() => {
                  setBillInput(createSyntheticBillInput());
                  setStatusMessage('Loaded synthetic bill example.');
                }}
                onClearBill={() => {
                  setBillInput(createEmptyBillInput());
                  setStatusMessage('Cleared bill comparison inputs.');
                }}
                referenceDate={effectiveRefDate}
              />
            )}
            {activeTab === 'checklist' && (
              <EvidenceAndDraftPanel
                route={route}
                analysis={analysis}
                checkedChecklistIds={checkedChecklistIds}
                onToggleChecklist={handleToggleChecklist}
              />
            )}
            {activeTab === 'escalation' && (
              <EscalationAndCaseLogPanel
                route={route}
                caseLogs={caseLogs}
                onAddCaseLog={handleAddCaseLog}
                onUpdateStage={handleUpdateStage}
                onDeleteCaseLog={handleDeleteCaseLog}
                referenceDate={effectiveRefDate}
              />
            )}
            {activeTab === 'states' && (
              <StateComparisonPanel defaultLeftStateId={stateId} />
            )}
            {activeTab === 'sources' && (
              <SourcesAndGapsPanel stateId={stateId} referenceDate={effectiveRefDate} />
            )}
            {activeTab === 'glossary' && (
              <GlossaryPanel items={GLOSSARY_ITEMS} />
            )}
          </div>
        </>
      )}

      <p className="ebdm-sr-only" role="status" aria-live="polite">
        {statusMessage}
      </p>
    </main>
  );
}
