/**
 * @file InterStateSpecialMarriageWorkflow.jsx
 * @description Main responsive, WCAG-accessible civic workflow workspace for
 * Issue #6929: Marriage Registration Across State and Special Marriage Procedures.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import { CATALOG_METADATA, ILLUSTRATIVE_SAMPLE_ENTRIES } from './catalog.js';
import { buildJurisdictionPlan } from './engine.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from './storage.js';
import { SUPPORTED_LANGUAGES, UI_COPY } from './translations.js';
import {
  DocumentsStagesPanel,
  EscalationAndGlossaryPanel,
  JurisdictionPlannerPanel,
  SourcesDirectoryPanel,
  TrackerAndCorrectionPanel,
} from './WorkflowPanels.jsx';
import './workspace.css';

const TAB_KEYS = ['planner', 'documents', 'sources', 'tracker', 'escalation'];

export default function InterStateSpecialMarriageWorkflow({
  initialTab = 'planner',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = TAB_KEYS.includes(initialTab) ? initialTab : 'planner';
  const [activeTab, setActiveTab] = useState(safeInitialTab);
  const [language, setLanguage] = useState(
    initialLanguage === 'hi' ? 'hi' : 'en',
  );
  const [compactMode, setCompactMode] = useState(false);

  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const effectiveLoadState =
    simulateLoadError && retryCount === 0 ? 'error' : loadState;

  const [browserOffline, setBrowserOffline] = useState(() => {
    if (simulateOffline) return true;
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return !navigator.onLine;
    }
    return false;
  });

  const [partyAStateCode, setPartyAStateCode] = useState('DL');
  const [partyBStateCode, setPartyBStateCode] = useState('KA');
  const [filingStateCode, setFilingStateCode] = useState('DL');
  const [localBodyType, setLocalBodyType] = useState('municipal_corporation');
  const [procedureId, setProcedureId] = useState('sma_chapter_2');
  const [residencyDuration, setResidencyDuration] = useState('at_least_30_days');
  const [safetyConcern, setSafetyConcern] = useState(false);

  const [persisted, setPersisted] = useState(() => loadWorkspaceState().state);
  const [storageMode, setStorageMode] = useState(() => loadWorkspaceState().mode);
  const [liveMessage, setLiveMessage] = useState('');

  const tabRefs = useRef({});
  const isOffline = simulateOffline || browserOffline;
  const copy = UI_COPY[language] || UI_COPY.en;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setBrowserOffline(false);
    const onOffline = () => setBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const plan = useMemo(
    () =>
      buildJurisdictionPlan({
        partyAStateCode,
        partyBStateCode,
        filingStateCode,
        localBodyType,
        procedureId,
        residencyDuration,
        safetyConcern,
        referenceDate,
      }),
    [
      partyAStateCode,
      partyBStateCode,
      filingStateCode,
      localBodyType,
      procedureId,
      residencyDuration,
      safetyConcern,
      referenceDate,
    ],
  );

  const persistNext = (nextState, announcement = '') => {
    const result = saveWorkspaceState(nextState);
    setPersisted(result.state);
    setStorageMode(result.mode);
    if (announcement) setLiveMessage(announcement);
  };

  const handleToggleDoc = (docId) => {
    const next = new Set(persisted.checkedDocs);
    if (next.has(docId)) next.delete(docId);
    else next.add(docId);
    persistNext(
      { ...persisted, checkedDocs: Array.from(next) },
      'Checklist progress updated locally.',
    );
  };

  const handleAddEntry = (entry) => {
    persistNext(
      { ...persisted, entries: [entry, ...persisted.entries] },
      `Saved local entry ${entry.maskedRef}.`,
    );
  };

  const handleUpdateStatus = (entryId, nextStatus) => {
    const updated = persisted.entries.map((item) =>
      item.id === entryId ? { ...item, status: nextStatus } : item,
    );
    persistNext(
      { ...persisted, entries: updated },
      'Local tracker status updated.',
    );
  };

  const handleDeleteEntry = (entryId) => {
    const remaining = persisted.entries.filter((item) => item.id !== entryId);
    persistNext(
      { ...persisted, entries: remaining },
      'Removed entry from local tracker.',
    );
  };

  const handleLoadSamples = () => {
    const existingIds = new Set(persisted.entries.map((e) => e.id));
    const additions = ILLUSTRATIVE_SAMPLE_ENTRIES.filter(
      (sample) => !existingIds.has(sample.id),
    );
    persistNext(
      { ...persisted, entries: [...persisted.entries, ...additions] },
      'Loaded clearly labeled illustrative sample records.',
    );
  };

  const handleClearAllLocal = () => {
    const result = clearWorkspaceState();
    setPersisted(result.state);
    setStorageMode(result.mode);
    setLiveMessage(copy.clearDataDone);
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TAB_KEYS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TAB_KEYS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetKey = TAB_KEYS[nextIndex];
      setActiveTab(targetKey);
      const node = tabRefs.current[targetKey];
      if (node && typeof node.focus === 'function') {
        node.focus();
      }
    }
  };

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
    setLiveMessage('Retried loading marriage procedures workflow.');
  };

  return (
    <div
      className={`issm-workspace${compactMode ? ' issm-workspace--compact' : ''}`}
      data-testid="issm-workspace"
    >
      <a href="#issm-main-content" className="issm-skip-link">
        Skip to workflow content
      </a>

      <div className="issm-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.subtitle}
          badgeText={`Rule version: ${CATALOG_METADATA.ruleVersion}`}
          badgeType="neutral"
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Inter-State & Special Marriage Procedures' },
          ]}
        >
          <div className="issm-toolbar">
            <div className="issm-lang-switch" role="group" aria-label="Language selection">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  className={`issm-chip${language === lang.id ? ' issm-chip--active' : ''}`}
                  aria-pressed={language === lang.id}
                  onClick={() => setLanguage(lang.id)}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="issm-btn"
              aria-pressed={compactMode}
              onClick={() => setCompactMode((prev) => !prev)}
            >
              {compactMode ? copy.compactOff : copy.compactOn}
            </button>
            <button
              type="button"
              className="issm-btn issm-btn--danger"
              onClick={handleClearAllLocal}
            >
              {copy.clearDataBtn}
            </button>
          </div>
        </StandardPageHeader>

        <div className="issm-banner issm-banner--disclaimer" role="note">
          <strong>{copy.disclaimerHeading}</strong>
          <p>{CATALOG_METADATA.nonImpersonationNotice}</p>
        </div>

        <div className="issm-banner issm-banner--safety" role="note">
          <strong>{copy.safetyBannerHeading}</strong>
          <p>{copy.safetyBannerBody}</p>
        </div>

        {isOffline && (
          <div className="issm-banner issm-banner--offline" role="status">
            <strong>{copy.offlineBannerPrefix}</strong> {copy.offlineBannerBody}
          </div>
        )}

        <div
          className="issm-visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {liveMessage}
        </div>

        <main id="issm-main-content" tabIndex={-1}>
          {effectiveLoadState === 'loading' ? (
            <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
          ) : effectiveLoadState === 'error' ? (
            <ErrorState
              title={copy.errorTitle}
              message={copy.errorMessage}
              errorCode="ISSM_LOAD_ERR"
              onRetry={handleRetry}
              retryCount={0}
              maxRetries={3}
            />
          ) : (
            <>
              <div
                className="issm-tablist"
                role="tablist"
                aria-label="Marriage registration workflow sections"
              >
                {TAB_KEYS.map((key, idx) => (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[key] = el;
                    }}
                    id={`issm-tab-${key}`}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === key}
                    aria-controls={`issm-tabpanel-${key}`}
                    tabIndex={activeTab === key ? 0 : -1}
                    className={`issm-tab${activeTab === key ? ' issm-tab--active' : ''}`}
                    onClick={() => setActiveTab(key)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    {copy.tabs[key]}
                  </button>
                ))}
              </div>

              <div
                id={`issm-tabpanel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`issm-tab-${activeTab}`}
              >
                {activeTab === 'planner' && (
                  <JurisdictionPlannerPanel
                    heading={copy.headings.planner}
                    plan={plan}
                    partyAStateCode={partyAStateCode}
                    onPartyAStateChange={setPartyAStateCode}
                    partyBStateCode={partyBStateCode}
                    onPartyBStateChange={setPartyBStateCode}
                    filingStateCode={filingStateCode}
                    onFilingStateChange={setFilingStateCode}
                    localBodyType={localBodyType}
                    onLocalBodyChange={setLocalBodyType}
                    procedureId={procedureId}
                    onProcedureChange={setProcedureId}
                    residencyDuration={residencyDuration}
                    onResidencyChange={setResidencyDuration}
                    safetyConcern={safetyConcern}
                    onSafetyConcernChange={setSafetyConcern}
                    isOffline={isOffline}
                    onJumpToEscalation={() => setActiveTab('escalation')}
                  />
                )}

                {activeTab === 'documents' && (
                  <DocumentsStagesPanel
                    heading={copy.headings.documents}
                    plan={plan}
                    checkedDocs={persisted.checkedDocs}
                    onToggleDoc={handleToggleDoc}
                  />
                )}

                {activeTab === 'sources' && (
                  <SourcesDirectoryPanel
                    heading={copy.headings.sources}
                    referenceDate={referenceDate}
                    isOffline={isOffline}
                  />
                )}

                {activeTab === 'tracker' && (
                  <TrackerAndCorrectionPanel
                    heading={copy.headings.tracker}
                    plan={plan}
                    entries={persisted.entries}
                    onAddEntry={handleAddEntry}
                    onUpdateStatus={handleUpdateStatus}
                    onDeleteEntry={handleDeleteEntry}
                    onLoadSamples={handleLoadSamples}
                    referenceDate={referenceDate}
                    storageMode={
                      storageMode === 'localStorage'
                        ? copy.storageLabelLocal
                        : copy.storageLabelMemory
                    }
                  />
                )}

                {activeTab === 'escalation' && (
                  <EscalationAndGlossaryPanel
                    heading={copy.headings.escalation}
                    isOffline={isOffline}
                  />
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
