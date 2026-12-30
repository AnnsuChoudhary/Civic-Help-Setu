/**
 * @file PublicHospitalPatientRightsReferralEscalation.jsx
 * @description Responsive, keyboard-accessible, jurisdiction-aware workflow
 * for Public Hospital Patient Rights, Medical Records and Referral Escalation
 * (#6930). Informational and navigation aid only — never delivers healthcare,
 * approves record requests, dispatches ambulances, submits grievances, makes
 * legal verdicts, or implies government affiliation.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  GUIDE_META,
  HOSPITAL_TIER_OPTIONS,
  ILLUSTRATIVE_SAMPLE_ENTRIES,
  ISSUE_CATEGORY_OPTIONS,
  LOCAL_BODY_OPTIONS,
  STATE_PROFILES,
} from './catalog.js';
import { resolvePatientRightsWorkflow } from './engine.js';
import {
  DEFAULT_REFERENCE_DATE,
  GOVERNANCE_TIER_LABELS,
  MAX_CASE_LOG_ENTRIES,
} from './schema.js';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from './storage.js';
import { getCopy, SUPPORTED_LANGUAGES } from './translations.js';
import {
  CorrectionReportPanel,
  EscalationLadderPanel,
  GlossaryPanel,
  LocalCaseLogPanel,
  RecordsAndDraftPanel,
  SourceMetadataCard,
  SourcesDirectoryPanel,
  StagesAndStatusPanel,
} from './WorkflowPanels.jsx';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'stages',
  'records',
  'tracker',
  'escalation',
  'sources',
  'correction',
  'glossary',
];

export default function PublicHospitalPatientRightsReferralEscalation({
  initialViewState = 'ready',
  initialOnline = undefined,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const [lang, setLang] = useState('en');
  const [viewState, setViewState] = useState(initialViewState);
  const [activeTab, setActiveTab] = useState('route');
  const [state, setState] = useState(() => loadWorkspaceState());
  const [isOnline, setIsOnline] = useState(() => {
    if (typeof initialOnline === 'boolean') return initialOnline;
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return navigator.onLine;
    }
    return true;
  });
  const [statusMessage, setStatusMessage] = useState('');
  const tabRefs = useRef([]);

  const copy = useMemo(() => getCopy(lang), [lang]);

  useEffect(() => {
    saveWorkspaceState(state);
  }, [state]);

  useEffect(() => {
    if (typeof initialOnline === 'boolean' || typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [initialOnline]);

  const workflow = useMemo(
    () =>
      resolvePatientRightsWorkflow({
        ...state,
        referenceDate,
      }),
    [state, referenceDate],
  );

  const updateField = (key, value) => {
    setState((prev) => ({ ...prev, [key]: value }));
    setStatusMessage('');
  };

  const handleToggleDoc = (docId) => {
    setState((prev) => {
      const exists = prev.checkedDocIds.includes(docId);
      return {
        ...prev,
        checkedDocIds: exists
          ? prev.checkedDocIds.filter((id) => id !== docId)
          : [...prev.checkedDocIds, docId],
      };
    });
  };

  const handleAddEntry = (entry) => {
    setState((prev) => ({
      ...prev,
      caseEntries: [entry, ...prev.caseEntries].slice(0, MAX_CASE_LOG_ENTRIES),
    }));
  };

  const handleDeleteEntry = (entryId) => {
    setState((prev) => ({
      ...prev,
      caseEntries: prev.caseEntries.filter((e) => e.id !== entryId),
    }));
  };

  const handleLoadSamples = () => {
    setState((prev) => {
      const existingIds = new Set(prev.caseEntries.map((e) => e.id));
      const additions = ILLUSTRATIVE_SAMPLE_ENTRIES.filter((s) => !existingIds.has(s.id));
      return {
        ...prev,
        caseEntries: [...additions, ...prev.caseEntries].slice(0, MAX_CASE_LOG_ENTRIES),
      };
    });
    setStatusMessage('Illustrative sample entries loaded locally (clearly labeled, not real cases).');
  };

  const handleClearEntries = () => {
    setState((prev) => ({ ...prev, caseEntries: [] }));
    setStatusMessage('Local case-log entries cleared.');
  };

  const handleClearAll = () => {
    const fresh = clearWorkspaceState();
    setState(fresh);
    setStatusMessage(copy.clearDataConfirm);
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TAB_KEYS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TAB_KEYS.length - 1;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <main className="pr-workspace" lang={lang}>
      <StandardPageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
        badgeText={copy.badgeText}
        badgeType="warning"
        align="left"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Public Hospital Patient Rights' },
        ]}
      >
        <div className="pr-toolbar">
          <div className="pr-lang-group" role="group" aria-label="Language selection">
            {SUPPORTED_LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                className={`pr-btn pr-btn--sm ${lang === item.code ? 'pr-btn--active' : ''}`}
                aria-pressed={lang === item.code}
                onClick={() => setLang(item.code)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="pr-meta-pill">
            Rule v{GUIDE_META.ruleVersion} · Catalog reviewed {referenceDate}
          </span>
          <button
            type="button"
            className="pr-btn pr-btn--sm pr-btn--danger"
            onClick={handleClearAll}
          >
            {copy.clearDataLabel}
          </button>
        </div>
      </StandardPageHeader>

      <section className="pr-banners" aria-label="Important scope and safety notices">
        <div className="pr-callout pr-callout--scope" role="note">
          <strong>{copy.scopeBannerTitle}:</strong> {copy.scopeBannerBody}
        </div>
        <div className="pr-callout pr-callout--critical" role="alert">
          <strong>{copy.emergencyBannerTitle}:</strong> {copy.emergencyBannerBody}
        </div>
        <div className="pr-callout pr-callout--warning" role="status">
          <strong>{copy.liveStatusTitle}:</strong> {copy.liveStatusBody}
        </div>
        {!isOnline && (
          <div className="pr-callout pr-callout--info" role="status">
            <strong>Offline Mode:</strong> {copy.offlineBanner}
          </div>
        )}
        {statusMessage && (
          <div className="pr-callout pr-callout--info" role="status" aria-live="polite">
            {statusMessage}
          </div>
        )}
      </section>

      {viewState === 'loading' ? (
        <LoadingState
          title="Loading Patient Rights Workflow"
          message="Preparing local jurisdiction rules and official source metadata..."
        />
      ) : viewState === 'error' ? (
        <ErrorState
          title="Unable to initialize workflow"
          message="A temporary display error interrupted this local workspace. Retry to restore the offline guide."
          errorCode="PR_LOCAL_INIT"
          onRetry={() => setViewState('ready')}
          retryLabel="Reload Workflow"
        />
      ) : (
        <>
          <div className="pr-tablist" role="tablist" aria-label="Workflow sections">
            {TAB_KEYS.map((key, idx) => {
              const selected = activeTab === key;
              return (
                <button
                  key={key}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`pr-tab-${key}`}
                  type="button"
                  role="tab"
                  className={`pr-tab ${selected ? 'pr-tab--active' : ''}`}
                  aria-selected={selected}
                  aria-controls={`pr-panel-${key}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(key)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  {copy.tabs[key]}
                </button>
              );
            })}
          </div>

          <div
            id={`pr-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`pr-tab-${activeTab}`}
            className="pr-tabpanel"
          >
            {activeTab === 'route' && (
              <div className="pr-stack">
                <section className="pr-card" aria-labelledby="pr-decision-heading">
                  <h2 id="pr-decision-heading" className="pr-card__title">
                    Decision Points — Find the Right Authority
                  </h2>
                  <p className="pr-muted">
                    Select your jurisdiction, public hospital type, and situation. No personal or medical details are requested.
                  </p>

                  <div className="pr-form-grid">
                    <div className="pr-field">
                      <label htmlFor="pr-state-select">State / Union Territory</label>
                      <select
                        id="pr-state-select"
                        className="pr-select"
                        value={state.stateId}
                        onChange={(e) => updateField('stateId', e.target.value)}
                      >
                        {STATE_PROFILES.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pr-field">
                      <label htmlFor="pr-hospital-tier">Public Hospital / Facility Ownership</label>
                      <select
                        id="pr-hospital-tier"
                        className="pr-select"
                        value={state.hospitalTier}
                        onChange={(e) => updateField('hospitalTier', e.target.value)}
                      >
                        {HOSPITAL_TIER_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pr-field">
                      <label htmlFor="pr-issue-category">Primary Concern</label>
                      <select
                        id="pr-issue-category"
                        className="pr-select"
                        value={state.issueCategory}
                        onChange={(e) => updateField('issueCategory', e.target.value)}
                      >
                        {ISSUE_CATEGORY_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pr-field">
                      <label htmlFor="pr-local-body">Local-Body / Geographic Context</label>
                      <select
                        id="pr-local-body"
                        className="pr-select"
                        value={state.localBodyType}
                        onChange={(e) => updateField('localBodyType', e.target.value)}
                      >
                        {LOCAL_BODY_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <fieldset className="pr-fieldset">
                    <legend>Situation Flags (Check any that apply)</legend>
                    <div className="pr-check-grid">
                      <label className="pr-check-label">
                        <input
                          type="checkbox"
                          className="pr-checkbox"
                          checked={state.isEmergencyNow}
                          onChange={(e) => updateField('isEmergencyNow', e.target.checked)}
                        />
                        <span>Urgent / life-threatening emergency occurring now</span>
                      </label>
                      <label className="pr-check-label">
                        <input
                          type="checkbox"
                          className="pr-checkbox"
                          checked={state.hasWrittenRequest}
                          onChange={(e) => updateField('hasWrittenRequest', e.target.checked)}
                        />
                        <span>Already handed a written request at hospital desk</span>
                      </label>
                      <label className="pr-check-label">
                        <input
                          type="checkbox"
                          className="pr-checkbox"
                          checked={state.isMlcOrThirdParty}
                          onChange={(e) => updateField('isMlcOrThirdParty', e.target.checked)}
                        />
                        <span>MLC / post-mortem or requesting another adult’s records</span>
                      </label>
                      <label className="pr-check-label">
                        <input
                          type="checkbox"
                          className="pr-checkbox"
                          checked={state.hasAbhaOrIdBarrier}
                          onChange={(e) => updateField('hasAbhaOrIdBarrier', e.target.checked)}
                        />
                        <span>Care delayed/denied over missing ABHA or digital ID</span>
                      </label>
                    </div>
                  </fieldset>
                </section>

                {workflow.alerts.length > 0 && (
                  <section className="pr-stack" aria-label="Jurisdiction and rule alerts">
                    {workflow.alerts.map((alert) => (
                      <div
                        key={alert.title}
                        className={`pr-callout pr-callout--${alert.level === 'critical' ? 'critical' : alert.level === 'warning' ? 'warning' : 'info'}`}
                        role={alert.level === 'critical' ? 'alert' : 'status'}
                      >
                        <strong>{alert.title}:</strong> {alert.body}
                      </div>
                    ))}
                  </section>
                )}

                <section className="pr-card" aria-labelledby="pr-result-heading">
                  <div className="pr-row-between">
                    <h2 id="pr-result-heading" className="pr-card__title">
                      Recommended Governance Route
                    </h2>
                    <span className="pr-tier-tag">
                      Primary tier: {GOVERNANCE_TIER_LABELS[workflow.primaryTier]}
                    </span>
                  </div>
                  <p className="pr-highlight-authority">{workflow.primaryAuthority}</p>
                  <p>
                    <strong>Applicable Framework:</strong> {workflow.governanceSummary}
                  </p>
                  <p className="pr-muted">
                    <strong>Jurisdiction note:</strong> {workflow.jurisdictionNote}
                  </p>

                  <div className="pr-tier-grid">
                    {workflow.tierBreakdown.map((item) => (
                      <article
                        key={item.tier}
                        className={`pr-mini-card ${item.active ? '' : 'pr-mini-card--dim'}`}
                      >
                        <span className="pr-tier-tag">{GOVERNANCE_TIER_LABELS[item.tier]}</span>
                        <h3>{item.title}</h3>
                        <p>{item.role}</p>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="pr-card" aria-labelledby="pr-route-sources-heading">
                  <h2 id="pr-route-sources-heading" className="pr-card__title">
                    Point-of-Use Official Sources & Freshness
                  </h2>
                  <div className="pr-source-list">
                    {workflow.relevantSources.map((src) => (
                      <SourceMetadataCard key={src.id} source={src} isOnline={isOnline} />
                    ))}
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'stages' && <StagesAndStatusPanel />}

            {activeTab === 'records' && (
              <RecordsAndDraftPanel
                state={state}
                workflow={workflow}
                onToggleDoc={handleToggleDoc}
                onChangeRecordType={(val) => updateField('recordRequestType', val)}
                isOnline={isOnline}
              />
            )}

            {activeTab === 'tracker' && (
              <LocalCaseLogPanel
                state={state}
                onAddEntry={handleAddEntry}
                onDeleteEntry={handleDeleteEntry}
                onLoadSamples={handleLoadSamples}
                onClearEntries={handleClearEntries}
              />
            )}

            {activeTab === 'escalation' && (
              <EscalationLadderPanel workflow={workflow} isOnline={isOnline} />
            )}

            {activeTab === 'sources' && (
              <SourcesDirectoryPanel referenceDate={referenceDate} isOnline={isOnline} />
            )}

            {activeTab === 'correction' && <CorrectionReportPanel state={state} />}

            {activeTab === 'glossary' && <GlossaryPanel />}
          </div>
        </>
      )}
    </main>
  );
}
