import { useEffect, useRef, useState } from 'react';
import { Droplets } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  GapReportPanel,
  GlossaryPanel,
  JurisdictionMatrixPanel,
  ComplianceLogPanel,
  OfficialSourcesPanel,
  PathwayFinderPanel,
  RenewalPlannerPanel,
} from './CompliancePanels.jsx';
import { GUIDE_META } from './catalog.js';
import { clearComplianceLog, loadComplianceLog, saveComplianceLog } from './storage.js';
import { TRANSLATIONS } from './translations.js';
import './workspace.css';

const TAB_KEYS = ['pathway', 'renewal', 'matrix', 'tracker', 'sources', 'report', 'glossary'];

export default function GroundwaterExtractionComplianceGuide() {
  const [language, setLanguage] = useState('en');
  const [activeTab, setActiveTab] = useState('pathway');
  const [viewState, setViewState] = useState('ready'); // ready | loading | empty | error
  const [retryCount, setRetryCount] = useState(0);
  const [isOffline, setIsOffline] = useState(false);

  const [logState, setLogState] = useState(() => loadComplianceLog());
  const tabRefs = useRef({});
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return undefined;
    const syncNetwork = () => setIsOffline(navigator.onLine === false);
    syncNetwork();
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    return () => {
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
    };
  }, []);

  const handleTabKeyDown = (event, index) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex === -1) return;

    event.preventDefault();
    const nextKey = TAB_KEYS[nextIndex];
    setActiveTab(nextKey);
    tabRefs.current[nextKey]?.focus();
  };

  const handleAddLogEntry = (entry) => {
    const nextEntries = [
      {
        ...entry,
        id: entry.id || `gw-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: entry.createdAt || new Date().toISOString().slice(0, 10),
      },
      ...logState.entries,
    ];
    const saved = saveComplianceLog(nextEntries);
    setLogState({
      entries: saved.entries,
      storageMode: saved.storageMode,
      error: saved.error,
    });
    if (!entry.id) {
      setActiveTab('tracker');
    }
  };

  const handleDeleteLogEntry = (id) => {
    const nextEntries = logState.entries.filter((item) => item.id !== id);
    const saved = saveComplianceLog(nextEntries);
    setLogState({
      entries: saved.entries,
      storageMode: saved.storageMode,
      error: saved.error,
    });
  };

  const handleClearAllLog = () => {
    const cleared = clearComplianceLog();
    setLogState({
      entries: [],
      storageMode: logState.storageMode,
      error: cleared.error,
    });
  };

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    setViewState('ready');
  };

  return (
    <div className="gwg-shell">
      <a href="#gwg-main-panel" className="gwg-skip-link">
        {t.skipToMain}
      </a>

      <div className="gwg-container">
        <StandardPageHeader
          eyebrow={t.eyebrow}
          eyebrowIcon={<Droplets size={18} />}
          title={t.title}
          subtitle={t.subtitle}
          badgeText={t.badge}
          badgeType="warning"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: t.title },
          ]}
        >
          <div className="gwg-header-meta">
            <label className="gwg-inline-control" htmlFor="gwg-language-select">
              {t.languageLabel}:
              <select
                id="gwg-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </label>
            <span>
              {t.lastCatalogReview}: <strong>{GUIDE_META.lastReviewedDate}</strong>
            </span>
            <span>
              {t.ruleVersion}: <strong>{GUIDE_META.catalogVersion}</strong>
            </span>
          </div>
        </StandardPageHeader>

        <div className="gwg-banner gwg-banner--scope" role="note" aria-label={t.scopeHeading}>
          <strong>{t.scopeHeading}</strong>
          {t.scopeBody}
        </div>

        <div className="gwg-banner gwg-banner--privacy" role="note" aria-label={t.storageHeading}>
          <strong>{t.storageHeading}</strong>
          {t.storageBody}
        </div>

        {isOffline && (
          <div className="gwg-banner gwg-banner--offline" role="status" aria-live="polite">
            <strong>Offline Mode</strong>
            {t.offlineNotice}
          </div>
        )}

        <div className="gwg-qa-bar" role="group" aria-label={t.demoControlsLabel}>
          <span>{t.demoControlsLabel}:</span>
          <button type="button" onClick={() => setViewState('loading')}>
            {t.showLoading}
          </button>
          <button type="button" onClick={() => setViewState('empty')}>
            {t.showEmpty}
          </button>
          <button type="button" onClick={() => setViewState('error')}>
            {t.showError}
          </button>
          {viewState !== 'ready' && (
            <button type="button" onClick={() => setViewState('ready')}>
              {t.resetView}
            </button>
          )}
        </div>

        <div className="gwg-tablist" role="tablist" aria-label="Groundwater compliance sections">
          {TAB_KEYS.map((key, index) => (
            <button
              key={key}
              id={`gwg-tab-${key}`}
              ref={(node) => {
                tabRefs.current[key] = node;
              }}
              type="button"
              role="tab"
              className="gwg-tab"
              aria-selected={activeTab === key}
              aria-controls={`gwg-tabpanel-${key}`}
              tabIndex={activeTab === key ? 0 : -1}
              onClick={() => {
                setActiveTab(key);
                setViewState('ready');
              }}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {t.tabs[key]}
            </button>
          ))}
        </div>

        <main id="gwg-main-panel">
          {viewState === 'loading' && (
            <LoadingState
              title="Loading groundwater compliance reference"
              message="Checking jurisdiction profiles, official source freshness, and browser-local reminders..."
            />
          )}

          {viewState === 'empty' && (
            <EmptyState
              title="No matching groundwater records"
              message="No rules or notifications matched the selected filters. Do not assume an exemption — verify directly with the competent authority."
              provenanceNote={`Catalog snapshot reviewed ${GUIDE_META.lastReviewedDate}.`}
              actionLabel={t.resetView}
              onAction={() => setViewState('ready')}
            />
          )}

          {viewState === 'error' && (
            <ErrorState
              title="Could not load reference view"
              errorCode="GW-VIEW-ERR"
              message="A temporary issue interrupted rendering this compliance section. Your browser-only reminders were not affected."
              onRetry={handleRetry}
              retryLabel="Retry Loading View"
              retryCount={retryCount}
              maxRetries={3}
            />
          )}

          {viewState === 'ready' && (
            <div
              id={`gwg-tabpanel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`gwg-tab-${activeTab}`}
            >
              {activeTab === 'pathway' && (
                <PathwayFinderPanel
                  onAddToLog={handleAddLogEntry}
                  onPrefillRenewal={() => setActiveTab('renewal')}
                />
              )}
              {activeTab === 'renewal' && <RenewalPlannerPanel />}
              {activeTab === 'matrix' && <JurisdictionMatrixPanel />}
              {activeTab === 'tracker' && (
                <ComplianceLogPanel
                  entries={logState.entries}
                  storageMode={logState.storageMode}
                  storageError={logState.error}
                  onSaveEntry={handleAddLogEntry}
                  onDeleteEntry={handleDeleteLogEntry}
                  onClearAll={handleClearAllLog}
                />
              )}
              {activeTab === 'sources' && <OfficialSourcesPanel />}
              {activeTab === 'report' && <GapReportPanel />}
              {activeTab === 'glossary' && <GlossaryPanel />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
