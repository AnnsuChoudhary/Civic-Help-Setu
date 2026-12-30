import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import {
  CATALOG_METADATA,
  ILLUSTRATIVE_SAMPLE_ENTRIES,
} from './catalog.js';
import { buildGapMappingPlan } from './engine.js';
import {
  clearMappingState,
  loadMappingState,
  saveMappingState,
} from './storage.js';
import { ALLOWED_TABS, DEFAULT_REFERENCE_DATE } from './schema.js';
import { SUPPORTED_LANGUAGES, UI_COPY } from './translations.js';
import {
  EscalationAndSafetyPanel,
  EvidenceAndStagesPanel,
  GapMapperPanel,
  GapRegisterPanel,
  SourcesAndCorrectionsPanel,
} from './MappingPanels.jsx';
import './workspace.css';

export default function AnganwadiGapMapping({
  initialTab = 'mapper',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = ALLOWED_TABS.includes(initialTab)
    ? initialTab
    : 'mapper';
  const [activeTab, setActiveTab] = useState(safeInitialTab);
  const [language, setLanguage] = useState(
    initialLanguage === 'hi' ? 'hi' : 'en',
  );
  const [compactPrint, setCompactPrint] = useState(false);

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

  const [stateCode, setStateCode] = useState('MH');
  const [localBodyType, setLocalBodyType] = useState('gram_panchayat');
  const [areaContext, setAreaContext] = useState('general_rural');
  const [gapDomain, setGapDomain] = useState('infrastructure');
  const [categoryId, setCategoryId] = useState('drinking_water');
  const [acuteSafetyRisk, setAcuteSafetyRisk] = useState(false);

  const initialStorage = useMemo(() => loadMappingState(), []);
  const [persisted, setPersisted] = useState(initialStorage.state);
  const [storageMode, setStorageMode] = useState(initialStorage.mode);
  const [announcement, setAnnouncement] = useState('');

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
      buildGapMappingPlan({
        stateCode,
        localBodyType,
        areaContext,
        gapDomain,
        categoryId,
        acuteSafetyRisk,
        referenceDate,
      }),
    [
      stateCode,
      localBodyType,
      areaContext,
      gapDomain,
      categoryId,
      acuteSafetyRisk,
      referenceDate,
    ],
  );

  const persistNext = (nextState, message = '') => {
    const saved = saveMappingState(nextState);
    setPersisted(saved.state);
    setStorageMode(saved.mode);
    if (message) setAnnouncement(message);
  };

  const handleToggleConsent = () => {
    const enabling = !persisted.storageConsent;
    persistNext(
      { ...persisted, storageConsent: enabling },
      enabling
        ? 'Local browser persistence enabled on this device.'
        : 'Switched to session memory only and cleared saved browser copy.',
    );
  };

  const handleToggleDoc = (docId) => {
    const set = new Set(persisted.checkedDocs);
    if (set.has(docId)) set.delete(docId);
    else set.add(docId);
    persistNext({ ...persisted, checkedDocs: Array.from(set) });
  };

  const handleToggleSafetyStep = (stepId) => {
    const set = new Set(persisted.checkedSafetySteps);
    if (set.has(stepId)) set.delete(stepId);
    else set.add(stepId);
    persistNext({ ...persisted, checkedSafetySteps: Array.from(set) });
  };

  const handleAddEntry = (entry, redactions = []) => {
    const msg =
      redactions.length > 0
        ? `Entry added with automatic redaction (${redactions.join(', ')}).`
        : 'Gap observation added to local notebook.';
    persistNext(
      { ...persisted, entries: [entry, ...persisted.entries] },
      msg,
    );
  };

  const handleUpdateStatus = (entryId, nextStatus) => {
    const nextEntries = persisted.entries.map((item) =>
      item.id === entryId
        ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
        : item,
    );
    persistNext(
      { ...persisted, entries: nextEntries },
      `Status updated to ${nextStatus.replaceAll('_', ' ')}.`,
    );
  };

  const handleDeleteEntry = (entryId) => {
    const nextEntries = persisted.entries.filter((item) => item.id !== entryId);
    persistNext({ ...persisted, entries: nextEntries }, 'Entry removed.');
  };

  const handleLoadSamples = () => {
    const existingIds = new Set(persisted.entries.map((e) => e.id));
    const additions = ILLUSTRATIVE_SAMPLE_ENTRIES.filter(
      (s) => !existingIds.has(s.id),
    );
    if (additions.length === 0) {
      setAnnouncement('Illustrative samples are already loaded.');
      return;
    }
    persistNext(
      { ...persisted, entries: [...additions, ...persisted.entries] },
      'Loaded invented illustrative sample entries.',
    );
  };

  const handleSaveCorrectionDraft = (draft) => {
    persistNext(
      {
        ...persisted,
        correctionDrafts: [draft, ...persisted.correctionDrafts].slice(0, 20),
      },
      'Source correction draft saved locally.',
    );
  };

  const handleClearAll = () => {
    const cleared = clearMappingState();
    setPersisted(cleared.state);
    setStorageMode(cleared.mode);
    setAnnouncement('All local gap-mapping data cleared.');
  };

  const handleRetry = () => {
    setRetryCount((c) => c + 1);
    setLoadState('ready');
    setAnnouncement('Guide reloaded.');
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % ALLOWED_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + ALLOWED_TABS.length) % ALLOWED_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = ALLOWED_TABS.length - 1;
    }
    if (nextIndex !== -1) {
      event.preventDefault();
      const targetTab = ALLOWED_TABS[nextIndex];
      setActiveTab(targetTab);
      tabRefs.current[targetTab]?.focus();
    }
  };

  const disclaimerText =
    language === 'hi'
      ? CATALOG_METADATA.disclaimerHi
      : CATALOG_METADATA.disclaimerEn;

  return (
    <div
      className={`agm-page${compactPrint ? ' agm-page--compact' : ''}`}
      lang={language}
    >
      <a className="agm-skip-link" href="#agm-main-content">
        {copy.skipLink}
      </a>

      <div
        className="agm-sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>

      <StandardPageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
        badgeText={copy.badgeText}
        badgeType="accent"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: copy.title },
        ]}
      >
        <div className="agm-toolbar agm-no-print">
          {SUPPORTED_LANGUAGES.map((lng) => (
            <button
              key={lng.code}
              type="button"
              className={`agm-btn agm-btn--sm${
                language === lng.code ? ' agm-btn--primary' : ''
              }`}
              aria-pressed={language === lng.code}
              onClick={() => setLanguage(lng.code)}
            >
              {lng.label}
            </button>
          ))}
          <button
            type="button"
            className="agm-btn agm-btn--sm"
            aria-pressed={compactPrint}
            onClick={() => setCompactPrint((prev) => !prev)}
          >
            {compactPrint ? copy.printExit : copy.printCompact}
          </button>
          <button
            type="button"
            className="agm-btn agm-btn--sm"
            onClick={() => typeof window !== 'undefined' && window.print?.()}
          >
            {copy.printBtn}
          </button>
        </div>
      </StandardPageHeader>

      <div className="agm-banner agm-banner--info" role="note">
        <strong>Scope Notice:</strong> {disclaimerText}
      </div>

      {isOffline && (
        <div className="agm-banner agm-banner--warning" role="status">
          <strong>Offline mode:</strong> {copy.offlineBanner}
        </div>
      )}

      <main id="agm-main-content">
        {effectiveLoadState === 'loading' ? (
          <LoadingState
            title={copy.loadingTitle}
            message={copy.loadingMessage}
          />
        ) : effectiveLoadState === 'error' ? (
          <ErrorState
            title={copy.errorTitle}
            message={copy.errorMessage}
            errorCode="AGM-LOAD-01"
            onRetry={handleRetry}
            retryCount={retryCount}
          />
        ) : (
          <>
            <div
              className="agm-tablist agm-no-print"
              role="tablist"
              aria-label={copy.tabsLabel}
            >
              {ALLOWED_TABS.map((tabKey, idx) => (
                <button
                  key={tabKey}
                  ref={(el) => {
                    tabRefs.current[tabKey] = el;
                  }}
                  id={`agm-tab-${tabKey}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tabKey}
                  aria-controls={`agm-panel-${tabKey}`}
                  tabIndex={activeTab === tabKey ? 0 : -1}
                  className="agm-tab"
                  onClick={() => setActiveTab(tabKey)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  {copy.tabs[tabKey]}
                </button>
              ))}
            </div>

            <div
              id={`agm-panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`agm-tab-${activeTab}`}
            >
              {activeTab === 'mapper' && (
                <GapMapperPanel
                  copy={copy}
                  language={language}
                  stateCode={stateCode}
                  setStateCode={setStateCode}
                  localBodyType={localBodyType}
                  setLocalBodyType={setLocalBodyType}
                  areaContext={areaContext}
                  setAreaContext={setAreaContext}
                  gapDomain={gapDomain}
                  setGapDomain={setGapDomain}
                  categoryId={categoryId}
                  setCategoryId={setCategoryId}
                  acuteSafetyRisk={acuteSafetyRisk}
                  setAcuteSafetyRisk={setAcuteSafetyRisk}
                  plan={plan}
                />
              )}

              {activeTab === 'evidence' && (
                <EvidenceAndStagesPanel
                  copy={copy}
                  language={language}
                  plan={plan}
                  checkedDocs={persisted.checkedDocs}
                  onToggleDoc={handleToggleDoc}
                  referenceDate={referenceDate}
                  onAnnounce={setAnnouncement}
                />
              )}

              {activeTab === 'register' && (
                <GapRegisterPanel
                  copy={copy}
                  language={language}
                  stateCode={stateCode}
                  localBodyType={localBodyType}
                  areaContext={areaContext}
                  persisted={persisted}
                  storageMode={storageMode}
                  onToggleConsent={handleToggleConsent}
                  onAddEntry={handleAddEntry}
                  onUpdateStatus={handleUpdateStatus}
                  onDeleteEntry={handleDeleteEntry}
                  onLoadSamples={handleLoadSamples}
                  onClearAll={handleClearAll}
                  referenceDate={referenceDate}
                  onAnnounce={setAnnouncement}
                />
              )}

              {activeTab === 'sources' && (
                <SourcesAndCorrectionsPanel
                  copy={copy}
                  language={language}
                  referenceDate={referenceDate}
                  correctionDrafts={persisted.correctionDrafts}
                  onSaveCorrectionDraft={handleSaveCorrectionDraft}
                  onAnnounce={setAnnouncement}
                />
              )}

              {activeTab === 'escalation' && (
                <EscalationAndSafetyPanel
                  copy={copy}
                  language={language}
                  checkedSafetySteps={persisted.checkedSafetySteps}
                  onToggleSafetyStep={handleToggleSafetyStep}
                />
              )}
            </div>
          </>
        )}
      </main>

      <footer className="agm-footer">
        <p style={{ margin: '0 0 0.25rem' }}>{copy.footerDisclaimer}</p>
        <p style={{ margin: 0 }}>
          Rule version: <code>{CATALOG_METADATA.ruleVersion}</code> · Reference
          date: <code>{referenceDate}</code> · Schema:{' '}
          <code>{CATALOG_METADATA.schemaVersion}</code>
        </p>
      </footer>
    </div>
  );
}
