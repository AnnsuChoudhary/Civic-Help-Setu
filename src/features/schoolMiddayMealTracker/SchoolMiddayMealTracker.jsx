/**
 * @file SchoolMiddayMealTracker.jsx
 * @description Main accessible workspace for the Government School Midday Meal
 * Menu, Inspection and Food Safety Complaint Tracker (#6490).
 *
 * - Reuses StandardPageHeader and AsyncStatePanel (Loading, Empty, Error/Retry).
 * - Separates official records/references from unverified community observations.
 * - Shows source URLs, jurisdiction, publication/effective dates, and last-verified dates.
 * - Supports state, district/block, school, department, and verification status filters.
 * - Never submits complaints or claims live government integration.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_INSPECTIONS_AND_OBSERVATIONS,
  DEMO_MEAL_MENUS,
  DEMO_SCHOOLS,
  FOOD_SAFETY_ADVISORIES,
  OFFICIAL_SOURCES,
  STATE_DEPARTMENT_VARIATIONS,
  VERIFICATION_STATUS_META,
} from './catalog.js';
import {
  compareMenuAlignment,
  evaluateRecordFreshness,
  filterRecords,
  separateOfficialAndCommunity,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { clearTrackerState, loadTrackerState, saveTrackerState } from './storage.js';
import { getCopy, MDM_GLOSSARY, SUPPORTED_LOCALES } from './translations.js';
import ComplaintPlanner from './ComplaintPlanner.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import './workspace.css';

const TAB_KEYS = ['menus', 'inspections', 'advisories', 'complaints', 'sources'];

const INITIAL_DRAFT = {
  state: 'Delhi',
  district: '',
  schoolLabel: '',
  schoolType: 'government',
  categoryId: 'meal_not_served',
  observedDate: DEFAULT_AS_OF_DATE,
  mealSession: 'Midday Meal (Noon)',
  referenceCode: '',
  statusNote: '',
  summary: '',
  evidenceNote: '',
};

function getStatusMeta(status) {
  switch (status) {
    case 'verified':
      return VERIFICATION_STATUS_META.verified;
    case 'partial':
      return VERIFICATION_STATUS_META.partial;
    case 'stale':
      return VERIFICATION_STATUS_META.stale;
    case 'incomplete':
      return VERIFICATION_STATUS_META.incomplete;
    case 'conflicting':
      return VERIFICATION_STATUS_META.conflicting;
    case 'unavailable':
      return VERIFICATION_STATUS_META.unavailable;
    case 'superseded':
      return VERIFICATION_STATUS_META.superseded;
    default:
      return VERIFICATION_STATUS_META.unsupported;
  }
}

export default function SchoolMiddayMealTracker({
  initialLoadState = 'ready',
  asOfDate = DEFAULT_AS_OF_DATE,
}) {
  const [locale, setLocale] = useState('en');
  const [activeTab, setActiveTab] = useState('menus');
  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [simulateOffline, setSimulateOffline] = useState(false);

  const [filters, setFilters] = useState({
    query: '',
    state: 'all',
    district: 'all',
    schoolId: 'all',
    department: 'all',
    status: 'all',
    onlyFlagged: false,
  });

  const [storageInfo] = useState(() => loadTrackerState('default'));
  const [completedSteps, setCompletedSteps] = useState(
    () => storageInfo.data?.completedSteps || [],
  );
  const [checkedEvidence, setCheckedEvidence] = useState(
    () => storageInfo.data?.checkedEvidence || [],
  );
  const [draft, setDraft] = useState(() => ({
    ...INITIAL_DRAFT,
    ...(storageInfo.data?.draft || {}),
  }));
  const [savedDrafts, setSavedDrafts] = useState(
    () => storageInfo.data?.savedDrafts || [],
  );
  const [lastSavedAt, setLastSavedAt] = useState(storageInfo.data?.savedAt || '');
  const [storageMode, setStorageMode] = useState(storageInfo.storageMode);
  const [saveNotice, setSaveNotice] = useState('');

  const tabRefs = useRef([]);
  const copy = getCopy(locale);
  const effectiveOffline = !isOnline || simulateOffline;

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

  const stateChoices = useMemo(() => {
    const names = new Set([
      ...DEMO_SCHOOLS.map((s) => s.state),
      ...OFFICIAL_SOURCES.map((s) => s.state).filter((s) => s !== 'All-India / Central'),
    ]);
    return Array.from(names).sort();
  }, []);

  const districtChoices = useMemo(() => {
    return DEMO_SCHOOLS.filter((s) => filters.state === 'all' || s.state === filters.state).map(
      (s) => s.district,
    );
  }, [filters.state]);

  const schoolChoices = useMemo(() => {
    return DEMO_SCHOOLS.filter(
      (s) =>
        (filters.state === 'all' || s.state === filters.state) &&
        (filters.district === 'all' || s.district === filters.district),
    );
  }, [filters.state, filters.district]);

  const departmentChoices = useMemo(() => {
    const set = new Set([
      ...DEMO_SCHOOLS.map((s) => s.department),
      ...OFFICIAL_SOURCES.map((s) => s.department),
    ]);
    return Array.from(set).sort();
  }, []);

  const filteredMenus = useMemo(
    () => filterRecords(DEMO_MEAL_MENUS, filters, asOfDate),
    [filters, asOfDate],
  );

  const filteredInspections = useMemo(
    () => filterRecords(DEMO_INSPECTIONS_AND_OBSERVATIONS, filters, asOfDate),
    [filters, asOfDate],
  );

  const { officialRecords: officialInspections, communityObservations } = useMemo(
    () => separateOfficialAndCommunity(filteredInspections),
    [filteredInspections],
  );

  const filteredAdvisories = useMemo(
    () => filterRecords(FOOD_SAFETY_ADVISORIES, filters, asOfDate),
    [filters, asOfDate],
  );

  const filteredSources = useMemo(
    () => filterRecords(OFFICIAL_SOURCES, filters, asOfDate),
    [filters, asOfDate],
  );

  const resetFilters = () => {
    setFilters({
      query: '',
      state: 'all',
      district: 'all',
      schoolId: 'all',
      department: 'all',
      status: 'all',
      onlyFlagged: false,
    });
  };

  const persistState = (nextPayload, notice = '') => {
    const res = saveTrackerState(nextPayload, 'default');
    setStorageMode(res.storageMode);
    setLastSavedAt(res.data.savedAt);
    if (res.redactedKinds.length > 0) {
      setSaveNotice(
        `${notice ? `${notice} ` : ''}Automatically redacted sensitive data (${res.redactedKinds.join(', ')}) before saving locally.`,
      );
    } else if (notice) {
      setSaveNotice(notice);
    }
  };

  const handleToggleStep = (stepId) => {
    const next = completedSteps.includes(stepId)
      ? completedSteps.filter((id) => id !== stepId)
      : [...completedSteps, stepId];
    setCompletedSteps(next);
    persistState({ completedSteps: next, checkedEvidence, draft, savedDrafts });
  };

  const handleToggleEvidence = (evId) => {
    const next = checkedEvidence.includes(evId)
      ? checkedEvidence.filter((id) => id !== evId)
      : [...checkedEvidence, evId];
    setCheckedEvidence(next);
    persistState({ completedSteps, checkedEvidence: next, draft, savedDrafts });
  };

  const handleSaveDraft = (entry, redactedKinds = []) => {
    const nextDrafts = [entry, ...savedDrafts];
    setSavedDrafts(nextDrafts);
    setDraft((prev) => ({ ...prev, summary: '', evidenceNote: '', referenceCode: '', statusNote: '' }));
    const msg =
      redactedKinds.length > 0
        ? `Saved locally with automatic privacy redaction (${redactedKinds.join(', ')}).`
        : 'Saved privacy-safe local draft (not submitted to any government portal).';
    persistState(
      { completedSteps, checkedEvidence, draft: { ...draft, referenceCode: '' }, savedDrafts: nextDrafts },
      msg,
    );
  };

  const handleDeleteDraft = (id) => {
    const nextDrafts = savedDrafts.filter((item) => item.id !== id);
    setSavedDrafts(nextDrafts);
    persistState({ completedSteps, checkedEvidence, draft, savedDrafts: nextDrafts }, 'Local draft deleted.');
  };

  const handleClearAll = () => {
    clearTrackerState('default');
    setCompletedSteps([]);
    setCheckedEvidence([]);
    setDraft(INITIAL_DRAFT);
    setSavedDrafts([]);
    setLastSavedAt('');
    setSaveNotice('Cleared all locally saved drafts and checklist progress.');
  };

  const handleRetry = () => {
    setRetryCount((c) => c + 1);
    setLoadState('ready');
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex >= 0) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const renderSourceMeta = (record) => {
    const freshness = evaluateRecordFreshness(record, asOfDate);
    const meta = getStatusMeta(freshness.effectiveStatus);
    const safeUrl = record.sourceUrl || record.url ? safeHttpUrl(record.sourceUrl || record.url) : '';
    return (
      <>
        <div className="mdm-meta-grid">
          <div>
            <span className="mdm-meta-label">{copy.labels.jurisdiction}:</span>{' '}
            <span>{record.jurisdiction || 'Verify locally'}</span>
          </div>
          <div>
            <span className="mdm-meta-label">{copy.labels.published}:</span>{' '}
            <span>{record.publicationDate || copy.labels.notConfirmed}</span>
          </div>
          <div>
            <span className="mdm-meta-label">{copy.labels.lastVerified}:</span>{' '}
            <span>{record.lastVerifiedAt || copy.labels.notConfirmed}</span>
          </div>
          <div>
            <span className="mdm-meta-label">{copy.labels.freshness}:</span>{' '}
            <span>
              {meta.symbol} {freshness.label}
            </span>
          </div>
        </div>
        {safeUrl && (
          <div className="mdm-card__links">
            <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="mdm-link">
              {copy.labels.source}: {record.sourceAuthority || record.authority} {copy.labels.leavesSite}
            </a>
          </div>
        )}
      </>
    );
  };

  const getTabLabel = (key) => {
    switch (key) {
      case 'menus':
        return `${copy.tabs.menus} (${filteredMenus.length})`;
      case 'inspections':
        return `${copy.tabs.inspections} (${filteredInspections.length})`;
      case 'advisories':
        return `${copy.tabs.advisories} (${filteredAdvisories.length})`;
      case 'complaints':
        return copy.tabs.complaints;
      default:
        return `${copy.tabs.sources} (${filteredSources.length})`;
    }
  };

  return (
    <div className="mdm-workspace section">
      <div className="container mdm-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={copy.badges.liveUnavailable}
          badgeType="warning"
          title={copy.title}
          subtitle={copy.subtitle}
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Midday Meal Tracker' },
          ]}
        >
          <div className="mdm-toolbar">
            <div className="mdm-locale-group" role="group" aria-label="Language switcher">
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  className={`mdm-btn mdm-btn--chip${locale === loc.code ? ' mdm-btn--chip-active' : ''}`}
                  aria-pressed={locale === loc.code}
                  onClick={() => setLocale(loc.code)}
                >
                  {loc.label}
                </button>
              ))}
            </div>
            <label htmlFor="mdm-offline-toggle" className="mdm-toggle-label">
              <input
                id="mdm-offline-toggle"
                type="checkbox"
                checked={simulateOffline}
                onChange={(e) => setSimulateOffline(e.target.checked)}
              />
              {copy.simulateOffline}
            </label>
            <button
              type="button"
              className="mdm-btn mdm-btn--secondary"
              onClick={() => typeof window !== 'undefined' && window.print()}
            >
              {copy.labels.printSummary}
            </button>
          </div>
        </StandardPageHeader>

        {/* Non-submission & emergency notices */}
        <div className="mdm-banner-stack">
          <div className="mdm-callout mdm-callout--disclaimer" role="note">
            <strong>{copy.disclaimerTitle}</strong> — {copy.disclaimerBody}
          </div>
          <div className="mdm-callout mdm-callout--urgent" role="alert">
            {copy.emergencyBanner}
          </div>
          {effectiveOffline && (
            <div className="mdm-callout mdm-callout--warning" role="status" aria-live="polite">
              <strong>Offline mode:</strong> {copy.offlineNotice}
            </div>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="mdm-kpi-row" aria-label="Data overview">
          <div className="mdm-kpi">
            <span className="mdm-kpi__value">{DEMO_MEAL_MENUS.length}</span>
            <span className="mdm-kpi__label">Sample Menu Entries</span>
          </div>
          <div className="mdm-kpi">
            <span className="mdm-kpi__value">
              {DEMO_INSPECTIONS_AND_OBSERVATIONS.filter((r) => r.recordType === 'official_record').length}
            </span>
            <span className="mdm-kpi__label">Official Inspection Samples</span>
          </div>
          <div className="mdm-kpi">
            <span className="mdm-kpi__value">
              {DEMO_INSPECTIONS_AND_OBSERVATIONS.filter((r) => r.recordType === 'community_observation').length}
            </span>
            <span className="mdm-kpi__label">Unverified Community Notes</span>
          </div>
          <div className="mdm-kpi">
            <span className="mdm-kpi__value">{OFFICIAL_SOURCES.length}</span>
            <span className="mdm-kpi__label">Official Source References</span>
          </div>
        </div>

        {/* Filter Bar */}
        {activeTab !== 'complaints' && (
          <section className="mdm-filters" aria-label="Filter school meal records">
            <div className="mdm-form-grid">
              <div className="mdm-field">
                <label htmlFor="filter-state">{copy.filters.state}</label>
                <select
                  id="filter-state"
                  value={filters.state}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      state: e.target.value,
                      district: 'all',
                      schoolId: 'all',
                    }))
                  }
                >
                  <option value="all">{copy.filters.allStates}</option>
                  {stateChoices.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mdm-field">
                <label htmlFor="filter-district">{copy.filters.district}</label>
                <select
                  id="filter-district"
                  value={filters.district}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      district: e.target.value,
                      schoolId: 'all',
                    }))
                  }
                >
                  <option value="all">{copy.filters.allDistricts}</option>
                  {districtChoices.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mdm-field">
                <label htmlFor="filter-school">{copy.filters.school}</label>
                <select
                  id="filter-school"
                  value={filters.schoolId}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, schoolId: e.target.value }))
                  }
                >
                  <option value="all">{copy.filters.allSchools}</option>
                  {schoolChoices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mdm-field">
                <label htmlFor="filter-department">{copy.filters.department}</label>
                <select
                  id="filter-department"
                  value={filters.department}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, department: e.target.value }))
                  }
                >
                  <option value="all">{copy.filters.allDepartments}</option>
                  {departmentChoices.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mdm-field">
                <label htmlFor="filter-status">{copy.filters.status}</label>
                <select
                  id="filter-status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, status: e.target.value }))
                  }
                >
                  <option value="all">{copy.filters.allStatuses}</option>
                  {Object.entries(VERIFICATION_STATUS_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.symbol} {meta.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mdm-field">
                <label htmlFor="filter-search">{copy.filters.search}</label>
                <input
                  id="filter-search"
                  type="search"
                  value={filters.query}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, query: e.target.value }))
                  }
                  placeholder="e.g. khichdi, Delhi, FSSAI, stale"
                />
              </div>
            </div>
            <div className="mdm-filters__footer">
              <label htmlFor="filter-flagged" className="mdm-toggle-label">
                <input
                  id="filter-flagged"
                  type="checkbox"
                  checked={filters.onlyFlagged}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, onlyFlagged: e.target.checked }))
                  }
                />
                {copy.filters.onlyFlagged}
              </label>
              <button type="button" className="mdm-btn mdm-btn--ghost" onClick={resetFilters}>
                {copy.resetFilters}
              </button>
            </div>
          </section>
        )}

        {/* Navigation Tabs */}
        <div className="mdm-tablist" role="tablist" aria-label="Midday meal tracker sections">
          {TAB_KEYS.map((key, idx) => {
            const selected = activeTab === key;
            return (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`tab-${key}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`panel-${key}`}
                tabIndex={selected ? 0 : -1}
                className={`mdm-tab${selected ? ' mdm-tab--active' : ''}`}
                onClick={() => setActiveTab(key)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {getTabLabel(key)}
              </button>
            );
          })}
        </div>

        {/* Async States */}
        {loadState === 'loading' && (
          <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
        )}
        {loadState === 'error' && (
          <ErrorState
            title={copy.errorTitle}
            message={copy.errorMessage}
            onRetry={handleRetry}
            retryCount={retryCount}
          />
        )}

        {/* Tab Panels */}
        {loadState === 'ready' && (
          <div className="mdm-panels">
            {activeTab === 'menus' && (
              <section
                id="panel-menus"
                role="tabpanel"
                aria-labelledby="tab-menus"
                className="mdm-panel"
              >
                <p className="mdm-panel-intro">
                  Sample school/block meal menu entries showing dated publication metadata, substitution notes, and version history (`v1` → `v2`). Always verify the physical notice board at the school.
                </p>
                {filteredMenus.length === 0 ? (
                  <EmptyState
                    title={copy.emptyTitle}
                    message={copy.emptyMessage}
                    actionLabel={copy.resetFilters}
                    onAction={resetFilters}
                  />
                ) : (
                  <div className="mdm-card-grid">
                    {filteredMenus.map((menu) => {
                      const freshness = evaluateRecordFreshness(menu, asOfDate);
                      const statusMeta = getStatusMeta(freshness.effectiveStatus);
                      const alignment = compareMenuAlignment(menu);
                      return (
                        <article
                          key={menu.id}
                          className={`mdm-card mdm-card--official${freshness.effectiveStatus === 'conflicting' ? ' mdm-card--conflict' : ''}`}
                        >
                          <div className="mdm-card__badges">
                            <span className="mdm-badge mdm-badge--official">
                              {copy.badges.officialRecord}
                            </span>
                            <span className="mdm-badge mdm-badge--demo">
                              {copy.badges.sampleDemo}
                            </span>
                            <span className={`mdm-badge mdm-badge--${statusMeta.tone}`}>
                              {statusMeta.symbol} {statusMeta.label}
                            </span>
                            <span className="mdm-badge mdm-badge--muted">{menu.version}</span>
                          </div>
                          <h2 className="mdm-card__title">
                            {menu.mealDay} · {menu.district}
                          </h2>
                          <p className="mdm-muted">
                            {menu.state} · {menu.department} · {menu.mealSession}
                          </p>
                          <dl className="mdm-dl">
                            <div>
                              <dt>Prescribed menu notice</dt>
                              <dd>{menu.prescribedItems}</dd>
                            </div>
                            <div>
                              <dt>School-reported serving</dt>
                              <dd>{menu.schoolReportedItems}</dd>
                            </div>
                            <div>
                              <dt>Comparison check</dt>
                              <dd>{alignment.label}</dd>
                            </div>
                          </dl>
                          {menu.substitutionNote && (
                            <p className="mdm-note">{menu.substitutionNote}</p>
                          )}
                          {menu.supersededById && (
                            <p className="mdm-muted">
                              <strong>Replaced by:</strong> {menu.supersededById}
                            </p>
                          )}
                          <p className="mdm-limitation">{menu.limitationNotice}</p>
                          {renderSourceMeta(menu)}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'inspections' && (
              <section
                id="panel-inspections"
                role="tabpanel"
                aria-labelledby="tab-inspections"
                className="mdm-panel"
              >
                <div className="mdm-callout mdm-callout--privacy" role="note">
                  <strong>Strict separation:</strong> Official inspection summaries and unverified community observations are displayed in separate sections so public notes are never confused with official findings.
                </div>
                {filteredInspections.length === 0 ? (
                  <EmptyState
                    title={copy.emptyTitle}
                    message={copy.emptyMessage}
                    actionLabel={copy.resetFilters}
                    onAction={resetFilters}
                  />
                ) : (
                  <>
                    <h2 className="mdm-subhead">
                      Official Inspection &amp; Social Audit Summaries ({officialInspections.length})
                    </h2>
                    {officialInspections.length === 0 ? (
                      <p className="mdm-muted">No official inspection sample records match the current filter.</p>
                    ) : (
                      <div className="mdm-card-grid">
                        {officialInspections.map((rec) => {
                          const freshness = evaluateRecordFreshness(rec, asOfDate);
                          const statusMeta = getStatusMeta(freshness.effectiveStatus);
                          return (
                            <article key={rec.id} className="mdm-card mdm-card--official">
                              <div className="mdm-card__badges">
                                <span className="mdm-badge mdm-badge--official">
                                  {copy.badges.officialRecord}
                                </span>
                                <span className="mdm-badge mdm-badge--demo">
                                  {copy.badges.sampleDemo}
                                </span>
                                <span className={`mdm-badge mdm-badge--${statusMeta.tone}`}>
                                  {statusMeta.symbol} {statusMeta.label}
                                </span>
                              </div>
                              <h3 className="mdm-card__title">{rec.title}</h3>
                              <p className="mdm-muted">
                                {rec.state} · {rec.district} · {rec.category}
                              </p>
                              <p>{rec.summary}</p>
                              <p className="mdm-note">
                                <strong>Status:</strong> {rec.findingStatus}
                              </p>
                              <p className="mdm-limitation">{rec.limitationNotice}</p>
                              {renderSourceMeta(rec)}
                            </article>
                          );
                        })}
                      </div>
                    )}

                    <h2 className="mdm-subhead mdm-subhead--community">
                      Community Observations — Unverified ({communityObservations.length})
                    </h2>
                    {communityObservations.length === 0 ? (
                      <p className="mdm-muted">No community observation samples match the current filter.</p>
                    ) : (
                      <div className="mdm-card-grid">
                        {communityObservations.map((obs) => (
                          <article key={obs.id} className="mdm-card mdm-card--community">
                            <div className="mdm-card__badges">
                              <span className="mdm-badge mdm-badge--community">
                                {copy.badges.communityObservation}
                              </span>
                              <span className="mdm-badge mdm-badge--demo">
                                {copy.badges.sampleDemo}
                              </span>
                            </div>
                            <h3 className="mdm-card__title">{obs.title}</h3>
                            <p className="mdm-muted">
                              {obs.state} · {obs.district} · Observed: {obs.observedDate || copy.labels.notConfirmed}
                            </p>
                            <p>{obs.summary}</p>
                            <p className="mdm-note">
                              <strong>Verification status:</strong> {obs.findingStatus}
                            </p>
                            <p className="mdm-limitation">{obs.limitationNotice}</p>
                          </article>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {activeTab === 'advisories' && (
              <section
                id="panel-advisories"
                role="tabpanel"
                aria-labelledby="tab-advisories"
                className="mdm-panel"
              >
                {filteredAdvisories.length === 0 ? (
                  <EmptyState
                    title={copy.emptyTitle}
                    message={copy.emptyMessage}
                    actionLabel={copy.resetFilters}
                    onAction={resetFilters}
                  />
                ) : (
                  <div className="mdm-card-grid">
                    {filteredAdvisories.map((adv) => {
                      const freshness = evaluateRecordFreshness(adv, asOfDate);
                      const statusMeta = getStatusMeta(freshness.effectiveStatus);
                      return (
                        <article
                          key={adv.id}
                          className={`mdm-card${adv.severity === 'urgent' ? ' mdm-card--urgent' : ' mdm-card--official'}`}
                        >
                          <div className="mdm-card__badges">
                            <span className={`mdm-badge mdm-badge--${adv.severity === 'urgent' ? 'danger' : 'official'}`}>
                              {adv.severity === 'urgent' ? '! Urgent Safety' : 'Official Advisory'}
                            </span>
                            <span className={`mdm-badge mdm-badge--${statusMeta.tone}`}>
                              {statusMeta.symbol} {statusMeta.label}
                            </span>
                          </div>
                          <h2 className="mdm-card__title">{adv.title}</h2>
                          <p className="mdm-muted">
                            {adv.state} · {adv.department}
                          </p>
                          <p>{adv.summary}</p>
                          <ul className="mdm-compact-list">
                            {adv.actionSteps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ul>
                          <p className="mdm-limitation">{adv.limitationNotice}</p>
                          {renderSourceMeta(adv)}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'complaints' && (
              <section
                id="panel-complaints"
                role="tabpanel"
                aria-labelledby="tab-complaints"
                className="mdm-panel"
              >
                <ComplaintPlanner
                  draft={draft}
                  onChangeDraft={setDraft}
                  completedSteps={completedSteps}
                  onToggleStep={handleToggleStep}
                  checkedEvidence={checkedEvidence}
                  onToggleEvidence={handleToggleEvidence}
                  savedDrafts={savedDrafts}
                  onSaveDraft={handleSaveDraft}
                  onDeleteDraft={handleDeleteDraft}
                  onClearAll={handleClearAll}
                  storageMode={storageMode}
                  lastSavedAt={lastSavedAt}
                  saveNotice={saveNotice}
                  copy={copy}
                  asOfDate={asOfDate}
                />
              </section>
            )}

            {activeTab === 'sources' && (
              <section
                id="panel-sources"
                role="tabpanel"
                aria-labelledby="tab-sources"
                className="mdm-panel"
              >
                <h2 className="mdm-subhead">
                  State &amp; Department Governance Variations
                </h2>
                <div className="mdm-table-wrap">
                  <table className="mdm-table">
                    <thead>
                      <tr>
                        <th scope="col">State / UT</th>
                        <th scope="col">Departments</th>
                        <th scope="col">Escalation Chain</th>
                        <th scope="col">Key Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {STATE_DEPARTMENT_VARIATIONS.map((row) => (
                        <tr key={row.state}>
                          <td><strong>{row.state}</strong></td>
                          <td>{row.departments.join('; ')}</td>
                          <td>{row.localChain}</td>
                          <td>{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h2 className="mdm-subhead">
                  Official Government Sources ({filteredSources.length})
                </h2>
                {filteredSources.length === 0 ? (
                  <EmptyState
                    title={copy.emptyTitle}
                    message={copy.emptyMessage}
                    actionLabel={copy.resetFilters}
                    onAction={resetFilters}
                  />
                ) : (
                  <div className="mdm-card-grid">
                    {filteredSources.map((src) => {
                      const freshness = evaluateRecordFreshness(src, asOfDate);
                      const statusMeta = getStatusMeta(freshness.effectiveStatus);
                      return (
                        <article key={src.id} className="mdm-card mdm-card--official">
                          <div className="mdm-card__badges">
                            <span className="mdm-badge mdm-badge--official">
                              {copy.badges.officialReference}
                            </span>
                            <span className={`mdm-badge mdm-badge--${statusMeta.tone}`}>
                              {statusMeta.symbol} {statusMeta.label}
                            </span>
                          </div>
                          <h3 className="mdm-card__title">{src.title}</h3>
                          <p className="mdm-muted">
                            {src.authority} · {src.department}
                          </p>
                          <p>
                            <strong>{copy.labels.officialRequirement}:</strong> {src.officialRequirement}
                          </p>
                          <p className="mdm-note">
                            <strong>{copy.labels.plainExplanation}:</strong> {src.plainExplanation}
                          </p>
                          <p className="mdm-limitation">
                            <strong>{copy.labels.limitation}:</strong> {src.limitationNotice}
                          </p>
                          {renderSourceMeta(src)}
                        </article>
                      );
                    })}
                  </div>
                )}

                <h2 className="mdm-subhead">Plain-Language Glossary</h2>
                <dl className="mdm-glossary">
                  {MDM_GLOSSARY.map((item) => (
                    <div key={item.term} className="mdm-glossary__item">
                      <dt>{item.term}</dt>
                      <dd>
                        <p>{item.meaning}</p>
                        <small className="mdm-muted">{item.basis}</small>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
