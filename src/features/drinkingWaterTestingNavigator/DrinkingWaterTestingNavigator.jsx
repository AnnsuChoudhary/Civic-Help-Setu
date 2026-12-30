/**
 * @file DrinkingWaterTestingNavigator.jsx
 * @description Accessible, responsive end-to-end citizen workflow for
 * suspected unsafe public water, sample testing, laboratory selection,
 * health-emergency signposting, municipal escalation, and local redacted
 * report/remediation follow-up (#7281).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  GUIDE_META,
  ISSUE_CATEGORY_META,
  STATE_PROFILES,
  SUPPLY_SETTING_META,
} from './catalog.js';
import { resolveWaterWorkflow } from './engine.js';
import {
  DraftAndEscalationPanel,
  GapReportAndGlossaryPanel,
  LabsAndFeesPanel,
  LimitsAndAdvisoriesPanel,
  ReportAndResponseLogPanel,
  SampleHandlingPanel,
  SourceCard,
  SourcesDirectoryPanel,
} from './NavigatorPanels.jsx';
import {
  DEFAULT_REFERENCE_DATE,
  ISSUE_CATEGORIES,
  SUPPLY_SETTINGS,
  isValidIsoDate,
} from './schema.js';
import {
  clearNavigatorState,
  loadNavigatorState,
  saveNavigatorState,
} from './storage.js';
import { SUPPORTED_LANGUAGES, getCopy } from './translations.js';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'labs',
  'sampling',
  'limits',
  'escalation',
  'log',
  'sources',
  'glossary',
];

export default function DrinkingWaterTestingNavigator({
  initialTab = 'route',
  initialViewState = 'ready',
  initialLanguage = 'en',
  simulateOffline = false,
  referenceDateOverride = DEFAULT_REFERENCE_DATE,
}) {
  const initialSaved = useMemo(() => loadNavigatorState(), []);

  const [lang, setLang] = useState(initialLanguage === 'hi' ? 'hi' : 'en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'route',
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate, setReferenceDate] = useState(
    isValidIsoDate(referenceDateOverride) ? referenceDateOverride : DEFAULT_REFERENCE_DATE,
  );
  const [browserOffline, setBrowserOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  );

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [supplySetting, setSupplySetting] = useState(initialSaved.supplySetting);
  const [issueCategory, setIssueCategory] = useState(initialSaved.issueCategory);
  const [hasAcuteSymptoms, setHasAcuteSymptoms] = useState(initialSaved.hasAcuteSymptoms);
  const [multipleHouseholdsAffected, setMultipleHouseholdsAffected] = useState(
    initialSaved.multipleHouseholdsAffected,
  );
  const [testPurpose, setTestPurpose] = useState(initialSaved.testPurpose);
  const [isChlorinatedSupply, setIsChlorinatedSupply] = useState(
    initialSaved.isChlorinatedSupply,
  );
  const [checkedEvidenceIds, setCheckedEvidenceIds] = useState(initialSaved.checkedEvidenceIds);
  const [reportEntries, setReportEntries] = useState(initialSaved.reportEntries);
  const [storageBackend, setStorageBackend] = useState('localStorage');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const tabRefs = useRef([]);
  const isOffline = simulateOffline || browserOffline;
  const copy = getCopy(lang);
  const effectiveRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;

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

  useEffect(() => {
    const result = saveNavigatorState({
      stateId,
      supplySetting,
      issueCategory,
      hasAcuteSymptoms,
      multipleHouseholdsAffected,
      testPurpose,
      isChlorinatedSupply,
      checkedEvidenceIds,
      reportEntries,
    });
    setStorageBackend(result.backend);
  }, [
    stateId,
    supplySetting,
    issueCategory,
    hasAcuteSymptoms,
    multipleHouseholdsAffected,
    testPurpose,
    isChlorinatedSupply,
    checkedEvidenceIds,
    reportEntries,
  ]);

  const workflow = useMemo(
    () =>
      resolveWaterWorkflow({
        stateId,
        supplySetting,
        issueCategory,
        hasAcuteSymptoms,
        multipleHouseholdsAffected,
        referenceDate: effectiveRefDate,
      }),
    [
      stateId,
      supplySetting,
      issueCategory,
      hasAcuteSymptoms,
      multipleHouseholdsAffected,
      effectiveRefDate,
    ],
  );

  const handleIssueChange = (nextIssue) => {
    setIssueCategory(nextIssue);
    const recommended = ISSUE_CATEGORY_META[nextIssue]?.defaultTestPurpose;
    if (recommended) setTestPurpose(recommended);
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleToggleEvidence = (evidenceId) => {
    setCheckedEvidenceIds((prev) =>
      prev.includes(evidenceId) ? prev.filter((id) => id !== evidenceId) : [...prev, evidenceId],
    );
    setLiveAnnouncement('Evidence checklist updated locally.');
  };

  const handleAddEntry = (entry) => {
    setReportEntries((prev) => [entry, ...prev]);
    setLiveAnnouncement(`Saved ${entry.shortLabel} locally.`);
  };

  const handleUpdateEntry = (entryId, patch) => {
    setReportEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? { ...item, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
          : item,
      ),
    );
    setLiveAnnouncement('Report entry updated locally.');
  };

  const handleRemoveEntry = (entryId) => {
    setReportEntries((prev) => prev.filter((item) => item.id !== entryId));
    setLiveAnnouncement('Report entry removed.');
  };

  const handleClearAll = () => {
    clearNavigatorState();
    setReportEntries([]);
    setCheckedEvidenceIds([]);
    setLiveAnnouncement('All local records cleared.');
  };

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    setViewState('ready');
  };

  return (
    <div className="dwt-shell">
      <a href="#dwt-main-content" className="dwt-skip-link">
        Skip to navigator content
      </a>

      <div className="dwt-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.subtitle}
          badgeText={`Rule v${GUIDE_META.ruleVersion}`}
          badgeType="accent"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Drinking Water Testing Navigator' },
          ]}
        >
          <div className="dwt-header-controls">
            <label className="dwt-control-inline">
              <span>{copy.languageLabel}</span>
              <select value={lang} onChange={(e) => setLang(e.target.value)}>
                {SUPPORTED_LANGUAGES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="dwt-control-inline">
              <span>{copy.refDateLabel}</span>
              <input
                type="date"
                value={referenceDate}
                onChange={(e) => setReferenceDate(e.target.value)}
              />
            </label>
          </div>
        </StandardPageHeader>

        <div className="dwt-sr-only" aria-live="polite" role="status">
          {liveAnnouncement}
        </div>

        <aside className="dwt-banner dwt-banner--safeguard" aria-label="Independent guide notice">
          <strong>{copy.safeguardTitle}:</strong> {copy.safeguardBody}
        </aside>

        {isOffline && (
          <div className="dwt-banner dwt-banner--offline" role="status">
            <strong>{copy.offlineTitle}:</strong> {copy.offlineBody}
          </div>
        )}

        {workflow.emergencyAlert.active && (
          <div className="dwt-banner dwt-banner--emergency" role="alert">
            <h2>{workflow.emergencyAlert.title}</h2>
            <ul className="dwt-list">
              {workflow.emergencyAlert.actions.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        )}

        {viewState === 'loading' && (
          <LoadingState
            title="Loading drinking-water guidance"
            message="Preparing verified authority directory, lab pathways, and sample-handling rules..."
          />
        )}

        {viewState === 'error' && (
          <ErrorState
            title="Unable to load live updates"
            message="Guidance could not be refreshed right now. Retry to use the bundled offline-verified reference catalog."
            retryCount={retryCount}
            onRetry={handleRetry}
          />
        )}

        {viewState === 'ready' && (
          <main id="dwt-main-content">
            <div role="tablist" aria-label="Drinking water navigator sections" className="dwt-tablist">
              {TAB_KEYS.map((key, index) => {
                const selected = activeTab === key;
                return (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    id={`dwt-tab-${key}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`dwt-panel-${key}`}
                    tabIndex={selected ? 0 : -1}
                    className={`dwt-tab ${selected ? 'dwt-tab--active' : ''}`}
                    onClick={() => setActiveTab(key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                  >
                    {copy.tabs[key]}
                  </button>
                );
              })}
            </div>

            <div
              id={`dwt-panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`dwt-tab-${activeTab}`}
              className="dwt-tabpanel"
            >
              {activeTab === 'route' && (
                <section aria-labelledby="dwt-route-heading" className="dwt-panel">
                  <h2 id="dwt-route-heading">
                    Authority Finder, Health-Emergency Triage & Supply Check
                  </h2>

                  <div className="dwt-form-grid">
                    <div className="dwt-field">
                      <label htmlFor="dwt-state">State / Union Territory</label>
                      <select
                        id="dwt-state"
                        value={stateId}
                        onChange={(e) => setStateId(e.target.value)}
                      >
                        {STATE_PROFILES.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="dwt-field">
                      <label htmlFor="dwt-supply">Water supply setting</label>
                      <select
                        id="dwt-supply"
                        value={supplySetting}
                        onChange={(e) => setSupplySetting(e.target.value)}
                      >
                        {SUPPLY_SETTINGS.map((key) => (
                          <option key={key} value={key}>
                            {SUPPLY_SETTING_META[key].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="dwt-field">
                      <label htmlFor="dwt-issue">Suspected issue / reason for testing</label>
                      <select
                        id="dwt-issue"
                        value={issueCategory}
                        onChange={(e) => handleIssueChange(e.target.value)}
                      >
                        {ISSUE_CATEGORIES.map((key) => (
                          <option key={key} value={key}>
                            {ISSUE_CATEGORY_META[key].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="dwt-checklist">
                    <label className="dwt-check-row">
                      <input
                        type="checkbox"
                        checked={hasAcuteSymptoms}
                        onChange={(e) => setHasAcuteSymptoms(e.target.checked)}
                      />
                      <span>
                        Someone drinking this water has acute symptoms (severe diarrhoea, vomiting,
                        jaundice, fever, or poisoning signs)
                      </span>
                    </label>
                    <label className="dwt-check-row">
                      <input
                        type="checkbox"
                        checked={multipleHouseholdsAffected}
                        onChange={(e) => setMultipleHouseholdsAffected(e.target.checked)}
                      />
                      <span>Multiple households sharing this supply appear affected</span>
                    </label>
                  </div>

                  <div
                    className={`dwt-banner ${
                      workflow.boilWarning.doNotRelyOnBoiling
                        ? 'dwt-banner--emergency'
                        : 'dwt-banner--warning'
                    }`}
                    role="status"
                  >
                    {workflow.boilWarning.message}
                  </div>

                  {workflow.hasStaleOrUncertainSource && (
                    <div className="dwt-banner dwt-banner--warning" role="status">
                      <strong>Source freshness alert:</strong> One or more linked references for
                      this jurisdiction are stale, missing, conflicting, expired, or unavailable.
                      Re-verify directly on the official authority portal before acting.
                    </div>
                  )}

                  <article className="dwt-card dwt-card--highlight">
                    <div className="dwt-card-head">
                      <h3>Primary Responsible Authority ({workflow.stateLabel})</h3>
                      <span className="dwt-badge dwt-badge--info">
                        Priority: {workflow.priority.toUpperCase()}
                      </span>
                    </div>
                    <p className="dwt-emphasis">{workflow.primaryAuthority}</p>
                    <p>
                      <strong>Jurisdiction note:</strong> {workflow.jurisdictionNote}
                    </p>
                    <p>
                      <strong>Helpline:</strong> {workflow.helplineLabel}
                    </p>
                    <p>
                      <strong>Testing fees:</strong> {workflow.feeStatus}
                    </p>
                    <p>
                      <strong>Response / lab SLA:</strong> {workflow.turnaroundSla}
                    </p>

                    <h4>Additional bodies to check / notify</h4>
                    <ul className="dwt-list">
                      {workflow.secondaryAuthorities.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>

                    <div className="dwt-btn-row">
                      <button
                        type="button"
                        className="dwt-btn dwt-btn--primary"
                        onClick={() => setActiveTab('labs')}
                      >
                        Choose a Testing Lab
                      </button>
                      <button
                        type="button"
                        className="dwt-btn dwt-btn--secondary"
                        onClick={() => setActiveTab('sampling')}
                      >
                        View Sample-Handling Rules
                      </button>
                    </div>
                  </article>

                  <h3>Verified Official Sources for This Route</h3>
                  <div className="dwt-card-grid">
                    {workflow.sources.map((src) => (
                      <SourceCard key={src.id} source={src} />
                    ))}
                  </div>
                </section>
              )}

              {activeTab === 'labs' && (
                <LabsAndFeesPanel supplySetting={supplySetting} issueCategory={issueCategory} />
              )}

              {activeTab === 'sampling' && (
                <SampleHandlingPanel
                  testPurpose={testPurpose}
                  onChangeTestPurpose={setTestPurpose}
                  isChlorinatedSupply={isChlorinatedSupply}
                  onChangeChlorinated={setIsChlorinatedSupply}
                />
              )}

              {activeTab === 'limits' && (
                <LimitsAndAdvisoriesPanel
                  issueCategory={issueCategory}
                  referenceDate={effectiveRefDate}
                />
              )}

              {activeTab === 'escalation' && (
                <DraftAndEscalationPanel
                  stateId={stateId}
                  supplySetting={supplySetting}
                  issueCategory={issueCategory}
                  checkedEvidenceIds={checkedEvidenceIds}
                  onToggleEvidence={handleToggleEvidence}
                  referenceDate={effectiveRefDate}
                />
              )}

              {activeTab === 'log' && (
                <ReportAndResponseLogPanel
                  entries={reportEntries}
                  stateId={stateId}
                  supplySetting={supplySetting}
                  issueCategory={issueCategory}
                  storageBackend={storageBackend}
                  onAddEntry={handleAddEntry}
                  onUpdateEntry={handleUpdateEntry}
                  onRemoveEntry={handleRemoveEntry}
                  onClearAll={handleClearAll}
                  referenceDate={effectiveRefDate}
                />
              )}

              {activeTab === 'sources' && (
                <SourcesDirectoryPanel referenceDate={effectiveRefDate} />
              )}

              {activeTab === 'glossary' && <GapReportAndGlossaryPanel />}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
