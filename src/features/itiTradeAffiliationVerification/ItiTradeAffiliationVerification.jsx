/**
 * @file ItiTradeAffiliationVerification.jsx
 * @description Public comparison workspace for District ITI Trade Affiliation,
 * Workshop Equipment and Apprenticeship Seat Verification (#6492).
 *
 * Independent civic-information tool:
 * - Reuses StandardPageHeader and AsyncStatePanel (Loading, Empty, Error/Retry).
 * - Never submits applications, registers apprenticeships, or verifies eligibility.
 * - Clearly separates official government URLs from illustrative demo records.
 * - Highlights stale (>180 days), incomplete, conflicting, unavailable, and superseded rows.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AFFILIATION_BODIES,
  DEFAULT_AS_OF_DATE,
  ILLUSTRATIVE_ITI_RECORDS,
  INITIAL_DEMO_REPORTS,
  MANAGEMENT_TYPES,
  MAX_COMPARISON_ITEMS,
  OFFICIAL_SOURCE_REFERENCES,
  REPORT_CATEGORIES,
  REQUIRED_DOCUMENTS_CHECKLIST,
  VERIFICATION_STATUSES,
  VERIFICATION_STEPS,
} from './catalog.js';
import {
  buildComparisonMatrix,
  computeEquipmentRatio,
  computeSanctionedSeats,
  evaluateFreshness,
  filterItiRecords,
  getEffectiveStatus,
  getSourceById,
  getStatusMeta,
  resolveAuthoritiesForState,
  summarizeDataHealth,
} from './engine.js';
import { safeHttpUrl, validateInstituteCodeInput } from './privacy.js';
import { loadReportDraft } from './storage.js';
import { getCopy, ITI_GLOSSARY, SUPPORTED_LOCALES } from './translations.js';
import ReportDiscrepancyFlow from './ReportDiscrepancyFlow.jsx';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import './workspace.css';

const TAB_KEYS = ['compare', 'workshop', 'apprenticeship', 'authority', 'report', 'glossary'];

function statusBadgeClass(statusId) {
  if (statusId === 'verified') return 'iti-badge iti-badge--verified';
  if (statusId === 'conflicting' || statusId === 'unavailable') {
    return 'iti-badge iti-badge--danger';
  }
  if (statusId === 'superseded') return 'iti-badge iti-badge--superseded';
  return 'iti-badge iti-badge--warning';
}

function formatManagementLabel(managementId) {
  return MANAGEMENT_TYPES.find((m) => m.id === managementId)?.label || managementId;
}

function formatAffiliationLabel(affiliationId) {
  return AFFILIATION_BODIES.find((a) => a.id === affiliationId)?.label || affiliationId;
}

function buildInitialDraft(asOfDate) {
  return {
    recordId: ILLUSTRATIVE_ITI_RECORDS[0].id,
    instituteCode: ILLUSTRATIVE_ITI_RECORDS[0].instituteCode,
    categoryId: REPORT_CATEGORIES[0].id,
    observedAt: asOfDate,
    summary: '',
    evidenceDescription: '',
    referenceNote: '',
    officialStatus: 'not_submitted_local_draft',
  };
}

export default function ItiTradeAffiliationVerification({
  initialLoadState = 'ready',
  asOfDate = DEFAULT_AS_OF_DATE,
  records = ILLUSTRATIVE_ITI_RECORDS,
}) {
  const [locale, setLocale] = useState('en');
  const [activeTab, setActiveTab] = useState('compare');
  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [simulateOffline, setSimulateOffline] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    state: 'all',
    district: 'all',
    managementType: 'all',
    affiliationBody: 'all',
    status: 'all',
    includeSuperseded: false,
  });

  const [codeLookup, setCodeLookup] = useState('');
  const [compareIds, setCompareIds] = useState([
    'iti-mh-pune-elec',
    'iti-mh-pune-fitter',
  ]);
  const [localReports, setLocalReports] = useState(INITIAL_DEMO_REPORTS);
  const [draft, setDraft] = useState(() => {
    const saved = loadReportDraft();
    return saved?.draft || buildInitialDraft(asOfDate);
  });

  const tabRefs = useRef([]);
  const copy = getCopy(locale);
  const effectiveOffline = !isOnline || simulateOffline;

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

  const allStates = useMemo(
    () => Array.from(new Set(records.map((r) => r.state))).sort(),
    [records],
  );

  const availableDistricts = useMemo(() => {
    const scoped =
      filters.state === 'all' ? records : records.filter((r) => r.state === filters.state);
    return Array.from(new Set(scoped.map((r) => r.district))).sort();
  }, [records, filters.state]);

  const codeLookupCheck = useMemo(
    () => validateInstituteCodeInput(codeLookup),
    [codeLookup],
  );

  const filteredRecords = useMemo(
    () => filterItiRecords(records, filters, asOfDate),
    [records, filters, asOfDate],
  );

  const comparisonItems = useMemo(
    () => buildComparisonMatrix(records, compareIds, asOfDate),
    [records, compareIds, asOfDate],
  );

  const health = useMemo(() => summarizeDataHealth(records, asOfDate), [records, asOfDate]);

  const authorityGroups = useMemo(
    () => resolveAuthoritiesForState(filters.state === 'all' ? '' : filters.state),
    [filters.state],
  );

  function resetFilters() {
    setFilters({
      search: '',
      state: 'all',
      district: 'all',
      managementType: 'all',
      affiliationBody: 'all',
      status: 'all',
      includeSuperseded: false,
    });
    setCodeLookup('');
  }

  function toggleCompare(recordId) {
    setCompareIds((prev) => {
      if (prev.includes(recordId)) return prev.filter((id) => id !== recordId);
      if (prev.length >= MAX_COMPARISON_ITEMS) return [...prev.slice(1), recordId];
      return [...prev, recordId];
    });
  }

  function handleRetry() {
    setLoadState('loading');
    setRetryCount((c) => c + 1);
    window.setTimeout(() => setLoadState('ready'), 60);
  }

  function handleTabKeyDown(event, index) {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  function renderSourceLink(sourceId, fallbackLabel) {
    const src = getSourceById(sourceId);
    if (!src) return <span>{fallbackLabel || 'Source unavailable'}</span>;
    const href = safeHttpUrl(src.url);
    if (!href) return <span>{src.title}</span>;
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {src.title}
      </a>
    );
  }

  return (
    <main className="iti-workspace" data-as-of={asOfDate}>
      <div className="iti-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={copy.badge}
          badgeType="accent"
          title={copy.title}
          subtitle={copy.subtitle}
          align="left"
          maxWidth="840px"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'ITI Trade Affiliation Verification' },
          ]}
        >
          <div className="iti-header-controls">
            <label htmlFor="iti-locale" className="iti-sr-only">
              Display language
            </label>
            <select
              id="iti-locale"
              className="iti-select-compact"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="iti-btn iti-btn--small"
              onClick={() => setSimulateOffline((v) => !v)}
              aria-pressed={simulateOffline}
            >
              {simulateOffline ? 'Exit offline preview' : 'Preview offline mode'}
            </button>
            <button
              type="button"
              className="iti-btn iti-btn--small"
              onClick={() => setLoadState('error')}
            >
              Preview error state
            </button>
          </div>
        </StandardPageHeader>

        <div className="iti-callout iti-callout--disclaimer" role="note">
          <strong>Important:</strong> {copy.disclaimer}
        </div>

        {effectiveOffline && (
          <div className="iti-callout iti-callout--warning" role="status" aria-live="polite">
            {copy.offlineBanner}
          </div>
        )}

        <div className="iti-callout iti-callout--demo" role="note">
          <strong>Data provenance (as of {asOfDate}):</strong> {copy.demoNotice}
        </div>

        <section className="iti-health-strip" aria-label="Source freshness summary">
          <div className="iti-health-tile">
            <span className="iti-health-num">{health.totalActive}</span>
            <span className="iti-health-label">Active demo records</span>
          </div>
          <div className="iti-health-tile iti-health-tile--ok">
            <span className="iti-health-num">{health.verified}</span>
            <span className="iti-health-label">Verified (≤180d)</span>
          </div>
          <div className="iti-health-tile iti-health-tile--warn">
            <span className="iti-health-num">{health.stale + health.incomplete}</span>
            <span className="iti-health-label">Stale or incomplete</span>
          </div>
          <div className="iti-health-tile iti-health-tile--danger">
            <span className="iti-health-num">{health.conflicting + health.unavailable}</span>
            <span className="iti-health-label">Conflicting or unavailable</span>
          </div>
        </section>

        {loadState === 'loading' && (
          <LoadingState
            title="Loading ITI affiliation directory"
            message="Checking bundled official references and illustrative trade records..."
          />
        )}

        {loadState === 'error' && (
          <ErrorState
            title="Unable to load live verification feed"
            message="External DGT or State Directorate data could not be reached. Bundled official links remain available below."
            errorCode="ITI_SOURCE_UNAVAILABLE"
            onRetry={handleRetry}
            retryLabel="Retry loading directory"
            retryCount={retryCount}
            fallbackContent={
              <div className="iti-fallback-links">
                <p>Verify directly on official government portals:</p>
                <a
                  href="https://affiliation-dgt.skillindiadigital.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  DGT ITI Affiliation Portal
                </a>{' '}
                ·{' '}
                <a
                  href="https://www.apprenticeshipindia.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Apprenticeship India (NAPS)
                </a>
              </div>
            }
          />
        )}

        {loadState === 'ready' && (
          <>
            <div className="iti-tablist" role="tablist" aria-label="ITI verification sections">
              {TAB_KEYS.map((key, idx) => (
                <button
                  key={key}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`iti-tab-${key}`}
                  aria-selected={activeTab === key}
                  aria-controls={`iti-panel-${key}`}
                  tabIndex={activeTab === key ? 0 : -1}
                  className={`iti-tab ${activeTab === key ? 'iti-tab--active' : ''}`}
                  onClick={() => setActiveTab(key)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  {copy.tabs[key]}
                </button>
              ))}
            </div>

            {['compare', 'workshop', 'apprenticeship'].includes(activeTab) && (
              <section className="iti-filters" aria-label="Filter ITI records">
                <div className="iti-filter-grid">
                  <div className="iti-field">
                    <label htmlFor="iti-search">Search institute, trade, or code</label>
                    <input
                      id="iti-search"
                      type="search"
                      value={filters.search}
                      onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                      placeholder="Electrician, Pune, COPA..."
                    />
                  </div>
                  <div className="iti-field">
                    <label htmlFor="iti-state">State / UT</label>
                    <select
                      id="iti-state"
                      value={filters.state}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, state: e.target.value, district: 'all' }))
                      }
                    >
                      <option value="all">All states ({allStates.length})</option>
                      {allStates.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="iti-field">
                    <label htmlFor="iti-district">District</label>
                    <select
                      id="iti-district"
                      value={filters.district}
                      onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value }))}
                    >
                      <option value="all">All districts</option>
                      {availableDistricts.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="iti-field">
                    <label htmlFor="iti-management">Department / management</label>
                    <select
                      id="iti-management"
                      value={filters.managementType}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, managementType: e.target.value }))
                      }
                    >
                      <option value="all">All types</option>
                      {MANAGEMENT_TYPES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="iti-field">
                    <label htmlFor="iti-affiliation">Affiliation body</label>
                    <select
                      id="iti-affiliation"
                      value={filters.affiliationBody}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, affiliationBody: e.target.value }))
                      }
                    >
                      <option value="all">NCVT &amp; SCVT</option>
                      {AFFILIATION_BODIES.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="iti-field">
                    <label htmlFor="iti-status">Verification status</label>
                    <select
                      id="iti-status"
                      value={filters.status}
                      onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                    >
                      <option value="all">All active statuses</option>
                      {VERIFICATION_STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.glyph} {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="iti-filter-footer">
                  <label className="iti-checkbox">
                    <input
                      type="checkbox"
                      checked={filters.includeSuperseded}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, includeSuperseded: e.target.checked }))
                      }
                    />
                    Include superseded (archived) affiliation orders
                  </label>
                  <div className="iti-code-check">
                    <label htmlFor="iti-code-validator" className="iti-sr-only">
                      Check public institute code format
                    </label>
                    <input
                      id="iti-code-validator"
                      type="text"
                      value={codeLookup}
                      onChange={(e) => setCodeLookup(e.target.value)}
                      placeholder="Validate MIS code format (public only)"
                      aria-invalid={!codeLookupCheck.valid}
                    />
                    {codeLookup && !codeLookupCheck.valid && (
                      <span className="iti-error" role="alert">
                        {codeLookupCheck.warning}
                      </span>
                    )}
                    {codeLookup && codeLookupCheck.valid && (
                      <span className="iti-ok-text">
                        Valid public code format: {codeLookupCheck.normalized}
                      </span>
                    )}
                  </div>
                  <button type="button" className="iti-btn iti-btn--small" onClick={resetFilters}>
                    Reset filters
                  </button>
                </div>
              </section>
            )}

            <div
              role="tabpanel"
              id={`iti-panel-${activeTab}`}
              aria-labelledby={`iti-tab-${activeTab}`}
              className="iti-tabpanel"
            >
              {activeTab === 'compare' && (
                <section className="iti-section">
                  {filteredRecords.length === 0 ? (
                    <EmptyState
                      title="No matching ITI trade records"
                      message="No illustrative records match your current filters. Clear filters to see all jurisdictions."
                      actionLabel="Reset filters"
                      onAction={resetFilters}
                    />
                  ) : (
                    <>
                      <div className="iti-card-grid">
                        {filteredRecords.map((rec) => {
                          const effStatus = getEffectiveStatus(rec, asOfDate);
                          const statusMeta = getStatusMeta(effStatus);
                          const freshness = evaluateFreshness(rec.lastVerifiedAt, asOfDate);
                          const seats = computeSanctionedSeats(rec);
                          const isSelected = compareIds.includes(rec.id);
                          return (
                            <article key={rec.id} className="iti-record-card">
                              <div className="iti-record-top">
                                <span className={statusBadgeClass(effStatus)}>
                                  <span aria-hidden="true">{statusMeta.glyph}</span>{' '}
                                  {statusMeta.label}
                                </span>
                                <span className="iti-tag">Illustrative demo</span>
                              </div>
                              <h3>{rec.instituteName}</h3>
                              <p className="iti-trade-line">{rec.tradeName}</p>
                              <dl className="iti-dl">
                                <div>
                                  <dt>Jurisdiction</dt>
                                  <dd>
                                    {rec.district}, {rec.state}
                                  </dd>
                                </div>
                                <div>
                                  <dt>Public Code</dt>
                                  <dd>{rec.instituteCode}</dd>
                                </div>
                                <div>
                                  <dt>Management</dt>
                                  <dd>{formatManagementLabel(rec.managementType)}</dd>
                                </div>
                                <div>
                                  <dt>Affiliation</dt>
                                  <dd>
                                    {formatAffiliationLabel(rec.affiliationBody)} ·{' '}
                                    {rec.affiliatedUnits} unit(s) (
                                    {seats !== null ? `${seats} seats` : 'Seats undisclosed'})
                                  </dd>
                                </div>
                                <div>
                                  <dt>Last Checked</dt>
                                  <dd>
                                    {rec.lastVerifiedAt} — {freshness.label}
                                  </dd>
                                </div>
                                <div>
                                  <dt>Official Sources</dt>
                                  <dd>
                                    {renderSourceLink(rec.sourceId)} ·{' '}
                                    {renderSourceLink(rec.stateSourceId)}
                                  </dd>
                                </div>
                              </dl>
                              {rec.conflictNote && (
                                <p className="iti-note-warn">
                                  <strong>Notice:</strong> {rec.conflictNote}
                                </p>
                              )}
                              <div className="iti-record-actions">
                                <button
                                  type="button"
                                  className={`iti-btn iti-btn--small ${isSelected ? 'iti-btn--primary' : ''}`}
                                  onClick={() => toggleCompare(rec.id)}
                                  aria-pressed={isSelected}
                                >
                                  {isSelected ? 'Selected for compare' : 'Add to compare'}
                                </button>
                                <button
                                  type="button"
                                  className="iti-btn iti-btn--small iti-btn--ghost"
                                  onClick={() => {
                                    setDraft((prev) => ({
                                      ...prev,
                                      recordId: rec.id,
                                      instituteCode: rec.instituteCode,
                                    }));
                                    setActiveTab('report');
                                  }}
                                >
                                  Report mismatch
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>

                      <div className="iti-card iti-compare-box">
                        <h3>
                          Side-by-Side Comparison ({comparisonItems.length}/{MAX_COMPARISON_ITEMS})
                        </h3>
                        {comparisonItems.length === 0 ? (
                          <p className="iti-muted">
                            Select up to {MAX_COMPARISON_ITEMS} ITI trade records above to compare
                            affiliation status, workshop disclosures, and apprenticeship postings.
                          </p>
                        ) : (
                          <div className="iti-table-wrap">
                            <table className="iti-table">
                              <caption className="iti-sr-only">
                                Side-by-side comparison of selected ITI trade records
                              </caption>
                              <thead>
                                <tr>
                                  <th scope="col">Field</th>
                                  {comparisonItems.map((item) => (
                                    <th scope="col" key={item.id}>
                                      {item.instituteName}
                                      <div className="iti-th-sub">{item.tradeName}</div>
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <th scope="row">Status</th>
                                  {comparisonItems.map((item) => (
                                    <td key={item.id}>
                                      <span className={statusBadgeClass(item.effectiveStatus)}>
                                        <span aria-hidden="true">{item.statusMeta.glyph}</span>{' '}
                                        {item.statusMeta.label}
                                      </span>
                                    </td>
                                  ))}
                                </tr>
                                <tr>
                                  <th scope="row">Jurisdiction</th>
                                  {comparisonItems.map((item) => (
                                    <td key={item.id}>
                                      {item.district}, {item.state}
                                    </td>
                                  ))}
                                </tr>
                                <tr>
                                  <th scope="row">Affiliation &amp; Units</th>
                                  {comparisonItems.map((item) => (
                                    <td key={item.id}>
                                      {formatAffiliationLabel(item.affiliationBody)} ·{' '}
                                      {item.affiliatedUnits} unit(s) /{' '}
                                      {item.sanctionedSeats ?? '—'} seats
                                    </td>
                                  ))}
                                </tr>
                                <tr>
                                  <th scope="row">Workshop Equipment</th>
                                  {comparisonItems.map((item) => (
                                    <td key={item.id}>
                                      {item.equipmentRatio !== null
                                        ? `${item.equipmentRatio}% disclosed`
                                        : 'Undisclosed / unavailable'}
                                    </td>
                                  ))}
                                </tr>
                                <tr>
                                  <th scope="row">Apprenticeship Seats</th>
                                  {comparisonItems.map((item) => (
                                    <td key={item.id}>
                                      {item.apprenticeshipSeats !== null
                                        ? `${item.apprenticeshipSeats} published (${item.apprenticeshipStatus})`
                                        : 'Not published / unavailable'}
                                    </td>
                                  ))}
                                </tr>
                                <tr>
                                  <th scope="row">Last Verified Date</th>
                                  {comparisonItems.map((item) => (
                                    <td key={item.id}>
                                      {item.lastVerifiedAt}
                                      <div className="iti-th-sub">{item.freshness.label}</div>
                                    </td>
                                  ))}
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </section>
              )}

              {activeTab === 'workshop' && (
                <section className="iti-section" aria-labelledby="iti-workshop-heading">
                  <div className="iti-section-head">
                    <h2 id="iti-workshop-heading">Workshop Equipment Disclosures</h2>
                    <p className="iti-muted">
                      Compares reported essential tools against illustrative DGT/Bharat Skills
                      minimum norms. Physical condition and calibration must be verified during an
                      institute visit or inspection notice check.
                    </p>
                  </div>
                  {filteredRecords.length === 0 ? (
                    <EmptyState
                      title="No workshop records match filters"
                      message="Reset filters to inspect workshop disclosures across jurisdictions."
                      actionLabel="Reset filters"
                      onAction={resetFilters}
                    />
                  ) : (
                    <div className="iti-table-wrap">
                      <table className="iti-table">
                        <caption className="iti-sr-only">
                          Workshop equipment disclosure table
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">Institute &amp; Trade</th>
                            <th scope="col">Disclosure Status</th>
                            <th scope="col">Essential Items Reported</th>
                            <th scope="col">Safety / Inspection Note</th>
                            <th scope="col">Official Tool Norm</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredRecords.map((rec) => {
                            const we = rec.workshopEquipment;
                            const ratio = computeEquipmentRatio(we);
                            return (
                              <tr key={rec.id}>
                                <th scope="row">
                                  {rec.instituteName}
                                  <div className="iti-th-sub">
                                    {rec.tradeName} · {rec.district}
                                  </div>
                                </th>
                                <td>
                                  <span className="iti-tag">{we.disclosureStatus}</span>
                                  {we.lastEquipmentCheckDate && (
                                    <div className="iti-th-sub">
                                      Checked: {we.lastEquipmentCheckDate}
                                    </div>
                                  )}
                                </td>
                                <td>
                                  {ratio !== null
                                    ? `${we.essentialItemsReported} / ${we.essentialItemsRequired} (${ratio}%)`
                                    : 'Unavailable / undisclosed'}
                                </td>
                                <td>{we.safetyComplianceNote}</td>
                                <td>{renderSourceLink('src-bharatskills')}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'apprenticeship' && (
                <section className="iti-section" aria-labelledby="iti-app-heading">
                  <div className="iti-section-head">
                    <h2 id="iti-app-heading">Published Apprenticeship Seat Verification</h2>
                    <p className="iti-muted">
                      ITI trade admission does <strong>not</strong> guarantee an apprenticeship
                      seat. Always verify live openings, establishment identity, and minimum
                      stipend notifications directly on{' '}
                      <a
                        href="https://www.apprenticeshipindia.gov.in"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Apprenticeship India (NAPS)
                      </a>
                      .
                    </p>
                  </div>
                  {filteredRecords.length === 0 ? (
                    <EmptyState
                      title="No apprenticeship records match filters"
                      message="Reset filters to view published apprenticeship disclosures."
                      actionLabel="Reset filters"
                      onAction={resetFilters}
                    />
                  ) : (
                    <div className="iti-card-grid">
                      {filteredRecords.map((rec) => {
                        const ap = rec.apprenticeship;
                        const freshness = ap.lastPostedAt
                          ? evaluateFreshness(ap.lastPostedAt, asOfDate)
                          : null;
                        const href = safeHttpUrl(ap.portalUrl);
                        return (
                          <article key={rec.id} className="iti-record-card">
                            <h3>{rec.instituteName}</h3>
                            <p className="iti-trade-line">
                              {rec.tradeName} · {rec.district}, {rec.state}
                            </p>
                            <dl className="iti-dl">
                              <div>
                                <dt>Published Seats (demo)</dt>
                                <dd>
                                  {ap.publishedSeats !== null
                                    ? `${ap.publishedSeats} seat(s)`
                                    : 'Not published / unavailable'}
                                </dd>
                              </div>
                              <div>
                                <dt>Active Establishments</dt>
                                <dd>
                                  {ap.activeEstablishments !== null
                                    ? ap.activeEstablishments
                                    : 'Unknown'}
                                </dd>
                              </div>
                              <div>
                                <dt>Posting Status</dt>
                                <dd>{ap.postingStatus}</dd>
                              </div>
                              <div>
                                <dt>Last Posted Date</dt>
                                <dd>
                                  {ap.lastPostedAt
                                    ? `${ap.lastPostedAt} (${freshness?.label})`
                                    : 'Missing date'}
                                </dd>
                              </div>
                              <div>
                                <dt>Stipend &amp; Eligibility</dt>
                                <dd>{ap.stipendNote}</dd>
                              </div>
                            </dl>
                            {href && (
                              <a
                                className="iti-btn iti-btn--small"
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Verify on Apprenticeship India ↗
                              </a>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'authority' && (
                <section className="iti-section" aria-labelledby="iti-auth-heading">
                  <div className="iti-section-head">
                    <h2 id="iti-auth-heading">
                      Who Regulates What, Required Steps &amp; Documents
                    </h2>
                    <p className="iti-muted">
                      Authorities differ across NCVT/SCVT affiliation, state admissions, and
                      apprenticeship oversight. Use the state filter or browse all listed portals.
                    </p>
                  </div>

                  <div className="iti-card">
                    <h3>5-Step Verification Workflow</h3>
                    <ol className="iti-steps-list">
                      {VERIFICATION_STEPS.map((st) => (
                        <li key={st.step}>
                          <strong>{st.title}</strong>
                          <p>{st.plainLanguage}</p>
                          <span className="iti-muted">
                            Official reference: {renderSourceLink(st.sourceId)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="iti-card">
                    <h3>Documents to Keep Ready</h3>
                    <ul className="iti-doc-list">
                      {REQUIRED_DOCUMENTS_CHECKLIST.map((doc) => (
                        <li key={doc.id}>
                          <strong>{doc.title}</strong> — {doc.purpose}{' '}
                          <span className="iti-tag">{doc.requiredFor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="iti-card">
                    <h3>National &amp; State Authorities</h3>
                    <div className="iti-table-wrap">
                      <table className="iti-table">
                        <thead>
                          <tr>
                            <th scope="col">Tier / State</th>
                            <th scope="col">Department</th>
                            <th scope="col">Scope</th>
                            <th scope="col">Official Links</th>
                            <th scope="col">Last Verified</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...authorityGroups.national, ...authorityGroups.state].map((auth) => (
                            <tr key={auth.id}>
                              <th scope="row">
                                {auth.tier === 'national' ? 'National' : auth.state}
                              </th>
                              <td>{auth.department}</td>
                              <td>{auth.handles}</td>
                              <td>
                                <a
                                  href={safeHttpUrl(auth.primaryUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Primary Portal ↗
                                </a>
                              </td>
                              <td>{auth.lastVerifiedAt}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="iti-card">
                    <h3>Complete Official Source Registry</h3>
                    <ul className="iti-link-list">
                      {OFFICIAL_SOURCE_REFERENCES.map((src) => (
                        <li key={src.id}>
                          <a
                            href={safeHttpUrl(src.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {src.title}
                          </a>{' '}
                          — {src.authority} ({src.jurisdiction}
                          {src.state ? `: ${src.state}` : ''}) · Last verified: {src.lastVerifiedAt}
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}

              {activeTab === 'report' && (
                <ReportDiscrepancyFlow
                  records={records}
                  existingReports={localReports}
                  draft={draft}
                  onDraftChange={setDraft}
                  onAddLocalReport={(entry) => setLocalReports((prev) => [entry, ...prev])}
                  asOfDate={asOfDate}
                />
              )}

              {activeTab === 'glossary' && (
                <section className="iti-section" aria-labelledby="iti-glossary-heading">
                  <div className="iti-section-head">
                    <h2 id="iti-glossary-heading">Plain-Language Glossary</h2>
                    <p className="iti-muted">
                      Key terms used in ITI affiliation orders, workshop norms, and apprenticeship
                      postings.
                    </p>
                  </div>
                  <dl className="iti-glossary-grid">
                    {ITI_GLOSSARY.map((item) => (
                      <div key={item.term} className="iti-card">
                        <dt className="iti-glossary-term">{item.term}</dt>
                        <dd>{item.plain}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
