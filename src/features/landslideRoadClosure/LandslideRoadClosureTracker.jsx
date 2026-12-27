/**
 * @file LandslideRoadClosureTracker.jsx
 * @description Main accessible workspace for the Public Landslide-Prone Road
 * Closure Notice and District Restoration Update Tracker (#6488).
 *
 * - Reuses StandardPageHeader and AsyncStatePanel (Loading, Empty, Error/Retry).
 * - Preserves full notice version history, issuing authority, and IST timestamps.
 * - Blocks alternate route recommendations on stale (>72h), conflicting,
 *   superseded, or unavailable closure notices.
 * - Never fabricates live feeds, submission receipts, or eligibility checks.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AUTHORITY_DIRECTORY,
  DEFAULT_AS_OF_DATE,
  DEFAULT_AS_OF_ISO,
  DEMO_CLOSURE_NOTICES,
  NOTICE_STATUSES,
  OFFICIAL_SOURCE_REFERENCES,
  PLAIN_LANGUAGE_GLOSSARY,
} from './catalog.js';
import {
  appendNoticeVersion,
  buildPrintableSummary,
  evaluateNoticeFreshness,
  evaluateReferenceFreshness,
  filterClosureNotices,
  formatIstTimestamp,
  getSafeAlternateRouteGuidance,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { clearTrackerState, loadTrackerState, saveTrackerState } from './storage.js';
import NoticeTimeline from './NoticeTimeline.jsx';
import AuthorityChecklist from './AuthorityChecklist.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import './workspace.css';

const TABS = [
  { key: 'notices', label: 'Notices & Safe Routes' },
  { key: 'authority', label: 'Authority & Checklist' },
  { key: 'history', label: 'Notice History' },
  { key: 'sources', label: 'Official Sources' },
  { key: 'guide', label: 'Plain-Language Guide' },
];

function statusGlyph(status) {
  if (status === 'closed') return '■ Closed';
  if (status === 'partially_open') return '▲ Partial';
  if (status === 'restored') return '● Restored';
  if (status === 'conflicting') return '! Conflict';
  if (status === 'unavailable') return '? Unavailable';
  return '↺ Superseded';
}

export default function LandslideRoadClosureTracker({
  initialLoadState = 'ready',
  asOfIso = DEFAULT_AS_OF_ISO,
  asOfDate = DEFAULT_AS_OF_DATE,
}) {
  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const [activeTab, setActiveTab] = useState('notices');
  const [role, setRole] = useState('citizen');
  const [notices, setNotices] = useState(DEMO_CLOSURE_NOTICES);
  const [selectedNoticeId, setSelectedNoticeId] = useState(DEMO_CLOSURE_NOTICES[0].id);
  const [newestFirst, setNewestFirst] = useState(true);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );

  const [filters, setFilters] = useState({
    query: '',
    state: 'all',
    district: 'all',
    department: 'all',
    status: 'all',
    freshnessFilter: 'all',
  });

  const [storageInfo] = useState(() => loadTrackerState('default'));
  const [checkedDocs, setCheckedDocs] = useState(() => storageInfo.data?.checkedDocs || []);
  const [referenceEntries, setReferenceEntries] = useState(
    () => storageInfo.data?.referenceEntries || [],
  );
  const [storageMode, setStorageMode] = useState(storageInfo.storageMode);
  const [printablePreview, setPrintablePreview] = useState('');

  const [reviewerForm, setReviewerForm] = useState({
    authority: 'DDMA Wayanad (Demo Reviewer)',
    status: 'partially_open',
    sourceUrl: 'https://wayanad.gov.in',
    recordedAt: asOfIso,
    changeSummary: '',
  });
  const [reviewerFeedback, setReviewerFeedback] = useState(null);

  const tabRefs = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const res = saveTrackerState('default', {
      checkedDocs,
      referenceEntries,
      savedAt: asOfIso,
    });
    setStorageMode(res.storageMode);
  }, [checkedDocs, referenceEntries, asOfIso]);

  const states = useMemo(() => [...new Set(notices.map((n) => n.state))], [notices]);
  const districts = useMemo(() => {
    const list = filters.state === 'all' ? notices : notices.filter((n) => n.state === filters.state);
    return [...new Set(list.map((n) => n.district))];
  }, [notices, filters.state]);
  const departments = useMemo(() => [...new Set(notices.map((n) => n.department))], [notices]);

  const filteredNotices = useMemo(
    () => filterClosureNotices(notices, filters, asOfIso),
    [notices, filters, asOfIso],
  );

  const selectedNotice = useMemo(
    () => notices.find((n) => n.id === selectedNoticeId) || notices[0] || null,
    [notices, selectedNoticeId],
  );

  const freshnessStats = useMemo(() => {
    let routingSafeCount = 0;
    let blockedCount = 0;
    notices.forEach((n) => {
      const f = evaluateNoticeFreshness(n, asOfIso);
      if (f.routingSafe) routingSafeCount += 1;
      else blockedCount += 1;
    });
    return { routingSafeCount, blockedCount, total: notices.length };
  }, [notices, asOfIso]);

  function handleResetFilters() {
    setFilters({
      query: '',
      state: 'all',
      district: 'all',
      department: 'all',
      status: 'all',
      freshnessFilter: 'all',
    });
  }

  function handleToggleDoc(docKey) {
    setCheckedDocs((prev) =>
      prev.includes(docKey) ? prev.filter((item) => item !== docKey) : [...prev, docKey],
    );
  }

  function handleAddReference(entry) {
    setReferenceEntries((prev) => [entry, ...prev]);
  }

  function handleDeleteReference(id) {
    setReferenceEntries((prev) => prev.filter((item) => item.id !== id));
  }

  function handlePrintSummary() {
    const summary = buildPrintableSummary({
      notice: selectedNotice,
      referenceEntries,
      asOfIso,
    });
    setPrintablePreview(summary);
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      try {
        window.print();
      } catch {
        // Ignore print failures in headless test environments.
      }
    }
  }

  function handleReviewerAppend(event) {
    event.preventDefault();
    if (!selectedNotice) return;
    const result = appendNoticeVersion(selectedNotice, {
      role,
      ...reviewerForm,
    });
    if (!result.ok) {
      setReviewerFeedback({ kind: 'error', text: result.error });
      return;
    }
    setNotices((prev) => prev.map((item) => (item.id === selectedNotice.id ? result.notice : item)));
    setReviewerFeedback({
      kind: 'success',
      text: `Appended ${result.notice.versions.at(-1).version} to ${result.notice.noticeCode}. Previous versions preserved.`,
    });
    setReviewerForm((prev) => ({ ...prev, changeSummary: '' }));
  }

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    else return;

    event.preventDefault();
    setActiveTab(TABS[nextIndex].key);
    tabRefs.current[nextIndex]?.focus();
  }

  function handleClearLocalData() {
    clearTrackerState('default');
    setCheckedDocs([]);
    setReferenceEntries([]);
    setPrintablePreview('');
  }

  return (
    <main className="lrc-page">
      <StandardPageHeader
        eyebrow="Public Safety & Mobility Reference"
        badgeText="No Live Feed Connected"
        badgeType="warning"
        align="left"
        title="Landslide-Prone Road Closure Notice & District Restoration Tracker"
        subtitle="Consolidated reference for official road closure notices, alternate route advisories, restoration milestones, and preserved notice history — built to prevent routing users with stale closure data."
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'Landslide Road Closure Tracker' },
        ]}
      />

      <div className="lrc-disclaimer" role="region" aria-label="Platform disclaimer and data status">
        <p>
          <strong>Independent civic-information platform:</strong> Civic Help Setu is not a
          government agency, does not issue road closure orders, and does not submit applications
          or verify eligibility. Closure notices marked <em>Illustrative Demo</em> below show
          version history and staleness blocking — always confirm live travel status on the linked
          official government portals and on-site signage.
        </p>
        <div className="lrc-status-strip">
          <span className="lrc-chip">Reference clock: {formatIstTimestamp(asOfIso)}</span>
          <span className="lrc-chip">Live feed: Not connected</span>
          <span className="lrc-chip">
            Active/recent: {freshnessStats.routingSafeCount} · Blocked (stale/unverified):{' '}
            {freshnessStats.blockedCount}
          </span>
        </div>
      </div>

      {!isOnline && (
        <div className="lrc-callout lrc-callout--warning" role="alert">
          You appear to be offline. Cached local notes remain accessible, but live official portals
          cannot be checked right now. Do not depart using unverified offline closure advisories.
        </div>
      )}

      {loadState === 'loading' && (
        <LoadingState
          title="Loading closure notices"
          message="Preparing verified official references and local notice history..."
        />
      )}

      {loadState === 'error' && (
        <ErrorState
          title="Unable to refresh upstream notice feed"
          message="The official source endpoint could not be reached. Cached references and authority checklists remain available."
          errorCode="FEED_UNAVAILABLE"
          retryCount={retryCount}
          maxRetries={3}
          onRetry={() => {
            setRetryCount((prev) => prev + 1);
            setLoadState('ready');
          }}
        />
      )}

      {loadState === 'ready' && (
        <>
          <div className="lrc-tablist" role="tablist" aria-label="Road closure tracker sections">
            {TABS.map((tab, index) => {
              const selected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`lrc-tab-${tab.key}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`lrc-panel-${tab.key}`}
                  tabIndex={selected ? 0 : -1}
                  className={`lrc-tab${selected ? ' lrc-tab--active' : ''}`}
                  onClick={() => setActiveTab(tab.key)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'notices' && (
            <section
              id="lrc-panel-notices"
              role="tabpanel"
              aria-labelledby="lrc-tab-notices"
              className="lrc-panel"
            >
              <div className="lrc-card">
                <div className="lrc-section-head">
                  <h2 className="lrc-section-title">Filter Notices by Location, Authority &amp; Freshness</h2>
                  <button
                    type="button"
                    className="lrc-btn lrc-btn--ghost"
                    onClick={handleResetFilters}
                  >
                    Clear Filters
                  </button>
                </div>

                <div className="lrc-filter-grid">
                  <div className="lrc-field">
                    <label htmlFor="lrc-search">Search corridor, code, or authority</label>
                    <input
                      id="lrc-search"
                      type="search"
                      placeholder="e.g. Chamoli, BRO, Wayanad..."
                      value={filters.query}
                      onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                    />
                  </div>

                  <div className="lrc-field">
                    <label htmlFor="lrc-filter-state">State</label>
                    <select
                      id="lrc-filter-state"
                      value={filters.state}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          state: e.target.value,
                          district: 'all',
                        }))
                      }
                    >
                      <option value="all">All states</option>
                      {states.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lrc-field">
                    <label htmlFor="lrc-filter-district">District</label>
                    <select
                      id="lrc-filter-district"
                      value={filters.district}
                      onChange={(e) => setFilters((prev) => ({ ...prev, district: e.target.value }))}
                    >
                      <option value="all">All districts</option>
                      {districts.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lrc-field">
                    <label htmlFor="lrc-filter-dept">Department</label>
                    <select
                      id="lrc-filter-dept"
                      value={filters.department}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, department: e.target.value }))
                      }
                    >
                      <option value="all">All departments</option>
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lrc-field">
                    <label htmlFor="lrc-filter-status">Closure Status</label>
                    <select
                      id="lrc-filter-status"
                      value={filters.status}
                      onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="all">All statuses</option>
                      {NOTICE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lrc-field">
                    <label htmlFor="lrc-filter-freshness">Routing Safety Filter</label>
                    <select
                      id="lrc-filter-freshness"
                      value={filters.freshnessFilter}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, freshnessFilter: e.target.value }))
                      }
                    >
                      <option value="all">All records</option>
                      <option value="routing_safe">Within 72h freshness window</option>
                      <option value="flagged">Stale / conflict / unavailable only</option>
                    </select>
                  </div>
                </div>
              </div>

              {filteredNotices.length === 0 ? (
                <EmptyState
                  title="No closure notices match your filters"
                  message="Try widening the state, district, department, or freshness filter to view records."
                  actionLabel="Reset filters"
                  onAction={handleResetFilters}
                  provenanceNote="Showing illustrative demo notices alongside official portal references."
                />
              ) : (
                <div className="lrc-notice-list" aria-live="polite">
                  {filteredNotices.map((notice) => {
                    const freshness = evaluateNoticeFreshness(notice, asOfIso);
                    const routeGuidance = getSafeAlternateRouteGuidance(notice, asOfIso);
                    const primaryHref = safeHttpUrl(notice.sourceUrl);
                    const secondaryHref = safeHttpUrl(notice.secondarySourceUrl);

                    return (
                      <article
                        key={notice.id}
                        className={`lrc-card lrc-notice-card${
                          !freshness.routingSafe ? ' lrc-notice-card--blocked' : ''
                        }`}
                      >
                        <div className="lrc-card-top">
                          <span className="lrc-chip">{notice.noticeCode}</span>
                          <span className={`lrc-badge lrc-badge--${notice.status}`}>
                            {statusGlyph(notice.status)}
                          </span>
                          <span
                            className={`lrc-badge lrc-badge--fresh-${freshness.state}`}
                          >
                            {freshness.label}
                          </span>
                          <span className="lrc-chip lrc-chip--outline">
                            {notice.dataKind === 'illustrative_demo'
                              ? 'Illustrative demo'
                              : 'Official reference'}
                          </span>
                        </div>

                        <h3 className="lrc-notice-title">{notice.title}</h3>
                        <p className="lrc-meta-line">
                          <strong>Jurisdiction:</strong> {notice.state} · {notice.district} ·{' '}
                          {notice.department}
                        </p>
                        <p className="lrc-meta-line">
                          <strong>Issuing authority:</strong> {notice.issuingAuthority}
                        </p>
                        <p className="lrc-meta-line">
                          <strong>Issued:</strong> {formatIstTimestamp(notice.issuedAt)} ·{' '}
                          <strong>Last verified:</strong>{' '}
                          {notice.lastVerifiedAt
                            ? formatIstTimestamp(notice.lastVerifiedAt)
                            : 'Unavailable'}
                        </p>
                        <p>{notice.summary}</p>
                        <p className="lrc-meta-line">
                          <strong>End / reopening condition:</strong> {notice.endCondition}
                        </p>

                        {freshness.warning && (
                          <div className="lrc-callout lrc-callout--warning" role="note">
                            <strong>Freshness warning:</strong> {freshness.warning}
                          </div>
                        )}

                        {routeGuidance.hasRoute && !routeGuidance.allowed && (
                          <div className="lrc-callout lrc-callout--danger" role="alert">
                            <strong>Alternate route blocked:</strong> {routeGuidance.reason}
                          </div>
                        )}

                        {routeGuidance.allowed && routeGuidance.route && (
                          <div className="lrc-route-box">
                            <h4>Official Alternate Route Advisory (Verify On-Site)</h4>
                            <p>
                              <strong>{routeGuidance.route.label}</strong>
                            </p>
                            <p>
                              <strong>Route waypoints:</strong>{' '}
                              {routeGuidance.route.waypoints.join(' → ')}
                            </p>
                            <p>
                              <strong>Vehicle rules:</strong>{' '}
                              {routeGuidance.route.vehicleRestrictions}
                            </p>
                            <p className="lrc-muted">
                              {routeGuidance.route.approxDistanceNote} Last verified:{' '}
                              {formatIstTimestamp(routeGuidance.route.verifiedAt)}
                            </p>
                          </div>
                        )}

                        <div className="lrc-link-row">
                          {primaryHref && (
                            <a
                              href={primaryHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="lrc-btn lrc-btn--secondary"
                            >
                              Check Official Portal
                            </a>
                          )}
                          {secondaryHref && (
                            <a
                              href={secondaryHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="lrc-btn lrc-btn--ghost"
                            >
                              Secondary Source
                            </a>
                          )}
                          <button
                            type="button"
                            className="lrc-btn lrc-btn--primary"
                            onClick={() => {
                              setSelectedNoticeId(notice.id);
                              setActiveTab('history');
                            }}
                          >
                            View History ({notice.versions.length} versions)
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === 'authority' && (
            <section
              id="lrc-panel-authority"
              role="tabpanel"
              aria-labelledby="lrc-tab-authority"
              className="lrc-panel"
            >
              <AuthorityChecklist
                authorities={AUTHORITY_DIRECTORY}
                checkedDocs={checkedDocs}
                onToggleDoc={handleToggleDoc}
                referenceEntries={referenceEntries}
                onAddReference={handleAddReference}
                onDeleteReference={handleDeleteReference}
                onPrintSummary={handlePrintSummary}
                storageMode={storageMode}
              />
            </section>
          )}

          {activeTab === 'history' && (
            <section
              id="lrc-panel-history"
              role="tabpanel"
              aria-labelledby="lrc-tab-history"
              className="lrc-panel"
            >
              <div className="lrc-card">
                <div className="lrc-section-head">
                  <h2 className="lrc-section-title">Notice History &amp; Restoration Log</h2>
                  <div className="lrc-link-row">
                    <label htmlFor="lrc-role-select" className="lrc-inline-label">
                      View role:
                      <select
                        id="lrc-role-select"
                        value={role}
                        onChange={(e) => {
                          setRole(e.target.value);
                          setReviewerFeedback(null);
                        }}
                      >
                        <option value="citizen">Citizen (read-only history)</option>
                        <option value="reviewer">Reviewer demo (append update)</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="lrc-btn lrc-btn--ghost"
                      onClick={() => setNewestFirst((prev) => !prev)}
                    >
                      Order: {newestFirst ? 'Newest first' : 'Oldest first'}
                    </button>
                  </div>
                </div>

                <div className="lrc-field">
                  <label htmlFor="lrc-history-notice">Select notice record</label>
                  <select
                    id="lrc-history-notice"
                    value={selectedNoticeId}
                    onChange={(e) => setSelectedNoticeId(e.target.value)}
                  >
                    {notices.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.noticeCode} — {n.district} ({n.status.replaceAll('_', ' ')})
                      </option>
                    ))}
                  </select>
                </div>

                <NoticeTimeline notice={selectedNotice} newestFirst={newestFirst} />

                <div className="lrc-subsection">
                  <h3 className="lrc-subheading">Append Verification Update (Reviewer Guard Demo)</h3>
                  <p className="lrc-muted">
                    Citizens cannot overwrite or append official notice entries. Switch to Reviewer
                    demo mode to verify immutable append-only history updates.
                  </p>

                  <form className="lrc-form" onSubmit={handleReviewerAppend} noValidate>
                    <div className="lrc-filter-grid">
                      <div className="lrc-field">
                        <label htmlFor="lrc-rev-authority">Issuing Authority</label>
                        <input
                          id="lrc-rev-authority"
                          type="text"
                          value={reviewerForm.authority}
                          onChange={(e) =>
                            setReviewerForm((prev) => ({ ...prev, authority: e.target.value }))
                          }
                        />
                      </div>

                      <div className="lrc-field">
                        <label htmlFor="lrc-rev-status">Updated Status</label>
                        <select
                          id="lrc-rev-status"
                          value={reviewerForm.status}
                          onChange={(e) =>
                            setReviewerForm((prev) => ({ ...prev, status: e.target.value }))
                          }
                        >
                          {NOTICE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st.replaceAll('_', ' ')}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="lrc-field">
                        <label htmlFor="lrc-rev-source">Source URL (https://)</label>
                        <input
                          id="lrc-rev-source"
                          type="url"
                          value={reviewerForm.sourceUrl}
                          onChange={(e) =>
                            setReviewerForm((prev) => ({ ...prev, sourceUrl: e.target.value }))
                          }
                        />
                      </div>
                    </div>

                    <div className="lrc-field">
                      <label htmlFor="lrc-rev-summary">Verification Summary (min 10 characters)</label>
                      <textarea
                        id="lrc-rev-summary"
                        rows={2}
                        placeholder="Describe what changed in the official circular."
                        value={reviewerForm.changeSummary}
                        onChange={(e) =>
                          setReviewerForm((prev) => ({ ...prev, changeSummary: e.target.value }))
                        }
                      />
                    </div>

                    {reviewerFeedback && (
                      <p
                        className={`lrc-callout lrc-callout--${
                          reviewerFeedback.kind === 'error' ? 'danger' : 'success'
                        }`}
                        role={reviewerFeedback.kind === 'error' ? 'alert' : 'status'}
                      >
                        {reviewerFeedback.text}
                      </p>
                    )}

                    <button type="submit" className="lrc-btn lrc-btn--primary">
                      Append New Version (Preserves History)
                    </button>
                  </form>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'sources' && (
            <section
              id="lrc-panel-sources"
              role="tabpanel"
              aria-labelledby="lrc-tab-sources"
              className="lrc-panel"
            >
              <div className="lrc-card">
                <h2 className="lrc-section-title">Verified Official Government Sources</h2>
                <p className="lrc-muted">
                  All official portal links below are reviewed against a 180-day freshness window.
                  Always check the issuing authority’s portal for active orders and emergency
                  bulletins.
                </p>

                <div className="lrc-source-grid">
                  {OFFICIAL_SOURCE_REFERENCES.map((src) => {
                    const href = safeHttpUrl(src.sourceUrl);
                    const refFreshness = evaluateReferenceFreshness(src, asOfDate);
                    return (
                      <article key={src.id} className="lrc-subcard">
                        <div className="lrc-card-top">
                          <span className="lrc-chip">{src.jurisdiction}</span>
                          <span className="lrc-chip lrc-chip--outline">{src.state}</span>
                          <span
                            className={`lrc-badge ${
                              refFreshness.isStale
                                ? 'lrc-badge--fresh-stale'
                                : 'lrc-badge--fresh-fresh'
                            }`}
                          >
                            {refFreshness.label}
                          </span>
                        </div>
                        <h3>{src.title}</h3>
                        <p className="lrc-meta-line">
                          <strong>Authority:</strong> {src.issuingAuthority}
                        </p>
                        <p>{src.purpose}</p>
                        <p className="lrc-meta-line">
                          <strong>Last verified:</strong> {src.lastVerifiedAt}
                        </p>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="lrc-btn lrc-btn--secondary"
                          >
                            Open {new URL(href).hostname}
                          </a>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'guide' && (
            <section
              id="lrc-panel-guide"
              role="tabpanel"
              aria-labelledby="lrc-tab-guide"
              className="lrc-panel"
            >
              <div className="lrc-card">
                <h2 className="lrc-section-title">Plain-Language Guide &amp; Safety Rules</h2>
                <dl className="lrc-glossary">
                  {PLAIN_LANGUAGE_GLOSSARY.map((item) => (
                    <div key={item.term} className="lrc-glossary-item">
                      <dt>{item.term}</dt>
                      <dd>{item.meaning}</dd>
                    </div>
                  ))}
                </dl>

                <div className="lrc-subsection">
                  <button
                    type="button"
                    className="lrc-btn lrc-btn--ghost"
                    onClick={handleClearLocalData}
                  >
                    Clear Saved Local Checklists &amp; Notes
                  </button>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {printablePreview && (
        <section className="lrc-card lrc-print-block" aria-label="Printable redacted summary">
          <h2 className="lrc-section-title">Redacted Printable Summary Preview</h2>
          <pre className="lrc-pre">{printablePreview}</pre>
        </section>
      )}
    </main>
  );
}
