/**
 * @file PublicTransportAccessibilityAudit.jsx
 * @description Main responsive, keyboard- and screen-reader-accessible
 * workspace for reporting inaccessible stations, buses, stops, ticket counters,
 * lifts, and passenger information systems (#7285).
 *
 * Independent informational civic assistance tool: never implies government
 * affiliation, never submits forms on a citizen's behalf, never guarantees
 * outcomes, and redacts sensitive personal data locally.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { WORKFLOW_META } from './catalog.js';
import { resolveOperatorAndAuthorityRoute, validateAuditDraft } from './engine.js';
import { DEFAULT_REFERENCE_DATE, isValidIsoDate } from './schema.js';
import {
  clearWorkspaceState,
  getDefaultDraft,
  loadWorkspaceState,
  saveWorkspaceState,
} from './storage.js';
import { SUPPORTED_LANGUAGES, getCopy } from './translations.js';
import {
  AuditAndRoutePanel,
  ComplaintBriefPanel,
  EscalationPanel,
  EvidenceSubmissionPanel,
  FollowUpLogPanel,
  GapReportPanel,
  GlossaryPanel,
  SourcesDirectoryPanel,
} from './WorkflowPanels.jsx';
import './workspace.css';

const TAB_KEYS = [
  'report',
  'evidence',
  'draft',
  'followup',
  'escalation',
  'sources',
  'correction',
  'glossary',
];

export default function PublicTransportAccessibilityAudit({
  initialViewState = 'ready',
  initialTab = 'report',
  simulateOffline = false,
}) {
  const initialSaved = useMemo(() => loadWorkspaceState(), []);

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'report'
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate, setReferenceDate] = useState(DEFAULT_REFERENCE_DATE);
  const [showValidation, setShowValidation] = useState(false);
  const [storageBackend, setStorageBackend] = useState('localStorage');
  const [liveMessage, setLiveMessage] = useState('');

  const [isOffline, setIsOffline] = useState(() => {
    if (simulateOffline) return true;
    return typeof navigator !== 'undefined' ? navigator.onLine === false : false;
  });

  const [draft, setDraft] = useState(initialSaved.draft);
  const [evidenceItems, setEvidenceItems] = useState(initialSaved.evidenceItems);
  const [followUpEntries, setFollowUpEntries] = useState(initialSaved.followUpEntries);

  const tabRefs = useRef([]);
  const copy = getCopy(lang);
  const effectiveRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;

  useEffect(() => {
    if (simulateOffline || typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [simulateOffline]);

  useEffect(() => {
    const result = saveWorkspaceState({ draft, evidenceItems, followUpEntries });
    setStorageBackend(result.backend);
  }, [draft, evidenceItems, followUpEntries]);

  const validation = useMemo(
    () => validateAuditDraft(draft, effectiveRefDate),
    [draft, effectiveRefDate]
  );

  const route = useMemo(
    () =>
      resolveOperatorAndAuthorityRoute({
        jurisdictionId: draft.jurisdictionId,
        assetType: draft.assetType,
        barrierType: draft.barrierType,
        operatorMode: draft.operatorMode,
        isSafetyHazard: draft.isSafetyHazard,
        hasImmediateTravelNeed: draft.hasImmediateTravelNeed,
        referenceDate: effectiveRefDate,
      }),
    [draft, effectiveRefDate]
  );

  const announce = (msg) => {
    setLiveMessage(msg);
  };

  const handleDraftPatch = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleLoadExample = (sample) => {
    setDraft({
      jurisdictionId: sample.jurisdictionId,
      assetType: sample.assetType,
      barrierType: sample.barrierType,
      operatorMode: sample.operatorMode,
      severity: sample.severity,
      generalLocation: sample.generalLocation,
      routeOrLine: sample.routeOrLine,
      observedDate: effectiveRefDate,
      description: sample.description,
      isSafetyHazard: sample.isSafetyHazard,
      hasImmediateTravelNeed: sample.hasImmediateTravelNeed,
      isSystemicBarrier: sample.isSystemicBarrier,
    });
    setShowValidation(false);
    announce(`Loaded illustrative sample: ${sample.title}.`);
  };

  const handleProceedToEvidence = () => {
    setShowValidation(true);
    if (!validation.valid) {
      announce('Fix the highlighted required fields before continuing.');
      return;
    }
    setActiveTab('evidence');
    announce('Moved to Step 2: Accessible Evidence.');
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TAB_KEYS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TAB_KEYS.length - 1;
    }
    if (nextIndex !== -1) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleResetAll = () => {
    clearWorkspaceState();
    setDraft(getDefaultDraft());
    setEvidenceItems([]);
    setFollowUpEntries([]);
    setShowValidation(false);
    setActiveTab('report');
    announce('All local drafts and follow-up records cleared.');
  };

  const handleRetry = () => {
    setRetryCount((count) => count + 1);
    setViewState('ready');
    announce('Workflow reloaded.');
  };

  return (
    <div className="pta-shell">
      <a className="pta-skip-link" href="#pta-main-content">
        {copy.skipLink}
      </a>

      <StandardPageHeader
        eyebrow={copy.eyebrow}
        badgeText={copy.badge}
        badgeType="accent"
        title={copy.title}
        subtitle={copy.subtitle}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Public Transport Accessibility Audit' },
        ]}
      >
        <div className="pta-toolbar pta-no-print">
          <div className="pta-toolbar-group">
            <label htmlFor="pta-lang-select">{copy.languageLabel}</label>
            <select
              id="pta-lang-select"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="pta-toolbar-group">
            <label htmlFor="pta-ref-date">{copy.referenceDateLabel}</label>
            <input
              id="pta-ref-date"
              type="date"
              value={effectiveRefDate}
              onChange={(e) => setReferenceDate(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="pta-btn pta-btn--danger"
            onClick={handleResetAll}
          >
            {copy.resetDemoLabel}
          </button>
        </div>
      </StandardPageHeader>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      <section className="pta-banner pta-banner--disclaimer" aria-label="Independent civic assistance notice">
        <strong>{copy.disclaimerHeading}</strong>
        <p>{copy.disclaimerBody}</p>
        <p className="pta-field-hint">
          Rule version {WORKFLOW_META.ruleVersion} · Last catalog review {WORKFLOW_META.lastReviewedDate} · Reference {WORKFLOW_META.issueNumber}
        </p>
      </section>

      {isOffline && (
        <div className="pta-banner pta-banner--offline" role="status" aria-live="polite">
          <strong>Offline mode active</strong>
          <p>{copy.offlineNotice}</p>
        </div>
      )}

      {storageBackend === 'memory' && (
        <div className="pta-banner pta-banner--warning" role="status" aria-live="polite">
          <strong>Session-only storage</strong>
          <p>{copy.storageMemoryNotice}</p>
        </div>
      )}

      <main id="pta-main-content">
        {viewState === 'loading' ? (
          <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
        ) : viewState === 'error' ? (
          <ErrorState
            title={copy.errorTitle}
            message={copy.errorMessage}
            onRetry={handleRetry}
            retryCount={retryCount}
            retryLabel="Retry loading workflow"
          />
        ) : (
          <>
            <div
              className="pta-tablist pta-no-print"
              role="tablist"
              aria-label={copy.tabsAriaLabel}
            >
              {TAB_KEYS.map((key, idx) => {
                const isSelected = activeTab === key;
                return (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    id={`pta-tab-${key}`}
                    type="button"
                    role="tab"
                    className="pta-tab"
                    aria-selected={isSelected}
                    aria-controls={`pta-tabpanel-${key}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveTab(key)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    {copy.tabs[key]}
                  </button>
                );
              })}
            </div>

            <section
              id={`pta-tabpanel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`pta-tab-${activeTab}`}
              className="pta-panel"
            >
              {activeTab === 'report' && (
                <AuditAndRoutePanel
                  draft={draft}
                  onChangeDraft={handleDraftPatch}
                  onLoadExample={handleLoadExample}
                  validation={validation}
                  route={route}
                  referenceDate={effectiveRefDate}
                  showValidation={showValidation}
                  onValidateNow={() => {
                    setShowValidation(true);
                    announce(
                      validation.valid
                        ? 'All required audit fields are valid.'
                        : 'Validation found items to fix.'
                    );
                  }}
                  onProceedToEvidence={handleProceedToEvidence}
                />
              )}

              {activeTab === 'evidence' && (
                <EvidenceSubmissionPanel
                  evidenceItems={evidenceItems}
                  onAddEvidence={(item) => setEvidenceItems((prev) => [...prev, item])}
                  onRemoveEvidence={(id) =>
                    setEvidenceItems((prev) => prev.filter((item) => item.id !== id))
                  }
                  referenceDate={effectiveRefDate}
                  announce={announce}
                />
              )}

              {activeTab === 'draft' && (
                <ComplaintBriefPanel
                  draft={draft}
                  validation={validation}
                  route={route}
                  evidenceItems={evidenceItems}
                  referenceDate={effectiveRefDate}
                  lang={lang}
                  onSaveFollowUp={(entry) =>
                    setFollowUpEntries((prev) => [entry, ...prev])
                  }
                  announce={announce}
                />
              )}

              {activeTab === 'followup' && (
                <FollowUpLogPanel
                  entries={followUpEntries}
                  referenceDate={effectiveRefDate}
                  onUpdateStage={(id, stage) =>
                    setFollowUpEntries((prev) =>
                      prev.map((item) =>
                        item.id === id ? { ...item, stage, updatedAt: effectiveRefDate } : item
                      )
                    )
                  }
                  onToggleWrittenRef={(id, hasWrittenRef) =>
                    setFollowUpEntries((prev) =>
                      prev.map((item) =>
                        item.id === id
                          ? { ...item, hasWrittenRef, updatedAt: effectiveRefDate }
                          : item
                      )
                    )
                  }
                  onDeleteEntry={(id) =>
                    setFollowUpEntries((prev) => prev.filter((item) => item.id !== id))
                  }
                  onOpenEscalationForEntry={(entry) => {
                    setDraft((prev) => ({
                      ...prev,
                      jurisdictionId: entry.jurisdictionId,
                      operatorMode: entry.operatorMode,
                      isSystemicBarrier: entry.isSystemicBarrier,
                    }));
                    setActiveTab('escalation');
                    announce(`Opened escalation path for ${entry.shortLabel}.`);
                  }}
                  announce={announce}
                />
              )}

              {activeTab === 'escalation' && (
                <EscalationPanel
                  jurisdictionId={draft.jurisdictionId}
                  operatorMode={draft.operatorMode}
                  isSystemicBarrier={draft.isSystemicBarrier}
                  referenceDate={effectiveRefDate}
                />
              )}

              {activeTab === 'sources' && (
                <SourcesDirectoryPanel referenceDate={effectiveRefDate} />
              )}

              {activeTab === 'correction' && (
                <GapReportPanel referenceDate={effectiveRefDate} announce={announce} />
              )}

              {activeTab === 'glossary' && (
                <GlossaryPanel referenceDate={effectiveRefDate} />
              )}
            </section>
          </>
        )}
      </main>

      <footer className="pta-footer-controls pta-no-print" aria-label="Workspace utilities">
        <button
          type="button"
          className="pta-btn pta-btn--ghost"
          onClick={() => window.print()}
        >
          {copy.printBtn}
        </button>
        <button
          type="button"
          className="pta-btn pta-btn--ghost"
          onClick={() => setViewState('loading')}
        >
          {copy.loadDemoLoadingBtn}
        </button>
        <button
          type="button"
          className="pta-btn pta-btn--ghost"
          onClick={() => setViewState('error')}
        >
          {copy.loadDemoErrorBtn}
        </button>
      </footer>
    </div>
  );
}
