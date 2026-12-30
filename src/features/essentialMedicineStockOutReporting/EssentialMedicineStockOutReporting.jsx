/**
 * @file EssentialMedicineStockOutReporting.jsx
 * @description Responsive, keyboard-accessible, jurisdiction-aware workflow
 * for Essential Medicine Availability and Public Hospital Stock-Out Reporting
 * (#6932). Informational and navigation aid only — never supplies medicines,
 * confirms live stock, submits complaints, recommends medication substitutes
 * or dosage changes, dispatches emergencies, or implies government affiliation.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  CATEGORY_OPTIONS,
  FACILITY_TIER_OPTIONS,
  GUIDE_META,
  LOCAL_BODY_OPTIONS,
  STATE_PROFILES,
} from './catalog.js';
import { resolveMedicineWorkflow } from './engine.js';
import {
  ChecklistAndDraftPanel,
  CorrectionReportPanel,
  EscalationLadderPanel,
  GlossaryPanel,
  LocalTrackerPanel,
  SourceMetadataCard,
  SourcesDirectoryPanel,
  StagesAndStatusPanel,
} from './ReportingPanels.jsx';
import {
  DEFAULT_REFERENCE_DATE,
  GOVERNANCE_TIER_LABELS,
} from './schema.js';
import {
  clearReporterState,
  loadReporterState,
  saveReporterState,
} from './storage.js';
import { getCopy, SUPPORTED_LANGUAGES } from './translations.js';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'stages',
  'checklist',
  'tracker',
  'escalation',
  'sources',
  'correction',
  'glossary',
];

export default function EssentialMedicineStockOutReporting({
  initialViewState = 'ready',
  initialTab = 'route',
  initialReferenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const initialSaved = useMemo(() => loadReporterState(), []);

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'route',
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate] = useState(initialReferenceDate);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  );

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [facilityTier, setFacilityTier] = useState(initialSaved.facilityTier);
  const [categoryId, setCategoryId] = useState(initialSaved.categoryId);
  const [localBodyType, setLocalBodyType] = useState(initialSaved.localBodyType);
  const [isCentralHospital, setIsCentralHospital] = useState(
    initialSaved.isCentralHospital,
  );
  const [isUrgentClinicalNeed, setIsUrgentClinicalNeed] = useState(
    initialSaved.isUrgentClinicalNeed,
  );
  const [hasWrittenNaSlip, setHasWrittenNaSlip] = useState(
    initialSaved.hasWrittenNaSlip,
  );
  const [observedDate, setObservedDate] = useState(initialSaved.observedDate);
  const [checkedDocIds, setCheckedDocIds] = useState(initialSaved.checkedDocIds);
  const [followUpEntries, setFollowUpEntries] = useState(
    initialSaved.followUpEntries,
  );
  const [statusMessage, setStatusMessage] = useState('');

  const tabRefs = useRef({});
  const copy = useMemo(() => getCopy(lang), [lang]);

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
    saveReporterState({
      stateId,
      facilityTier,
      categoryId,
      localBodyType,
      isCentralHospital,
      isUrgentClinicalNeed,
      hasWrittenNaSlip,
      observedDate,
      checkedDocIds,
      followUpEntries,
    });
  }, [
    stateId,
    facilityTier,
    categoryId,
    localBodyType,
    isCentralHospital,
    isUrgentClinicalNeed,
    hasWrittenNaSlip,
    observedDate,
    checkedDocIds,
    followUpEntries,
  ]);

  const routeInput = useMemo(
    () => ({
      stateId,
      facilityTier,
      categoryId,
      localBodyType,
      isCentralHospital,
      isUrgentClinicalNeed,
      hasWrittenNaSlip,
      observedDate,
    }),
    [
      stateId,
      facilityTier,
      categoryId,
      localBodyType,
      isCentralHospital,
      isUrgentClinicalNeed,
      hasWrittenNaSlip,
      observedDate,
    ],
  );

  const routeResult = useMemo(
    () => resolveMedicineWorkflow(routeInput, referenceDate),
    [routeInput, referenceDate],
  );

  function handleTabKeyDown(e, index) {
    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    if (e.key === 'ArrowLeft')
      nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (e.key === 'Home') nextIndex = 0;
    if (e.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex !== null) {
      e.preventDefault();
      const nextKey = TAB_KEYS[nextIndex];
      setActiveTab(nextKey);
      tabRefs.current[nextKey]?.focus();
    }
  }

  function handleToggleDoc(docId) {
    setCheckedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId],
    );
  }

  function handleAddEntry(entry) {
    setFollowUpEntries((prev) => [entry, ...prev].slice(0, 50));
  }

  function handleUpdateStatus(entryId, nextStatus) {
    setFollowUpEntries((prev) =>
      prev.map((item) =>
        item.id === entryId ? { ...item, statusId: nextStatus } : item,
      ),
    );
  }

  function handleDeleteEntry(entryId) {
    setFollowUpEntries((prev) => prev.filter((item) => item.id !== entryId));
  }

  function handleLoadSamples(samples) {
    setFollowUpEntries((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const newOnes = samples.filter((s) => !existingIds.has(s.id));
      return [...newOnes, ...prev].slice(0, 50);
    });
    setStatusMessage('Illustrative sample entries loaded locally.');
  }

  function handleClearLocalData() {
    const reset = clearReporterState();
    setStateId(reset.stateId);
    setFacilityTier(reset.facilityTier);
    setCategoryId(reset.categoryId);
    setLocalBodyType(reset.localBodyType);
    setIsCentralHospital(reset.isCentralHospital);
    setIsUrgentClinicalNeed(reset.isUrgentClinicalNeed);
    setHasWrittenNaSlip(reset.hasWrittenNaSlip);
    setObservedDate(reset.observedDate);
    setCheckedDocIds([]);
    setFollowUpEntries([]);
    setStatusMessage(copy.localClearedMsg);
  }

  function handleRetry() {
    setRetryCount((c) => c + 1);
    setViewState('ready');
  }

  return (
    <main className="em-workspace" aria-label={GUIDE_META.shortTitle}>
      <StandardPageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
        badgeText={copy.badge}
        badgeType="neutral"
        align="left"
        maxWidth="920px"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: GUIDE_META.shortTitle },
        ]}
        style={{ marginBottom: '1.25rem' }}
      >
        <div className="em-toolbar">
          <div className="em-lang-group" role="group" aria-label="Language switcher">
            {SUPPORTED_LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                className={`em-btn em-btn--sm${lang === item.code ? ' em-btn--active' : ''}`}
                aria-pressed={lang === item.code}
                onClick={() => setLang(item.code)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="em-actions">
            <span className="em-muted">
              Rule v{GUIDE_META.ruleVersion} · Verified {referenceDate}
            </span>
            <button
              type="button"
              className="em-btn em-btn--danger em-btn--sm"
              onClick={handleClearLocalData}
            >
              {copy.clearLocalData}
            </button>
          </div>
        </div>
      </StandardPageHeader>

      <section className="em-banner em-banner--scope" aria-label="Scope and non-affiliation notice">
        <h2>{copy.scopeBannerTitle}</h2>
        <p>{copy.scopeBannerBody}</p>
      </section>

      <section className="em-banner em-banner--safety" aria-label="Clinical and emergency safety notice">
        <h2>{copy.clinicalSafetyTitle}</h2>
        <p>{copy.clinicalSafetyBody}</p>
      </section>

      {isOffline && (
        <div className="em-banner em-banner--offline" role="status" aria-live="polite">
          <strong>Offline mode:</strong> {copy.offlineNotice}
        </div>
      )}

      {statusMessage && (
        <p className="em-live-msg" role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}

      {viewState === 'loading' && (
        <LoadingState
          title="Loading medicine guidance"
          message="Preparing jurisdiction rules and source freshness checks..."
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Unable to load workflow state"
          message="The bundled rule pack could not be displayed. Retry to restore local navigation."
          errorCode="EM-LOAD-ERR"
          retryCount={retryCount}
          onRetry={handleRetry}
        />
      )}

      {viewState === 'ready' && (
        <>
          <div
            className="em-tablist"
            role="tablist"
            aria-label="Essential medicine reporting sections"
          >
            {TAB_KEYS.map((key, index) => (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[key] = el;
                }}
                id={`em-tab-${key}`}
                type="button"
                role="tab"
                className="em-tab"
                aria-selected={activeTab === key}
                aria-controls={`em-panel-${key}`}
                tabIndex={activeTab === key ? 0 : -1}
                onClick={() => setActiveTab(key)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                {copy.tabs[key]}
              </button>
            ))}
          </div>

          <section
            id={`em-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`em-tab-${activeTab}`}
            className="em-panel"
          >
            {activeTab === 'route' && (
              <div className="em-stack">
                <h2>Decision Points & Jurisdiction Routing</h2>
                <div className="em-grid">
                  <div className="em-field">
                    <label htmlFor="em-state-select">State / UT</label>
                    <select
                      id="em-state-select"
                      className="em-select"
                      value={stateId}
                      onChange={(e) => setStateId(e.target.value)}
                    >
                      {STATE_PROFILES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="em-field">
                    <label htmlFor="em-facility-select">Public facility tier</label>
                    <select
                      id="em-facility-select"
                      className="em-select"
                      value={facilityTier}
                      onChange={(e) => setFacilityTier(e.target.value)}
                    >
                      {FACILITY_TIER_OPTIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="em-field">
                    <label htmlFor="em-category-select">Issue / stock-out category</label>
                    <select
                      id="em-category-select"
                      className="em-select"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      {CATEGORY_OPTIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="em-field">
                    <label htmlFor="em-local-body-select">Local-body context</label>
                    <select
                      id="em-local-body-select"
                      className="em-select"
                      value={localBodyType}
                      onChange={(e) => setLocalBodyType(e.target.value)}
                    >
                      {LOCAL_BODY_OPTIONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="em-field">
                    <label htmlFor="em-observed-date">Date observed (optional)</label>
                    <input
                      id="em-observed-date"
                      className="em-input"
                      type="date"
                      value={observedDate}
                      onChange={(e) => setObservedDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="em-grid">
                  <label className="em-checkbox-row" htmlFor="em-chk-central">
                    <input
                      id="em-chk-central"
                      type="checkbox"
                      checked={isCentralHospital}
                      onChange={(e) => setIsCentralHospital(e.target.checked)}
                    />
                    <span>Central-govt hospital (e.g., AIIMS, Safdarjung, RML, CGHS, ESIC, Railway)</span>
                  </label>
                  <label className="em-checkbox-row" htmlFor="em-chk-urgent">
                    <input
                      id="em-chk-urgent"
                      type="checkbox"
                      checked={isUrgentClinicalNeed}
                      onChange={(e) => setIsUrgentClinicalNeed(e.target.checked)}
                    />
                    <span>Urgent / time-sensitive medical need (shows safety steps)</span>
                  </label>
                  <label className="em-checkbox-row" htmlFor="em-chk-na">
                    <input
                      id="em-chk-na"
                      type="checkbox"
                      checked={hasWrittenNaSlip}
                      onChange={(e) => setHasWrittenNaSlip(e.target.checked)}
                    />
                    <span>Already received dated written "NA" endorsement</span>
                  </label>
                </div>

                {!routeResult.valid ? (
                  <div className="em-banner em-banner--safety" role="alert">
                    <h3>Please fix input errors</h3>
                    <ul>
                      {routeResult.errors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="em-stack">
                    {routeResult.urgentSafetyBanner && (
                      <div className="em-banner em-banner--safety" role="alert">
                        <h3>Priority / Safety Reminder</h3>
                        <p>
                          Do not wait on a stock-out complaint during urgent care. Call <strong>112</strong> or return to your prescribing Medical Officer / nearest emergency department. Dedicated helplines: NTEP TB <strong>{GUIDE_META.tbHelpline}</strong> · NACP ART <strong>{GUIDE_META.aidsHelpline}</strong> · PM-JAY <strong>{GUIDE_META.pmjayHelpline}</strong>.
                        </p>
                      </div>
                    )}

                    {routeResult.jurisdictionGap && (
                      <div className="em-banner em-banner--warning" role="status">
                        <h3>Jurisdiction Gap Notice</h3>
                        <p>
                          No state-specific portal is verified in this guide for <strong>{routeResult.stateProfile.name}</strong>. Falling back to Union NHM FDSI and CPGRAMS references — confirm your State EDL and grievance desk directly at the hospital notice board.
                        </p>
                      </div>
                    )}

                    <div className="em-banner em-banner--warning" role="status">
                      <h3>Live Counter Stock Status: UNAVAILABLE</h3>
                      <p>{routeResult.liveStockNotice}</p>
                    </div>

                    {routeResult.outdatedOrConflictingNotices.length > 0 && (
                      <div className="em-banner em-banner--warning" role="status">
                        <h3>Source Freshness / Conflict Alerts for This Route</h3>
                        <ul>
                          {routeResult.outdatedOrConflictingNotices.map((notice) => (
                            <li key={notice.sourceId}>
                              <strong>{notice.title}</strong> [{notice.label}]: {notice.warning}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <article className="em-card">
                      <span className="em-tier-pill">
                        Primary Authority · {GOVERNANCE_TIER_LABELS[routeResult.primaryAuthority.tier]}
                      </span>
                      <h3>{routeResult.primaryAuthority.name}</h3>
                      <p style={{ margin: '0.25rem 0 0' }}>{routeResult.primaryAuthority.reason}</p>
                    </article>

                    <section aria-labelledby="em-tiers-heading">
                      <h3 id="em-tiers-heading">Central, State, District & Local-Body Responsibilities</h3>
                      <div className="em-grid--2">
                        {routeResult.tierResponsibilities.map((item) => (
                          <article key={item.tier} className="em-card">
                            <h4>{item.title}</h4>
                            <p className="em-muted" style={{ margin: 0 }}>{item.summary}</p>
                          </article>
                        ))}
                      </div>
                    </section>

                    <section aria-labelledby="em-layers-heading">
                      <h3 id="em-layers-heading">Essential List vs Facility Formulary vs Live Stock</h3>
                      <div className="em-grid">
                        {routeResult.layerGuidance.map((layer) => (
                          <article key={layer.id} className="em-card">
                            <span className="em-tier-pill">Layer {layer.layerOrder} · {layer.scope}</span>
                            <h4>{layer.title}</h4>
                            <p className="em-muted">{layer.description}</p>
                            <p style={{ margin: 0, fontSize: '0.86rem' }}>
                              <strong>Here:</strong> {layer.availabilityHere}
                            </p>
                          </article>
                        ))}
                      </div>
                    </section>

                    <section aria-labelledby="em-steps-heading">
                      <h3 id="em-steps-heading">Recommended Non-Clinical Next Steps</h3>
                      <ol>
                        {routeResult.nextSteps.map((step) => (
                          <li key={step} style={{ marginBottom: '0.45rem' }}>
                            {step}
                          </li>
                        ))}
                      </ol>
                    </section>

                    <section aria-labelledby="em-route-sources-heading" className="em-stack">
                      <h3 id="em-route-sources-heading">Official Links & Freshness for This Selection</h3>
                      {routeResult.relevantSources.map((source) => (
                        <SourceMetadataCard
                          key={source.id}
                          source={source}
                          isOffline={isOffline}
                        />
                      ))}
                    </section>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'stages' && <StagesAndStatusPanel />}

            {activeTab === 'checklist' && (
              <ChecklistAndDraftPanel
                routeInput={routeInput}
                routeResult={routeResult}
                checkedDocIds={checkedDocIds}
                onToggleDoc={handleToggleDoc}
              />
            )}

            {activeTab === 'tracker' && (
              <LocalTrackerPanel
                entries={followUpEntries}
                onAddEntry={handleAddEntry}
                onUpdateStatus={handleUpdateStatus}
                onDeleteEntry={handleDeleteEntry}
                onLoadSamples={handleLoadSamples}
                defaultStateId={stateId}
                defaultFacilityTier={facilityTier}
                defaultCategoryId={categoryId}
                defaultLocalBodyType={localBodyType}
              />
            )}

            {activeTab === 'escalation' && (
              <EscalationLadderPanel
                escalationChain={routeResult.escalationChain || []}
                isOffline={isOffline}
              />
            )}

            {activeTab === 'sources' && (
              <SourcesDirectoryPanel
                referenceDate={referenceDate}
                isOffline={isOffline}
              />
            )}

            {activeTab === 'correction' && <CorrectionReportPanel />}

            {activeTab === 'glossary' && <GlossaryPanel />}
          </section>
        </>
      )}
    </main>
  );
}
