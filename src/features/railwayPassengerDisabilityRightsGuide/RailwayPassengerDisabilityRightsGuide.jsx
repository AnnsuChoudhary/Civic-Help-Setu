import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import { GUIDE_META } from './catalog.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';
import {
  getInitialDraftState,
  loadDraftState,
  saveDraftState,
  withdrawConsentAndClearStorage,
} from './storage.js';
import { UI_COPY } from './translations.js';
import {
  AssistancePolicyPanel,
  ConcessionsPanel,
  ContactsEscalationPanel,
  FollowUpPanel,
  GapReportPanel,
  GlossaryPanel,
  RefundsTdrPanel,
  SourcesDirectoryPanel,
} from './GuidePanels.jsx';
import './workspace.css';

const TAB_KEYS = [
  'assistance',
  'concessions',
  'refunds',
  'contacts',
  'followup',
  'sources',
  'correction',
  'glossary',
];

function triggerTextDownload(filename, content, mimeType) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function RailwayPassengerDisabilityRightsGuide({
  initialTab = 'assistance',
  initialLanguage = 'en',
  initialLoadState = 'ready',
  simulateOffline = false,
  simulateLoadError = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const safeInitialTab = TAB_KEYS.includes(initialTab) ? initialTab : 'assistance';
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

  const initialStorage = useMemo(() => loadDraftState(), []);
  const [draft, setDraft] = useState(() => initialStorage.draft);
  const [storageMode, setStorageMode] = useState(initialStorage.storageMode);
  const [storageStatus, setStorageStatus] = useState('');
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

  const announce = (message) => {
    setAnnouncement(message);
  };

  const handleUpdateDraft = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSaveDraft = () => {
    const res = saveDraftState(draft);
    setStorageMode(res.storageMode);
    if (res.ok) {
      setDraft(res.draft);
      setStorageStatus(
        `Draft saved locally (${res.storageMode === 'localStorage' ? 'browser storage' : 'session memory fallback'}). Sensitive text was redacted.`,
      );
      announce('Draft saved locally.');
    } else {
      setStorageStatus(res.reason);
      announce(res.reason);
    }
  };

  const handleClearData = () => {
    const res = withdrawConsentAndClearStorage();
    setStorageMode(res.storageMode);
    setDraft(res.draft || getInitialDraftState());
    setStorageStatus('Consent withdrawn and locally saved draft cleared.');
    announce('Local data cleared.');
  };

  const handleDownload = (filename, content, mimeType) => {
    triggerTextDownload(filename, content, mimeType);
    setStorageStatus(`Prepared safe download: ${filename}`);
    announce(`Downloaded ${filename}.`);
  };

  const handleTabKeyDown = (event, idx) => {
    let nextIdx = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_KEYS.length;
    if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (event.key === 'Home') nextIdx = 0;
    if (event.key === 'End') nextIdx = TAB_KEYS.length - 1;
    if (nextIdx !== null) {
      event.preventDefault();
      const nextKey = TAB_KEYS[nextIdx];
      setActiveTab(nextKey);
      tabRefs.current[nextKey]?.focus();
    }
  };

  const handleRetryLoad = () => {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
    announce('Guide content loaded.');
  };

  return (
    <main className={`rpr-page${compactPrint ? ' rpr-page--compact-print' : ''}`}>
      <div className="rpr-sr-only" aria-live="polite" role="status">
        {announcement}
      </div>

      <StandardPageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
        badgeText={`Reviewed ${GUIDE_META.lastReviewedDate}`}
        badgeType="accent"
        align="left"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Railway Disability & Refund Rights' },
        ]}
      />

      <div className="rpr-banner rpr-banner--warning" role="note">
        <strong>{copy.disclaimerTitle}:</strong> {copy.disclaimerBody}
      </div>

      {isOffline && (
        <div className="rpr-banner rpr-banner--offline" role="status">
          <strong>Offline:</strong> {copy.offlineBanner}
        </div>
      )}

      <div className="rpr-toolbar" aria-label="Workspace controls">
        <div className="rpr-toolbar__group">
          <label className="rpr-check-item">
            <input
              type="checkbox"
              checked={draft.consentGiven}
              onChange={(e) => handleUpdateDraft({ consentGiven: e.target.checked })}
            />
            <span>{copy.consentLabel}</span>
          </label>
        </div>
        <div className="rpr-toolbar__group">
          <button type="button" className="rpr-btn rpr-btn--primary" onClick={handleSaveDraft}>
            {copy.saveDraftBtn}
          </button>
          <button type="button" className="rpr-btn" onClick={handleClearData}>
            {copy.clearDataBtn}
          </button>
          <button
            type="button"
            className="rpr-btn"
            onClick={() => setLanguage((prev) => (prev === 'en' ? 'hi' : 'en'))}
          >
            {copy.langToggleLabel}
          </button>
          <label className="rpr-check-item rpr-no-print">
            <input
              type="checkbox"
              checked={compactPrint}
              onChange={(e) => setCompactPrint(e.target.checked)}
            />
            <span>{copy.compactPrintLabel}</span>
          </label>
          <button
            type="button"
            className="rpr-btn rpr-no-print"
            onClick={() => typeof window !== 'undefined' && window.print()}
          >
            {copy.printBtn}
          </button>
        </div>
      </div>

      {storageStatus && (
        <div className="rpr-banner rpr-banner--success" role="status">
          {storageStatus} <span className="rpr-meta">(mode: {storageMode})</span>
        </div>
      )}

      {effectiveLoadState === 'loading' && (
        <LoadingState
          title="Loading railway rights guide"
          message="Preparing policy references, refund rules, and accessibility contacts..."
        />
      )}

      {effectiveLoadState === 'error' && (
        <ErrorState
          title="Unable to display guide data"
          message="A temporary display error interrupted loading. No personal data was sent or lost."
          errorCode="RPR_LOAD_RETRY"
          retryCount={retryCount}
          onRetry={handleRetryLoad}
          retryLabel="Reload guide"
        />
      )}

      {effectiveLoadState === 'ready' && (
        <>
          <div className="rpr-tablist" role="tablist" aria-label="Railway disability and refund guide sections">
            {TAB_KEYS.map((key, idx) => (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[key] = el;
                }}
                id={`rpr-tab-${key}`}
                type="button"
                role="tab"
                className={`rpr-tab${activeTab === key ? ' rpr-tab--active' : ''}`}
                aria-selected={activeTab === key}
                aria-controls={`rpr-panel-${key}`}
                tabIndex={activeTab === key ? 0 : -1}
                onClick={() => {
                  setActiveTab(key);
                  announce(`Switched to ${copy.tabs[key]}.`);
                }}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {copy.tabs[key]}
              </button>
            ))}
          </div>

          <div
            id={`rpr-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`rpr-tab-${activeTab}`}
            className="rpr-tabpanel"
          >
            {activeTab === 'assistance' && (
              <AssistancePolicyPanel
                draft={draft}
                onUpdateDraft={handleUpdateDraft}
                referenceDate={referenceDate}
                announce={announce}
              />
            )}
            {activeTab === 'concessions' && (
              <ConcessionsPanel referenceDate={referenceDate} />
            )}
            {activeTab === 'refunds' && (
              <RefundsTdrPanel
                draft={draft}
                onUpdateDraft={handleUpdateDraft}
                referenceDate={referenceDate}
                announce={announce}
              />
            )}
            {activeTab === 'contacts' && (
              <ContactsEscalationPanel
                draft={draft}
                referenceDate={referenceDate}
                announce={announce}
              />
            )}
            {activeTab === 'followup' && (
              <FollowUpPanel
                draft={draft}
                onUpdateDraft={handleUpdateDraft}
                onDownload={handleDownload}
                announce={announce}
              />
            )}
            {activeTab === 'sources' && (
              <SourcesDirectoryPanel referenceDate={referenceDate} />
            )}
            {activeTab === 'correction' && (
              <GapReportPanel announce={announce} />
            )}
            {activeTab === 'glossary' && <GlossaryPanel />}
          </div>
        </>
      )}
    </main>
  );
}
