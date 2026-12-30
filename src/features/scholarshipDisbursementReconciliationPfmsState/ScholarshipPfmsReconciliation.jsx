import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import { CATALOG_METADATA, ILLUSTRATIVE_SAMPLE_ENTRIES } from './catalog.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';
import { buildReconciliationPlan } from './engine.js';
import {
  clearReconciliationState,
  loadReconciliationState,
  saveReconciliationState,
} from './storage.js';
import { SUPPORTED_LANGUAGES, UI_COPY } from './translations.js';
import {
  DocumentsAndStagesPanel,
  EscalationAndSafetyPanel,
  PathwayPanel,
  RegisterAndCorrectionsPanel,
  SourcesDirectoryPanel,
  StatusComparatorPanel,
} from './ReconciliationPanels.jsx';
import './workspace.css';

const TAB_KEYS = ['pathway', 'documents', 'statuses', 'sources', 'register', 'escalation'];

export default function ScholarshipPfmsReconciliation({
  initialTab = 'pathway',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = TAB_KEYS.includes(initialTab) ? initialTab : 'pathway';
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

  const [stateCode, setStateCode] = useState('MH');
  const [localBodyType, setLocalBodyType] = useState('gram_panchayat');
  const [channelId, setChannelId] = useState('state_pfms_integrated');
  const [discrepancyType, setDiscrepancyType] = useState('pending_at_pfms');

  const [persisted, setPersisted] = useState(() => loadReconciliationState());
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

  const plan = useMemo(
    () =>
      buildReconciliationPlan({
        stateCode,
        localBodyType,
        channelId,
        discrepancyType,
        referenceDate,
      }),
    [stateCode, localBodyType, channelId, discrepancyType, referenceDate],
  );

  const persistNext = (nextState, announcement = '') => {
    const result = saveReconciliationState(nextState);
    setPersisted(result.state);
    setStorageMode(result.mode);
    if (announcement) setLiveAnnouncement(announcement);
  };

  const handleToggleDoc = (docId) => {
    const current = new Set(persisted.checkedDocs);
    if (current.has(docId)) current.delete(docId);
    else current.add(docId);
    persistNext(
      { ...persisted, checkedDocs: Array.from(current) },
      'Document checklist updated locally.',
    );
  };

  const handleClearCheckedDocs = () => {
    persistNext({ ...persisted, checkedDocs: [] }, 'Document checklist cleared.');
  };

  const handleAddEntry = (entry) => {
    persistNext(
      { ...persisted, entries: [entry, ...persisted.entries] },
      `Saved ${entry.maskedCaseRef} in local register.`,
    );
  };

  const handleUpdateStatus = (entryId, nextStatus) => {
    const nextEntries = persisted.entries.map((item) =>
      item.id === entryId ? { ...item, status: nextStatus, updatedAt: referenceDate } : item,
    );
    persistNext({ ...persisted, entries: nextEntries }, 'Updated local entry status.');
  };

  const handleDeleteEntry = (entryId) => {
    const nextEntries = persisted.entries.filter((item) => item.id !== entryId);
    persistNext({ ...persisted, entries: nextEntries }, 'Removed entry from local register.');
  };

  const handleLoadSamples = () => {
    const existingIds = new Set(persisted.entries.map((e) => e.id));
    const additions = ILLUSTRATIVE_SAMPLE_ENTRIES.filter((item) => !existingIds.has(item.id));
    persistNext(
      { ...persisted, entries: [...additions, ...persisted.entries] },
      'Loaded illustrative sample reconciliation entries.',
    );
  };

  const handleSaveCorrectionDraft = (draft) => {
    persistNext(
      { ...persisted, correctionDrafts: [draft, ...persisted.correctionDrafts] },
      `Prepared redacted correction draft ${draft.draftId}.`,
    );
  };

  const handleClearAllLocalData = () => {
    const empty = clearReconciliationState();
    setPersisted(empty);
    setLiveAnnouncement('All locally stored reconciliation data cleared.');
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const nextKey = TAB_KEYS[nextIndex];
      setActiveTab(nextKey);
      tabRefs.current[nextKey]?.focus();
    }
  };

  return (
    <main className={`sp-workspace${compactPrint ? ' sp-workspace--compact' : ''}`}>
      <a href="#sp-workspace-main" className="sp-skip-link">
        {copy.skipLink}
      </a>
      <div className="sp-visually-hidden" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      <div className="sp-container">
        <StandardPageHeader
          title={copy.pageTitle}
          subtitle={copy.pageSubtitle}
          breadcrumbs={[
            { label: 'Learn', to: '/learn' },
            { label: 'Scholarship PFMS & State Reconciliation' },
          ]}
        >
          <div className="sp-toolbar" style={{ justifyContent: 'center', marginTop: '0.75rem' }}>
            <div className="sp-lang-switch" role="group" aria-label="Language">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`sp-chip${language === lang.code ? ' sp-chip--active' : ''}`}
                  aria-pressed={language === lang.code}
                  onClick={() => setLanguage(lang.code)}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`sp-chip${compactPrint ? ' sp-chip--active' : ''}`}
              aria-pressed={compactPrint}
              onClick={() => setCompactPrint((prev) => !prev)}
            >
              {copy.compactLabel}
            </button>
          </div>
        </StandardPageHeader>

        <div className="sp-meta-row">
          <span className="sp-meta-pill">
            {copy.ruleVersionPrefix} {CATALOG_METADATA.ruleVersion}
          </span>
          <span className="sp-meta-pill">Last catalog review: {CATALOG_METADATA.lastCatalogReview}</span>
          <span className="sp-meta-pill">Reference date: {referenceDate}</span>
        </div>

        <div className="sp-notice-grid">
          <div className="sp-notice sp-notice--scope" role="note">
            <h2>Not a Government Service, Legal Determination, or Guarantee of Outcome</h2>
            <p>{CATALOG_METADATA.scopeNotice}</p>
          </div>
          <div className="sp-notice sp-notice--safety" role="note">
            <h2>Fraud &amp; Personal-Data Safety Warning</h2>
            <p>{CATALOG_METADATA.emergencyNotice}</p>
          </div>
        </div>

        {isOffline && (
          <div className="sp-notice sp-notice--offline" role="status" aria-live="polite">
            <p>{copy.offlineBanner}</p>
          </div>
        )}

        <div id="sp-workspace-main">
          {effectiveLoadState === 'loading' && (
            <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
          )}

          {effectiveLoadState === 'error' && (
            <ErrorState
              title={copy.errorTitle}
              message={copy.errorMessage}
              retryCount={retryCount}
              onRetry={() => {
                setRetryCount((c) => c + 1);
                setLoadState('ready');
              }}
            />
          )}

          {effectiveLoadState === 'ready' && (
            <>
              <div className="sp-tablist" role="tablist" aria-label="Reconciliation sections">
                {TAB_KEYS.map((key, index) => (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[key] = el;
                    }}
                    id={`sp-tab-${key}`}
                    type="button"
                    role="tab"
                    className="sp-tab"
                    aria-selected={activeTab === key}
                    aria-controls={`sp-panel-${key}`}
                    tabIndex={activeTab === key ? 0 : -1}
                    onClick={() => setActiveTab(key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                  >
                    {copy.tabs[key]}
                  </button>
                ))}
              </div>

              <div
                id={`sp-panel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`sp-tab-${activeTab}`}
              >
                {activeTab === 'pathway' && (
                  <PathwayPanel
                    plan={plan}
                    stateCode={stateCode}
                    localBodyType={localBodyType}
                    channelId={channelId}
                    discrepancyType={discrepancyType}
                    onStateChange={setStateCode}
                    onLocalBodyChange={setLocalBodyType}
                    onChannelChange={setChannelId}
                    onDiscrepancyChange={setDiscrepancyType}
                  />
                )}

                {activeTab === 'documents' && (
                  <DocumentsAndStagesPanel
                    plan={plan}
                    checkedDocs={persisted.checkedDocs}
                    onToggleDoc={handleToggleDoc}
                    onClearCheckedDocs={handleClearCheckedDocs}
                  />
                )}

                {activeTab === 'statuses' && (
                  <StatusComparatorPanel referenceDate={referenceDate} />
                )}

                {activeTab === 'sources' && (
                  <SourcesDirectoryPanel referenceDate={referenceDate} />
                )}

                {activeTab === 'register' && (
                  <RegisterAndCorrectionsPanel
                    entries={persisted.entries}
                    correctionDrafts={persisted.correctionDrafts}
                    defaultStateCode={stateCode}
                    defaultChannelId={channelId}
                    defaultDiscrepancyType={discrepancyType}
                    referenceDate={referenceDate}
                    storageMode={storageMode}
                    onAddEntry={handleAddEntry}
                    onUpdateStatus={handleUpdateStatus}
                    onDeleteEntry={handleDeleteEntry}
                    onLoadSamples={handleLoadSamples}
                    onSaveCorrectionDraft={handleSaveCorrectionDraft}
                    onClearAllLocalData={handleClearAllLocalData}
                  />
                )}

                {activeTab === 'escalation' && <EscalationAndSafetyPanel plan={plan} />}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
