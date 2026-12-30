/**
 * @file ClinicalEstablishmentRegistrationVerification.jsx
 * @description Responsive, keyboard-accessible, jurisdiction-aware workflow
 * for Clinical Establishment Registration Verification and Complaint Evidence
 * (#6931). Informational and navigation aid only — never approves/issues
 * licences, checks live registries, submits complaints, makes legal verdicts,
 * or implies government affiliation.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  FACILITY_TYPE_OPTIONS,
  GUIDE_META,
  ILLUSTRATIVE_SAMPLE_ENTRIES,
  ISSUE_CATEGORY_OPTIONS,
  LOCAL_BODY_OPTIONS,
  STATE_PROFILES,
} from './catalog.js';
import { resolveVerificationWorkflow } from './engine.js';
import {
  DEFAULT_REFERENCE_DATE,
  GOVERNANCE_TIER_LABELS,
  MAX_EVIDENCE_ENTRIES,
} from './schema.js';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from './storage.js';
import { getCopy, SUPPORTED_LANGUAGES } from './translations.js';
import {
  ChecklistAndDraftPanel,
  CorrectionReportPanel,
  EscalationLadderPanel,
  GlossaryPanel,
  LocalTrackerPanel,
  SourceMetadataCard,
  SourcesDirectoryPanel,
  StagesAndStatusPanel,
} from './VerificationPanels.jsx';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'stages',
  'evidence',
  'tracker',
  'escalation',
  'sources',
  'correction',
  'glossary',
];

export default function ClinicalEstablishmentRegistrationVerification({
  initialViewState = 'ready',
  initialTab = 'route',
  initialReferenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const initialSaved = useMemo(() => loadWorkspaceState(), []);

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'route',
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate] = useState(initialReferenceDate);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  const [feedback, setFeedback] = useState('');

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [facilityType, setFacilityType] = useState(initialSaved.facilityType);
  const [issueCategory, setIssueCategory] = useState(initialSaved.issueCategory);
  const [localBodyType, setLocalBodyType] = useState(initialSaved.localBodyType);
  const [hasDisplayedCert, setHasDisplayedCert] = useState(initialSaved.hasDisplayedCert);
  const [isPublicFacility, setIsPublicFacility] = useState(initialSaved.isPublicFacility);
  const [isUrgentClinicalRisk, setIsUrgentClinicalRisk] = useState(
    initialSaved.isUrgentClinicalRisk,
  );
  const [hasWrittenBillsOrReceipts, setHasWrittenBillsOrReceipts] = useState(
    initialSaved.hasWrittenBillsOrReceipts,
  );
  const [observedDate, setObservedDate] = useState(initialSaved.observedDate);
  const [checkedDocIds, setCheckedDocIds] = useState(initialSaved.checkedDocIds);
  const [evidenceEntries, setEvidenceEntries] = useState(initialSaved.evidenceEntries);

  const tabRefs = useRef({});
  const copy = getCopy(lang);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  useEffect(() => {
    saveWorkspaceState({
      stateId,
      facilityType,
      issueCategory,
      localBodyType,
      hasDisplayedCert,
      isPublicFacility,
      isUrgentClinicalRisk,
      hasWrittenBillsOrReceipts,
      observedDate,
      checkedDocIds,
      evidenceEntries,
    });
  }, [
    stateId,
    facilityType,
    issueCategory,
    localBodyType,
    hasDisplayedCert,
    isPublicFacility,
    isUrgentClinicalRisk,
    hasWrittenBillsOrReceipts,
    observedDate,
    checkedDocIds,
    evidenceEntries,
  ]);

  const routeInput = useMemo(
    () => ({
      stateId,
      facilityType,
      issueCategory,
      localBodyType,
      hasDisplayedCert,
      isPublicFacility,
      isUrgentClinicalRisk,
      hasWrittenBillsOrReceipts,
      observedDate,
    }),
    [
      stateId,
      facilityType,
      issueCategory,
      localBodyType,
      hasDisplayedCert,
      isPublicFacility,
      isUrgentClinicalRisk,
      hasWrittenBillsOrReceipts,
      observedDate,
    ],
  );

  const routeResult = useMemo(
    () => resolveVerificationWorkflow(routeInput, referenceDate),
    [routeInput, referenceDate],
  );

  function handleTabKeyDown(event, index) {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextKey = TAB_KEYS[nextIndex];
    setActiveTab(nextKey);
    tabRefs.current[nextKey]?.focus();
  }

  function handleToggleDoc(docId) {
    setCheckedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId],
    );
  }

  function handleAddEntry(entry) {
    setEvidenceEntries((prev) => [entry, ...prev].slice(0, MAX_EVIDENCE_ENTRIES));
  }

  function handleUpdateStatus(entryId, statusId) {
    setEvidenceEntries((prev) =>
      prev.map((item) => (item.id === entryId ? { ...item, statusId } : item)),
    );
  }

  function handleDeleteEntry(entryId) {
    setEvidenceEntries((prev) => prev.filter((item) => item.id !== entryId));
  }

  function handleLoadSamples() {
    setEvidenceEntries((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const newSamples = ILLUSTRATIVE_SAMPLE_ENTRIES.filter((s) => !existingIds.has(s.id));
      return [...newSamples, ...prev].slice(0, MAX_EVIDENCE_ENTRIES);
    });
    setFeedback('Illustrative sample entries loaded locally (not official records).');
  }

  function handleClearAllData() {
    const defaults = clearWorkspaceState();
    setStateId(defaults.stateId);
    setFacilityType(defaults.facilityType);
    setIssueCategory(defaults.issueCategory);
    setLocalBodyType(defaults.localBodyType);
    setHasDisplayedCert(defaults.hasDisplayedCert);
    setIsPublicFacility(defaults.isPublicFacility);
    setIsUrgentClinicalRisk(defaults.isUrgentClinicalRisk);
    setHasWrittenBillsOrReceipts(defaults.hasWrittenBillsOrReceipts);
    setObservedDate(defaults.observedDate);
    setCheckedDocIds(defaults.checkedDocIds);
    setEvidenceEntries(defaults.evidenceEntries);
    setFeedback(copy.clearDataConfirm);
  }

  function handleRetry() {
    setRetryCount((prev) => prev + 1);
    setViewState('ready');
  }

  return (
    <main className="ce-workspace" aria-label={copy.title}>
      <StandardPageHeader
        eyebrow={copy.eyebrow}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Clinical Establishment Verification' },
        ]}
        title={copy.title}
        subtitle={copy.subtitle}
        badgeText={copy.badgeText}
        badgeType="warning"
        align="left"
        style={{ marginBottom: '1rem' }}
      >
        <div className="ce-toolbar">
          <div className="ce-lang-group" role="group" aria-label="Language selector">
            {SUPPORTED_LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                className={`ce-btn ce-btn--sm${lang === item.code ? ' ce-btn--active' : ''}`}
                aria-pressed={lang === item.code}
                onClick={() => setLang(item.code)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="ce-btn ce-btn--danger ce-btn--sm"
            onClick={handleClearAllData}
          >
            {copy.clearDataLabel}
          </button>
        </div>
      </StandardPageHeader>

      <div className="ce-stack">
        <div className="ce-banner ce-banner--scope" role="note">
          <h2>{copy.scopeBannerTitle}</h2>
          <p>{copy.scopeBannerBody}</p>
          <p className="ce-help">
            Rule version: <strong>{GUIDE_META.ruleVersion}</strong> · Last reviewed:{' '}
            <strong>{GUIDE_META.lastReviewed}</strong>
          </p>
        </div>

        <div className="ce-banner ce-banner--emergency" role="alert">
          <h3>{copy.emergencyBannerTitle}</h3>
          <p>{copy.emergencyBannerBody}</p>
        </div>

        <div className="ce-banner ce-banner--unavailable" role="status" aria-live="polite">
          <h3>{copy.liveRegistryTitle}</h3>
          <p>{copy.liveRegistryBody}</p>
        </div>

        {isOffline && (
          <div className="ce-banner ce-banner--offline" role="status" aria-live="polite">
            <p>{copy.offlineBanner}</p>
          </div>
        )}

        {feedback && (
          <div className="ce-banner ce-banner--success" role="status" aria-live="polite">
            <p>{feedback}</p>
          </div>
        )}
      </div>

      {viewState === 'loading' && (
        <div style={{ marginTop: '1.25rem' }}>
          <LoadingState
            title="Loading jurisdiction rules"
            message="Preparing local clinical establishment reference catalog..."
          />
        </div>
      )}

      {viewState === 'error' && (
        <div style={{ marginTop: '1.25rem' }}>
          <ErrorState
            title="Unable to load reference view"
            message="A local view error occurred. Retry to load the embedded offline-safe catalog."
            errorCode="CE-REF-ERR"
            onRetry={handleRetry}
            retryCount={retryCount}
          />
        </div>
      )}

      {viewState === 'ready' && (
        <>
          <div className="ce-tablist" role="tablist" aria-label="Workflow sections">
            {TAB_KEYS.map((key, index) => (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[key] = el;
                }}
                id={`ce-tab-${key}`}
                type="button"
                role="tab"
                className="ce-tab"
                aria-selected={activeTab === key}
                aria-controls={`ce-panel-${key}`}
                tabIndex={activeTab === key ? 0 : -1}
                onClick={() => setActiveTab(key)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {copy.tabs[key]}
              </button>
            ))}
          </div>

          <section
            id={`ce-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`ce-tab-${activeTab}`}
            className="ce-stack"
          >
            {activeTab === 'route' && (
              <div className="ce-stack">
                <section className="ce-card ce-stack" aria-labelledby="ce-decision-heading">
                  <h3 id="ce-decision-heading">Guided Decision Inputs</h3>
                  <div className="ce-grid-2">
                    <div className="ce-field">
                      <label className="ce-label" htmlFor="ce-state">
                        State / Union Territory
                      </label>
                      <select
                        id="ce-state"
                        className="ce-select"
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

                    <div className="ce-field">
                      <label className="ce-label" htmlFor="ce-facility">
                        Clinical Establishment Type
                      </label>
                      <select
                        id="ce-facility"
                        className="ce-select"
                        value={facilityType}
                        onChange={(e) => setFacilityType(e.target.value)}
                      >
                        {FACILITY_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="ce-field">
                      <label className="ce-label" htmlFor="ce-category">
                        Verification / Evidence Topic
                      </label>
                      <select
                        id="ce-category"
                        className="ce-select"
                        value={issueCategory}
                        onChange={(e) => setIssueCategory(e.target.value)}
                      >
                        {ISSUE_CATEGORY_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="ce-field">
                      <label className="ce-label" htmlFor="ce-localbody">
                        Local Body Jurisdiction
                      </label>
                      <select
                        id="ce-localbody"
                        className="ce-select"
                        value={localBodyType}
                        onChange={(e) => setLocalBodyType(e.target.value)}
                      >
                        {LOCAL_BODY_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="ce-field">
                      <label className="ce-label" htmlFor="ce-observed-date">
                        Observation Date
                      </label>
                      <input
                        id="ce-observed-date"
                        className="ce-input"
                        type="date"
                        value={observedDate}
                        onChange={(e) => setObservedDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="ce-grid-2">
                    <label className="ce-checkbox-row" htmlFor="ce-flag-cert">
                      <input
                        id="ce-flag-cert"
                        type="checkbox"
                        className="ce-checkbox"
                        checked={hasDisplayedCert}
                        onChange={(e) => setHasDisplayedCert(e.target.checked)}
                      />
                      <span>Registration certificate is visibly displayed at reception</span>
                    </label>

                    <label className="ce-checkbox-row" htmlFor="ce-flag-public">
                      <input
                        id="ce-flag-public"
                        type="checkbox"
                        className="ce-checkbox"
                        checked={isPublicFacility}
                        onChange={(e) => setIsPublicFacility(e.target.checked)}
                      />
                      <span>Government / public health facility (routes to Superintendent / RTI / CPGRAMS)</span>
                    </label>

                    <label className="ce-checkbox-row" htmlFor="ce-flag-bills">
                      <input
                        id="ce-flag-bills"
                        type="checkbox"
                        className="ce-checkbox"
                        checked={hasWrittenBillsOrReceipts}
                        onChange={(e) => setHasWrittenBillsOrReceipts(e.target.checked)}
                      />
                      <span>I hold written bills, receipts, or prescription headers</span>
                    </label>

                    <label className="ce-checkbox-row" htmlFor="ce-flag-urgent">
                      <input
                        id="ce-flag-urgent"
                        type="checkbox"
                        className="ce-checkbox"
                        checked={isUrgentClinicalRisk}
                        onChange={(e) => setIsUrgentClinicalRisk(e.target.checked)}
                      />
                      <span>Active / urgent medical risk right now (shows 112/108 alert)</span>
                    </label>
                  </div>
                </section>

                {!routeResult.valid ? (
                  <div className="ce-banner ce-banner--warning" role="alert">
                    <h3>Please fix decision inputs</h3>
                    <ul className="ce-list">
                      {routeResult.errors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="ce-stack">
                    {routeResult.warnings.map((warn, idx) => (
                      <div
                        key={`${warn.title}-${idx}`}
                        className={`ce-banner ${
                          warn.level === 'urgent' ? 'ce-banner--emergency' : 'ce-banner--warning'
                        }`}
                        role="alert"
                      >
                        <h3>{warn.title}</h3>
                        <p>{warn.message}</p>
                      </div>
                    ))}

                    <section className="ce-card" aria-labelledby="ce-primary-authority-heading">
                      <h3 id="ce-primary-authority-heading">Recommended Primary External Authority</h3>
                      <p>
                        <strong>{routeResult.primaryAuthority}</strong>
                      </p>
                      <p className="ce-help">
                        Governing regime: <strong>{routeResult.stateProfile.actName}</strong>
                      </p>
                      {routeResult.facilityMeta?.note && (
                        <p className="ce-help">
                          <strong>Establishment note:</strong> {routeResult.facilityMeta.note}
                        </p>
                      )}
                    </section>

                    <section aria-labelledby="ce-tiers-heading" className="ce-stack">
                      <h3 id="ce-tiers-heading">
                        Central, State, District & Local-Body Responsibilities
                      </h3>
                      <div className="ce-grid-4">
                        {routeResult.governanceTiers.map((item) => (
                          <article key={item.tier} className="ce-card">
                            <h4>{GOVERNANCE_TIER_LABELS[item.tier] || item.tier}</h4>
                            <p>
                              <strong>{item.authority}</strong>
                            </p>
                            <p className="ce-help">{item.role}</p>
                          </article>
                        ))}
                      </div>
                    </section>

                    <section aria-labelledby="ce-distinctions-heading" className="ce-stack">
                      <h3 id="ce-distinctions-heading">Important Verification Distinctions</h3>
                      <div className="ce-grid-2">
                        {routeResult.distinctions.map((card) => (
                          <article key={card.id} className="ce-card">
                            <h4>{card.title}</h4>
                            <p>{card.whatItIs}</p>
                            <p className="ce-help">
                              <strong>Does not prove:</strong> {card.whatItDoesNotProve}
                            </p>
                          </article>
                        ))}
                      </div>
                    </section>

                    <section aria-labelledby="ce-route-sources-heading" className="ce-stack">
                      <h3 id="ce-route-sources-heading">
                        Official Links & Source Freshness for This Selection
                      </h3>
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

            {activeTab === 'evidence' && (
              <ChecklistAndDraftPanel
                routeInput={routeInput}
                routeResult={routeResult.valid ? routeResult : null}
                checkedDocIds={checkedDocIds}
                onToggleDoc={handleToggleDoc}
                referenceDate={referenceDate}
              />
            )}

            {activeTab === 'tracker' && (
              <LocalTrackerPanel
                entries={evidenceEntries}
                onAddEntry={handleAddEntry}
                onUpdateStatus={handleUpdateStatus}
                onDeleteEntry={handleDeleteEntry}
                onLoadSamples={handleLoadSamples}
                defaultStateId={stateId}
                defaultFacilityType={facilityType}
                defaultIssueCategory={issueCategory}
                defaultLocalBodyType={localBodyType}
                referenceDate={referenceDate}
              />
            )}

            {activeTab === 'escalation' && (
              <EscalationLadderPanel
                escalationChain={routeResult.valid ? routeResult.escalationChain : []}
                isOffline={isOffline}
              />
            )}

            {activeTab === 'sources' && (
              <SourcesDirectoryPanel referenceDate={referenceDate} isOffline={isOffline} />
            )}

            {activeTab === 'correction' && <CorrectionReportPanel />}

            {activeTab === 'glossary' && <GlossaryPanel />}
          </section>
        </>
      )}
    </main>
  );
}
