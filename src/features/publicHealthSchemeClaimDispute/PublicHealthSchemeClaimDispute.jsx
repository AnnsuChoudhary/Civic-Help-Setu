/**
 * @file PublicHealthSchemeClaimDispute.jsx
 * @description Responsive, keyboard-accessible, jurisdiction-aware workflow
 * for Public Health Scheme Claim Rejection and Hospital Empanelment Dispute
 * (#6934). Informational and navigation aid only — never submits complaints,
 * adjudicates claims, offers legal advice, or implies government affiliation.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  DISPUTE_TYPES,
  GUIDE_META,
  LOCAL_BODY_CONTEXTS,
  SCHEME_TIERS,
  STATE_PROFILES,
} from './catalog.js';
import {
  CorrectionReportPanel,
  DocumentChecklistAndDraftPanel,
  EscalationLadderPanel,
  FollowUpLogPanel,
  GlossaryPanel,
  SourceLinkCard,
  SourcesDirectoryPanel,
  StatusExplainerPanel,
} from './DisputePanels.jsx';
import { resolveDisputeRoute } from './engine.js';
import {
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  validateRouteInput,
} from './schema.js';
import { clearGuideState, loadGuideState, saveGuideState } from './storage.js';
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

export default function PublicHealthSchemeClaimDispute({
  initialViewState = 'ready',
  initialTab = 'route',
}) {
  const initialSaved = useMemo(() => loadGuideState(), []);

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
  const [schemeTier, setSchemeTier] = useState(initialSaved.schemeTier);
  const [disputeType, setDisputeType] = useState(initialSaved.disputeType);
  const [localContext, setLocalContext] = useState(initialSaved.localContext);
  const [isEmergency, setIsEmergency] = useState(initialSaved.isEmergency);
  const [hasWrittenRejection, setHasWrittenRejection] = useState(initialSaved.hasWrittenRejection);
  const [checkedChecklistIds, setCheckedChecklistIds] = useState(initialSaved.checkedChecklistIds);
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
    saveGuideState({
      stateId,
      schemeTier,
      disputeType,
      localContext,
      isEmergency,
      hasWrittenRejection,
      checkedChecklistIds,
      followUpEntries,
    });
  }, [
    stateId,
    schemeTier,
    disputeType,
    localContext,
    isEmergency,
    hasWrittenRejection,
    checkedChecklistIds,
    followUpEntries,
  ]);

  const routeResult = useMemo(
    () =>
      resolveDisputeRoute(
        {
          stateId,
          schemeTier,
          disputeType,
          localContext,
          isEmergency,
          hasWrittenRejection,
        },
        effectiveRefDate
      ),
    [
      stateId,
      schemeTier,
      disputeType,
      localContext,
      isEmergency,
      hasWrittenRejection,
      effectiveRefDate,
    ]
  );

  function handleTabKeyDown(event, index) {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex !== -1) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIndex]);
      const target = tabRefs.current[nextIndex];
      if (target && typeof target.focus === 'function') target.focus();
    }
  }

  function handleValidateRoute(e) {
    e.preventDefault();
    const validation = validateRouteInput(
      { stateId, schemeTier, disputeType, localContext },
      VALID_STATE_IDS
    );
    if (!validation.valid) {
      setRouteErrors(validation.errors);
      return;
    }
    setRouteErrors([]);
    setStatusMessage(
      `Authority route updated for ${routeResult.geography} (${routeResult.primaryLevel.replace(/_/g, ' ')}).`
    );
  }

  function handleToggleChecklist(id) {
    setCheckedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleAddEntry(sanitizedEntry) {
    setFollowUpEntries((prev) => [sanitizedEntry, ...prev]);
    setStatusMessage('Local follow-up note saved on this device (auto-redacted).');
  }

  function handleUpdateStage(id, newStage) {
    setFollowUpEntries((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? { ...entry, stage: newStage, updatedAt: new Date().toISOString().slice(0, 10) }
          : entry
      )
    );
  }

  function handleDeleteEntry(id) {
    setFollowUpEntries((prev) => prev.filter((entry) => entry.id !== id));
    setStatusMessage('Local follow-up note removed.');
  }

  function handleClearLocal() {
    clearGuideState();
    setStateId('maharashtra');
    setSchemeTier('pmjay');
    setDisputeType('claim_rejection');
    setLocalContext('private_empanelled');
    setIsEmergency(false);
    setHasWrittenRejection(false);
    setCheckedChecklistIds([]);
    setFollowUpEntries([]);
    setRouteErrors([]);
    setStatusMessage(copy.clearConfirmed);
  }

  function handleRetry() {
    setRetryCount((c) => c + 1);
    setViewState('ready');
  }

  return (
    <main className="hcd-page" id="main-content">
      <a href="#hcd-workspace-panel" className="hcd-skip-link">
        Skip to workflow panel
      </a>

      <StandardPageHeader
        align="left"
        eyebrow={copy.eyebrow}
        badgeText={`Rule v${GUIDE_META.ruleVersion}`}
        badgeType="accent"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Public Health Scheme Claim & Empanelment Dispute' },
        ]}
        title={copy.title}
        subtitle={copy.subtitle}
      >
        <div className="hcd-top-bar">
          <div className="hcd-lang-group" role="group" aria-label="Language selection">
            {SUPPORTED_LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                className={`hcd-btn hcd-btn--small${lang === item.code ? ' hcd-btn--primary' : ''}`}
                aria-pressed={lang === item.code}
                onClick={() => setLang(item.code)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="hcd-btn hcd-btn--small hcd-btn--danger"
            onClick={handleClearLocal}
          >
            {copy.clearLocalBtn}
          </button>
        </div>
      </StandardPageHeader>

      <div className="hcd-banner hcd-banner--disclaimer" role="note">
        <strong>Independent Civic Navigation Aid:</strong> {GUIDE_META.disclaimer}
      </div>

      <div className="hcd-banner hcd-banner--privacy" role="note">
        <strong>Privacy & Data Minimization:</strong> {GUIDE_META.privacyNotice}
      </div>

      {isOffline && (
        <div className="hcd-banner hcd-banner--offline" role="status" aria-live="polite">
          <strong>Offline Mode:</strong> {copy.offlineBanner}
        </div>
      )}

      {statusMessage && (
        <div className="hcd-banner hcd-banner--success" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      <div className="hcd-meta-strip">
        <span><strong>Rule version:</strong> {GUIDE_META.ruleVersion}</span>
        <span><strong>Last reviewed:</strong> {GUIDE_META.lastReviewed}</span>
        <span><strong>Scope:</strong> Information & navigation only</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <label htmlFor="hcd-ref-date"><strong>{copy.referenceDateLabel}:</strong></label>
          <input
            id="hcd-ref-date"
            type="date"
            className="hcd-input"
            style={{ minHeight: '36px', width: 'auto' }}
            value={referenceDate}
            onChange={(e) => setReferenceDate(e.target.value)}
          />
        </span>
      </div>

      {viewState === 'loading' && (
        <LoadingState
          title="Loading health scheme dispute guide"
          message="Preparing official authority references and freshness checks..."
        />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Unable to display workflow"
          errorCode="HCD_LOAD"
          message="A temporary display error interrupted the workflow. Your local notes remain safe on this device."
          onRetry={handleRetry}
          retryCount={retryCount}
          maxRetries={3}
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="No jurisdiction profile selected"
          message="Choose a state/UT and health scheme to view the responsible authorities and official portals."
          actionLabel="Open Jurisdiction Finder"
          onAction={() => setViewState('ready')}
          provenanceNote="Independent informational workspace — not a live government portal."
        />
      )}

      {viewState === 'ready' && (
        <>
          <div
            className="hcd-tablist"
            role="tablist"
            aria-label="Public health scheme dispute workflow sections"
          >
            {TAB_KEYS.map((key, index) => (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`hcd-tab-${key}`}
                type="button"
                role="tab"
                className="hcd-tab"
                aria-selected={activeTab === key}
                aria-controls={`hcd-panel-${key}`}
                tabIndex={activeTab === key ? 0 : -1}
                onClick={() => setActiveTab(key)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                {copy.tabs[key]}
              </button>
            ))}
          </div>

          <div
            id="hcd-workspace-panel"
            role="tabpanel"
            aria-labelledby={`hcd-tab-${activeTab}`}
          >
            {activeTab === 'route' && (
              <section id="hcd-panel-route" className="hcd-card" aria-labelledby="hcd-route-heading">
                <h2 id="hcd-route-heading">{copy.routeHeading}</h2>

                <form onSubmit={handleValidateRoute} noValidate>
                  {routeErrors.length > 0 && (
                    <div className="hcd-banner hcd-banner--error" role="alert">
                      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                        {routeErrors.map((err) => <li key={err}>{err}</li>)}
                      </ul>
                    </div>
                  )}

                  <div className="hcd-grid">
                    <div className="hcd-field">
                      <label htmlFor="hcd-state">{copy.stateLabel}</label>
                      <select
                        id="hcd-state"
                        className="hcd-select"
                        value={stateId}
                        onChange={(e) => setStateId(e.target.value)}
                      >
                        {STATE_PROFILES.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name} — {st.schemeLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="hcd-field">
                      <label htmlFor="hcd-scheme">{copy.schemeLabel}</label>
                      <select
                        id="hcd-scheme"
                        className="hcd-select"
                        value={schemeTier}
                        onChange={(e) => setSchemeTier(e.target.value)}
                      >
                        {SCHEME_TIERS.map((s) => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="hcd-field">
                      <label htmlFor="hcd-dispute">{copy.disputeLabel}</label>
                      <select
                        id="hcd-dispute"
                        className="hcd-select"
                        value={disputeType}
                        onChange={(e) => setDisputeType(e.target.value)}
                      >
                        {DISPUTE_TYPES.map((d) => (
                          <option key={d.id} value={d.id}>{d.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="hcd-field">
                      <label htmlFor="hcd-context">{copy.contextLabel}</label>
                      <select
                        id="hcd-context"
                        className="hcd-select"
                        value={localContext}
                        onChange={(e) => setLocalContext(e.target.value)}
                      >
                        {LOCAL_BODY_CONTEXTS.map((l) => (
                          <option key={l.id} value={l.id}>{l.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="hcd-grid">
                    <div className="hcd-checkbox-row">
                      <input
                        id="hcd-emergency"
                        type="checkbox"
                        checked={isEmergency}
                        onChange={(e) => setIsEmergency(e.target.checked)}
                      />
                      <label htmlFor="hcd-emergency">{copy.emergencyLabel}</label>
                    </div>
                    <div className="hcd-checkbox-row">
                      <input
                        id="hcd-written"
                        type="checkbox"
                        checked={hasWrittenRejection}
                        onChange={(e) => setHasWrittenRejection(e.target.checked)}
                      />
                      <label htmlFor="hcd-written">{copy.writtenLabel}</label>
                    </div>
                  </div>

                  <button type="submit" className="hcd-btn hcd-btn--primary">
                    {copy.applyBtn}
                  </button>
                </form>

                {routeResult.warnings.length > 0 && (
                  <div style={{ marginTop: '1rem' }}>
                    {routeResult.warnings.map((w) => (
                      <div
                        key={w.code}
                        className={`hcd-banner ${
                          w.severity === 'critical'
                            ? 'hcd-banner--emergency'
                            : w.severity === 'conflict'
                              ? 'hcd-banner--conflict'
                              : 'hcd-banner--offline'
                        }`}
                        role={w.severity === 'critical' ? 'alert' : 'status'}
                      >
                        <strong>{w.title}:</strong> {w.message}
                      </div>
                    ))}
                  </div>
                )}

                <div className="hcd-card" style={{ background: '#f8fafc', marginTop: '1rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                    <span className="hcd-badge hcd-badge--aging">
                      {copy.levelLabels[routeResult.primaryLevel] || routeResult.primaryLevel}
                    </span>
                    <span className="hcd-badge">Geography: {routeResult.geography}</span>
                    <span className="hcd-badge">Rule v{routeResult.ruleVersion}</span>
                  </div>
                  <h3>{copy.primaryAuthorityLabel}: {routeResult.primaryAuthority}</h3>
                  <p style={{ margin: '0.3rem 0' }}>{routeResult.primaryReason}</p>
                  <p className="hcd-muted" style={{ margin: 0 }}>
                    <strong>Jurisdiction note:</strong> {routeResult.stateProfile.jurisdictionNote}
                  </p>
                </div>

                <h3>Central, State, District & Local-Body Responsibilities</h3>
                <div className="hcd-table-scroll">
                  <table className="hcd-matrix-table">
                    <caption className="hcd-muted" style={{ textAlign: 'left', marginBottom: '0.35rem' }}>
                      Multi-level public health grievance responsibilities for {routeResult.geography}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Government Level</th>
                        <th scope="col">Authority / Body</th>
                        <th scope="col">Role in Claim or Empanelment Dispute</th>
                      </tr>
                    </thead>
                    <tbody>
                      {routeResult.jurisdictionMatrix.map((row) => (
                        <tr key={row.level}>
                          <th scope="row">{row.role}</th>
                          <td>{row.body}</td>
                          <td>{row.responsibility}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h3 style={{ marginTop: '1.25rem' }}>Official Sources at Point of Use</h3>
                <div className="hcd-grid">
                  {routeResult.sources.map((src) => (
                    <SourceLinkCard
                      key={src.id}
                      source={src}
                      referenceDate={effectiveRefDate}
                    />
                  ))}
                </div>
              </section>
            )}

            {activeTab === 'status' && (
              <div id="hcd-panel-status">
                <StatusExplainerPanel />
              </div>
            )}

            {activeTab === 'checklist' && (
              <div id="hcd-panel-checklist">
                <DocumentChecklistAndDraftPanel
                  routeResult={routeResult}
                  checkedChecklistIds={checkedChecklistIds}
                  onToggleChecklist={handleToggleChecklist}
                />
              </div>
            )}

            {activeTab === 'followup' && (
              <div id="hcd-panel-followup">
                <FollowUpLogPanel
                  entries={followUpEntries}
                  defaultStateId={stateId}
                  defaultSchemeTier={schemeTier}
                  defaultDisputeType={disputeType}
                  defaultLocalContext={localContext}
                  onAddEntry={handleAddEntry}
                  onUpdateStage={handleUpdateStage}
                  onDeleteEntry={handleDeleteEntry}
                />
              </div>
            )}

            {activeTab === 'escalation' && (
              <div id="hcd-panel-escalation">
                <EscalationLadderPanel
                  ladder={routeResult.escalationLadder}
                  stateProfile={routeResult.stateProfile}
                />
              </div>
            )}

            {activeTab === 'sources' && (
              <div id="hcd-panel-sources">
                <SourcesDirectoryPanel referenceDate={effectiveRefDate} />
              </div>
            )}

            {activeTab === 'correction' && (
              <div id="hcd-panel-correction">
                <CorrectionReportPanel />
              </div>
            )}

            {activeTab === 'glossary' && (
              <div id="hcd-panel-glossary">
                <GlossaryPanel />
              </div>
            )}
          </div>
        </>
      )}

      <footer className="hcd-muted" style={{ marginTop: '2rem', fontSize: '0.85rem' }}>
        <p style={{ margin: '0.25rem 0' }}>{copy.storageNote}</p>
        <p style={{ margin: '0.25rem 0' }}>
          Civic Help Setu — Informational aid only. Not affiliated with NHA, MoHFW, any State Health Agency, CGHS, ECHS, ESIC, or Consumer Commission.
        </p>
      </footer>
    </main>
  );
}
