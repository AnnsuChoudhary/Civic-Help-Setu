/**
 * @file WetlandEncroachmentRoutingGuide.jsx
 * @description Main responsive, WCAG-accessible workspace for Issue #6482:
 * Public Wetland Encroachment Case Status & Statutory Authority Routing Guide.
 *
 * Reuses StandardPageHeader and AsyncStatePanel (LoadingState, EmptyState, ErrorState).
 */

import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  ALLOWED_OFFICIAL_HOSTS,
  CROSS_LINKS,
  DEFAULT_REFERENCE_DATE,
  EMERGENCY_CALLOUT,
  EVIDENCE_CHECKLIST_ITEMS,
  ISSUE_TYPES,
  NON_IMPERSONATION_NOTICE,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
  WETLAND_CATEGORIES,
} from './catalog.js';
import {
  buildRoutingPlan,
  filterOfficialSources,
  summarizeSourceHealth,
} from './engine.js';
import { safeHttpsUrl } from './privacy.js';
import { clearTrackerState, loadTrackerState, saveTrackerState } from './storage.js';
import { getCopy, SUPPORTED_LOCALES, WETLAND_GLOSSARY } from './translations.js';
import CaseTrackerPanel from './CaseTrackerPanel.jsx';
import './workspace.css';

const TAB_KEYS = ['router', 'sources', 'evidence', 'tracker', 'glossary'];

function statusBadgeClass(status) {
  if (status === 'verified') return 'werg-badge werg-badge--verified';
  if (status === 'unavailable' || status === 'conflicting') {
    return 'werg-badge werg-badge--unavailable';
  }
  return 'werg-badge werg-badge--stale';
}

export default function WetlandEncroachmentRoutingGuide({
  initialTab = 'router',
  initialLoadState = 'ready',
  asOfDate = DEFAULT_REFERENCE_DATE,
  simulateLoadError = false,
}) {
  const [locale, setLocale] = useState('en');
  const [activeTab, setActiveTab] = useState(
    TAB_KEYS.includes(initialTab) ? initialTab : 'router',
  );
  const [loadState, setLoadState] = useState(
    simulateLoadError ? 'error' : initialLoadState,
  );
  const [retryCount, setRetryCount] = useState(0);
  const [lowBandwidth, setLowBandwidth] = useState(false);

  const [stateCode, setStateCode] = useState('KL');
  const [districtId, setDistrictId] = useState('kl-kollam');
  const [wetlandCategoryId, setWetlandCategoryId] = useState('rule7_notified');
  const [issueTypeId, setIssueTypeId] = useState('filling_construction');

  const [sourceQuery, setSourceQuery] = useState('');
  const [sourceStateFilter, setSourceStateFilter] = useState('ALL');
  const [sourceStatusFilter, setSourceStatusFilter] = useState('all');

  const [storageState, setStorageState] = useState(() => loadTrackerState());
  const tabRefs = useRef([]);

  const copy = getCopy(locale);

  const activeStateProfile =
    STATE_PROFILES.find((s) => s.code === stateCode) || STATE_PROFILES[0];
  const resolvedDistrictId = activeStateProfile.districts.some((d) => d.id === districtId)
    ? districtId
    : activeStateProfile.districts[0].id;

  const routingPlan = buildRoutingPlan({
    stateCode,
    districtId: resolvedDistrictId,
    wetlandCategoryId,
    issueTypeId,
    asOfDate,
  });

  const sourceHealth = useMemo(
    () => summarizeSourceHealth(OFFICIAL_SOURCES, asOfDate),
    [asOfDate],
  );

  const filteredSources = useMemo(
    () =>
      filterOfficialSources(OFFICIAL_SOURCES, {
        query: sourceQuery,
        stateCode: sourceStateFilter,
        statusFilter: sourceStatusFilter,
        asOfDate,
      }),
    [sourceQuery, sourceStateFilter, sourceStatusFilter, asOfDate],
  );

  const checklistCompletedCount = EVIDENCE_CHECKLIST_ITEMS.filter(
    (item) => storageState.checklistDone[item.id],
  ).length;

  function persistTracker(nextEntries, nextChecklist) {
    setStorageState((prev) => ({
      ...prev,
      entries: nextEntries,
      checklistDone: nextChecklist,
    }));
    saveTrackerState({ entries: nextEntries, checklistDone: nextChecklist });
  }

  function handleEntriesChange(nextEntries) {
    persistTracker(nextEntries, storageState.checklistDone);
  }

  function handleChecklistToggle(itemId) {
    const nextChecklist = {
      ...storageState.checklistDone,
      [itemId]: !storageState.checklistDone[itemId],
    };
    persistTracker(storageState.entries, nextChecklist);
  }

  function handleClearAllLocal() {
    clearTrackerState();
    setStorageState({
      entries: [],
      checklistDone: {},
      recoveredFromCorruption: false,
      usedFallbackStorage: false,
    });
  }

  function handleTabKeyDown(event, index) {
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
  }

  function handleRetryLoad() {
    setRetryCount((c) => c + 1);
    setLoadState('ready');
  }

  function handleResetSourceFilters() {
    setSourceQuery('');
    setSourceStateFilter('ALL');
    setSourceStatusFilter('all');
  }

  function handleStateChange(nextStateCode) {
    setStateCode(nextStateCode);
    const nextState = STATE_PROFILES.find((s) => s.code === nextStateCode);
    if (nextState?.districts[0]) {
      setDistrictId(nextState.districts[0].id);
    }
  }

  return (
    <main className={`werg-page${lowBandwidth ? ' werg-page--low-bw' : ''}`}>
      <div className="werg-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={copy.badge}
          badgeType="warning"
          title={copy.title}
          subtitle={copy.subtitle}
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Wetland Encroachment Routing Guide' },
          ]}
        >
          <div className="werg-toolbar werg-no-print">
            <label className="werg-inline-control" htmlFor="werg-locale-select">
              <span>{copy.languageLabel}</span>
              <select
                id="werg-locale-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="werg-inline-control">
              <input
                type="checkbox"
                checked={lowBandwidth}
                onChange={(e) => setLowBandwidth(e.target.checked)}
              />
              <span>{copy.lowBandwidthLabel}</span>
            </label>
            <button
              type="button"
              className="werg-btn"
              onClick={() => {
                if (typeof window !== 'undefined' && window.print) window.print();
              }}
            >
              Print summary
            </button>
          </div>
        </StandardPageHeader>

        <section className="werg-banner werg-banner--disclaimer" role="note">
          <p className="werg-banner__title">Not a Government Portal · Independent Civic Guide</p>
          <p>{NON_IMPERSONATION_NOTICE}</p>
          <p className="werg-hint" style={{ marginTop: '0.35rem' }}>
            Reference date: <strong>{asOfDate}</strong>. {copy.translationNotice}
          </p>
        </section>

        <section className="werg-banner werg-banner--emergency" role="region" aria-label="Emergency wetland helplines">
          <p className="werg-banner__title">{EMERGENCY_CALLOUT.title}</p>
          <p>{EMERGENCY_CALLOUT.note}</p>
          <ul>
            {EMERGENCY_CALLOUT.helplines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        {storageState.recoveredFromCorruption && (
          <div className="werg-banner werg-banner--warning" role="alert">
            <p className="werg-banner__title">Corrupted local tracker data cleared safely</p>
            <p>
              Unreadable browser storage was detected and reset to an empty state so the guide stays
              reliable.
            </p>
          </div>
        )}

        {loadState === 'loading' && (
          <LoadingState
            title="Loading statutory routing guide"
            message="Checking official authority references and verification dates..."
          />
        )}

        {loadState === 'error' && (
          <ErrorState
            title="Could not load wetland routing catalog"
            message="Official source references could not be loaded right now. Retry or verify directly via indianwetlands.in or pgportal.gov.in."
            errorCode="CATALOG_UNAVAILABLE"
            retryLabel="Retry loading catalog"
            onRetry={handleRetryLoad}
            retryCount={retryCount}
          />
        )}

        {loadState === 'ready' && (
          <>
            <div className="werg-tablist" role="tablist" aria-label="Wetland routing guide sections">
              {TAB_KEYS.map((key, index) => (
                <button
                  key={key}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`werg-tab-${key}`}
                  aria-selected={activeTab === key}
                  aria-controls={`werg-panel-${key}`}
                  tabIndex={activeTab === key ? 0 : -1}
                  className="werg-tab"
                  onClick={() => setActiveTab(key)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                >
                  {copy.tabs[key]}
                </button>
              ))}
            </div>

            {activeTab === 'router' && (
              <section
                id="werg-panel-router"
                role="tabpanel"
                aria-labelledby="werg-tab-router"
                style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}
              >
                <div className="werg-card">
                  <h2>Select jurisdiction and issue type</h2>
                  <div className="werg-grid">
                    <div className="werg-field">
                      <label htmlFor="werg-state-select">{copy.controls.stateLabel}</label>
                      <select
                        id="werg-state-select"
                        value={stateCode}
                        onChange={(e) => handleStateChange(e.target.value)}
                      >
                        {STATE_PROFILES.map((state) => (
                          <option key={state.code} value={state.code}>
                            {state.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="werg-field">
                      <label htmlFor="werg-district-select">{copy.controls.districtLabel}</label>
                      <select
                        id="werg-district-select"
                        value={resolvedDistrictId}
                        onChange={(e) => setDistrictId(e.target.value)}
                      >
                        {activeStateProfile.districts.map((dist) => (
                          <option key={dist.id} value={dist.id}>
                            {dist.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="werg-field">
                      <label htmlFor="werg-category-select">
                        {copy.controls.wetlandCategoryLabel}
                      </label>
                      <select
                        id="werg-category-select"
                        value={wetlandCategoryId}
                        onChange={(e) => setWetlandCategoryId(e.target.value)}
                      >
                        {WETLAND_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="werg-field">
                      <label htmlFor="werg-issue-select">{copy.controls.issueTypeLabel}</label>
                      <select
                        id="werg-issue-select"
                        value={issueTypeId}
                        onChange={(e) => setIssueTypeId(e.target.value)}
                      >
                        {ISSUE_TYPES.map((issue) => (
                          <option key={issue.id} value={issue.id}>
                            {issue.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {routingPlan.stateSpecificAlerts.length > 0 && (
                  <div className="werg-banner werg-banner--warning" role="alert">
                    <p className="werg-banner__title">
                      Source freshness / availability alert for {routingPlan.state.name}
                    </p>
                    <ul>
                      {routingPlan.stateSpecificAlerts.map((alertSrc) => (
                        <li key={alertSrc.id}>
                          <strong>{alertSrc.title}</strong> ({alertSrc.evaluation.label}):{' '}
                          {alertSrc.statusNote}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="werg-card">
                  <div className="werg-badge-row">
                    <span className="werg-badge werg-badge--neutral">
                      {routingPlan.state.name} · {routingPlan.district.name}
                    </span>
                    {routingPlan.urgentEscalationRecommended && (
                      <span className="werg-badge werg-badge--unavailable">
                        Urgent pollution / drainage response may apply
                      </span>
                    )}
                  </div>
                  <h2>Recommended Primary Authority: {routingPlan.primaryDepartment}</h2>
                  <p>
                    <strong>State nodal body:</strong> {routingPlan.state.authorityName} (
                    {routingPlan.state.nodalDepartment})
                  </p>
                  <p>
                    <strong>District / local context:</strong> {routingPlan.district.localBodyNote}
                  </p>
                  <p>
                    <strong>Statutory rule context:</strong> {routingPlan.category.statutoryBasis} ·{' '}
                    {routingPlan.issue.ruleReference}
                  </p>
                  <p>{routingPlan.state.notificationNote}</p>
                  <div>
                    <h3 style={{ fontSize: '0.96rem', marginBottom: '0.3rem' }}>
                      Jurisdiction &amp; evidence cautions
                    </h3>
                    <ul className="werg-list">
                      {routingPlan.overlapNotes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <section aria-labelledby="werg-routed-authorities-title">
                  <h2 id="werg-routed-authorities-title" style={{ margin: '0 0 0.7rem' }}>
                    Official channels for this scenario
                  </h2>
                  <div className="werg-grid--two">
                    {routingPlan.recommendedAuthorities.map((auth) => {
                      const safeUrl = safeHttpsUrl(auth.officialUrl, ALLOWED_OFFICIAL_HOSTS);
                      return (
                        <article key={auth.id} className="werg-card">
                          <div className="werg-badge-row">
                            <span className="werg-badge werg-badge--neutral">
                              Tier: {auth.tier}
                            </span>
                            <span className="werg-badge werg-badge--verified">
                              Last verified: {auth.lastVerifiedDate}
                            </span>
                          </div>
                          <h3>{auth.name}</h3>
                          <p>{auth.role}</p>
                          <p>
                            <strong>How to submit officially:</strong> {auth.filingChannelNote}
                          </p>
                          {safeUrl && (
                            <a
                              className="werg-link"
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {safeUrl}
                            </a>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              </section>
            )}

            {activeTab === 'sources' && (
              <section
                id="werg-panel-sources"
                role="tabpanel"
                aria-labelledby="werg-tab-sources"
                style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}
              >
                <div className="werg-health-strip" aria-label="Official source health summary">
                  <div className="werg-stat">
                    <strong>{sourceHealth.total}</strong>
                    <span>Total official links</span>
                  </div>
                  <div className="werg-stat">
                    <strong>{sourceHealth.verified}</strong>
                    <span>Verified (&le;90d)</span>
                  </div>
                  <div className="werg-stat">
                    <strong>{sourceHealth.stale}</strong>
                    <span>Stale (&gt;180d)</span>
                  </div>
                  <div className="werg-stat">
                    <strong>{sourceHealth.unavailable}</strong>
                    <span>Unavailable</span>
                  </div>
                  <div className="werg-stat">
                    <strong>{sourceHealth.conflicting}</strong>
                    <span>Conflicting</span>
                  </div>
                  <div className="werg-stat">
                    <strong>{sourceHealth.incomplete}</strong>
                    <span>Incomplete date</span>
                  </div>
                </div>

                <div className="werg-card">
                  <h2>Filter official boundary, notification &amp; status sources</h2>
                  <div className="werg-grid">
                    <div className="werg-field">
                      <label htmlFor="werg-source-search">Search sources</label>
                      <input
                        id="werg-source-search"
                        type="search"
                        value={sourceQuery}
                        onChange={(e) => setSourceQuery(e.target.value)}
                        placeholder="e.g. SWAK, VEDAS, PARIVESH, Gazette"
                      />
                    </div>
                    <div className="werg-field">
                      <label htmlFor="werg-source-state">Filter by state / scope</label>
                      <select
                        id="werg-source-state"
                        value={sourceStateFilter}
                        onChange={(e) => setSourceStateFilter(e.target.value)}
                      >
                        <option value="ALL">All states &amp; national</option>
                        {STATE_PROFILES.filter((s) => s.code !== 'OTHER').map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name} ({s.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="werg-field">
                      <label htmlFor="werg-source-status">Verification status</label>
                      <select
                        id="werg-source-status"
                        value={sourceStatusFilter}
                        onChange={(e) => setSourceStatusFilter(e.target.value)}
                      >
                        <option value="all">All statuses</option>
                        <option value="verified">Verified</option>
                        <option value="stale">Stale (&gt;180 days)</option>
                        <option value="unavailable">Unavailable</option>
                        <option value="conflicting">Conflicting</option>
                        <option value="incomplete">Incomplete</option>
                      </select>
                    </div>
                  </div>
                </div>

                {filteredSources.length === 0 ? (
                  <EmptyState
                    title="No matching source records found"
                    message="Try clearing your search term or switching back to all states and statuses."
                    actionLabel="Reset source filters"
                    onAction={handleResetSourceFilters}
                  />
                ) : (
                  <div className="werg-grid--two">
                    {filteredSources.map((src) => (
                      <article key={src.id} className="werg-card">
                        <div className="werg-badge-row">
                          <span className={statusBadgeClass(src.evaluation.status)}>
                            {src.evaluation.label}
                          </span>
                          <span className="werg-badge werg-badge--neutral">
                            {src.jurisdictionTier} · {src.stateCode}
                          </span>
                        </div>
                        <h3>{src.title}</h3>
                        <p>
                          <strong>Department:</strong> {src.department}
                        </p>
                        <p>
                          <strong>Record type:</strong> {src.recordType}
                        </p>
                        <p>
                          <strong>Last verified:</strong>{' '}
                          {src.lastVerifiedDate || 'Pending manual verification'}
                        </p>
                        <p>{src.statusNote}</p>
                        {src.evaluation.safeUrl ? (
                          <a
                            className="werg-link"
                            href={src.evaluation.safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {src.evaluation.safeUrl}
                          </a>
                        ) : (
                          <p className="werg-error">Link withheld because URL failed safety check.</p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'evidence' && (
              <section
                id="werg-panel-evidence"
                role="tabpanel"
                aria-labelledby="werg-tab-evidence"
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
              >
                <div className="werg-card">
                  <h2>
                    Official-channel evidence checklist ({checklistCompletedCount}/
                    {EVIDENCE_CHECKLIST_ITEMS.length} checked locally)
                  </h2>
                  <p>
                    Check off items as you prepare your packet to submit directly on the official
                    government portal or inward desk. Checklist progress stays in your browser only.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {EVIDENCE_CHECKLIST_ITEMS.map((item) => (
                      <label key={item.id} className="werg-check-item">
                        <input
                          type="checkbox"
                          checked={Boolean(storageState.checklistDone[item.id])}
                          onChange={() => handleChecklistToggle(item.id)}
                        />
                        <span>
                          <strong>[{item.category}]</strong> {item.label}
                          <br />
                          <span className="werg-hint">Privacy note: {item.privacyCheck}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'tracker' && (
              <section
                id="werg-panel-tracker"
                role="tabpanel"
                aria-labelledby="werg-tab-tracker"
              >
                <CaseTrackerPanel
                  entries={storageState.entries}
                  onEntriesChange={handleEntriesChange}
                  onClearAll={handleClearAllLocal}
                  asOfDate={asOfDate}
                />
              </section>
            )}

            {activeTab === 'glossary' && (
              <section
                id="werg-panel-glossary"
                role="tabpanel"
                aria-labelledby="werg-tab-glossary"
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
              >
                <div className="werg-card">
                  <h2>Plain-language statutory wetland glossary</h2>
                  <div className="werg-grid--two">
                    {WETLAND_GLOSSARY.map((item) => (
                      <article key={item.term} className="werg-card">
                        <h3>{item.term}</h3>
                        <p>{item.meaning}</p>
                      </article>
                    ))}
                  </div>
                </div>

                <div className="werg-card">
                  <h2>Related Civic Help Setu guides</h2>
                  <div className="werg-grid--two">
                    {CROSS_LINKS.map((link) => (
                      <article key={link.to} className="werg-card">
                        <Link className="werg-link" to={link.to}>
                          {link.title}
                        </Link>
                        <p>{link.reason}</p>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
