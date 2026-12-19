import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  ExternalLink,
  Gauge,
  Globe,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { AsyncStateContainer, EmptyState } from '../components/common/AsyncStatePanel';
import { useLanguage } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import {
  INITIAL_HUMAN_REVIEW_QUEUE,
  MONITOR_NOTICES_FIXTURES,
} from '../data/procurementMonitorFixtures.js';
import { PROCUREMENT_CATEGORIES, TENDER_STATUSES } from '../data/procurementMonitorModels.js';
import {
  createHumanReviewFlag,
  findContextualGlossaryTerms,
  getMonitorUiStrings,
  listProcurementNotices,
  lookupProcurementNotice,
  resolveHumanReviewItem,
  submitUserObservation,
} from '../services/procurementMonitorService.js';
import {
  grantMonitorStorageConsent,
  loadMonitorStorageState,
  resetNoticeLocalNotes,
  revokeMonitorStorageConsentAndPurge,
  saveMonitorStorageState,
} from '../services/procurementMonitorStorage.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import GlossaryPanel from '../components/procurementMonitor/GlossaryPanel.jsx';
import ClauseExtractionView from '../components/procurementMonitor/ClauseExtractionView.jsx';
import AmendmentDiffView from '../components/procurementMonitor/AmendmentDiffView.jsx';
import ChecklistAndSummaryPanel from '../components/procurementMonitor/ChecklistAndSummaryPanel.jsx';
import HumanReviewAndObservationsPanel from '../components/procurementMonitor/HumanReviewAndObservationsPanel.jsx';
import './ProcurementAccessibilityMonitorPage.css';

export default function ProcurementAccessibilityMonitorPage({
  initialNotices = MONITOR_NOTICES_FIXTURES,
  initialReviewQueue = INITIAL_HUMAN_REVIEW_QUEUE,
  referenceDate = '2026-12-19',
  statusOverride = null,
  storage,
  onPrintSummary,
} = {}) {
  const { language, setLanguage, isPlainLanguage, togglePlainLanguage, supportedLanguages } = useLanguage();
  const { isOnline } = useNetwork();
  const ui = getMonitorUiStrings(language);

  const stageHeadingRef = useRef(null);

  const [storageState, setStorageState] = useState(() => loadMonitorStorageState(storage).state);
  const [lowBandwidthMode, setLowBandwidthMode] = useState(() => {
    const saved = loadMonitorStorageState(storage).state.lowBandwidthMode;
    if (saved) return true;
    try {
      return Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData);
    } catch {
      return false;
    }
  });

  const [activeStep, setActiveStep] = useState(1);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  // Filters & lookup
  const [jurisdictionLevel, setJurisdictionLevel] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState(null);
  const [selectedNoticeId, setSelectedNoticeId] = useState(() => initialNotices[0]?.id || '');

  // Observations, Review Queue & Audit History
  const [observations, setObservations] = useState([]);
  const [reviewQueue, setReviewQueue] = useState(() => [...initialReviewQueue]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [announcement, setAnnouncement] = useState('');

  const enrichedNotices = useMemo(() => {
    try {
      return listProcurementNotices({
        notices: initialNotices,
        jurisdictionLevel,
        category: categoryFilter,
        status: statusFilter,
        searchQuery,
        referenceDate,
      });
    } catch {
      return [];
    }
  }, [initialNotices, jurisdictionLevel, categoryFilter, statusFilter, searchQuery, referenceDate]);

  const activeNotice = useMemo(() => {
    if (enrichedNotices.length === 0) return null;
    return enrichedNotices.find((n) => n.id === selectedNoticeId) || enrichedNotices[0];
  }, [enrichedNotices, selectedNoticeId]);

  const contextualGlossary = useMemo(
    () => findContextualGlossaryTerms(activeNotice),
    [activeNotice]
  );

  const steps = [
    { id: 1, title: ui.step1Title },
    { id: 2, title: ui.step2Title },
    { id: 3, title: ui.step3Title },
    { id: 4, title: ui.step4Title },
    { id: 5, title: ui.step5Title },
  ];

  const moveToStep = (stepNumber) => {
    setActiveStep(stepNumber);
    const label = steps.find((s) => s.id === stepNumber)?.title || `Step ${stepNumber}`;
    setAnnouncement(`Moved to ${label}`);
    setTimeout(() => {
      stageHeadingRef.current?.focus();
    }, 0);
  };

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    const res = lookupProcurementNotice({
      tenderRefNumber: lookupInput,
      id: lookupInput,
      notices: initialNotices,
      referenceDate,
    });
    if (res.ok && res.notice) {
      setLookupError(null);
      setSelectedNoticeId(res.notice.id);
      setJurisdictionLevel('all');
      setCategoryFilter('all');
      setStatusFilter('all');
      setSearchQuery('');
      setAnnouncement(`Loaded official notice ${res.notice.tenderRefNumber}`);
    } else {
      setLookupError(res);
      setAnnouncement(res.message);
    }
  };

  const handleToggleLowBandwidth = () => {
    setLowBandwidthMode((prev) => {
      const next = !prev;
      if (storageState.consent) {
        const saved = saveMonitorStorageState({ ...storageState, lowBandwidthMode: next }, storage);
        if (saved.ok) setStorageState(saved.state);
      }
      setAnnouncement(next ? 'Low-bandwidth lite mode enabled.' : 'Low-bandwidth lite mode disabled.');
      return next;
    });
  };

  const handleGrantConsent = () => {
    const res = grantMonitorStorageConsent({ ...storageState, lowBandwidthMode }, storage);
    if (res.ok) {
      setStorageState(res.state);
      setAnnouncement('Local browser saving consent granted.');
    }
  };

  const handleRevokeConsent = () => {
    const reset = revokeMonitorStorageConsentAndPurge(storage);
    setStorageState(reset);
    setAnnouncement('Local saving consent revoked and saved data purged.');
  };

  const handleSaveNoticeDraft = (noticeId, draft) => {
    const nextState = {
      ...storageState,
      lowBandwidthMode,
      byNotice: {
        ...(storageState.byNotice || {}),
        [noticeId]: draft,
      },
    };
    const res = saveMonitorStorageState(nextState, storage);
    if (res.ok) {
      setStorageState(res.state);
    }
    return res;
  };

  const handleResetNoticeDraft = (noticeId) => {
    const res = resetNoticeLocalNotes(storageState, noticeId, storage);
    if (res.ok) {
      setStorageState(res.state);
    }
  };

  const handleSubmitObservation = (payload) => {
    const res = submitUserObservation(payload, {
      observations,
      reviewQueue,
      auditHistory,
    });
    setObservations(res.observations);
    setReviewQueue(res.reviewQueue);
    setAuditHistory(res.auditHistory);
    if (res.quarantined) {
      setAnnouncement('Sensitive input blocked from public view and quarantined for safety review.');
    } else if (res.ok) {
      setAnnouncement('Unverified user observation recorded.');
    }
    return res;
  };

  const handleFlagClause = (payload) => {
    const res = createHumanReviewFlag(payload, reviewQueue, auditHistory);
    if (res.ok) {
      setReviewQueue(res.reviewQueue);
      setAuditHistory(res.auditHistory);
      setAnnouncement('Clause flagged for human review.');
      moveToStep(5);
    }
    return res;
  };

  const handleResolveReview = (payload) => {
    const res = resolveHumanReviewItem(payload, reviewQueue, auditHistory);
    if (res.ok) {
      setReviewQueue(res.reviewQueue);
      setAuditHistory(res.auditHistory);
      setAnnouncement(`Human review item ${payload.itemId} updated.`);
    }
    return res;
  };

  const resolvedAsyncStatus = useMemo(() => {
    if (statusOverride) return statusOverride;
    if (!isOnline && initialNotices.length === 0) return 'offline';
    if (!Array.isArray(initialNotices) || initialNotices.length === 0) return 'empty';
    return 'ready';
  }, [statusOverride, isOnline, initialNotices]);

  return (
    <main className={`pm-page ${lowBandwidthMode ? 'pm-page--lite' : ''}`}>
      <div className="pm-container">
        <StandardPageHeader
          eyebrow={ui.eyebrow}
          eyebrowIcon={<Building2 size={15} />}
          title={ui.title}
          subtitle={ui.subtitle}
          badgeText="Jurisdiction-Aware & Non-Advisory"
          badgeType="accent"
        />

        {/* Guardrail & Uncertainty Notice */}
        <div className="pm-guardrail" role="note" aria-label="Non-advisory procurement monitor notice">
          <ShieldCheck size={20} aria-hidden="true" />
          <div>
            <strong>{ui.guardrailBanner}</strong>
            {!isOnline && (
              <p className="pm-muted">
                Offline notice: displaying bundled dated fixtures. Live portal checks require network access.
              </p>
            )}
          </div>
        </div>

        {/* Accessibility, Multilingual, Plain-Language & Low-Bandwidth Toolbar */}
        <div className="pm-toolbar" role="region" aria-label="Reading, language, and bandwidth preferences">
          <div className="pm-toolbar__group">
            <label htmlFor="pm-lang-select" className="pm-label-inline">
              <Globe size={15} aria-hidden="true" /> Language
            </label>
            <select
              id="pm-lang-select"
              className="pm-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {(supportedLanguages || []).map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`pm-btn ${isPlainLanguage ? 'pm-btn--primary' : 'pm-btn--secondary'}`}
              aria-pressed={isPlainLanguage}
              onClick={togglePlainLanguage}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{ui.plainLanguageLabel}: {isPlainLanguage ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              className={`pm-btn ${lowBandwidthMode ? 'pm-btn--primary' : 'pm-btn--secondary'}`}
              aria-pressed={lowBandwidthMode}
              onClick={handleToggleLowBandwidth}
            >
              <Gauge size={15} aria-hidden="true" />
              <span>{ui.lowBandwidthLabel}: {lowBandwidthMode ? 'On' : 'Off'}</span>
            </button>
          </div>

          <GlossaryPanel
            contextualTerms={contextualGlossary}
            isPlainLanguage={isPlainLanguage}
            isOpen={glossaryOpen}
            onToggle={() => setGlossaryOpen((o) => !o)}
          />
        </div>

        <div className="pm-sr-only" aria-live="polite">
          {announcement}
        </div>

        <AsyncStateContainer
          status={resolvedAsyncStatus === 'offline' ? 'ready' : resolvedAsyncStatus}
          loadingProps={{
            title: 'Loading procurement notices',
            message: 'Checking dated official records and verification metadata...',
          }}
          emptyProps={{
            title: 'No official tender notices loaded',
            message: 'No procurement records are currently available in this dataset.',
          }}
          errorProps={{
            title: 'Unable to load procurement monitor',
            message: 'Official notice retrieval failed. No fees, deadlines, or legal terms were inferred.',
            errorCode: 'PROCUREMENT_LOAD_ERROR',
          }}
        >
          {resolvedAsyncStatus === 'offline' ? (
            <EmptyState
              title="Offline — official portal unreachable"
              message="Connect to the internet or use previously cached dated notices."
            />
          ) : (
            <>
          {/* Step-by-step navigation */}
          <nav className="pm-stepper" aria-label="Small-supplier tender monitor steps">
            <ol className="pm-stepper__list">
              {steps.map((step) => {
                const isCurrent = activeStep === step.id;
                return (
                  <li key={step.id} className="pm-stepper__item">
                    <button
                      type="button"
                      className={`pm-stepper__btn ${isCurrent ? 'pm-stepper__btn--active' : ''}`}
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => moveToStep(step.id)}
                    >
                      {step.title}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Active Step Header */}
          <div className="pm-stage-anchor" ref={stageHeadingRef} tabIndex={-1}>
            {activeStep === 1 && (
              <section aria-labelledby="pm-step1-heading" className="pm-section">
                <h2 id="pm-step1-heading" className="pm-h2">
                  {ui.step1Title}
                </h2>

                {/* Official Ref Lookup */}
                <form onSubmit={handleLookupSubmit} className="pm-lookup-bar" aria-label="Look up official tender reference">
                  <label htmlFor="pm-lookup-input" className="pm-label">
                    Direct Tender Reference Lookup
                  </label>
                  <div className="pm-lookup-bar__row">
                    <input
                      id="pm-lookup-input"
                      type="text"
                      className="pm-input"
                      value={lookupInput}
                      onChange={(e) => setLookupInput(e.target.value)}
                      placeholder="e.g. GEM/2026/B/910412 or KPPP/PWD/2026/310"
                    />
                    <button type="submit" className="pm-btn pm-btn--primary">
                      <Search size={15} aria-hidden="true" />
                      <span>Lookup Record</span>
                    </button>
                  </div>
                </form>

                {lookupError && (
                  <div className="pm-alert pm-alert--error" role="alert">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <span>
                      <strong>{lookupError.errorCode}:</strong> {lookupError.message}
                    </span>
                  </div>
                )}

                {/* Jurisdiction & Category Filters */}
                <div className="pm-filters" role="region" aria-label="Filter official tender notices">
                  <div>
                    <label htmlFor="pm-filter-jur" className="pm-label">Jurisdiction Level</label>
                    <select
                      id="pm-filter-jur"
                      className="pm-select"
                      value={jurisdictionLevel}
                      onChange={(e) => setJurisdictionLevel(e.target.value)}
                    >
                      <option value="all">All Jurisdictions</option>
                      <option value="national">National (GeM / Central)</option>
                      <option value="state">State Government</option>
                      <option value="district">District</option>
                      <option value="local">Local / Municipal</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pm-filter-cat" className="pm-label">Category</label>
                    <select
                      id="pm-filter-cat"
                      className="pm-select"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      <option value="all">All Categories</option>
                      {Object.values(PROCUREMENT_CATEGORIES).map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pm-filter-status" className="pm-label">Notice Status</label>
                    <select
                      id="pm-filter-status"
                      className="pm-select"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="all">All Statuses</option>
                      {Object.values(TENDER_STATUSES).map((st) => (
                        <option key={st.id} value={st.id}>{st.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pm-filter-q" className="pm-label">Search Title / Authority</label>
                    <input
                      id="pm-filter-q"
                      type="search"
                      className="pm-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter notices..."
                    />
                  </div>
                </div>

                {enrichedNotices.length === 0 ? (
                  <div className="pm-card" role="status">
                    <p>No notices match your current jurisdiction or status filters. Clear filters to view all official notices.</p>
                    <button
                      type="button"
                      className="pm-btn pm-btn--secondary"
                      onClick={() => {
                        setJurisdictionLevel('all');
                        setCategoryFilter('all');
                        setStatusFilter('all');
                        setSearchQuery('');
                      }}
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="pm-notice-list">
                    {enrichedNotices.map((notice) => {
                      const isSelected = activeNotice?.id === notice.id;
                      const url = safeHttpUrl(notice.source?.sourceUrl);
                      return (
                        <article
                          key={notice.id}
                          className={`pm-card pm-notice-card ${isSelected ? 'pm-notice-card--selected' : ''}`}
                        >
                          <div className="pm-notice-card__header">
                            <div>
                              <div className="pm-badge-row">
                                <span className="pm-pill">{notice.tenderRefNumber}</span>
                                <span className="pm-pill">{notice.geography?.level?.toUpperCase()}</span>
                                <span className="pm-pill">{notice.status}</span>
                                {notice.freshness?.isStale && (
                                  <span className="pm-status-badge pm-status-badge--missing">
                                    Stale Verification ({notice.freshness.daysSinceVerification ?? '?'}d)
                                  </span>
                                )}
                                {notice.isDuplicate && (
                                  <span className="pm-status-badge pm-status-badge--conflict">
                                    Duplicate Record Detected
                                  </span>
                                )}
                                {notice.conflicts?.length > 0 && (
                                  <span className="pm-status-badge pm-status-badge--conflict">
                                    {notice.conflicts.length} Conflict/Missing Flag(s)
                                  </span>
                                )}
                              </div>
                              <h3 className="pm-h3">
                                {isPlainLanguage ? notice.plainTitle || notice.title : notice.title}
                              </h3>
                              <p className="pm-muted">
                                <strong>Authority:</strong> {notice.authority?.name} ({notice.authority?.portalName})
                              </p>
                              <p className="pm-muted">
                                <strong>Jurisdiction rule:</strong> {notice.jurisdictionRulesSummary}
                              </p>
                            </div>
                          </div>

                          <div className="pm-provenance-meta">
                            <span>Published: {notice.effectiveDates?.publicationDate}</span>
                            <span>Closing: {notice.effectiveDates?.closingDate || 'Missing — check portal'}</span>
                            <span>Verified: {notice.effectiveDates?.verificationDate}</span>
                            {url && (
                              <a href={url} target="_blank" rel="noopener noreferrer" className="pm-link">
                                Official Portal <ExternalLink size={13} aria-hidden="true" />
                              </a>
                            )}
                          </div>

                          <div className="pm-btn-row">
                            <button
                              type="button"
                              className={`pm-btn ${isSelected ? 'pm-btn--primary' : 'pm-btn--secondary'}`}
                              aria-pressed={isSelected}
                              onClick={() => {
                                setSelectedNoticeId(notice.id);
                                setAnnouncement(`Selected notice ${notice.tenderRefNumber}`);
                              }}
                            >
                              {isSelected ? 'Selected Notice' : 'Select Notice'}
                            </button>
                            <button
                              type="button"
                              className="pm-btn pm-btn--secondary"
                              onClick={() => {
                                setSelectedNoticeId(notice.id);
                                moveToStep(2);
                              }}
                            >
                              Inspect Extracted Clauses <ArrowRight size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {activeStep === 2 && (
              <ClauseExtractionView
                notice={activeNotice}
                isPlainLanguage={isPlainLanguage}
                onFlagClauseForReview={handleFlagClause}
              />
            )}

            {activeStep === 3 && <AmendmentDiffView notice={activeNotice} />}

            {activeStep === 4 && (
              <ChecklistAndSummaryPanel
                key={activeNotice?.id || 'none'}
                notice={activeNotice}
                storageState={storageState}
                observations={observations}
                referenceDate={referenceDate}
                onGrantConsent={handleGrantConsent}
                onRevokeConsent={handleRevokeConsent}
                onSaveNoticeDraft={handleSaveNoticeDraft}
                onResetNoticeDraft={handleResetNoticeDraft}
                onPrintSummary={onPrintSummary}
              />
            )}

            {activeStep === 5 && (
              <HumanReviewAndObservationsPanel
                notice={activeNotice}
                observations={observations}
                reviewQueue={reviewQueue}
                auditHistory={auditHistory}
                officialBadge={ui.officialBadge}
                observationBadge={ui.observationBadge}
                onSubmitObservation={handleSubmitObservation}
                onResolveReviewItem={handleResolveReview}
              />
            )}
          </div>

          {/* Step Footer Navigation */}
          <div className="pm-step-footer no-print">
            <button
              type="button"
              className="pm-btn pm-btn--secondary"
              disabled={activeStep <= 1}
              onClick={() => moveToStep(Math.max(1, activeStep - 1))}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Previous Step</span>
            </button>
            <span className="pm-muted">
              Step {activeStep} of {steps.length} — Active Notice: {activeNotice?.tenderRefNumber || 'None'}
            </span>
            <button
              type="button"
              className="pm-btn pm-btn--primary"
              disabled={activeStep >= steps.length}
              onClick={() => moveToStep(Math.min(steps.length, activeStep + 1))}
            >
              <span>Next Step</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
            </>
          )}
        </AsyncStateContainer>
      </div>
    </main>
  );
}
