/**
 * @file UnauthorizedConstructionComplaintEvidence.jsx
 * @description Main responsive, WCAG-accessible workspace for Issue #7279:
 * Unauthorized Construction Complaint Evidence and Follow-Up System.
 *
 * Reuses StandardPageHeader and AsyncStatePanel (LoadingState, ErrorState, EmptyState).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import { CATALOG_METADATA } from './catalog.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';
import { resolveCompetentAuthority } from './engine.js';
import {
  clearWorkflowState,
  loadWorkflowState,
  saveWorkflowState,
} from './storage.js';
import { SUPPORTED_LANGUAGES, UI_COPY } from './translations.js';
import {
  AuthorityRouterPanel,
  EvidenceAndRedactionPanel,
  FollowUpLogPanel,
  ProcedureAndGlossaryPanel,
  SourcesRulesPanel,
} from './WorkflowPanels.jsx';
import './workspace.css';

const TAB_KEYS = ['routing', 'evidence', 'sources', 'log', 'guide'];

export default function UnauthorizedConstructionComplaintEvidence({
  initialTab = 'routing',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = TAB_KEYS.includes(initialTab) ? initialTab : 'routing';
  const [activeTab, setActiveTab] = useState(safeInitialTab);
  const [language, setLanguage] = useState(initialLanguage === 'hi' ? 'hi' : 'en');
  const [compactPrint, setCompactPrint] = useState(false);

  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const effectiveLoadState = simulateLoadError && retryCount === 0 ? 'error' : loadState;

  const [browserOffline, setBrowserOffline] = useState(() => {
    if (simulateOffline) return true;
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return !navigator.onLine;
    }
    return false;
  });

  const [stateCode, setStateCode] = useState('DL');
  const [districtId, setDistrictId] = useState('dl-mcd');
  const [areaGovernanceType, setAreaGovernanceType] = useState('municipal_corporation');
  const [concernTypeId, setConcernTypeId] = useState('no_visible_permit_board');
  const [sanctionCertainty, setSanctionCertainty] = useState('unknown_uncertain');
  const [overlapIds, setOverlapIds] = useState([]);
  const [urgencyLevel, setUrgencyLevel] = useState('active_ongoing_work');
  const [stagedEvidenceMeta, setStagedEvidenceMeta] = useState([]);

  const [persisted, setPersisted] = useState(() => loadWorkflowState());
  const [storageMode, setStorageMode] = useState(() =>
    typeof window !== 'undefined' && window.localStorage ? 'localStorage' : 'memory',
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const tabRefs = useRef({});
  const isOffline = simulateOffline || browserOffline;
  const copy = UI_COPY[language] || UI_COPY.en;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setBrowserOffline(false);
    const handleOffline = () => setBrowserOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const routingPlan = useMemo(
    () =>
      resolveCompetentAuthority({
        stateCode,
        districtId,
        areaGovernanceType,
        concernTypeId,
        sanctionCertainty,
        overlapIds,
        urgencyLevel,
        referenceDate,
      }),
    [
      stateCode,
      districtId,
      areaGovernanceType,
      concernTypeId,
      sanctionCertainty,
      overlapIds,
      urgencyLevel,
      referenceDate,
    ],
  );

  const persistNext = (nextState, announcement = '') => {
    const result = saveWorkflowState(nextState);
    setPersisted(result.state);
    setStorageMode(result.mode);
    if (announcement) setLiveAnnouncement(announcement);
  };

  const handleStateChange = (nextStateCode) => {
    setStateCode(nextStateCode);
    setDistrictId('');
    setLiveAnnouncement(`Updated jurisdiction to ${nextStateCode}.`);
  };

  const handleToggleOverlap = (flagId) => {
    setOverlapIds((prev) =>
      prev.includes(flagId) ? prev.filter((id) => id !== flagId) : [...prev, flagId],
    );
    setLiveAnnouncement('Updated zone overlap selection.');
  };

  const handleToggleEvidence = (evidenceId) => {
    const set = new Set(persisted.checkedEvidence);
    if (set.has(evidenceId)) set.delete(evidenceId);
    else set.add(evidenceId);
    persistNext(
      { ...persisted, checkedEvidence: [...set] },
      `Updated evidence checklist (${set.size} selected).`,
    );
  };

  const handleAddEvidenceMeta = (item) => {
    setStagedEvidenceMeta((prev) => [...prev, item].slice(0, 10));
    setLiveAnnouncement(`Staged metadata for ${item.name}. No bytes read or uploaded.`);
  };

  const handleRemoveEvidenceMeta = (itemId) => {
    setStagedEvidenceMeta((prev) => prev.filter((item) => item.id !== itemId));
    setLiveAnnouncement('Removed staged evidence metadata label.');
  };

  const handleAddEntry = (entry) => {
    persistNext(
      { ...persisted, entries: [entry, ...persisted.entries] },
      `Saved local follow-up record ${entry.maskedRef}.`,
    );
  };

  const handleUpdateStage = (entryId, nextStageId) => {
    const nextEntries = persisted.entries.map((entry) =>
      entry.id === entryId ? { ...entry, stageId: nextStageId } : entry,
    );
    persistNext(
      { ...persisted, entries: nextEntries },
      `Updated follow-up stage to ${nextStageId}.`,
    );
  };

  const handleDeleteEntry = (entryId) => {
    const nextEntries = persisted.entries.filter((entry) => entry.id !== entryId);
    persistNext(
      { ...persisted, entries: nextEntries },
      'Removed local follow-up record.',
    );
  };

  const handleLoadSamples = (samples) => {
    const existingIds = new Set(persisted.entries.map((e) => e.id));
    const fresh = samples.filter((s) => !existingIds.has(s.id));
    persistNext(
      { ...persisted, entries: [...fresh, ...persisted.entries] },
      fresh.length > 0
        ? `Loaded ${fresh.length} illustrative demo records (synthetic data).`
        : 'Illustrative demo records are already loaded.',
    );
  };

  const handleClearAll = () => {
    const cleared = clearWorkflowState();
    setPersisted(cleared);
    setStagedEvidenceMeta([]);
    setLiveAnnouncement('Cleared all local records, staged metadata, and checklist progress.');
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextKey = TAB_KEYS[nextIndex];
    setActiveTab(nextKey);
    tabRefs.current[nextKey]?.focus();
  };

  const handleRetry = () => {
    setRetryCount((c) => c + 1);
    setLoadState('ready');
    setLiveAnnouncement('Reloaded workflow reference data.');
  };

  return (
    <div className={`ucce-workspace${compactPrint ? ' ucce-workspace--compact' : ''}`}>
      <a href="#ucce-main-content" className="ucce-skip-link">
        {copy.skipLink}
      </a>

      <div className="ucce-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.subtitle}
          badgeText={copy.badgeText}
          badgeType="warning"
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Unauthorized Construction Follow-Up' },
          ]}
        >
          <div className="ucce-toolbar">
            <div className="ucce-lang-switch" role="group" aria-label="Language toggle">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`ucce-chip${language === lang.code ? ' ucce-chip--active' : ''}`}
                  aria-pressed={language === lang.code}
                  onClick={() => setLanguage(lang.code)}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`ucce-chip${compactPrint ? ' ucce-chip--active' : ''}`}
              aria-pressed={compactPrint}
              onClick={() => setCompactPrint((prev) => !prev)}
            >
              {compactPrint ? copy.printToggleOff : copy.printToggleOn}
            </button>
            <span className="ucce-pill">
              Catalog review: {CATALOG_METADATA.lastCatalogReviewDate}
            </span>
          </div>
        </StandardPageHeader>

        <div className="ucce-alert ucce-alert--neutral" role="note">
          <strong>Independent information platform:</strong> {copy.nonAffiliation}
        </div>

        {isOffline && (
          <div className="ucce-alert ucce-alert--warning" role="status">
            <strong>Offline mode:</strong> {copy.offlineBanner}
          </div>
        )}

        <div
          className="ucce-visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {liveAnnouncement}
        </div>

        <main id="ucce-main-content">
          {effectiveLoadState === 'loading' ? (
            <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
          ) : effectiveLoadState === 'error' ? (
            <ErrorState
              title={copy.errorTitle}
              message={copy.errorMessage}
              errorCode="UCCE_LOAD_ERR"
              onRetry={handleRetry}
              retryCount={retryCount}
              maxRetries={3}
            />
          ) : (
            <>
              <div className="ucce-tablist" role="tablist" aria-label="Workflow sections">
                {TAB_KEYS.map((key, idx) => {
                  const selected = activeTab === key;
                  return (
                    <button
                      key={key}
                      ref={(el) => {
                        tabRefs.current[key] = el;
                      }}
                      id={`ucce-tab-${key}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`ucce-tabpanel-${key}`}
                      tabIndex={selected ? 0 : -1}
                      className={`ucce-tab${selected ? ' ucce-tab--active' : ''}`}
                      onClick={() => setActiveTab(key)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    >
                      {copy.tabs[key]}
                    </button>
                  );
                })}
              </div>

              <div
                id={`ucce-tabpanel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`ucce-tab-${activeTab}`}
                className="ucce-tabpanel"
              >
                {activeTab === 'routing' && (
                  <AuthorityRouterPanel
                    routingPlan={routingPlan}
                    stateCode={stateCode}
                    onStateChange={handleStateChange}
                    districtId={routingPlan.district.id}
                    onDistrictChange={setDistrictId}
                    areaGovernanceType={areaGovernanceType}
                    onGovernanceChange={setAreaGovernanceType}
                    concernTypeId={concernTypeId}
                    onConcernChange={setConcernTypeId}
                    sanctionCertainty={sanctionCertainty}
                    onSanctionCertaintyChange={setSanctionCertainty}
                    overlapIds={overlapIds}
                    onToggleOverlap={handleToggleOverlap}
                    urgencyLevel={urgencyLevel}
                    onUrgencyChange={setUrgencyLevel}
                    isOffline={isOffline}
                    onJumpToTab={setActiveTab}
                  />
                )}

                {activeTab === 'evidence' && (
                  <EvidenceAndRedactionPanel
                    routingPlan={routingPlan}
                    checkedEvidence={persisted.checkedEvidence}
                    onToggleEvidence={handleToggleEvidence}
                    evidenceDraftMeta={stagedEvidenceMeta}
                    onAddEvidenceMeta={handleAddEvidenceMeta}
                    onRemoveEvidenceMeta={handleRemoveEvidenceMeta}
                  />
                )}

                {activeTab === 'sources' && (
                  <SourcesRulesPanel
                    referenceDate={referenceDate}
                    isOffline={isOffline}
                  />
                )}

                {activeTab === 'log' && (
                  <FollowUpLogPanel
                    entries={persisted.entries}
                    defaultStateCode={stateCode}
                    defaultGovernanceType={areaGovernanceType}
                    defaultConcernTypeId={concernTypeId}
                    defaultSanctionCertainty={sanctionCertainty}
                    stagedEvidenceMeta={stagedEvidenceMeta}
                    referenceDate={referenceDate}
                    storageMode={storageMode}
                    onAddEntry={handleAddEntry}
                    onUpdateStage={handleUpdateStage}
                    onDeleteEntry={handleDeleteEntry}
                    onLoadSamples={handleLoadSamples}
                    onClearAll={handleClearAll}
                    onClearStagedEvidence={() => setStagedEvidenceMeta([])}
                  />
                )}

                {activeTab === 'guide' && <ProcedureAndGlossaryPanel />}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
