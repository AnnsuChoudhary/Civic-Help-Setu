/**
 * @file ElectricityConnectionTenantNavigator.jsx
 * @description Main accessible, responsive, jurisdiction-aware navigator for
 * tenants and informal settlement residents seeking electricity connections
 * (#7284). Independent informational platform — never submits applications,
 * guarantees eligibility, implies government affiliation, or collects sensitive
 * personal data.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  AREA_TYPE_META,
  CONNECTION_SCENARIO_META,
  GUIDE_META,
  STATE_PROFILES,
  TENANCY_SITUATION_META,
} from './catalog.js';
import { resolveConnectionGuidance } from './engine.js';
import {
  GlossaryPanel,
  GrievanceAndLogPanel,
  JurisdictionComparePanel,
  LegalVsPracticePanel,
  PrepNoteBuilderPanel,
  SafetyChecklistPanel,
  SourceLinkChip,
  SourcesAndFreshnessPanel,
  StatusBadge,
} from './NavigatorPanels.jsx';
import { DEFAULT_REFERENCE_DATE, isValidIsoDate } from './schema.js';
import {
  clearNavigatorState,
  getDefaultNavigatorState,
  loadNavigatorState,
  saveNavigatorState,
} from './storage.js';
import { getCopy, SUPPORTED_LANGUAGES } from './translations.js';
import './workspace.css';

const TAB_KEYS = [
  'navigator',
  'lawVsPractice',
  'compare',
  'safety',
  'grievance',
  'prepNote',
  'sources',
  'glossary',
];

export default function ElectricityConnectionTenantNavigator({
  initialViewState = 'ready',
  initialTab = 'navigator',
}) {
  const initialSaved = useMemo(() => loadNavigatorState(), []);

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'navigator'
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate, setReferenceDate] = useState(DEFAULT_REFERENCE_DATE);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [tenancySituation, setTenancySituation] = useState(initialSaved.tenancySituation);
  const [areaType, setAreaType] = useState(initialSaved.areaType);
  const [connectionScenario, setConnectionScenario] = useState(initialSaved.connectionScenario);
  const [hasExistingLine, setHasExistingLine] = useState(initialSaved.hasExistingLine);
  const [landlordWithholdingPower, setLandlordWithholdingPower] = useState(
    initialSaved.landlordWithholdingPower
  );
  const [hasPreviousArrears, setHasPreviousArrears] = useState(initialSaved.hasPreviousArrears);
  const [hasLiveHazard, setHasLiveHazard] = useState(initialSaved.hasLiveHazard);
  const [checkedSafetyIds, setCheckedSafetyIds] = useState(initialSaved.checkedSafetyIds);
  const [followUpEntries, setFollowUpEntries] = useState(initialSaved.followUpEntries);

  const tabRefs = useRef([]);
  const copy = getCopy(lang);
  const effectiveRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const invalidRefDate = referenceDate.trim() !== '' && !isValidIsoDate(referenceDate);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    saveNavigatorState({
      stateId,
      tenancySituation,
      areaType,
      connectionScenario,
      hasExistingLine,
      landlordWithholdingPower,
      hasPreviousArrears,
      hasLiveHazard,
      checkedSafetyIds,
      followUpEntries,
    });
  }, [
    stateId,
    tenancySituation,
    areaType,
    connectionScenario,
    hasExistingLine,
    landlordWithholdingPower,
    hasPreviousArrears,
    hasLiveHazard,
    checkedSafetyIds,
    followUpEntries,
  ]);

  const guidance = useMemo(
    () =>
      resolveConnectionGuidance({
        stateId,
        tenancySituation,
        areaType,
        connectionScenario,
        hasExistingLine,
        landlordWithholdingPower,
        hasPreviousArrears,
        hasLiveHazard,
        referenceDate: effectiveRefDate,
      }),
    [
      stateId,
      tenancySituation,
      areaType,
      connectionScenario,
      hasExistingLine,
      landlordWithholdingPower,
      hasPreviousArrears,
      hasLiveHazard,
      effectiveRefDate,
    ]
  );

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setActiveTab(TAB_KEYS[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleToggleSafety = (id) => {
    setCheckedSafetyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleResetFilters = () => {
    const defaults = getDefaultNavigatorState();
    setStateId(defaults.stateId);
    setTenancySituation(defaults.tenancySituation);
    setAreaType(defaults.areaType);
    setConnectionScenario(defaults.connectionScenario);
    setHasExistingLine(defaults.hasExistingLine);
    setLandlordWithholdingPower(defaults.landlordWithholdingPower);
    setHasPreviousArrears(defaults.hasPreviousArrears);
    setHasLiveHazard(defaults.hasLiveHazard);
    setReferenceDate(DEFAULT_REFERENCE_DATE);
  };

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    setViewState('ready');
  };

  const handleClearEntries = () => {
    setFollowUpEntries([]);
    clearNavigatorState();
  };

  if (viewState === 'loading') {
    return (
      <main className="ecn-page">
        <LoadingState
          title="Loading electricity connection guide"
          message="Preparing verified statutory references and jurisdiction-specific checklists..."
        />
      </main>
    );
  }

  if (viewState === 'error') {
    return (
      <main className="ecn-page">
        <ErrorState
          title="Unable to display the guide"
          message="A temporary display error interrupted loading local guidance data."
          retryCount={retryCount}
          maxRetries={3}
          onRetry={handleRetry}
          retryLabel="Reload Guide"
        />
      </main>
    );
  }

  return (
    <main className="ecn-page" lang={lang}>
      <a href="#ecn-main-panel" className="ecn-skip-link">
        Skip to guide content
      </a>

      <StandardPageHeader
        eyebrow={copy.eyebrow}
        badgeText={`Rule Version ${GUIDE_META.ruleVersion}`}
        badgeType="accent"
        align="left"
        maxWidth="840px"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Electricity Connection Guide' },
        ]}
        title={copy.title}
        subtitle={copy.subtitle}
      >
        <div className="ecn-toolbar" role="group" aria-label="Language and print controls">
          {SUPPORTED_LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              className={`ecn-chip-btn ${lang === item.code ? 'ecn-chip-btn--active' : ''}`}
              aria-pressed={lang === item.code}
              onClick={() => setLang(item.code)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="ecn-btn ecn-btn--secondary"
            onClick={() => window.print()}
          >
            {copy.printBtn}
          </button>
          <button
            type="button"
            className="ecn-btn ecn-btn--secondary"
            onClick={handleResetFilters}
          >
            {copy.resetBtn}
          </button>
        </div>
      </StandardPageHeader>

      <div className="ecn-alert ecn-alert--info" role="note">
        <strong>{copy.safeguardTitle}:</strong> {copy.safeguardBody}
      </div>

      {isOffline && (
        <div className="ecn-alert ecn-alert--warning" role="status" aria-live="polite">
          <strong>Offline mode:</strong> {copy.offlineBanner}
        </div>
      )}

      {hasLiveHazard && (
        <div className="ecn-alert ecn-alert--danger" role="alert" aria-live="assertive">
          <strong>{copy.emergencyTitle}:</strong> {copy.emergencyBody}
        </div>
      )}

      <section className="ecn-card ecn-controls" aria-labelledby="ecn-controls-heading">
        <h2 id="ecn-controls-heading" className="ecn-card__title">
          {copy.controlsHeading}
        </h2>

        <div className="ecn-form-grid">
          <div className="ecn-field">
            <label htmlFor="ecn-state-select">{copy.stateLabel}</label>
            <select
              id="ecn-state-select"
              value={stateId}
              onChange={(e) => setStateId(e.target.value)}
            >
              {STATE_PROFILES.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}
                </option>
              ))}
            </select>
          </div>

          <div className="ecn-field">
            <label htmlFor="ecn-tenancy-select">{copy.tenancyLabel}</label>
            <select
              id="ecn-tenancy-select"
              value={tenancySituation}
              onChange={(e) => setTenancySituation(e.target.value)}
            >
              {Object.values(TENANCY_SITUATION_META).map((meta) => (
                <option key={meta.id} value={meta.id}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ecn-field">
            <label htmlFor="ecn-area-select">{copy.areaLabel}</label>
            <select
              id="ecn-area-select"
              value={areaType}
              onChange={(e) => setAreaType(e.target.value)}
            >
              {Object.values(AREA_TYPE_META).map((area) => (
                <option key={area.id} value={area.id}>
                  {area.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ecn-field">
            <label htmlFor="ecn-scenario-select">{copy.scenarioLabel}</label>
            <select
              id="ecn-scenario-select"
              value={connectionScenario}
              onChange={(e) => setConnectionScenario(e.target.value)}
            >
              {Object.values(CONNECTION_SCENARIO_META).map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ecn-field">
            <label htmlFor="ecn-ref-date">{copy.refDateLabel}</label>
            <input
              id="ecn-ref-date"
              type="text"
              inputMode="numeric"
              value={referenceDate}
              onChange={(e) => setReferenceDate(e.target.value)}
              aria-invalid={invalidRefDate}
              placeholder="YYYY-MM-DD"
            />
            {invalidRefDate && (
              <span className="ecn-field-error" role="alert">
                Enter a valid YYYY-MM-DD date; falling back to {DEFAULT_REFERENCE_DATE}.
              </span>
            )}
          </div>
        </div>

        <fieldset className="ecn-fieldset ecn-flags">
          <legend className="ecn-legend">Additional context</legend>
          <label className="ecn-check-label">
            <input
              type="checkbox"
              checked={hasExistingLine}
              onChange={(e) => setHasExistingLine(e.target.checked)}
            />
            <span>{copy.existingLineLabel}</span>
          </label>
          <label className="ecn-check-label">
            <input
              type="checkbox"
              checked={landlordWithholdingPower}
              onChange={(e) => setLandlordWithholdingPower(e.target.checked)}
            />
            <span>{copy.landlordCutoffLabel}</span>
          </label>
          <label className="ecn-check-label">
            <input
              type="checkbox"
              checked={hasPreviousArrears}
              onChange={(e) => setHasPreviousArrears(e.target.checked)}
            />
            <span>{copy.arrearsLabel}</span>
          </label>
          <label className="ecn-check-label ecn-check-label--hazard">
            <input
              type="checkbox"
              checked={hasLiveHazard}
              onChange={(e) => setHasLiveHazard(e.target.checked)}
            />
            <span>{copy.liveHazardLabel}</span>
          </label>
        </fieldset>
      </section>

      <div className="ecn-tablist" role="tablist" aria-label="Electricity connection guide sections">
        {TAB_KEYS.map((key, index) => {
          const selected = activeTab === key;
          return (
            <button
              key={key}
              id={`ecn-tab-${key}`}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`ecn-panel-${key}`}
              tabIndex={selected ? 0 : -1}
              className={`ecn-tab ${selected ? 'ecn-tab--active' : ''}`}
              onClick={() => setActiveTab(key)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {copy.tabs[key]}
            </button>
          );
        })}
      </div>

      <section
        id={`ecn-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`ecn-tab-${activeTab}`}
        className="ecn-panel"
      >
        <div id="ecn-main-panel" tabIndex={-1} />
        {!guidance.ok ? (
          <ErrorState
            title="Invalid navigation inputs"
            message={guidance.errors.join(' ')}
            onRetry={handleResetFilters}
            retryLabel="Reset Inputs"
          />
        ) : (
          <>
            {activeTab === 'navigator' && (
              <div className="ecn-stack">
                <section className="ecn-card ecn-outcome-card">
                  <div className="ecn-card__head-row">
                    <div>
                      <h2 className="ecn-card__title">
                        Jurisdiction Summary: {guidance.stateProfile.name}
                      </h2>
                      <p className="ecn-muted">
                        <strong>Regulator:</strong> {guidance.stateProfile.regulator} ·{' '}
                        <strong>DISCOMs:</strong> {guidance.stateProfile.discoms}
                      </p>
                    </div>
                    <StatusBadge status={guidance.stateProfile.verificationStatus} />
                  </div>

                  <p className="ecn-no-guarantee" role="note">
                    {copy.noGuaranteeNotice}
                  </p>

                  <div className="ecn-summary-grid">
                    <div className="ecn-summary-box">
                      <h3>Connection Timeline Note</h3>
                      <p>
                        <strong>{guidance.timeline.headline}</strong>
                      </p>
                      <p>{guidance.timeline.detail}</p>
                      <p className="ecn-muted">{guidance.timeline.conflictAlert}</p>
                    </div>

                    <div className="ecn-summary-box">
                      <h3>Fees &amp; Deposits Transparency</h3>
                      <p>{guidance.feeTransparency}</p>
                      <p className="ecn-muted">
                        <strong>Last reviewed:</strong> {GUIDE_META.lastReviewedDate} ·{' '}
                        <strong>Freshness check:</strong> {guidance.referenceDate}
                      </p>
                    </div>
                  </div>

                  <div className="ecn-alert ecn-alert--info" role="note">
                    <strong>Bill ≠ Property Ownership:</strong>{' '}
                    {guidance.stateProfile.titleDisclaimerClause}
                  </div>
                </section>

                <div className="ecn-two-col">
                  <section className="ecn-card">
                    <h2 className="ecn-card__title">
                      Legal Requirements (Statutory &amp; Regulatory)
                    </h2>
                    <ul className="ecn-rule-list">
                      {guidance.legalRequirements.map((item) => (
                        <li key={item.id} className="ecn-rule-item">
                          <h3>{item.title}</h3>
                          <p>{item.detail}</p>
                          <SourceLinkChip
                            sourceId={item.sourceId}
                            referenceDate={guidance.referenceDate}
                            compact
                          />
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="ecn-card">
                    <h2 className="ecn-card__title">
                      Utility-Specific Practices (Confirm Locally)
                    </h2>
                    <ul className="ecn-rule-list">
                      {guidance.utilityPractices.map((item) => (
                        <li key={item.id} className="ecn-rule-item ecn-rule-item--practice">
                          <h3>{item.title}</h3>
                          <p>{item.detail}</p>
                          <SourceLinkChip
                            sourceId={item.sourceId}
                            referenceDate={guidance.referenceDate}
                            compact
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                {guidance.caveatsAndGaps.length > 0 && (
                  <section className="ecn-card ecn-card--caveats">
                    <h2 className="ecn-card__title">
                      Transparent Gaps, Conflicts &amp; Warnings ({guidance.caveatsAndGaps.length})
                    </h2>
                    <ul className="ecn-bullet-list">
                      {guidance.caveatsAndGaps.map((gap, index) => (
                        <li key={`${gap.kind}-${index}`}>{gap.text}</li>
                      ))}
                    </ul>
                  </section>
                )}

                <section className="ecn-card">
                  <h2 className="ecn-card__title">
                    Verified Occupancy Proof Snapshot ({guidance.verifiedDocuments.length})
                  </h2>
                  <p className="ecn-muted">
                    Open <strong>Tab 2 (Law vs Practice &amp; Docs)</strong> for caveats,
                    unverified utility items, and anti-forgery notice.
                  </p>
                  <ul className="ecn-bullet-list">
                    {guidance.verifiedDocuments.map((doc) => (
                      <li key={doc.id}>{doc.name}</li>
                    ))}
                  </ul>
                  {guidance.verifiedDocuments.length === 0 && (
                    <p className="ecn-muted">
                      No State-verified document alternative is recorded yet — confirm directly
                      with your DISCOM before paying any stamp or application charges.
                    </p>
                  )}
                </section>
              </div>
            )}

            {activeTab === 'lawVsPractice' && (
              <LegalVsPracticePanel
                guidance={guidance}
                referenceDate={guidance.referenceDate}
              />
            )}

            {activeTab === 'compare' && (
              <JurisdictionComparePanel
                tenancySituation={tenancySituation}
                referenceDate={guidance.referenceDate}
              />
            )}

            {activeTab === 'safety' && (
              <SafetyChecklistPanel
                checkedSafetyIds={checkedSafetyIds}
                onToggleSafety={handleToggleSafety}
                referenceDate={guidance.referenceDate}
              />
            )}

            {activeTab === 'grievance' && (
              <GrievanceAndLogPanel
                stateId={stateId}
                tenancySituation={tenancySituation}
                priorityEmergency={guidance.priorityEmergency}
                followUpEntries={followUpEntries}
                onAddEntry={(entry) => setFollowUpEntries((prev) => [entry, ...prev])}
                onDeleteEntry={(id) =>
                  setFollowUpEntries((prev) => prev.filter((item) => item.id !== id))
                }
                onClearEntries={handleClearEntries}
                referenceDate={guidance.referenceDate}
              />
            )}

            {activeTab === 'prepNote' && (
              <PrepNoteBuilderPanel
                guidance={guidance}
                checkedSafetyIds={checkedSafetyIds}
              />
            )}

            {activeTab === 'sources' && (
              <SourcesAndFreshnessPanel referenceDate={guidance.referenceDate} />
            )}

            {activeTab === 'glossary' && <GlossaryPanel />}
          </>
        )}
      </section>
    </main>
  );
}
