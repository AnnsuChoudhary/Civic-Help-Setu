/**
 * @file GroundwaterExtractionPermissionGuide.jsx
 * @description State-sensitive, accessible, responsive civic-information guide
 * for groundwater extraction permissions, borewell registration/renewal,
 * cautious exemption explanations, official source freshness, and privacy-safe
 * illegal-extraction complaint drafting (#7282).
 *
 * Safeguards: Independent informational platform. Does not imply government
 * affiliation, submit applications/complaints, guarantee outcomes, or collect
 * sensitive personal data on any server.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  BOREWELL_STATUSES,
  GUIDE_META,
  ILLUSTRATIVE_SAMPLE_ENTRIES,
  STATE_PROFILES,
  STRESS_ZONES,
  USAGE_CATEGORIES,
} from './catalog.js';
import { resolveGroundwaterGuidance } from './engine.js';
import {
  AuthorityRoutePanel,
  EscalationPanel,
  GlossaryAndUpdatePanel,
  IllegalExtractionPanel,
  LocalCaseLogPanel,
  ObligationsRenewalPanel,
  SourcesDirectoryPanel,
} from './GuidePanels.jsx';
import {
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  MAX_LOCAL_ENTRIES,
} from './schema.js';
import { clearGuideState, loadGuideState, saveGuideState } from './storage.js';
import { getCopy, SUPPORTED_LANGUAGES } from './translations.js';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'obligations',
  'complaint',
  'log',
  'escalation',
  'sources',
  'glossary',
];

export default function GroundwaterExtractionPermissionGuide({
  initialTab = 'route',
  initialLoadState = 'ready',
  simulateLoadError = false,
  simulateOffline = false,
}) {
  const initialSaved = useMemo(() => loadGuideState(), []);

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'route',
  );
  const [loadState, setLoadState] = useState(
    simulateLoadError ? 'error' : initialLoadState,
  );
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate, setReferenceDate] = useState(DEFAULT_REFERENCE_DATE);
  const [isOffline, setIsOffline] = useState(() =>
    simulateOffline
      ? true
      : typeof navigator !== 'undefined'
        ? navigator.onLine === false
        : false,
  );

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [stressZone, setStressZone] = useState(initialSaved.stressZone);
  const [usageCategory, setUsageCategory] = useState(initialSaved.usageCategory);
  const [borewellStatus, setBorewellStatus] = useState(initialSaved.borewellStatus);
  const [hasSafetyHazard, setHasSafetyHazard] = useState(initialSaved.hasSafetyHazard);
  const [checkedObligationIds, setCheckedObligationIds] = useState(
    initialSaved.checkedObligationIds,
  );
  const [checkedEvidenceIds, setCheckedEvidenceIds] = useState(
    initialSaved.checkedEvidenceIds,
  );
  const [entries, setEntries] = useState(initialSaved.entries);

  const tabRefs = useRef([]);
  const copy = getCopy(lang);
  const effectiveRefDate = isValidIsoDate(referenceDate)
    ? referenceDate
    : DEFAULT_REFERENCE_DATE;

  useEffect(() => {
    if (typeof window === 'undefined' || simulateOffline) return undefined;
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
    saveGuideState({
      stateId,
      stressZone,
      usageCategory,
      borewellStatus,
      hasSafetyHazard,
      checkedObligationIds,
      checkedEvidenceIds,
      entries,
    });
  }, [
    stateId,
    stressZone,
    usageCategory,
    borewellStatus,
    hasSafetyHazard,
    checkedObligationIds,
    checkedEvidenceIds,
    entries,
  ]);

  const guidance = useMemo(
    () =>
      resolveGroundwaterGuidance({
        stateId,
        stressZone,
        usageCategory,
        borewellStatus,
        hasSafetyHazard,
        referenceDate: effectiveRefDate,
      }),
    [
      stateId,
      stressZone,
      usageCategory,
      borewellStatus,
      hasSafetyHazard,
      effectiveRefDate,
    ],
  );

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    else return;

    event.preventDefault();
    const nextTab = TAB_KEYS[nextIndex];
    setActiveTab(nextTab);
    if (tabRefs.current[nextIndex]) {
      tabRefs.current[nextIndex].focus();
    }
  }

  function handleToggleObligation(id) {
    setCheckedObligationIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleToggleEvidence(id) {
    setCheckedEvidenceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleSaveEntry(entry) {
    setEntries((prev) => [entry, ...prev].slice(0, MAX_LOCAL_ENTRIES));
  }

  function handleUpdateStage(id, nextStage) {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, stage: nextStage, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
  }

  function handleDeleteEntry(id) {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  }

  function handleLoadSamples() {
    setEntries((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const toAdd = ILLUSTRATIVE_SAMPLE_ENTRIES.filter((s) => !existingIds.has(s.id));
      return [...toAdd, ...prev].slice(0, MAX_LOCAL_ENTRIES);
    });
  }

  function handleClearAll() {
    clearGuideState();
    setEntries([]);
    setCheckedObligationIds([]);
    setCheckedEvidenceIds([]);
  }

  function handleRetry() {
    setRetryCount((c) => c + 1);
    setLoadState('ready');
  }

  return (
    <div className="gwg-shell">
      <a href="#gwg-main-panel" className="gwg-skip-link">
        {copy.skipToContent}
      </a>

      <div className="gwg-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={copy.badge}
          badgeType="accent"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Groundwater Extraction Guide' },
          ]}
          title={copy.title}
          subtitle={copy.subtitle}
        >
          <div className="gwg-header-controls">
            <div className="gwg-control-inline" role="group" aria-label={copy.languageLabel}>
              {SUPPORTED_LANGUAGES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gwg-btn ${lang === item.id ? 'gwg-btn--primary' : ''}`}
                  aria-pressed={lang === item.id}
                  onClick={() => setLang(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="gwg-control-inline">
              <span>{copy.refDateLabel}</span>
              <input
                type="date"
                value={referenceDate}
                onChange={(e) => setReferenceDate(e.target.value)}
                aria-invalid={!isValidIsoDate(referenceDate)}
              />
            </label>
          </div>
        </StandardPageHeader>

        <div className="gwg-banner gwg-banner--safeguard" role="note">
          <strong>Important:</strong> {copy.safeguardBanner}
        </div>

        {isOffline && (
          <div className="gwg-banner gwg-banner--offline" role="status" aria-live="polite">
            {copy.offlineBanner}
          </div>
        )}

        {hasSafetyHazard && (
          <div className="gwg-banner gwg-banner--emergency" role="alert" aria-live="assertive">
            {copy.emergencyBanner}
          </div>
        )}

        {initialSaved.recoveredFromCorruptStorage && (
          <div className="gwg-banner gwg-banner--warning" role="status">
            Saved local browser data could not be parsed and was safely reset to defaults.
          </div>
        )}

        {loadState === 'loading' ? (
          <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
        ) : loadState === 'error' ? (
          <ErrorState
            title={copy.errorTitle}
            message={copy.errorMessage}
            retryCount={retryCount}
            onRetry={handleRetry}
          />
        ) : (
          <>
            <section className="gwg-card gwg-controls-card" aria-label="Jurisdiction and usage selectors">
              <div className="gwg-grid-2">
                <div className="gwg-field-row">
                  <label htmlFor="gwg-state-select">{copy.form.state}</label>
                  <select
                    id="gwg-state-select"
                    value={stateId}
                    onChange={(e) => setStateId(e.target.value)}
                    className="gwg-input"
                  >
                    {STATE_PROFILES.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="gwg-field-row">
                  <label htmlFor="gwg-zone-select">{copy.form.stressZone}</label>
                  <select
                    id="gwg-zone-select"
                    value={stressZone}
                    onChange={(e) => setStressZone(e.target.value)}
                    className="gwg-input"
                  >
                    {STRESS_ZONES.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="gwg-grid-2">
                <div className="gwg-field-row">
                  <label htmlFor="gwg-usage-select">{copy.form.usageCategory}</label>
                  <select
                    id="gwg-usage-select"
                    value={usageCategory}
                    onChange={(e) => setUsageCategory(e.target.value)}
                    className="gwg-input"
                  >
                    {USAGE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="gwg-field-row">
                  <label htmlFor="gwg-status-select">{copy.form.borewellStatus}</label>
                  <select
                    id="gwg-status-select"
                    value={borewellStatus}
                    onChange={(e) => setBorewellStatus(e.target.value)}
                    className="gwg-input"
                  >
                    {BOREWELL_STATUSES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="gwg-checkbox-label">
                <input
                  type="checkbox"
                  checked={hasSafetyHazard}
                  onChange={(e) => setHasSafetyHazard(e.target.checked)}
                />
                <span>{copy.form.hazardToggle}</span>
              </label>
            </section>

            <div className="gwg-tablist" role="tablist" aria-label="Groundwater guide sections">
              {TAB_KEYS.map((key, idx) => (
                <button
                  key={key}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`gwg-tab-${key}`}
                  aria-selected={activeTab === key}
                  aria-controls={`gwg-panel-${key}`}
                  tabIndex={activeTab === key ? 0 : -1}
                  className={`gwg-tab ${activeTab === key ? 'gwg-tab--active' : ''}`}
                  onClick={() => setActiveTab(key)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  {copy.tabs[key]}
                </button>
              ))}
            </div>

            <main
              id="gwg-main-panel"
              tabIndex={-1}
              className="gwg-main"
            >
              <div
                role="tabpanel"
                id={`gwg-panel-${activeTab}`}
                aria-labelledby={`gwg-tab-${activeTab}`}
              >
                {activeTab === 'route' && (
                  <AuthorityRoutePanel guidance={guidance} copy={copy} />
                )}
                {activeTab === 'obligations' && (
                  <ObligationsRenewalPanel
                    guidance={guidance}
                    checkedObligationIds={checkedObligationIds}
                    onToggleObligation={handleToggleObligation}
                    copy={copy}
                  />
                )}
                {activeTab === 'complaint' && (
                  <IllegalExtractionPanel
                    guidance={guidance}
                    checkedEvidenceIds={checkedEvidenceIds}
                    onToggleEvidence={handleToggleEvidence}
                    referenceDate={effectiveRefDate}
                    onSaveEntry={handleSaveEntry}
                  />
                )}
                {activeTab === 'log' && (
                  <LocalCaseLogPanel
                    entries={entries}
                    onUpdateStage={handleUpdateStage}
                    onDeleteEntry={handleDeleteEntry}
                    onLoadSamples={handleLoadSamples}
                    onClearAll={handleClearAll}
                  />
                )}
                {activeTab === 'escalation' && (
                  <EscalationPanel copy={copy} referenceDate={effectiveRefDate} />
                )}
                {activeTab === 'sources' && (
                  <SourcesDirectoryPanel referenceDate={effectiveRefDate} copy={copy} />
                )}
                {activeTab === 'glossary' && <GlossaryAndUpdatePanel />}
              </div>
            </main>

            <footer className="gwg-footer-note">
              <p>
                Catalog version <code>{GUIDE_META.ruleVersion}</code> · Last reviewed:{' '}
                {GUIDE_META.lastCatalogReviewDate} · {GUIDE_META.disclaimer}
              </p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
