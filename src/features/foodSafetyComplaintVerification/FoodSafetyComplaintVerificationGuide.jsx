/**
 * @file FoodSafetyComplaintVerificationGuide.jsx
 * @description Jurisdiction-aware, responsive, accessible civic workflow for
 * Food Safety Complaint Investigation and FSSAI Licence Verification (#6935).
 * Independent informational aid only — never submits complaints or asserts live
 * government verification.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  BUSINESS_SCOPES,
  GUIDE_META,
  ISSUE_CATEGORIES,
  JURISDICTION_LEVELS,
  STATE_PROFILES,
} from './catalog.js';
import { resolveFoodSafetyRoute } from './engine.js';
import {
  CorrectionReportPanel,
  EscalationPanel,
  EvidenceChecklistAndDraftPanel,
  FollowUpLogPanel,
  FssaiVerifierPanel,
  GlossaryPanel,
  InvestigationStagesPanel,
  SourceLinkCard,
  SourcesDirectoryPanel,
} from './GuidePanels.jsx';
import { DEFAULT_REFERENCE_DATE, isValidIsoDate } from './schema.js';
import { clearGuideState, loadGuideState, saveGuideState } from './storage.js';
import { getCopy, SUPPORTED_LANGUAGES } from './translations.js';
import './workspace.css';

const TAB_KEYS = [
  'route',
  'verify',
  'stages',
  'checklist',
  'followup',
  'escalation',
  'sources',
  'correction',
  'glossary',
];

export default function FoodSafetyComplaintVerificationGuide({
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
  const [resetMessage, setResetMessage] = useState('');
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  const [stateId, setStateId] = useState(initialSaved.stateId);
  const [issueCategory, setIssueCategory] = useState(initialSaved.issueCategory);
  const [businessScope, setBusinessScope] = useState(initialSaved.businessScope);
  const [fssaiNumber, setFssaiNumber] = useState(initialSaved.fssaiNumber);
  const [hasAcuteSymptoms, setHasAcuteSymptoms] = useState(initialSaved.hasAcuteSymptoms);
  const [checkedChecklistIds, setCheckedChecklistIds] = useState(initialSaved.checkedChecklistIds);
  const [followUpEntries, setFollowUpEntries] = useState(initialSaved.followUpEntries);

  const tabRefs = useRef([]);
  const copy = getCopy(lang);
  const effectiveRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;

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
      issueCategory,
      businessScope,
      fssaiNumber,
      hasAcuteSymptoms,
      checkedChecklistIds,
      followUpEntries,
    });
  }, [
    stateId,
    issueCategory,
    businessScope,
    fssaiNumber,
    hasAcuteSymptoms,
    checkedChecklistIds,
    followUpEntries,
  ]);

  const route = useMemo(
    () =>
      resolveFoodSafetyRoute({
        stateId,
        issueCategory,
        businessScope,
        fssaiNumber,
        hasAcuteSymptoms,
        referenceDate: effectiveRefDate,
      }),
    [stateId, issueCategory, businessScope, fssaiNumber, hasAcuteSymptoms, effectiveRefDate]
  );

  function handleTabKeyDown(event, index) {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    setActiveTab(TAB_KEYS[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  }

  function handleToggleChecklist(id) {
    setCheckedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleAddFollowUp(entry) {
    setFollowUpEntries((prev) => [entry, ...prev].slice(0, 100));
  }

  function handleUpdateFollowUpStage(id, newStage) {
    setFollowUpEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, stage: newStage, updatedAt: effectiveRefDate } : item))
    );
  }

  function handleDeleteFollowUp(id) {
    setFollowUpEntries((prev) => prev.filter((item) => item.id !== id));
  }

  function handleResetLocalData() {
    const fresh = clearGuideState();
    setStateId(fresh.stateId);
    setIssueCategory(fresh.issueCategory);
    setBusinessScope(fresh.businessScope);
    setFssaiNumber(fresh.fssaiNumber);
    setHasAcuteSymptoms(fresh.hasAcuteSymptoms);
    setCheckedChecklistIds(fresh.checkedChecklistIds);
    setFollowUpEntries(fresh.followUpEntries);
    setResetMessage(copy.resetDone);
  }

  function handleRetry() {
    setRetryCount((count) => count + 1);
    setViewState('ready');
  }

  return (
    <div className="fsc-shell">
      <a href="#fsc-main" className="fsc-skip-link">{copy.skipLink}</a>
      <div className="fsc-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={`Rule v${GUIDE_META.ruleVersion}`}
          badgeType="neutral"
          title={copy.title}
          subtitle={copy.subtitle}
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Food Safety & FSSAI Verification' },
          ]}
        >
          <div className="fsc-header-controls">
            <label className="fsc-control-inline" htmlFor="fsc-lang-select">
              <span>{copy.langLabel}</span>
              <select
                id="fsc-lang-select"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
              >
                {SUPPORTED_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>{item.label}</option>
                ))}
              </select>
            </label>
            <label className="fsc-control-inline" htmlFor="fsc-ref-date">
              <span>{copy.refDateLabel}</span>
              <input
                id="fsc-ref-date"
                type="date"
                value={referenceDate}
                onChange={(e) => setReferenceDate(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="fsc-btn fsc-btn--secondary"
              onClick={handleResetLocalData}
            >
              {copy.resetBtn}
            </button>
          </div>
        </StandardPageHeader>

        <div className="fsc-banner fsc-banner--safeguard" role="note">
          {copy.safeguardBanner}
        </div>

        {isOffline && (
          <div className="fsc-banner fsc-banner--offline" role="status" aria-live="polite">
            {copy.offlineBanner}
          </div>
        )}

        {resetMessage && (
          <div className="fsc-banner fsc-banner--success" role="status" aria-live="polite">
            {resetMessage}
          </div>
        )}

        {route.isEmergency && (
          <div className="fsc-banner fsc-banner--emergency" role="alert" aria-live="assertive">
            <strong>{copy.emergencyTitle}</strong> {copy.emergencyBody}
          </div>
        )}

        {viewState === 'loading' ? (
          <LoadingState
            title="Loading food safety guidance"
            message="Preparing verified statutory references and jurisdiction matrix..."
          />
        ) : viewState === 'error' ? (
          <ErrorState
            title="Unable to initialize guide"
            message="An error interrupted local reference loading. Retry to restore the offline catalog."
            errorCode="FSC_INIT"
            onRetry={handleRetry}
            retryCount={retryCount}
          />
        ) : (
          <main id="fsc-main">
            <div className="fsc-tablist" role="tablist" aria-label="Food safety workflow sections">
              {TAB_KEYS.map((key, index) => (
                <button
                  key={key}
                  ref={(el) => { tabRefs.current[index] = el; }}
                  id={`fsc-tab-${key}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  aria-controls={`fsc-tabpanel-${key}`}
                  tabIndex={activeTab === key ? 0 : -1}
                  className={`fsc-tab${activeTab === key ? ' fsc-tab--active' : ''}`}
                  onClick={() => setActiveTab(key)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  {copy.tabs[key]}
                </button>
              ))}
            </div>

            <div
              id={`fsc-tabpanel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`fsc-tab-${activeTab}`}
            >
              {activeTab === 'route' && (
                <section className="fsc-panel" aria-labelledby="fsc-route-heading">
                  <h2 id="fsc-route-heading">Jurisdiction-Aware Authority Finder</h2>
                  <p className="fsc-lead">
                    Select your State/UT, concern type, and business scope to identify whether Central,
                    State, District, or Local Body desks apply.
                  </p>

                  <div className="fsc-grid-2">
                    <div className="fsc-field">
                      <label htmlFor="fsc-state">State / Union Territory</label>
                      <select id="fsc-state" value={stateId} onChange={(e) => setStateId(e.target.value)}>
                        {STATE_PROFILES.map((st) => (
                          <option key={st.id} value={st.id}>{st.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="fsc-field">
                      <label htmlFor="fsc-issue">Complaint / enquiry category</label>
                      <select id="fsc-issue" value={issueCategory} onChange={(e) => setIssueCategory(e.target.value)}>
                        {ISSUE_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="fsc-field">
                      <label htmlFor="fsc-scope">Business licensing scope (if known)</label>
                      <select id="fsc-scope" value={businessScope} onChange={(e) => setBusinessScope(e.target.value)}>
                        {BUSINESS_SCOPES.map((sc) => (
                          <option key={sc.id} value={sc.id}>{sc.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="fsc-field">
                      <label htmlFor="fsc-route-fssai">Optional 14-digit FSSAI ID (format hint only)</label>
                      <input
                        id="fsc-route-fssai"
                        type="text"
                        inputMode="numeric"
                        value={fssaiNumber}
                        onChange={(e) => setFssaiNumber(e.target.value)}
                        placeholder="Optional public business number"
                      />
                    </div>
                  </div>

                  <div className="fsc-field fsc-checkbox-field">
                    <label>
                      <input
                        type="checkbox"
                        checked={hasAcuteSymptoms}
                        onChange={(e) => setHasAcuteSymptoms(e.target.checked)}
                      />
                      <span>Someone currently has acute illness, vomiting, breathing trouble, or suspected poisoning</span>
                    </label>
                  </div>

                  <article className="fsc-route-summary">
                    <div className="fsc-source-card__top">
                      <h3>Recommended starting desk: {route.primaryAuthority}</h3>
                      <span className="fsc-badge fsc-badge--accent">
                        Level: {route.primaryLevel.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    <p><strong>Statutory context:</strong> {route.issue.statutoryHint}</p>
                    <p><strong>District role:</strong> {route.districtRole}</p>
                    <p><strong>Local body (ULB / Panchayat) boundary:</strong> {route.localBodyRole}</p>
                    {route.fssaiCheck && (
                      <p className="fsc-note-small">
                        <strong>FSSAI format hint (unverified):</strong> {route.fssaiCheck.categoryLabel}
                      </p>
                    )}
                  </article>

                  {route.uncertaintyWarnings.length > 0 && (
                    <div className="fsc-banner fsc-banner--offline" role="status">
                      <strong>Data gaps, conflicts, and caveats:</strong>
                      <ul className="fsc-warning-list">
                        {route.uncertaintyWarnings.map((warning) => (
                          <li key={warning}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="fsc-source-grid">
                    <SourceLinkCard source={route.primarySource} referenceDate={effectiveRefDate} />
                    {route.secondarySource?.id !== route.primarySource?.id && (
                      <SourceLinkCard source={route.secondarySource} referenceDate={effectiveRefDate} />
                    )}
                    {route.grievanceSource?.id !== route.primarySource?.id &&
                      route.grievanceSource?.id !== route.secondarySource?.id && (
                        <SourceLinkCard source={route.grievanceSource} referenceDate={effectiveRefDate} />
                      )}
                  </div>

                  <div className="fsc-table-wrap">
                    <table className="fsc-table">
                      <caption>Central vs State vs District vs Local Body Differences</caption>
                      <thead>
                        <tr>
                          <th scope="col">Tier</th>
                          <th scope="col">Authority</th>
                          <th scope="col">Typical scope</th>
                          <th scope="col">Licence / boundary hint</th>
                        </tr>
                      </thead>
                      <tbody>
                        {JURISDICTION_LEVELS.map((lvl) => (
                          <tr key={lvl.id}>
                            <th scope="row">{lvl.tier}</th>
                            <td>{lvl.authority}</td>
                            <td>{lvl.covers}</td>
                            <td>{lvl.licenceHint}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {activeTab === 'verify' && (
                <FssaiVerifierPanel
                  fssaiNumber={fssaiNumber}
                  onChangeFssaiNumber={setFssaiNumber}
                  referenceDate={effectiveRefDate}
                />
              )}

              {activeTab === 'stages' && (
                <InvestigationStagesPanel referenceDate={effectiveRefDate} />
              )}

              {activeTab === 'checklist' && (
                <EvidenceChecklistAndDraftPanel
                  stateId={stateId}
                  issueCategory={issueCategory}
                  businessScope={businessScope}
                  fssaiNumber={fssaiNumber}
                  checkedChecklistIds={checkedChecklistIds}
                  onToggleChecklist={handleToggleChecklist}
                  referenceDate={effectiveRefDate}
                />
              )}

              {activeTab === 'followup' && (
                <FollowUpLogPanel
                  entries={followUpEntries}
                  onAddEntry={handleAddFollowUp}
                  onUpdateStage={handleUpdateFollowUpStage}
                  onDeleteEntry={handleDeleteFollowUp}
                  stateId={stateId}
                  issueCategory={issueCategory}
                  businessScope={businessScope}
                  fssaiNumber={fssaiNumber}
                  referenceDate={effectiveRefDate}
                />
              )}

              {activeTab === 'escalation' && (
                <EscalationPanel referenceDate={effectiveRefDate} />
              )}

              {activeTab === 'sources' && (
                <SourcesDirectoryPanel referenceDate={effectiveRefDate} />
              )}

              {activeTab === 'correction' && <CorrectionReportPanel />}

              {activeTab === 'glossary' && <GlossaryPanel copy={copy} />}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
