/**
 * @file AmbulanceServiceAccessNavigator.jsx
 * @description Responsive, keyboard-accessible, jurisdiction-aware workflow
 * for Ambulance Service Access, Referral Transfer and Complaint Navigator
 * (#6933). Informational and navigation aid only — never dispatches
 * ambulances, submits complaints, gives legal advice, or implies government
 * affiliation.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  GUIDE_META,
  ISSUE_TYPE_OPTIONS,
  LOCAL_CONTEXT_OPTIONS,
  SERVICE_TIER_OPTIONS,
  STATE_PROFILES,
} from './catalog.js';
import { resolveAmbulanceRoute } from './engine.js';
import {
  ChecklistAndDraftPanel,
  CorrectionReportPanel,
  EscalationLadderPanel,
  FollowUpLogPanel,
  GlossaryPanel,
  SourceLinkCard,
  SourcesDirectoryPanel,
  StatusStagesPanel,
} from './NavigatorPanels.jsx';
import {
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  validateRouteInput,
} from './schema.js';
import {
  clearNavigatorState,
  loadNavigatorState,
  saveNavigatorState,
} from './storage.js';
import { getCopy, SUPPORTED_LANGUAGES } from './translations.js';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'status',
  'checklist',
  'followup',
  'escalation',
  'sources',
  'correction',
  'glossary',
];

const VALID_STATE_IDS = STATE_PROFILES.map((s) => s.id);

export default function AmbulanceServiceAccessNavigator({
  initialViewState = 'ready',
  initialTab = 'route',
}) {
  const initialSaved = useMemo(() => loadNavigatorState(), []);

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'route'
  );
  const [viewState, setViewState] = useState(initialViewState);
  const [retryCount, setRetryCount] = useState(0);
  const [referenceDate, setReferenceDate] = useState(DEFAULT_REFERENCE_DATE);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [serviceTier, setServiceTier] = useState(initialSaved.serviceTier);
  const [issueType, setIssueType] = useState(initialSaved.issueType);
  const [localContext, setLocalContext] = useState(initialSaved.localContext);
  const [isEmergency, setIsEmergency] = useState(initialSaved.isEmergency);
  const [hasWrittenSlip, setHasWrittenSlip] = useState(initialSaved.hasWrittenSlip);
  const [checkedChecklistIds, setCheckedChecklistIds] = useState(
    initialSaved.checkedChecklistIds
  );
  const [followUpEntries, setFollowUpEntries] = useState(initialSaved.followUpEntries);
  const [routeErrors, setRouteErrors] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');

  const tabRefs = useRef([]);
  const copy = getCopy(lang);
  const effectiveRefDate = isValidIsoDate(referenceDate)
    ? referenceDate
    : DEFAULT_REFERENCE_DATE;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    saveNavigatorState({
      stateId,
      serviceTier,
      issueType,
      localContext,
      isEmergency,
      hasWrittenSlip,
      checkedChecklistIds,
      followUpEntries,
    });
  }, [
    stateId,
    serviceTier,
    issueType,
    localContext,
    isEmergency,
    hasWrittenSlip,
    checkedChecklistIds,
    followUpEntries,
  ]);

  const route = useMemo(
    () =>
      resolveAmbulanceRoute(
        {
          stateId,
          serviceTier,
          issueType,
          localContext,
          isEmergency,
          hasWrittenSlip,
        },
        effectiveRefDate
      ),
    [stateId, serviceTier, issueType, localContext, isEmergency, hasWrittenSlip, effectiveRefDate]
  );

  function handleTabKeyDown(e, index) {
    let nextIndex = -1;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex !== -1) {
      e.preventDefault();
      const nextKey = TAB_KEYS[nextIndex];
      setActiveTab(nextKey);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  function handleApplyRoute(e) {
    e.preventDefault();
    const check = validateRouteInput(
      { stateId, serviceTier, issueType, localContext },
      VALID_STATE_IDS
    );
    if (!check.valid) {
      setRouteErrors(check.errors);
      return;
    }
    setRouteErrors([]);
    setStatusMessage(`Guidance updated for ${route.state.name} (Rule v${route.ruleVersion}).`);
  }

  function handleToggleChecklist(id) {
    setCheckedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleAddFollowUp(entry) {
    setFollowUpEntries((prev) => [entry, ...prev]);
  }

  function handleUpdateStage(id, nextStage) {
    setFollowUpEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, stage: nextStage } : item))
    );
    setStatusMessage('Updated follow-up stage locally.');
  }

  function handleDeleteFollowUp(id) {
    setFollowUpEntries((prev) => prev.filter((item) => item.id !== id));
    setStatusMessage('Removed local entry.');
  }

  function handleClearLocalData() {
    clearNavigatorState();
    setStateId('maharashtra');
    setServiceTier('emergency_108_112');
    setIssueType('no_dispatch_or_delay');
    setLocalContext('district_hospital');
    setIsEmergency(false);
    setHasWrittenSlip(false);
    setCheckedChecklistIds([]);
    setFollowUpEntries([]);
    setRouteErrors([]);
    setStatusMessage(copy.clearedMessage);
  }

  function handleRetry() {
    const nextRetry = retryCount + 1;
    setRetryCount(nextRetry);
    if (nextRetry <= 3) {
      setViewState('ready');
      setStatusMessage('Reloaded local reference catalog.');
    }
  }

  if (viewState === 'loading') {
    return (
      <main className="amb-nav">
        <LoadingState
          title="Loading ambulance & referral guidance"
          message="Preparing local jurisdiction rules and source freshness metadata..."
        />
      </main>
    );
  }

  if (viewState === 'empty') {
    return (
      <main className="amb-nav">
        <EmptyState
          title="No jurisdiction records available"
          message="Reference rules could not be displayed right now. Reload the bundled offline catalog to continue."
          actionLabel="Load bundled guide"
          onAction={() => setViewState('ready')}
          provenanceNote={`Bundled offline catalog rule version ${GUIDE_META.ruleVersion}`}
        />
      </main>
    );
  }

  if (viewState === 'error') {
    return (
      <main className="amb-nav">
        <ErrorState
          title="Unable to initialize ambulance navigator"
          message="Local view encountered a temporary error. Retry to restore the bundled offline guide."
          errorCode="AMB_LOCAL_STATE"
          onRetry={handleRetry}
          retryCount={retryCount}
          maxRetries={3}
        />
      </main>
    );
  }

  return (
    <main className="amb-nav">
      <StandardPageHeader
        eyebrow={copy.eyebrow}
        badgeText={copy.badge}
        badgeType="accent"
        title={copy.title}
        subtitle={copy.subtitle}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Ambulance Access & Complaint Navigator' },
        ]}
      >
        <div className="amb-toolbar">
          <div className="amb-toolbar-group">
            <label htmlFor="amb-lang-select" className="amb-toolbar-label">
              {copy.languageLabel}
            </label>
            <select
              id="amb-lang-select"
              className="amb-select"
              style={{ width: 'auto', minWidth: 120 }}
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="amb-toolbar-group">
            <label htmlFor="amb-ref-date" className="amb-toolbar-label">
              {copy.simulateDateLabel}
            </label>
            <input
              id="amb-ref-date"
              type="date"
              className="amb-input"
              style={{ width: 'auto' }}
              value={referenceDate}
              onChange={(e) => setReferenceDate(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="amb-btn amb-btn--danger"
            onClick={handleClearLocalData}
          >
            {copy.clearLocalData}
          </button>
        </div>
      </StandardPageHeader>

      <div className="amb-alert amb-alert--emergency" role="alert">
        <strong>{copy.emergencyBannerTitle}</strong>
        {copy.emergencyBannerBody}
      </div>

      <div className="amb-alert amb-alert--scope" role="note">
        <strong>{copy.scopeBannerTitle}</strong>
        {copy.scopeBannerBody}
        <br />
        <span className="amb-muted">
          Rule version: <code>{GUIDE_META.ruleVersion}</code> · Last reviewed:{' '}
          <code>{GUIDE_META.lastReviewed}</code> · Reference: <code>{GUIDE_META.issueRef}</code>
        </span>
      </div>

      {isOffline && (
        <div className="amb-alert amb-alert--warning" role="status" aria-live="polite">
          <strong>Offline mode detected</strong>
          {copy.offlineNotice}
        </div>
      )}

      {statusMessage && (
        <div className="amb-alert amb-alert--success" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      <div className="amb-tablist" role="tablist" aria-label="Ambulance navigator sections">
        {TAB_KEYS.map((key, index) => (
          <button
            key={key}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`amb-tab-${key}`}
            type="button"
            role="tab"
            className="amb-tab"
            aria-selected={activeTab === key}
            aria-controls={`amb-panel-${key}`}
            tabIndex={activeTab === key ? 0 : -1}
            onClick={() => setActiveTab(key)}
            onKeyDown={(e) => handleTabKeyDown(e, index)}
          >
            {copy.tabs[key]}
          </button>
        ))}
      </div>

      <div
        id={`amb-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`amb-tab-${activeTab}`}
        className="amb-panel"
      >
        {activeTab === 'route' && (
          <section aria-labelledby="amb-route-heading">
            <h2 id="amb-route-heading" className="amb-section-title">
              {copy.formHeading}
            </h2>
            <form onSubmit={handleApplyRoute} noValidate>
              <div className="amb-grid">
                <div className="amb-field">
                  <label htmlFor="amb-state">{copy.stateLabel}</label>
                  <select
                    id="amb-state"
                    className="amb-select"
                    value={stateId}
                    onChange={(e) => setStateId(e.target.value)}
                  >
                    {STATE_PROFILES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="amb-field">
                  <label htmlFor="amb-service-tier">{copy.serviceTierLabel}</label>
                  <select
                    id="amb-service-tier"
                    className="amb-select"
                    value={serviceTier}
                    onChange={(e) => setServiceTier(e.target.value)}
                  >
                    {SERVICE_TIER_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="amb-field">
                  <label htmlFor="amb-issue-type">{copy.issueTypeLabel}</label>
                  <select
                    id="amb-issue-type"
                    className="amb-select"
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                  >
                    {ISSUE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="amb-field">
                  <label htmlFor="amb-local-context">{copy.localContextLabel}</label>
                  <select
                    id="amb-local-context"
                    className="amb-select"
                    value={localContext}
                    onChange={(e) => setLocalContext(e.target.value)}
                  >
                    {LOCAL_CONTEXT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="amb-checkbox-row">
                <input
                  type="checkbox"
                  checked={isEmergency}
                  onChange={(e) => setIsEmergency(e.target.checked)}
                />
                <span>{copy.emergencyToggle}</span>
              </label>

              <label className="amb-checkbox-row">
                <input
                  type="checkbox"
                  checked={hasWrittenSlip}
                  onChange={(e) => setHasWrittenSlip(e.target.checked)}
                />
                <span>{copy.slipToggle}</span>
              </label>

              {routeErrors.length > 0 && (
                <div className="amb-alert amb-alert--emergency" role="alert">
                  <ul className="amb-error-list">
                    {routeErrors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="amb-actions">
                <button type="submit" className="amb-btn amb-btn--primary">
                  {copy.applyRouteButton}
                </button>
              </div>
            </form>

            {route.warnings.map((warning) => (
              <div
                key={warning}
                className="amb-alert amb-alert--warning"
                role="alert"
                style={{ marginTop: '0.85rem' }}
              >
                {warning}
              </div>
            ))}

            <div className="amb-card" style={{ marginTop: '1rem' }}>
              <h4>Recommended Starting Path — {route.state.name}</h4>
              <p>
                <strong>Emergency / ambulance numbers to confirm:</strong>{' '}
                {route.state.emergencyNumbers} · <strong>Maternal/newborn:</strong>{' '}
                {route.state.maternalNumber}
              </p>
              <p>
                <strong>Escalation path:</strong> {route.primaryActionPath}
              </p>
              <p className="amb-muted">
                <strong>Issue guidance:</strong> {route.issueType.guidance}
              </p>
            </div>

            <h3 className="amb-subsection-title">{copy.authorityBreakdownHeading}</h3>
            <div className="amb-grid-wide">
              {route.levelBreakdown.map((item) => (
                <article key={item.level} className="amb-card">
                  <div className="amb-badges">
                    <span className="amb-badge">{item.label}</span>
                  </div>
                  <h4>{item.authority}</h4>
                  <p>{item.detail}</p>
                </article>
              ))}
            </div>

            <h3 className="amb-subsection-title">{copy.matchedSourcesHeading}</h3>
            <div className="amb-grid-wide">
              {route.matchedSources.map((src) => (
                <SourceLinkCard key={src.id} source={src} />
              ))}
            </div>
          </section>
        )}

        {activeTab === 'status' && <StatusStagesPanel />}

        {activeTab === 'checklist' && (
          <ChecklistAndDraftPanel
            route={route}
            checkedChecklistIds={checkedChecklistIds}
            onToggleChecklist={handleToggleChecklist}
            onStatus={setStatusMessage}
          />
        )}

        {activeTab === 'followup' && (
          <FollowUpLogPanel
            entries={followUpEntries}
            defaultStateId={stateId}
            defaultServiceTier={serviceTier}
            defaultIssueType={issueType}
            defaultLocalContext={localContext}
            onAddEntry={handleAddFollowUp}
            onUpdateStage={handleUpdateStage}
            onDeleteEntry={handleDeleteFollowUp}
            onStatus={setStatusMessage}
          />
        )}

        {activeTab === 'escalation' && (
          <EscalationLadderPanel referenceDate={effectiveRefDate} />
        )}

        {activeTab === 'sources' && (
          <SourcesDirectoryPanel referenceDate={effectiveRefDate} />
        )}

        {activeTab === 'correction' && (
          <CorrectionReportPanel onStatus={setStatusMessage} />
        )}

        {activeTab === 'glossary' && <GlossaryPanel />}
      </div>
    </main>
  );
}
