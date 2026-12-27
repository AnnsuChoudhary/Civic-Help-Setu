import { useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import AuthorityPlanner from './AuthorityPlanner.jsx';
import {
  DEFAULT_REFERENCE_DATE,
  DEFAULT_REFERENCE_ISO,
  EMERGENCY_CONTACTS,
  OFFICIAL_SOURCES,
  SAMPLE_NOTICES,
  SITUATION_GUIDES,
  STATE_PROFILES,
} from './catalog.js';
import {
  analyzeNoticeCollection,
  buildAuthorityRoute,
  buildPrintableSummary,
  evaluateContact,
  evaluateSourceFreshness,
  filterNotices,
  formatDateTimeIST,
} from './engine.js';
import {
  getSafeEmergencyHref,
  getSafeSourceHref,
  maskReferenceCode,
  redactFisherText,
} from './privacy.js';
import {
  NOTICE_CATEGORIES,
  validateTrackerDraft,
} from './schema.js';
import {
  clearSavedLogs,
  loadSavedLogs,
  removeTrackerLog,
  saveTrackerLog,
} from './storage.js';
import {
  MARITIME_GLOSSARY,
  SUPPORTED_LANGUAGES,
  UI_COPY,
} from './translations.js';
import './workspace.css';

const TAB_ORDER = ['alerts', 'contacts', 'authority', 'sources', 'tracker', 'print'];

const STATUS_BADGE_MAP = Object.freeze({
  active: 'warning',
  expired: 'neutral',
  superseded: 'neutral',
  conflicting: 'danger',
  expiry_unconfirmed: 'accent',
  unavailable: 'danger',
  invalid_time: 'danger',
});

export default function CoastalFisherSafetyHub({
  referenceIso = DEFAULT_REFERENCE_ISO,
  referenceDate = DEFAULT_REFERENCE_DATE,
  initialFeedUnavailable = false,
  initialLoading = false,
}) {
  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState('alerts');
  const [feedUnavailable, setFeedUnavailable] = useState(initialFeedUnavailable);
  const [isLoading, setIsLoading] = useState(initialLoading);
  const [retryCount, setRetryCount] = useState(0);
  const [liveMessage, setLiveMessage] = useState('');

  // Filters
  const [stateFilter, setStateFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [includeSuperseded, setIncludeSuperseded] = useState(false);

  // Authority Planner state
  const [routeState, setRouteState] = useState('Kerala');
  const [routeDistrict, setRouteDistrict] = useState('');
  const [routeSituation, setRouteSituation] = useState('weather_ocean_alert');

  // Privacy-safe local reference tracker
  const [savedLogs, setSavedLogs] = useState(() => loadSavedLogs());
  const [draft, setDraft] = useState({
    state: 'Kerala',
    district: '',
    situation: 'weather_ocean_alert',
    checkedDate: referenceDate,
    referenceCode: '',
    note: '',
  });
  const [draftErrors, setDraftErrors] = useState({});
  const [trackerFeedback, setTrackerFeedback] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const tabRefs = useRef({});
  const copy = UI_COPY[lang] || UI_COPY.en;

  const analysis = useMemo(
    () => analyzeNoticeCollection(SAMPLE_NOTICES, referenceIso),
    [referenceIso]
  );

  const filteredNotices = useMemo(
    () =>
      filterNotices(analysis.notices, {
        state: stateFilter,
        category: categoryFilter,
        status: statusFilter,
        search: searchQuery,
        includeSuperseded,
      }),
    [
      analysis.notices,
      stateFilter,
      categoryFilter,
      statusFilter,
      searchQuery,
      includeSuperseded,
    ]
  );

  const evaluatedContacts = useMemo(
    () => EMERGENCY_CONTACTS.map((c) => evaluateContact(c, referenceDate)),
    [referenceDate]
  );

  const evaluatedSources = useMemo(
    () => OFFICIAL_SOURCES.map((s) => evaluateSourceFreshness(s, referenceDate)),
    [referenceDate]
  );

  const authorityRoute = useMemo(
    () =>
      buildAuthorityRoute({
        state: routeState,
        district: routeDistrict,
        situation: routeSituation,
      }),
    [routeState, routeDistrict, routeSituation]
  );

  const printableText = useMemo(
    () =>
      buildPrintableSummary({
        notices: filteredNotices,
        contacts: evaluatedContacts,
        route: authorityRoute,
        savedLogs,
        referenceIso,
      }),
    [filteredNotices, evaluatedContacts, authorityRoute, savedLogs, referenceIso]
  );

  const previewMask = useMemo(
    () => maskReferenceCode(draft.referenceCode),
    [draft.referenceCode]
  );

  const previewRedaction = useMemo(
    () => redactFisherText(draft.note, { max: 600, multiline: true }),
    [draft.note]
  );

  const handleTabKeyDown = (event, currentId) => {
    const idx = TAB_ORDER.indexOf(currentId);
    if (idx === -1) return;
    let nextIdx = -1;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_ORDER.length;
    else if (event.key === 'ArrowLeft')
      nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TAB_ORDER.length - 1;
    if (nextIdx !== -1) {
      event.preventDefault();
      const nextId = TAB_ORDER[nextIdx];
      setActiveTab(nextId);
      tabRefs.current[nextId]?.focus();
    }
  };

  const resetFilters = () => {
    setStateFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    setIncludeSuperseded(false);
    setLiveMessage('All notice filters cleared.');
  };

  const handleSimulateOffline = () => {
    setFeedUnavailable(true);
    setLiveMessage('Simulated unavailable official feed state. Fallback portal links remain accessible.');
  };

  const handleRetryFeed = () => {
    setIsLoading(true);
    setRetryCount((prev) => prev + 1);
    setFeedUnavailable(false);
    setIsLoading(false);
    setLiveMessage('Sample alert reference feed restored. Always verify live alerts on official portals.');
  };

  const handleDraftSubmit = (event) => {
    event.preventDefault();
    setTrackerFeedback('');
    const result = validateTrackerDraft(draft);
    if (!result.valid) {
      setDraftErrors(result.fieldErrors);
      setLiveMessage('Please fix the highlighted tracker fields.');
      return;
    }
    setDraftErrors({});
    const saved = saveTrackerLog(draft);
    setSavedLogs(saved.logs);
    setDraft((prev) => ({ ...prev, referenceCode: '', note: '' }));
    const details = [];
    if (saved.maskedReference) {
      details.push(`Reference masked as ${saved.maskedReference}.`);
    }
    if (saved.wasRedacted) {
      details.push(`Redacted: ${saved.findings.join(', ')}.`);
    }
    setTrackerFeedback(
      `Saved locally in this browser only. ${details.join(' ')} Nothing was submitted to any government portal.`
    );
    setLiveMessage('Privacy-safe check log saved locally.');
  };

  const handleDeleteLog = (id) => {
    const next = removeTrackerLog(id);
    setSavedLogs(next);
    setLiveMessage('Saved check entry removed.');
  };

  const handleClearAllLogs = () => {
    const next = clearSavedLogs();
    setSavedLogs(next);
    setTrackerFeedback('All locally saved check entries were cleared from this browser.');
    setLiveMessage('All locally saved check entries cleared.');
  };

  const handleCopySummary = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(printableText);
      }
      setCopyStatus(copy.copied);
    } catch {
      setCopyStatus('Copy unavailable in this browser — select text below to copy.');
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const openTrackerFromRoute = () => {
    setDraft((prev) => ({
      ...prev,
      state: routeState,
      district: routeDistrict,
      situation: routeSituation,
    }));
    setActiveTab('tracker');
    setLiveMessage('Opened local Reference Tracker pre-filled with your selected jurisdiction.');
  };

  return (
    <div className="cfsh-page">
      <div className="cfsh-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText="Illustrative Sample + Official Links"
          badgeType="warning"
          align="left"
          maxWidth="920px"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Coastal Fisher Safety Hub' },
          ]}
          title={copy.title}
          subtitle={copy.subtitle}
        >
          <div className="cfsh-header-controls">
            <div className="cfsh-lang-switch" role="group" aria-label="Language selection">
              {SUPPORTED_LANGUAGES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`cfsh-pill-btn${lang === item.id ? ' is-active' : ''}`}
                  aria-pressed={lang === item.id}
                  onClick={() => setLang(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="cfsh-snapshot-tag">
              Reference clock: <strong>{formatDateTimeIST(referenceIso)}</strong>
            </span>
          </div>
        </StandardPageHeader>

        <div className="cfsh-sr-only" aria-live="polite" role="status">
          {liveMessage}
        </div>

        {/* Non-Advisory & Data Boundary Banner */}
        <section className="cfsh-banner cfsh-banner--warning" aria-label={copy.boundaryTitle}>
          <strong>{copy.boundaryTitle}:</strong> {copy.boundaryBody}
        </section>

        <p className="cfsh-demo-strip">
          <span className="cfsh-badge cfsh-badge--accent">Transparency Note</span>{' '}
          {copy.demoNotice}
        </p>

        {/* Summary Metric Cards */}
        <section className="cfsh-metrics" aria-label="Sample notice status summary">
          <div className="cfsh-metric">
            <span className="cfsh-metric-value">{analysis.summary.active}</span>
            <span className="cfsh-metric-label">Active (sample)</span>
          </div>
          <div className="cfsh-metric">
            <span className="cfsh-metric-value">{analysis.summary.conflicting}</span>
            <span className="cfsh-metric-label">Conflicting</span>
          </div>
          <div className="cfsh-metric">
            <span className="cfsh-metric-value">{analysis.summary.expired}</span>
            <span className="cfsh-metric-label">Expired</span>
          </div>
          <div className="cfsh-metric">
            <span className="cfsh-metric-value">{analysis.summary.incomplete}</span>
            <span className="cfsh-metric-label">No Expiry Listed</span>
          </div>
          <div className="cfsh-metric">
            <span className="cfsh-metric-value">{analysis.summary.stale}</span>
            <span className="cfsh-metric-label">Stale Verification</span>
          </div>
          <div className="cfsh-metric">
            <span className="cfsh-metric-value">{evaluatedSources.length}</span>
            <span className="cfsh-metric-label">Verified Portals</span>
          </div>
        </section>

        {/* Accessible Tab Bar */}
        <div className="cfsh-tablist" role="tablist" aria-label="Coastal safety hub sections">
          {TAB_ORDER.map((tabId) => {
            const selected = activeTab === tabId;
            return (
              <button
                key={tabId}
                id={`cfsh-tab-${tabId}`}
                ref={(el) => {
                  tabRefs.current[tabId] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`cfsh-panel-${tabId}`}
                tabIndex={selected ? 0 : -1}
                className={`cfsh-tab${selected ? ' is-selected' : ''}`}
                onClick={() => setActiveTab(tabId)}
                onKeyDown={(e) => handleTabKeyDown(e, tabId)}
              >
                {copy.tabs[tabId]}
              </button>
            );
          })}
        </div>

        {/* TAB 1: ALERTS & CLOSURES */}
        {activeTab === 'alerts' && (
          <div
            id="cfsh-panel-alerts"
            role="tabpanel"
            aria-labelledby="cfsh-tab-alerts"
            className="cfsh-panel"
          >
            <div className="cfsh-panel-head">
              <h2 className="cfsh-section-title">Coastal Safety Alerts, Weather Advisories &amp; Harbour Closures</h2>
              <button
                type="button"
                className="cfsh-btn cfsh-btn--secondary"
                onClick={feedUnavailable ? handleRetryFeed : handleSimulateOffline}
              >
                {feedUnavailable ? copy.restoreFeed : copy.simulateOffline}
              </button>
            </div>

            {isLoading ? (
              <LoadingState
                title="Checking official source references"
                message="Preparing coastal safety alert references..."
              />
            ) : feedUnavailable ? (
              <ErrorState
                title="Official Alert Feed Currently Unavailable"
                errorCode="SOURCE_UNREACHABLE"
                message="Unable to load current coastal bulletins. Civic Help Setu does not generate substitute weather or navigation warnings. Use the official links below or call authorized emergency contacts (1554 / 112)."
                onRetry={handleRetryFeed}
                retryLabel={copy.retryFeed}
                retryCount={retryCount}
                maxRetries={5}
                fallbackContent={
                  <ul className="cfsh-link-list">
                    <li>
                      <a href="https://incois.gov.in/" target="_blank" rel="noopener noreferrer">
                        INCOIS Ocean State Forecasts
                      </a>
                    </li>
                    <li>
                      <a href="https://mausam.imd.gov.in/" target="_blank" rel="noopener noreferrer">
                        IMD Mausam Cyclone &amp; Fishermen Warnings
                      </a>
                    </li>
                    <li>
                      <a href="https://sachet.ndma.gov.in/" target="_blank" rel="noopener noreferrer">
                        NDMA SACHET District Emergency Alerts
                      </a>
                    </li>
                  </ul>
                }
              />
            ) : (
              <>
                <div className="cfsh-form-grid">
                  <div className="cfsh-field">
                    <label htmlFor="cfsh-filter-state">{copy.filters.state}</label>
                    <select
                      id="cfsh-filter-state"
                      value={stateFilter}
                      onChange={(e) => setStateFilter(e.target.value)}
                    >
                      <option value="all">{copy.filters.allStates}</option>
                      {STATE_PROFILES.filter((p) => p.hasVerifiedStatePortal).map((p) => (
                        <option key={p.state} value={p.state}>
                          {p.state}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cfsh-field">
                    <label htmlFor="cfsh-filter-category">{copy.filters.category}</label>
                    <select
                      id="cfsh-filter-category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      <option value="all">{copy.filters.allCategories}</option>
                      {Object.values(NOTICE_CATEGORIES).map((cat) => (
                        <option key={cat} value={cat}>
                          {copy.categories[cat]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cfsh-field">
                    <label htmlFor="cfsh-filter-status">{copy.filters.status}</label>
                    <select
                      id="cfsh-filter-status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="all">{copy.filters.allStatuses}</option>
                      <option value="active">{copy.statuses.active}</option>
                      <option value="conflicting">{copy.statuses.conflicting}</option>
                      <option value="expired">{copy.statuses.expired}</option>
                      <option value="expiry_unconfirmed">{copy.statuses.expiry_unconfirmed}</option>
                      <option value="stale">{copy.statuses.stale}</option>
                      <option value="superseded">{copy.statuses.superseded}</option>
                      <option value="unavailable">{copy.statuses.unavailable}</option>
                    </select>
                  </div>

                  <div className="cfsh-field">
                    <label htmlFor="cfsh-filter-search">{copy.filters.search}</label>
                    <input
                      id="cfsh-filter-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={copy.filters.searchPlaceholder}
                    />
                  </div>
                </div>

                <div className="cfsh-filter-bar">
                  <label className="cfsh-checkbox">
                    <input
                      type="checkbox"
                      checked={includeSuperseded}
                      onChange={(e) => setIncludeSuperseded(e.target.checked)}
                    />
                    <span>{copy.filters.includeSuperseded}</span>
                  </label>
                  <button
                    type="button"
                    className="cfsh-btn cfsh-btn--ghost"
                    onClick={resetFilters}
                  >
                    {copy.filters.reset}
                  </button>
                </div>

                {filteredNotices.length === 0 ? (
                  <EmptyState
                    title="No notices match these filters"
                    message="Try clearing filters or toggling superseded older versions to review archived sample notices."
                    actionLabel={copy.filters.reset}
                    onAction={resetFilters}
                    provenanceNote="No live weather warning is generated when a filter returns empty."
                  />
                ) : (
                  <div className="cfsh-card-list">
                    {filteredNotices.map((notice) => {
                      const href = getSafeSourceHref(notice.sourceUrl);
                      const badgeTone = STATUS_BADGE_MAP[notice.effectiveStatus] || 'neutral';
                      return (
                        <article
                          key={notice.id}
                          className={`cfsh-card cfsh-card--${notice.effectiveStatus}`}
                        >
                          <div className="cfsh-card-header">
                            <div className="cfsh-badges">
                              <span className={`cfsh-badge cfsh-badge--${badgeTone}`}>
                                {copy.statuses[notice.effectiveStatus] || notice.effectiveStatus}
                              </span>
                              <span className="cfsh-badge cfsh-badge--neutral">
                                {copy.categories[notice.category] || notice.category}
                              </span>
                              <span className="cfsh-badge cfsh-badge--demo">
                                Illustrative Sample ({notice.version})
                              </span>
                              {notice.timing.isStale && !notice.isSuperseded && (
                                <span className="cfsh-badge cfsh-badge--warning">
                                  Stale Verification
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className="cfsh-card-title">{notice.title}</h3>
                          <p className="cfsh-card-body">{notice.plainSummary}</p>

                          <dl className="cfsh-meta-grid">
                            <div>
                              <dt>Jurisdiction</dt>
                              <dd>
                                {notice.state} · {notice.district} ({notice.harbourOrZone})
                              </dd>
                            </div>
                            <div>
                              <dt>Issuing Authority</dt>
                              <dd>{notice.issuingAuthority}</dd>
                            </div>
                            <div>
                              <dt>Issued Time</dt>
                              <dd>{formatDateTimeIST(notice.issuedAt)}</dd>
                            </div>
                            <div>
                              <dt>Expiry Time</dt>
                              <dd>
                                {notice.expiresAt
                                  ? formatDateTimeIST(notice.expiresAt)
                                  : 'Not confirmed — verify officially'}
                              </dd>
                            </div>
                            <div>
                              <dt>Last Verified</dt>
                              <dd>{notice.lastVerifiedDate}</dd>
                            </div>
                            <div>
                              <dt>Sample Reference</dt>
                              <dd>{notice.referenceTag}</dd>
                            </div>
                          </dl>

                          <p className="cfsh-timing-note">
                            {notice.timing.timingSummary}
                            {notice.isSuperseded && notice.replacedById && (
                              <> Replaced by <code>{notice.replacedById}</code>.</>
                            )}
                          </p>
                          <p className="cfsh-action-note">
                            <strong>Recommended check:</strong> {notice.actionSummary}
                          </p>

                          {href && (
                            <div className="cfsh-card-footer">
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cfsh-link-btn"
                              >
                                Verify at Official Source
                              </a>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}

                <section className="cfsh-glossary" aria-labelledby="cfsh-glossary-title">
                  <h3 id="cfsh-glossary-title" className="cfsh-subhead">
                    {copy.glossaryTitle}
                  </h3>
                  <dl className="cfsh-glossary-list">
                    {MARITIME_GLOSSARY.map((item) => (
                      <div key={item.term} className="cfsh-glossary-item">
                        <dt>{item.term}</dt>
                        <dd>{lang === 'hi' ? item.hi : item.en}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </>
            )}
          </div>
        )}

        {/* TAB 2: AUTHORIZED EMERGENCY CONTACTS */}
        {activeTab === 'contacts' && (
          <div
            id="cfsh-panel-contacts"
            role="tabpanel"
            aria-labelledby="cfsh-tab-contacts"
            className="cfsh-panel"
          >
            <h2 className="cfsh-section-title">Authorized Maritime &amp; Disaster Emergency Contacts</h2>
            <div className="cfsh-banner cfsh-banner--danger" role="alert">
              <strong>Life-Threatening Emergency at Sea?</strong> Call official maritime search and
              rescue (<strong>1554</strong>) or National Emergency (<strong>112</strong>) directly.
              Confirm current availability of state control room numbers via the linked official
              government pages.
            </div>

            <div className="cfsh-card-list">
              {evaluatedContacts.map((contact) => {
                const sourceHref = getSafeSourceHref(contact.sourceUrl);
                const telHref = contact.isExpired
                  ? ''
                  : getSafeEmergencyHref(contact.displayNumber);
                return (
                  <article key={contact.id} className="cfsh-card">
                    <div className="cfsh-card-header">
                      <h3 className="cfsh-card-title">{contact.label}</h3>
                      <span
                        className={`cfsh-badge cfsh-badge--${
                          contact.isExpired
                            ? 'danger'
                            : contact.isStale
                              ? 'warning'
                              : 'accent'
                        }`}
                      >
                        {contact.isExpired
                          ? 'Expired (Hidden)'
                          : contact.status === 'within_validity'
                            ? 'Within Validity'
                            : 'Confirm Availability'}
                      </span>
                    </div>

                    <p className="cfsh-contact-number">
                      {contact.isExpired ? (
                        <span className="cfsh-muted">
                          Number hidden because recorded validity ended on {contact.validUntil}.
                        </span>
                      ) : telHref ? (
                        <a href={telHref} aria-label={`Call ${contact.label} at ${contact.displayNumber}`}>
                          {contact.displayNumber}
                        </a>
                      ) : (
                        <span>{contact.displayNumber}</span>
                      )}
                    </p>

                    <dl className="cfsh-meta-grid">
                      <div>
                        <dt>Jurisdiction / Scope</dt>
                        <dd>
                          {contact.state} — {contact.scope}
                        </dd>
                      </div>
                      <div>
                        <dt>Last Verified</dt>
                        <dd>{contact.lastVerifiedDate}</dd>
                      </div>
                      <div>
                        <dt>Valid Until</dt>
                        <dd>{contact.validUntil || 'Not published by source'}</dd>
                      </div>
                      <div>
                        <dt>Record Kind</dt>
                        <dd>
                          {contact.dataKind === 'illustrative_demo'
                            ? 'Illustrative Demo'
                            : 'Official Reference'}
                        </dd>
                      </div>
                    </dl>

                    <p className="cfsh-note">{contact.availabilityNote}</p>
                    <p className="cfsh-muted">{contact.statusLabel}</p>

                    {sourceHref && (
                      <div className="cfsh-card-footer">
                        <a
                          href={sourceHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cfsh-link-btn"
                        >
                          Open Source Directory
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: AUTHORITY & STEPS */}
        {activeTab === 'authority' && (
          <div
            id="cfsh-panel-authority"
            role="tabpanel"
            aria-labelledby="cfsh-tab-authority"
          >
            <AuthorityPlanner
              selectedState={routeState}
              onStateChange={setRouteState}
              district={routeDistrict}
              onDistrictChange={setRouteDistrict}
              situation={routeSituation}
              onSituationChange={setRouteSituation}
              route={authorityRoute}
              onOpenTracker={openTrackerFromRoute}
            />
          </div>
        )}

        {/* TAB 4: OFFICIAL SOURCES */}
        {activeTab === 'sources' && (
          <div
            id="cfsh-panel-sources"
            role="tabpanel"
            aria-labelledby="cfsh-tab-sources"
            className="cfsh-panel"
          >
            <h2 className="cfsh-section-title">Verified Official Government Source Portals</h2>
            <p className="cfsh-muted">
              Every link points to a verified <code>.gov.in</code> or <code>.nic.in</code> official
              portal already catalogued in Civic Help Setu. Verification dates indicate when the
              reference link was checked — not the publish date of today&apos;s weather bulletin.
            </p>

            <div className="cfsh-card-list">
              {evaluatedSources.map((src) => {
                const href = getSafeSourceHref(src.url);
                return (
                  <article key={src.id} className="cfsh-card">
                    <div className="cfsh-card-header">
                      <h3 className="cfsh-card-title">{src.name}</h3>
                      <span
                        className={`cfsh-badge cfsh-badge--${
                          src.needsReview ? 'warning' : 'success'
                        }`}
                      >
                        {src.needsReview ? 'Re-verify Link' : 'Recently Verified'}
                      </span>
                    </div>
                    <p className="cfsh-card-body">{src.covers}</p>
                    <dl className="cfsh-meta-grid">
                      <div>
                        <dt>Issuing Authority</dt>
                        <dd>{src.issuingAuthority}</dd>
                      </div>
                      <div>
                        <dt>Jurisdiction</dt>
                        <dd>{src.jurisdiction}</dd>
                      </div>
                      <div>
                        <dt>Last Verified</dt>
                        <dd>
                          {src.lastVerifiedDate} ({src.freshnessLabel})
                        </dd>
                      </div>
                      <div>
                        <dt>Official URL</dt>
                        <dd>
                          {href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer">
                              {src.url}
                            </a>
                          ) : (
                            'Unavailable'
                          )}
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: PRIVACY-SAFE REFERENCE TRACKER */}
        {activeTab === 'tracker' && (
          <div
            id="cfsh-panel-tracker"
            role="tabpanel"
            aria-labelledby="cfsh-tab-tracker"
            className="cfsh-panel"
          >
            <h2 className="cfsh-section-title">Privacy-Safe Local Check &amp; Reference Tracker</h2>
            <p className="cfsh-muted">
              Record which official alert or authority you checked — stored strictly inside this
              browser&apos;s local storage. <strong>Do NOT enter</strong> crew names, Aadhaar,
              phone numbers, bank details, medical details, exact GPS coordinates, or vessel
              registration numbers. Reference codes are masked before saving; personal text is
              automatically redacted.
            </p>

            <form className="cfsh-card cfsh-form" onSubmit={handleDraftSubmit} noValidate>
              <div className="cfsh-form-grid">
                <div className="cfsh-field">
                  <label htmlFor="cfsh-track-state">Coastal State / UT *</label>
                  <select
                    id="cfsh-track-state"
                    value={draft.state}
                    onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                    aria-invalid={Boolean(draftErrors.state)}
                    aria-describedby={draftErrors.state ? 'cfsh-err-state' : undefined}
                  >
                    {STATE_PROFILES.map((p) => (
                      <option key={p.state} value={p.state}>
                        {p.state}
                      </option>
                    ))}
                  </select>
                  {draftErrors.state && (
                    <span id="cfsh-err-state" className="cfsh-error" role="alert">
                      {draftErrors.state}
                    </span>
                  )}
                </div>

                <div className="cfsh-field">
                  <label htmlFor="cfsh-track-district">Harbour / District (optional)</label>
                  <input
                    id="cfsh-track-district"
                    type="text"
                    value={draft.district}
                    onChange={(e) => setDraft({ ...draft, district: e.target.value })}
                    placeholder="e.g. Ratnagiri"
                    maxLength={80}
                  />
                </div>

                <div className="cfsh-field">
                  <label htmlFor="cfsh-track-situation">Reason for Check *</label>
                  <select
                    id="cfsh-track-situation"
                    value={draft.situation}
                    onChange={(e) => setDraft({ ...draft, situation: e.target.value })}
                    aria-invalid={Boolean(draftErrors.situation)}
                    aria-describedby={draftErrors.situation ? 'cfsh-err-situation' : undefined}
                  >
                    {Object.values(SITUATION_GUIDES).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                  {draftErrors.situation && (
                    <span id="cfsh-err-situation" className="cfsh-error" role="alert">
                      {draftErrors.situation}
                    </span>
                  )}
                </div>

                <div className="cfsh-field">
                  <label htmlFor="cfsh-track-date">Date Checked (YYYY-MM-DD) *</label>
                  <input
                    id="cfsh-track-date"
                    type="date"
                    value={draft.checkedDate}
                    onChange={(e) => setDraft({ ...draft, checkedDate: e.target.value })}
                    aria-invalid={Boolean(draftErrors.checkedDate)}
                    aria-describedby={draftErrors.checkedDate ? 'cfsh-err-date' : undefined}
                  />
                  {draftErrors.checkedDate && (
                    <span id="cfsh-err-date" className="cfsh-error" role="alert">
                      {draftErrors.checkedDate}
                    </span>
                  )}
                </div>
              </div>

              <div className="cfsh-field">
                <label htmlFor="cfsh-track-ref">
                  Official Bulletin / Acknowledgement Reference (masked before saving)
                </label>
                <input
                  id="cfsh-track-ref"
                  type="text"
                  value={draft.referenceCode}
                  onChange={(e) => setDraft({ ...draft, referenceCode: e.target.value })}
                  placeholder="e.g. INCOIS-2026-4821"
                  maxLength={80}
                  aria-invalid={Boolean(draftErrors.referenceCode)}
                  aria-describedby={
                    draftErrors.referenceCode ? 'cfsh-err-ref' : 'cfsh-ref-preview'
                  }
                />
                {draftErrors.referenceCode ? (
                  <span id="cfsh-err-ref" className="cfsh-error" role="alert">
                    {draftErrors.referenceCode}
                  </span>
                ) : (
                  <span id="cfsh-ref-preview" className="cfsh-hint">
                    {previewMask.present
                      ? `Stored masked preview: ${previewMask.masked}`
                      : 'Optional. Raw reference codes are never saved to local storage.'}
                  </span>
                )}
              </div>

              <div className="cfsh-field">
                <label htmlFor="cfsh-track-note">Broad Personal Note (optional, auto-redacted)</label>
                <textarea
                  id="cfsh-track-note"
                  rows={3}
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  placeholder="Example: Checked INCOIS bulletin before departure; waiting for afternoon harbour update."
                  maxLength={600}
                  aria-invalid={Boolean(draftErrors.note)}
                  aria-describedby={draftErrors.note ? 'cfsh-err-note' : 'cfsh-note-preview'}
                />
                {draftErrors.note ? (
                  <span id="cfsh-err-note" className="cfsh-error" role="alert">
                    {draftErrors.note}
                  </span>
                ) : previewRedaction.wasRedacted ? (
                  <span id="cfsh-note-preview" className="cfsh-warning-text">
                    Auto-redaction preview ({previewRedaction.findings.join(', ')}):{' '}
                    {previewRedaction.text}
                  </span>
                ) : (
                  <span id="cfsh-note-preview" className="cfsh-hint">
                    Phone numbers, Aadhaar, emails, vessel IDs, crew names, GPS coordinates, and
                    credentials are stripped before saving.
                  </span>
                )}
              </div>

              <div className="cfsh-form-actions">
                <button type="submit" className="cfsh-btn cfsh-btn--primary">
                  Save Locally (Masked Only)
                </button>
                {savedLogs.length > 0 && (
                  <button
                    type="button"
                    className="cfsh-btn cfsh-btn--ghost"
                    onClick={handleClearAllLogs}
                  >
                    Clear All Local Entries
                  </button>
                )}
              </div>

              {trackerFeedback && (
                <p className="cfsh-banner cfsh-banner--success" role="status">
                  {trackerFeedback}
                </p>
              )}
            </form>

            {savedLogs.length === 0 ? (
              <EmptyState
                title="No local check entries yet"
                message="Saved entries stay on this device only and never leave your browser."
                compact
              />
            ) : (
              <div className="cfsh-card-list">
                {savedLogs.map((log) => (
                  <article key={log.id} className="cfsh-card cfsh-card--compact">
                    <div className="cfsh-card-header">
                      <div>
                        <strong>{log.state}</strong>
                        {log.district ? ` · ${log.district}` : ''} —{' '}
                        {SITUATION_GUIDES[log.situation]?.title || log.situation}
                      </div>
                      <button
                        type="button"
                        className="cfsh-btn cfsh-btn--ghost"
                        onClick={() => handleDeleteLog(log.id)}
                      >
                        Remove
                      </button>
                    </div>
                    <p className="cfsh-muted">
                      Checked: {log.checkedDate} · Masked ref:{' '}
                      <code>{log.maskedReference || 'None'}</code>
                    </p>
                    {log.redactedNote && <p className="cfsh-card-body">{log.redactedNote}</p>}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: LOW-BANDWIDTH / PRINT SUMMARY */}
        {activeTab === 'print' && (
          <div
            id="cfsh-panel-print"
            role="tabpanel"
            aria-labelledby="cfsh-tab-print"
            className="cfsh-panel"
          >
            <div className="cfsh-panel-head">
              <h2 className="cfsh-section-title">Low-Bandwidth &amp; Printable Reference Sheet</h2>
              <div className="cfsh-action-group">
                <button
                  type="button"
                  className="cfsh-btn cfsh-btn--secondary"
                  onClick={handleCopySummary}
                >
                  {copy.copyAction}
                </button>
                <button
                  type="button"
                  className="cfsh-btn cfsh-btn--primary"
                  onClick={handlePrint}
                >
                  {copy.printAction}
                </button>
              </div>
            </div>
            {copyStatus && (
              <p className="cfsh-banner cfsh-banner--success" role="status">
                {copyStatus}
              </p>
            )}
            <pre className="cfsh-summary-pre" aria-label="Plain-text coastal safety summary">
              {printableText}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
