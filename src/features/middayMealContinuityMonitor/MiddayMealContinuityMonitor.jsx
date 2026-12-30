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
import { buildContinuityMonitorPlan } from './engine.js';
import {
  clearMonitorState,
  loadMonitorState,
  saveMonitorState,
} from './storage.js';
import { ALLOWED_TABS, DEFAULT_REFERENCE_DATE } from './schema.js';
import { SUPPORTED_LANGUAGES, UI_COPY } from './translations.js';
import {
  AuthorityMonitorPanel,
  EscalationAndSafetyPanel,
  EvidenceAndStagesPanel,
  LocalLogbookPanel,
  SourcesAndCorrectionsPanel,
} from './MonitorPanels.jsx';
import './workspace.css';

export default function MiddayMealContinuityMonitor({
  initialTab = 'monitor',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = ALLOWED_TABS.includes(initialTab)
    ? initialTab
    : 'monitor';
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

  const [context, setContext] = useState({
    stateCode: 'MH',
    schoolType: 'government',
    kitchenModel: 'school_based_kitchen',
    localBodyType: 'gram_panchayat',
    areaContext: 'general_rural',
    domain: 'service_continuity',
    categoryId: 'foodgrain_supply_break',
    interruptionDuration: 'one_to_two_days',
    acuteSafetyRisk: false,
  });

  const initialStorage = useMemo(() => loadMonitorState(), []);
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
      buildContinuityMonitorPlan({
        ...context,
        referenceDate,
      }),
    [context, referenceDate],
  );

  const persistNext = (nextState, message = '') => {
    const saved = saveMonitorState(nextState);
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

  const handleClearAll = () => {
    const cleared = clearMonitorState();
    setPersisted(cleared.state);
    setStorageMode(cleared.mode);
    setAnnouncement('All local continuity monitor data deleted.');
  };

  const handleToggleDoc = (docId) => {
    const exists = persisted.checkedDocs.includes(docId);
    const checkedDocs = exists
      ? persisted.checkedDocs.filter((id) => id !== docId)
      : [...persisted.checkedDocs, docId];
    persistNext(
      { ...persisted, checkedDocs },
      exists ? 'Checklist item unchecked.' : 'Checklist item checked.',
    );
  };

  const handleAddEntry = (entry) => {
    persistNext(
      { ...persisted, entries: [entry, ...persisted.entries] },
      'Observation saved to local continuity logbook.',
    );
  };

  const handleDeleteEntry = (entryId) => {
    persistNext(
      {
        ...persisted,
        entries: persisted.entries.filter((item) => item.id !== entryId),
      },
      'Observation removed from local continuity logbook.',
    );
  };

  const handleLoadSamples = () => {
    persistNext(
      { ...persisted, entries: [...ILLUSTRATIVE_SAMPLE_ENTRIES] },
      'Loaded clearly marked illustrative demo entries.',
    );
  };

  const handleSaveCorrection = (draft) => {
    persistNext(
      { ...persisted, correctionDrafts: [draft, ...persisted.correctionDrafts] },
      'Local correction report draft saved.',
    );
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
    if (nextIndex >= 0) {
      event.preventDefault();
      const nextTab = ALLOWED_TABS[nextIndex];
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  if (effectiveLoadState === 'loading') {
    return (
      <div className="mmc-page">
        <LoadingState
          title={copy.loadingTitle}
          message={copy.loadingMessage}
        />
      </div>
    );
  }

  if (effectiveLoadState === 'error') {
    return (
      <div className="mmc-page">
        <ErrorState
          title={copy.errorTitle}
          message={copy.errorMessage}
          errorCode="MMC_LOCAL_LOAD"
          retryCount={retryCount}
          onRetry={() => {
            setRetryCount((prev) => prev + 1);
            setLoadState('ready');
          }}
        />
      </div>
    );
  }

  return (
    <div className={`mmc-page${compactPrint ? ' mmc-page--print' : ''}`}>
      <a href="#mmc-main-content" className="mmc-skip-link">
        {copy.skipLink}
      </a>

      <div className="mmc-sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <StandardPageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
        badgeText={copy.badgeText}
        badgeType="warning"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Mid-Day Meal Continuity Monitor' },
        ]}
      >
        <div className="mmc-toolbar mmc-no-print">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              className={`mmc-btn${language === lang.code ? ' mmc-btn--active' : ''}`}
              aria-pressed={language === lang.code}
              onClick={() => {
                setLanguage(lang.code);
                setAnnouncement(`Language changed to ${lang.label}.`);
              }}
            >
              {lang.label}
            </button>
          ))}
          <button
            type="button"
            className="mmc-btn"
            aria-pressed={compactPrint}
            onClick={() => setCompactPrint((prev) => !prev)}
          >
            {compactPrint ? copy.printExit : copy.printCompact}
          </button>
          <button
            type="button"
            className="mmc-btn"
            onClick={() => {
              if (typeof window !== 'undefined' && typeof window.print === 'function') {
                window.print();
              }
            }}
          >
            {copy.printBtn}
          </button>
        </div>
      </StandardPageHeader>

      <div className="mmc-banner mmc-banner--disclaimer" role="note">
        {copy.disclaimerBanner}
        <div className="mmc-muted" style={{ marginTop: '0.25rem' }}>
          Catalog version: {CATALOG_METADATA.catalogVersion} · Baseline rule version:{' '}
          {CATALOG_METADATA.ruleVersion} · Reference date: {referenceDate}
        </div>
      </div>

      {isOffline && (
        <div className="mmc-banner mmc-banner--offline" role="status">
          {copy.offlineBanner}
        </div>
      )}

      <div className="mmc-storage-bar mmc-no-print">
        <div className="mmc-storage-bar__text">
          <strong>{copy.storage.consentTitle}:</strong>{' '}
          <span className="mmc-muted">
            {persisted.storageConsent && storageMode === 'localStorage'
              ? copy.storage.local
              : copy.storage.memory}
          </span>
          <div className="mmc-muted">{copy.storage.consentDesc}</div>
        </div>
        <div className="mmc-storage-bar__actions">
          <button
            type="button"
            className="mmc-btn"
            onClick={handleToggleConsent}
          >
            {persisted.storageConsent
              ? copy.storage.disablePersist
              : copy.storage.enablePersist}
          </button>
          <button
            type="button"
            className="mmc-btn mmc-btn--danger"
            onClick={handleClearAll}
          >
            {copy.storage.clearAll}
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label={copy.tabsLabel}
        className="mmc-tabs mmc-no-print"
      >
        {ALLOWED_TABS.map((tabKey, idx) => (
          <button
            key={tabKey}
            ref={(el) => {
              tabRefs.current[tabKey] = el;
            }}
            id={`mmc-tab-${tabKey}`}
            type="button"
            role="tab"
            className="mmc-tab"
            aria-selected={activeTab === tabKey}
            aria-controls={`mmc-tabpanel-${tabKey}`}
            tabIndex={activeTab === tabKey ? 0 : -1}
            onClick={() => setActiveTab(tabKey)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {copy.tabs[tabKey]}
          </button>
        ))}
      </div>

      <main id="mmc-main-content" tabIndex={-1}>
        <div
          id={`mmc-tabpanel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`mmc-tab-${activeTab}`}
        >
          {activeTab === 'monitor' && (
            <AuthorityMonitorPanel
              copy={copy}
              language={language}
              plan={plan}
              {...context}
              onChange={(patch) => setContext((prev) => ({ ...prev, ...patch }))}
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

          {activeTab === 'logbook' && (
            <LocalLogbookPanel
              copy={copy}
              entries={persisted.entries}
              defaultContext={{
                stateCode: context.stateCode,
                schoolType: context.schoolType,
                kitchenModel: context.kitchenModel,
                localBodyType: context.localBodyType,
                areaContext: context.areaContext,
                domain: context.domain,
                categoryId: context.categoryId,
                interruptionDuration: context.interruptionDuration,
                referenceDate,
              }}
              onAddEntry={handleAddEntry}
              onDeleteEntry={handleDeleteEntry}
              onLoadSamples={handleLoadSamples}
              onAnnounce={setAnnouncement}
            />
          )}

          {activeTab === 'sources' && (
            <SourcesAndCorrectionsPanel
              copy={copy}
              language={language}
              referenceDate={referenceDate}
              correctionDrafts={persisted.correctionDrafts}
              onSaveCorrection={handleSaveCorrection}
              onAnnounce={setAnnouncement}
            />
          )}

          {activeTab === 'escalation' && (
            <EscalationAndSafetyPanel copy={copy} plan={plan} />
          )}
        </div>
      </main>
    </div>
  );
}
