import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Landmark,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  APPEAL_TARGETS,
  APPEAL_TARGET_LABELS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_REASONS,
  CORRECTION_REASON_LABELS,
  DEFAULT_CHECKLIST_TEMPLATE,
  DEFAULT_REFERENCE_DATE,
  FRESHNESS_TIERS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  RECORD_CATEGORY_LABELS,
  SITE_OWNERSHIP_LABELS,
  SITE_OWNERSHIP_OPTIONS,
  SORT_OPTIONS,
  SORT_OPTION_LABELS,
  STREETLIGHT_ISSUE_LABELS,
  STREETLIGHT_ISSUE_TYPES,
  USER_JOURNEY_STEPS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
} from '../../constants/streetlightMonitor';
import {
  STREETLIGHT_SOURCE_CATALOG,
  STREETLIGHT_SUPPORTED_STATES,
} from '../../data/streetlightMonitorCatalog';
import {
  createEmptyDraft,
  evaluateWardSiteTimeline,
  formatSourceCitation,
  generateStructuredSummary,
  getStreetlightCatalog,
  mapIssueToAuthorities,
  scanSensitiveInput,
  searchStreetlightCatalog,
} from '../../services/streetlightMonitorEngine';
import {
  buildJsonChecklistExport,
  clearPrivateDraft,
  loadPrivateDraft,
  savePrivateDraft,
  triggerSafeDownload,
} from '../../services/streetlightMonitorEvidenceService';
import {
  fetchStreetlightCatalog,
  submitStreetlightCorrection,
} from '../../services/streetlightMonitorClient';
import { safeHttpUrl } from '../../utils/safeContent';
import Timeline from './Timeline';
import StreetlightSourceReviewQueue from './StreetlightSourceReviewQueue';
import './navigator.css';

const TABS = [
  { id: 'discover', labelKey: 'streetlightMonitor.tabs.discover', fallback: '1. Ward Map & Authorities' },
  { id: 'evidence', labelKey: 'streetlightMonitor.tabs.evidence', fallback: '2. Ward Cells & Evidence' },
  { id: 'summary', labelKey: 'streetlightMonitor.tabs.summary', fallback: '3. Editable Summary & Export' },
  { id: 'review', labelKey: 'streetlightMonitor.tabs.review', fallback: '4. Governance & Maintainer Review' },
];

const INITIAL_FILTERS = {
  query: '',
  state: 'all',
  authorityLevel: 'all',
  category: 'all',
  issueType: 'all',
  verificationStatus: 'all',
  reviewQueueOnly: false,
  sortBy: 'relevance',
};

function SourceCorrectionForm({ record, defaultTarget = 'source_record', onSubmitted }) {
  const [reason, setReason] = useState(CORRECTION_REASONS[0]);
  const [target, setTarget] = useState(defaultTarget);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    const scan = scanSensitiveInput(details);
    if (!scan.clean) {
      setError('Remove personal identifiers, emails, phone numbers, Aadhaar, or credentials.');
      return;
    }
    setBusy(true);
    try {
      const res = await submitStreetlightCorrection({
        recordId: record.id,
        reason,
        target,
        details,
        expectedRevision: record.reviewMeta?.revision ?? 0,
      });
      setDetails('');
      setFeedback(
        `Logged for maintainer review (Receipt ${res?.receiptCode || 'recorded'}). No municipal complaint was filed.`,
      );
      if (onSubmitted) onSubmitted();
    } catch (err) {
      setError(err?.message || 'Unable to submit correction request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="slm-correction-details">
      <summary>Report a source issue or appeal classification</summary>
      <p className="slm-muted">
        Only the source ID, issue type, revision, and non-personal note go to maintainers. Never include
        names, phone numbers, addresses, or Aadhaar.
      </p>
      <form onSubmit={handleSubmit} className="slm-correction-form">
        <div className="slm-grid-two">
          <label className="slm-field">
            <span>What are you challenging?</span>
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              {APPEAL_TARGETS.map((tOpt) => (
                <option key={tOpt} value={tOpt}>
                  {APPEAL_TARGET_LABELS[tOpt]}
                </option>
              ))}
            </select>
          </label>
          <label className="slm-field">
            <span>Reason category</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {CORRECTION_REASONS.map((r) => (
                <option key={r} value={r}>
                  {CORRECTION_REASON_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="slm-field">
          <span>Non-personal explanation (optional for link flags, min 12 chars for appeals)</span>
          <textarea
            rows={2}
            maxLength={500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe why the URL, SLA target, jurisdiction, or automated classification needs review…"
          />
        </label>
        {error && (
          <p role="alert" className="slm-alert slm-alert-error">
            {error}
          </p>
        )}
        {feedback && (
          <p role="status" aria-live="polite" className="slm-alert slm-alert-info">
            {feedback}
          </p>
        )}
        <button type="submit" className="slm-btn slm-btn-secondary" disabled={busy}>
          <Flag size={14} aria-hidden="true" />
          {busy ? 'Sending…' : 'Submit correction / appeal'}
        </button>
      </form>
    </details>
  );
}

export default function Navigator({ embeddedInPage = false, referenceDate = DEFAULT_REFERENCE_DATE } = {}) {
  const auth = useOptionalAuth();
  const userId = auth?.user?.id || 'guest';
  return (
    <MonitorWorkspace
      key={userId}
      auth={auth}
      userId={userId}
      embeddedInPage={embeddedInPage}
      referenceDate={referenceDate}
    />
  );
}

function MonitorWorkspace({ auth, userId, embeddedInPage, referenceDate }) {
  const language = useContext(LanguageContext);
  const t = language?.t || ((_, fallback) => fallback);
  const isUiAdmin = auth?.user?.role === 'admin';
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );

  const [activeTab, setActiveTab] = useState('discover');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedOwnership, setSelectedOwnership] = useState('municipal_street');
  const [intervalOverrides, setIntervalOverrides] = useState({});

  const [loadState, setLoadState] = useState({
    settledTick: -1,
    status: 'ready',
    error: '',
  });
  const [catalogRecords, setCatalogRecords] = useState(() =>
    getStreetlightCatalog({
      records: STREETLIGHT_SOURCE_CATALOG,
      reviewMap: {},
      referenceDate,
      reviewServiceAvailable: false,
    }),
  );
  const [refreshTick, setRefreshTick] = useState(0);

  const [persistenceEnabled, setPersistenceEnabled] = useState(true);
  const [draft, setDraft] = useState(() => loadPrivateDraft(userId));
  const [storageStatus, setStorageStatus] = useState('');
  const [appealNotice, setAppealNotice] = useState('');
  const [exportStatus, setExportStatus] = useState('');

  const tabRefs = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const reloadCatalog = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    (async () => {
      try {
        const data = await fetchStreetlightCatalog(controller.signal);
        if (!active) return;
        if (Array.isArray(data?.records) && data.records.length > 0) {
          const reviewMap = Object.fromEntries(
            data.records.map((r) => [r.id, r.reviewMeta || { state: 'approved', revision: 0 }]),
          );
          setCatalogRecords(
            getStreetlightCatalog({
              records: STREETLIGHT_SOURCE_CATALOG,
              reviewMap,
              referenceDate,
              intervalOverrides,
              reviewServiceAvailable: data.reviewServiceAvailable !== false,
            }),
          );
          setLoadState({
            settledTick: refreshTick,
            status: data.reviewServiceAvailable === false ? 'partial' : 'ready',
            error: '',
          });
        } else {
          // Handle legacy / minimal review payload gracefully as partial review coverage
          const fallbackOverlay =
            data && typeof data === 'object' && !Array.isArray(data) ? data : {};
          const keys = Object.keys(fallbackOverlay);
          setCatalogRecords(
            getStreetlightCatalog({
              records: STREETLIGHT_SOURCE_CATALOG,
              reviewMap: fallbackOverlay,
              referenceDate,
              intervalOverrides,
              reviewServiceAvailable: keys.length > 0,
            }),
          );
          setLoadState({
            settledTick: refreshTick,
            status: 'partial',
            error: '',
          });
        }
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        setCatalogRecords(
          getStreetlightCatalog({
            records: STREETLIGHT_SOURCE_CATALOG,
            reviewMap: {},
            referenceDate,
            intervalOverrides,
            reviewServiceAvailable: false,
          }),
        );
        const isServerErr = Number(err?.status) >= 500;
        const offline = !isOnline || (typeof navigator !== 'undefined' && navigator.onLine === false);
        setLoadState({
          settledTick: refreshTick,
          status: offline ? 'network-error' : isServerErr ? 'server-error' : 'network-error',
          error: offline
            ? 'Network unavailable. Showing local read-only baseline references; live review status could not be checked.'
            : err?.message || 'Unable to verify live source review status. Local references only.',
        });
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshTick, referenceDate, intervalOverrides, isOnline]);

  const loadStatus = loadState.settledTick === refreshTick ? loadState.status : 'loading';
  const loadError = loadState.error;

  useEffect(() => {
    if (!persistenceEnabled) return;
    const res = savePrivateDraft(draft, userId);
    if (!res.saved && res.reason) {
      queueMicrotask(() => setStorageStatus(res.reason));
    }
  }, [draft, userId, persistenceEnabled]);

  const effectiveState = filters.state === 'unavailable' ? 'Other / Unlisted State' : filters.state;
  const searchResult = useMemo(
    () =>
      searchStreetlightCatalog(catalogRecords, {
        ...filters,
        reviewQueueOnly: isUiAdmin && filters.reviewQueueOnly,
      }),
    [catalogRecords, filters, isUiAdmin],
  );

  const authorityMap = useMemo(
    () =>
      mapIssueToAuthorities({
        state: filters.state === 'all' ? 'All-India / Central' : effectiveState,
        issueType: filters.issueType === 'all' ? draft.issueType : filters.issueType,
        ownership: selectedOwnership,
        catalog: catalogRecords,
      }),
    [filters.state, filters.issueType, effectiveState, draft.issueType, selectedOwnership, catalogRecords],
  );

  const mhSource = catalogRecords.find((r) => r.id === 'mh-source');
  const bmcPoleTargetVerified = Boolean(
    draft.state === 'Maharashtra' && mhSource?.freshness?.canPresentAsVerifiedFact,
  );

  const timelineEvaluation = useMemo(
    () =>
      evaluateWardSiteTimeline(draft.entries || [], {
        bmcPoleTargetVerified,
      }),
    [draft.entries, bmcPoleTargetVerified],
  );

  const generatedSummaryDefault = useMemo(
    () =>
      generateStructuredSummary({
        draft,
        timelineEvaluation,
        officialRecords: searchResult.items.slice(0, 6),
      }),
    [draft, timelineEvaluation, searchResult.items],
  );

  const activeSummaryText = draft.editedSummaryText || generatedSummaryDefault;
  const summaryScan = scanSensitiveInput(activeSummaryText);
  const canShareOrDownload = Boolean(draft.reviewedConfirmed && summaryScan.clean && activeSummaryText.trim());

  function handleTabKeyDown(e, idx) {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  function resetFiltersPreserveContext() {
    setFilters(INITIAL_FILTERS);
  }

  function handleSaveLocal() {
    const res = savePrivateDraft(draft, userId);
    setStorageStatus(
      res.saved
        ? 'Sanitized draft saved privately in this browser (isolated per user).'
        : res.reason || 'Unable to save draft.',
    );
  }

  function handleClearLocal() {
    clearPrivateDraft(userId);
    setDraft(createEmptyDraft({ state: draft.state }));
    setStorageStatus('Local draft cleared for this account/guest session.');
  }

  function handleToggleChecklist(id) {
    const current = draft.checkedIds || [];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    setDraft((prev) => ({ ...prev, checkedIds: next, reviewedConfirmed: false }));
  }

  async function handleCopySummary() {
    if (!canShareOrDownload) return;
    try {
      await navigator.clipboard.writeText(activeSummaryText);
      setExportStatus('Reviewed summary copied to clipboard. Nothing was submitted to a government portal.');
    } catch {
      setExportStatus('Clipboard unavailable. Use Download summary (.txt) instead.');
    }
  }

  return (
    <div className="slm-root">
      {!embeddedInPage && (
        <header className="slm-standalone-header">
          <Link to="/learn" className="slm-back-link">
            {t('streetlightMonitor.back', 'All learning tools')}
          </Link>
          <h1>
            {t('streetlightMonitor.title', 'Streetlight Failure Mapping & Repair Service-Level Monitor')}
          </h1>
          <p className="slm-muted">
            {t(
              'streetlightMonitor.subtitle',
              'Map broken streetlights, dark stretches, repeat outages, and accessibility impacts by ward; verify authoritative sources; and prepare editable follow-up summaries privately.',
            )}
          </p>
        </header>
      )}

      <aside className="slm-boundary-banner" role="note" aria-label="Scope and non-submission notice">
        <ShieldAlert size={18} aria-hidden="true" />
        <div>
          <strong>Independent Preparation Tool:</strong> {PRIVACY_AND_BOUNDARY_NOTICES.noSubmissionClaim}{' '}
          <Link to="/streetlight-outage-reports">Open separate demo reporting queue</Link>.
        </div>
      </aside>

      <section className="slm-journey" aria-label="Four-step workflow overview">
        <ol className="slm-journey-grid">
          {USER_JOURNEY_STEPS.map((step) => (
            <li key={step.id} className="slm-journey-card">
              <span className="slm-step-num">Step {step.step}</span>
              <strong>{step.title}</strong>
              <p>{step.summary}</p>
            </li>
          ))}
        </ol>
      </section>

      <div role="tablist" aria-label="Streetlight monitor sections" className="slm-tablist">
        {TABS.map((tab, idx) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`slm-tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            aria-controls={`slm-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            className={`slm-tab ${activeTab === tab.id ? 'is-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {t(tab.labelKey, tab.fallback)}
          </button>
        ))}
      </div>

      {/* Live status & recovery bar */}
      <div className="slm-status-bar" role="status" aria-live="polite">
        <div>
          <strong>{searchResult.total}</strong> {searchResult.total === 1 ? 'source' : 'sources'} matched ·{' '}
          {loadStatus === 'loading' && 'Checking live review status…'}
          {loadStatus === 'ready' && 'Live source review status verified.'}
          {loadStatus === 'partial' && 'Partial review coverage — verify unconfirmed rules directly with the authority.'}
          {loadStatus === 'network-error' && loadError}
          {loadStatus === 'server-error' && loadError}
        </div>
        <button type="button" className="slm-btn slm-btn-secondary" onClick={reloadCatalog}>
          <RefreshCw size={14} aria-hidden="true" />
          Retry / refresh reviews
        </button>
      </div>

      {(loadStatus === 'network-error' || loadStatus === 'server-error' || loadStatus === 'partial') && (
        <div role="alert" className="slm-alert slm-alert-warning" style={{ marginBottom: '1rem' }}>
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {loadStatus === 'network-error'
                ? 'Offline or network error — local baseline mode'
                : loadStatus === 'server-error'
                  ? 'Review server temporarily unavailable'
                  : 'Partial review status loaded'}
            </strong>
            <p style={{ margin: '0.25rem 0 0' }}>
              You can continue preparing your private ward draft and exporting locally. Verify any
              live deadlines or portal statuses directly on the official authority site.
            </p>
          </div>
        </div>
      )}

      {appealNotice && (
        <div role="status" aria-live="polite" className="slm-alert slm-alert-info" style={{ marginBottom: '1rem' }}>
          {appealNotice}
        </div>
      )}

      {/* TAB 1: Discover & Map Authorities */}
      <div
        id="slm-panel-discover"
        role="tabpanel"
        aria-labelledby="slm-tab-discover"
        hidden={activeTab !== 'discover'}
      >
        {activeTab === 'discover' && (
          <>
            <section className="slm-panel" aria-labelledby="slm-filters-heading">
              <div className="slm-row-between">
                <h2 id="slm-filters-heading">Search Official Sources &amp; Filter Jurisdictions</h2>
                <button
                  type="button"
                  className="slm-btn slm-btn-secondary"
                  onClick={resetFiltersPreserveContext}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  {t('streetlightMonitor.reset', 'Reset filters')}
                </button>
              </div>
              <p className="slm-muted">
                Resetting filters clears only search criteria and never erases your ward cells,
                timeline observations, or private notes.
              </p>

              <div className="slm-grid-three">
                <label className="slm-field">
                  <span>{t('common.search', 'Search phrase, city, authority, or ID')}</span>
                  <input
                    type="search"
                    maxLength={100}
                    value={filters.query}
                    onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                    placeholder="e.g. chennai, mh-source, dark stretch, nhai…"
                  />
                </label>
                <label className="slm-field">
                  <span>{t('streetlightMonitor.place', 'State / Municipality')}</span>
                  <select
                    value={filters.state}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      setFilters((f) => ({ ...f, state: nextState }));
                      if (STREETLIGHT_SUPPORTED_STATES.includes(nextState) && nextState !== 'All-India / Central') {
                        setDraft((prev) => ({ ...prev, state: nextState }));
                      }
                    }}
                  >
                    <option value="all">All states &amp; central authorities</option>
                    {STREETLIGHT_SUPPORTED_STATES.filter((s) => s !== 'All-India / Central').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    <option value="All-India / Central">All-India / Central only</option>
                    <option value="unavailable">Other / Unlisted State or Municipality</option>
                  </select>
                </label>
                <label className="slm-field">
                  <span>Site / road ownership</span>
                  <select
                    value={selectedOwnership}
                    onChange={(e) => setSelectedOwnership(e.target.value)}
                  >
                    {SITE_OWNERSHIP_OPTIONS.map((own) => (
                      <option key={own} value={own}>
                        {SITE_OWNERSHIP_LABELS[own]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="slm-field">
                  <span>Authority level</span>
                  <select
                    value={filters.authorityLevel}
                    onChange={(e) => setFilters((f) => ({ ...f, authorityLevel: e.target.value }))}
                  >
                    <option value="all">All 5 authority tiers</option>
                    {AUTHORITY_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {AUTHORITY_LEVEL_LABELS[lvl]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="slm-field">
                  <span>{t('streetlightMonitor.topic', 'Source category')}</span>
                  <select
                    value={filters.category}
                    onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                  >
                    <option value="all">All categories</option>
                    {RECORD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {RECORD_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="slm-field">
                  <span>Issue type</span>
                  <select
                    value={filters.issueType}
                    onChange={(e) => setFilters((f) => ({ ...f, issueType: e.target.value }))}
                  >
                    <option value="all">All streetlight issues</option>
                    {STREETLIGHT_ISSUE_TYPES.map((issue) => (
                      <option key={issue} value={issue}>
                        {STREETLIGHT_ISSUE_LABELS[issue]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="slm-field">
                  <span>Verification state</span>
                  <select
                    value={filters.verificationStatus}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, verificationStatus: e.target.value }))
                    }
                  >
                    <option value="all">All verification states</option>
                    {VERIFICATION_STATUSES.map((vs) => (
                      <option key={vs} value={vs}>
                        {VERIFICATION_STATUS_LABELS[vs]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="slm-field">
                  <span>Deterministic ordering</span>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {SORT_OPTION_LABELS[opt]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {isUiAdmin && (
                <label className="slm-checkbox">
                  <input
                    type="checkbox"
                    checked={filters.reviewQueueOnly}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, reviewQueueOnly: e.target.checked }))
                    }
                  />
                  Show only disputed / review-pending records
                </label>
              )}

              <p className="slm-muted" style={{ marginTop: '0.75rem' }}>
                <strong>Ranking logic:</strong> {searchResult.rankingExplanation}
              </p>

              {filters.state === 'unavailable' && (
                <div role="status" className="slm-alert slm-alert-warning">
                  <strong>No verified local destination here:</strong> Confirm your municipal
                  corporation, town panchayat, or road-owning authority directly. Never file a
                  complaint in another city&apos;s portal.
                </div>
              )}
            </section>

            {/* 5-Tier Jurisdiction Matrix */}
            <section className="slm-panel" aria-labelledby="slm-tiers-heading">
              <h2 id="slm-tiers-heading" className="slm-heading-icon">
                <Landmark size={20} aria-hidden="true" />
                5-Tier Jurisdiction &amp; Responsibility Mapping
              </h2>
              <p className="slm-muted">
                Primary recommended tier for this selection:{' '}
                <strong>{AUTHORITY_LEVEL_LABELS[authorityMap.recommendedPrimary]}</strong>. Confirm
                road/pole ownership before filing.
              </p>
              <div className="slm-tier-grid">
                {authorityMap.tiers.map((tier) => (
                  <article
                    key={tier.level}
                    className={`slm-tier-card ${tier.isPrimary ? 'is-primary' : ''}`}
                  >
                    <div className="slm-row-between">
                      <h3>{tier.label}</h3>
                      {tier.isPrimary && <span className="slm-badge slm-badge-primary">Primary step</span>}
                    </div>
                    <p>{tier.scopeNote}</p>
                    {tier.unavailableMessage ? (
                      <p className="slm-badge-warn">{tier.unavailableMessage}</p>
                    ) : (
                      <p className="slm-muted">
                        {tier.records.length} authoritative source(s) mapped.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>

            {/* Search Results */}
            <section className="slm-panel" aria-labelledby="slm-sources-heading">
              <h2 id="slm-sources-heading">Authoritative Sources &amp; Provenance</h2>
              {searchResult.items.length === 0 ? (
                <div className="slm-empty-state" role="status">
                  <h3>No matching sources found</h3>
                  <p>
                    Try fewer search keywords, broaden your state/authority filter, or reset filters
                    without losing your local ward draft.
                  </p>
                  <button
                    type="button"
                    className="slm-btn"
                    onClick={resetFiltersPreserveContext}
                  >
                    Reset search &amp; filters
                  </button>
                </div>
              ) : (
                <div className="slm-source-list">
                  {searchResult.items.map((row) => {
                    const safeUrl = safeHttpUrl(row.source?.url);
                    const isVerifiedFresh = row.freshness?.canPresentAsVerifiedFact;
                    const showCall1916 = row.id === 'mh-report' && isVerifiedFresh;
                    return (
                      <article key={row.id} className="slm-source-card">
                        <div className="slm-row-between">
                          <div>
                            <span className="slm-pill">
                              {AUTHORITY_LEVEL_LABELS[row.authorityLevel]}
                            </span>
                            <span className={`slm-pill ${isVerifiedFresh ? 'is-ok' : 'is-stale'}`}>
                              {row.freshness?.label}
                            </span>
                          </div>
                          <code>{row.id}</code>
                        </div>

                        <h3>{row.title}</h3>
                        <p className="slm-cite">
                          {row.source?.issuingAuthority} · {row.source?.jurisdiction} ·{' '}
                          {row.source?.publicationDate
                            ? `Published ${row.source.publicationDate}`
                            : 'Publication date unavailable'}{' '}
                          · Last verified {row.source?.lastVerifiedDate} · Review interval{' '}
                          {row.freshness?.maxAgeDays}d
                        </p>

                        {row.matchedFields?.length > 0 && (
                          <p className="slm-muted">
                            Matched fields: {row.matchedFields.join(', ')} (score {row.matchScore})
                          </p>
                        )}

                        {!isVerifiedFresh && (
                          <div role="alert" className="slm-alert slm-alert-warning">
                            <strong>Stale / Unverified / Incomplete Gate:</strong>{' '}
                            {row.freshness?.label}. Values from this record are not presented as
                            current verified facts.
                          </div>
                        )}

                        <div className="slm-layer-grid">
                          <div className="slm-layer-box">
                            <h4>Official Source Requirement</h4>
                            <p>{row.officialRequirement}</p>
                            {row.feeDisclosure && (
                              <p className="slm-muted">
                                <strong>Fee disclosure:</strong> {row.feeDisclosure}
                              </p>
                            )}
                            {row.deadlineDisclosure && (
                              <p className="slm-muted">
                                <strong>Deadline / SLA note:</strong> {row.deadlineDisclosure}
                              </p>
                            )}
                          </div>
                          <div className="slm-layer-box">
                            <h4>Plain-Language Guidance (Unofficial)</h4>
                            <p>{row.explanatoryTip}</p>
                            <p className="slm-muted">
                              <strong>Community observation rule:</strong> {row.communityObservationNote}
                            </p>
                            <p className="slm-muted">
                              <strong>Maintainer note:</strong> {row.maintainerNote}
                            </p>
                          </div>
                        </div>

                        {row.limitationNotice && (
                          <p className="slm-muted">
                            <strong>Limitation:</strong> {row.limitationNotice}
                          </p>
                        )}

                        <div className="slm-actions">
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="slm-ext-link"
                            >
                              Official destination: {row.source?.title} (leaves Civic Help Setu)
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="slm-muted">Official URL unavailable</span>
                          )}
                          {showCall1916 && (
                            <a href="tel:1916" className="slm-ext-link">
                              Call BMC on 1916 (opens phone dialer)
                            </a>
                          )}
                        </div>

                        <p className="slm-print">{formatSourceCitation(row)}</p>

                        <SourceCorrectionForm record={row} onSubmitted={reloadCatalog} />
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* TAB 2: Ward Failure Cells & Evidence */}
      <div
        id="slm-panel-evidence"
        role="tabpanel"
        aria-labelledby="slm-tab-evidence"
        hidden={activeTab !== 'evidence'}
      >
        {activeTab === 'evidence' && (
          <>
            <Timeline
              draft={draft}
              onDraftChange={setDraft}
              onSaveLocal={handleSaveLocal}
              onClearLocal={handleClearLocal}
              onAppealClassification={(target) => {
                setAppealNotice(
                  `To appeal the "${APPEAL_TARGET_LABELS[target] || target}" classification, open any source card in Tab 1 or use "Report a source issue or appeal classification" and select "${APPEAL_TARGET_LABELS[target] || target}".`,
                );
                setActiveTab('discover');
              }}
              catalogRows={searchResult.items}
              bmcPoleTargetVerified={bmcPoleTargetVerified}
              persistenceEnabled={persistenceEnabled}
              onTogglePersistence={(next) => {
                setPersistenceEnabled(next);
                if (!next) {
                  clearPrivateDraft(userId);
                  setStorageStatus('Browser persistence disabled and local draft removed.');
                }
              }}
              storageStatus={storageStatus}
            />

            <section className="slm-panel" aria-labelledby="slm-checklist-heading">
              <h2 id="slm-checklist-heading" className="slm-heading-icon">
                <ClipboardCheck size={20} aria-hidden="true" />
                Preparation Checklist ({(draft.checkedIds || []).length}/{DEFAULT_CHECKLIST_TEMPLATE.length})
              </h2>
              <div className="slm-checklist">
                {DEFAULT_CHECKLIST_TEMPLATE.map((item) => (
                  <label key={item.id} className="slm-checkbox">
                    <input
                      type="checkbox"
                      checked={(draft.checkedIds || []).includes(item.id)}
                      onChange={() => handleToggleChecklist(item.id)}
                    />
                    <span>
                      <strong>{item.label}</strong>{' '}
                      <small className="slm-muted">
                        ({item.group} · {item.required ? 'Required' : 'Recommended'})
                      </small>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      {/* TAB 3: Editable Summary & Export */}
      <div
        id="slm-panel-summary"
        role="tabpanel"
        aria-labelledby="slm-tab-summary"
        hidden={activeTab !== 'summary'}
      >
        {activeTab === 'summary' && (
          <section className="slm-panel" aria-labelledby="slm-summary-heading">
            <h2 id="slm-summary-heading">Editable Preparation Summary &amp; Source-Preserved Export</h2>
            <p className="slm-muted">
              Generate a structured summary with issue category, dates, evidence inventory, and
              official citations. Edit any wording below and confirm your review before copying,
              downloading, or printing.
            </p>

            <div className="slm-actions" style={{ marginBottom: '0.75rem' }}>
              <button
                type="button"
                className="slm-btn slm-btn-secondary"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    editedSummaryText: generatedSummaryDefault,
                    reviewedConfirmed: false,
                  }))
                }
              >
                Regenerate summary from current timeline &amp; sources
              </button>
            </div>

            <label className="slm-field">
              <span>Editable structured summary (review before copy/export)</span>
              <textarea
                rows={14}
                maxLength={6000}
                value={activeSummaryText}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    editedSummaryText: e.target.value,
                    reviewedConfirmed: false,
                  }))
                }
              />
            </label>

            {!summaryScan.clean && (
              <p role="alert" className="slm-alert slm-alert-error">
                Personal identifiers, emails, phone numbers, Aadhaar, or credentials detected in the
                summary text. Remove them before copying or exporting.
              </p>
            )}

            <label className="slm-checkbox">
              <input
                type="checkbox"
                checked={Boolean(draft.reviewedConfirmed)}
                disabled={!summaryScan.clean}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, reviewedConfirmed: e.target.checked }))
                }
              />
              <span>
                I have reviewed and edited this summary, removed any personal details, and
                understand Civic Help Setu does not submit complaints to authorities.
              </span>
            </label>

            <div className="slm-actions">
              <button
                type="button"
                className="slm-btn"
                disabled={!canShareOrDownload}
                onClick={handleCopySummary}
              >
                <Copy size={15} aria-hidden="true" />
                Copy reviewed summary
              </button>
              <button
                type="button"
                className="slm-btn slm-btn-secondary"
                disabled={!canShareOrDownload}
                onClick={() => {
                  triggerSafeDownload('streetlight-followup-summary.txt', activeSummaryText);
                  setExportStatus('Reviewed text summary downloaded with official references.');
                }}
              >
                <Download size={15} aria-hidden="true" />
                Download summary (.txt)
              </button>
              <button
                type="button"
                className="slm-btn slm-btn-secondary"
                disabled={!canShareOrDownload}
                onClick={() => {
                  triggerSafeDownload(
                    'streetlight-checklist-export.json',
                    buildJsonChecklistExport(draft, searchResult.items.slice(0, 6)),
                    'application/json',
                  );
                  setExportStatus('Checklist JSON exported with preserved source references.');
                }}
              >
                <Download size={15} aria-hidden="true" />
                Download JSON checklist
              </button>
              <button
                type="button"
                className="slm-btn slm-btn-secondary"
                disabled={!canShareOrDownload}
                onClick={() => window.print()}
              >
                <Printer size={15} aria-hidden="true" />
                Print summary
              </button>
            </div>

            {exportStatus && (
              <p role="status" aria-live="polite" className="slm-alert slm-alert-info">
                <CheckCircle2 size={16} aria-hidden="true" />
                {exportStatus}
              </p>
            )}
          </section>
        )}
      </div>

      {/* TAB 4: Governance, Freshness Policy & Maintainer Review */}
      <div
        id="slm-panel-review"
        role="tabpanel"
        aria-labelledby="slm-tab-review"
        hidden={activeTab !== 'review'}
      >
        {activeTab === 'review' && (
          <>
            <section className="slm-panel" aria-labelledby="slm-freshness-policy-heading">
              <h2 id="slm-freshness-policy-heading">
                Configurable Source Freshness Policy (By Volatility)
              </h2>
              <p className="slm-muted">
                Each information category carries a configurable verification interval. Records past
                their interval are flagged stale and blocked from being shown as current verified
                facts.
              </p>
              <div className="slm-grid-two">
                {Object.values(FRESHNESS_TIERS).map((tier) => (
                  <label key={tier.id} className="slm-field">
                    <span>{tier.label} (days)</span>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={intervalOverrides[tier.id] ?? tier.defaultDays}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isInteger(val) && val >= 1 && val <= 365) {
                          setIntervalOverrides((prev) => ({ ...prev, [tier.id]: val }));
                        }
                      }}
                    />
                  </label>
                ))}
              </div>
            </section>

            <StreetlightSourceReviewQueue onCatalogUpdated={reloadCatalog} />
          </>
        )}
      </div>
    </div>
  );
}
