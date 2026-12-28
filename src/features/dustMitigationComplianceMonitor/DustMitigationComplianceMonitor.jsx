/**
 * @file DustMitigationComplianceMonitor.jsx
 * @description Main accessible, responsive workspace for the Urban Construction
 * Dust Mitigation Inspection and Roadside Compliance Monitor (#6481).
 *
 * Reuses StandardPageHeader and AsyncStatePanel (LoadingState, EmptyState, ErrorState).
 * Strictly separates published official records from unverified citizen reports.
 */

import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_WARD_RECORDS,
  DEPARTMENT_OPTIONS,
  OFFICIAL_SOURCE_REFERENCES,
  RECORD_CATEGORIES,
  STALE_AFTER_DAYS,
  STATE_OPTIONS,
  VERIFICATION_STATUSES,
} from './catalog.js';
import {
  buildRecurringIssueGroups,
  filterWardRecords,
  groupSourcesByTier,
  splitOfficialAndCitizenRecords,
  summarizeMonitorMetrics,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { DUST_GLOSSARY, getCopy, SUPPORTED_LOCALES } from './translations.js';
import { AuthorityAndDraftSection, DustControlsGuideSection } from './NoticeAndDraftSection.jsx';
import './workspace.css';

const TAB_KEYS = ['monitor', 'controls', 'authority', 'sources', 'glossary'];

const INITIAL_FILTERS = {
  query: '',
  state: 'all',
  district: 'all',
  department: 'all',
  recordCategory: 'all',
  verificationStatus: 'all',
};

function getStatusBadgeClass(statusId) {
  const tone = VERIFICATION_STATUSES[statusId]?.tone || 'neutral';
  if (tone === 'verified') return 'dcm-badge dcm-badge--verified';
  if (tone === 'danger') return 'dcm-badge dcm-badge--danger';
  if (tone === 'warning') return 'dcm-badge dcm-badge--warning';
  if (tone === 'superseded') return 'dcm-badge dcm-badge--superseded';
  return 'dcm-badge dcm-badge--neutral';
}

function getCategoryLabel(categoryId) {
  const match = RECORD_CATEGORIES[String(categoryId || '').toUpperCase()];
  return match ? match.label : categoryId;
}

function WardRecordCard({ record }) {
  const statusMeta = VERIFICATION_STATUSES[record.freshness.effectiveStatus] || VERIFICATION_STATUSES.incomplete;
  const safeUrl = safeHttpUrl(record.sourceUrl);
  const isCitizen = record.recordCategory === 'citizen_report';

  return (
    <article
      className={`dcm-card${isCitizen ? ' dcm-card--citizen' : ''}`}
      data-record-kind={isCitizen ? 'citizen_unverified' : 'official_demo'}
    >
      <div className="dcm-card__top">
        <span className="dcm-badge dcm-badge--category">{getCategoryLabel(record.recordCategory)}</span>
        <span className={getStatusBadgeClass(record.freshness.effectiveStatus)}>
          <span aria-hidden="true">{statusMeta.symbol}</span> {statusMeta.label}
        </span>
        {record.version && <span className="dcm-chip">{record.version}</span>}
        <span className="dcm-chip">Sample / Demo</span>
      </div>

      <h3 className="dcm-card__title">{record.title}</h3>
      <p className="dcm-card__body">{record.summary}</p>

      <dl className="dcm-dl">
        <div>
          <dt>Location</dt>
          <dd>
            {record.ward} · {record.corridor} ({record.district}, {record.state})
          </dd>
        </div>
        <div>
          <dt>Authority / Origin</dt>
          <dd>{record.authorityName}</dd>
        </div>
        <div>
          <dt>Dates</dt>
          <dd>
            Published: {record.publishedAt || 'Missing'} · Last verified:{' '}
            {isCitizen ? 'Not verified (citizen report)' : record.lastVerifiedAt || 'Missing'}
          </dd>
        </div>
        {record.inspectionOutcome && (
          <div>
            <dt>Inspection status</dt>
            <dd>{record.inspectionOutcome.replace(/_/g, ' ')}</dd>
          </div>
        )}
        {record.actionStatus && (
          <div>
            <dt>Action status</dt>
            <dd>{record.actionStatus.replace(/_/g, ' ')}</dd>
          </div>
        )}
      </dl>

      <p className="dcm-reason">{record.freshness.reason}</p>

      <div className="dcm-card__footer">
        {isCitizen ? (
          <span className="dcm-unverified-tag">
            Not an official finding — requires authority verification
          </span>
        ) : safeUrl ? (
          <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="dcm-link">
            Official portal reference
          </a>
        ) : (
          <span className="dcm-muted">Source link unavailable — check directly with authority</span>
        )}
        <span className="dcm-date">Issue key: {record.linkedIssueKey}</span>
      </div>
    </article>
  );
}

export default function DustMitigationComplianceMonitor({
  initialRecords = DEMO_WARD_RECORDS,
  initialSources = OFFICIAL_SOURCE_REFERENCES,
  initialAsOfDate = DEFAULT_AS_OF_DATE,
  initialViewState = 'ready',
}) {
  const [locale, setLocale] = useState('en');
  const [activeTab, setActiveTab] = useState('monitor');
  const [asOfDate, setAsOfDate] = useState(initialAsOfDate);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [viewState, setViewState] = useState(initialViewState);
  const tabRefs = useRef([]);

  const copy = useMemo(() => getCopy(locale), [locale]);

  const districtChoices = useMemo(() => {
    if (filters.state === 'all') {
      return Array.from(new Set(initialRecords.map((r) => r.district))).sort();
    }
    const stateObj = STATE_OPTIONS.find((s) => s.code === filters.state);
    return stateObj ? stateObj.districts : [];
  }, [filters.state, initialRecords]);

  const filteredRecords = useMemo(
    () => filterWardRecords(initialRecords, filters, asOfDate),
    [initialRecords, filters, asOfDate],
  );

  const { officialRecords, citizenRecords } = useMemo(
    () => splitOfficialAndCitizenRecords(filteredRecords),
    [filteredRecords],
  );

  const metrics = useMemo(
    () => summarizeMonitorMetrics(filteredRecords, asOfDate),
    [filteredRecords, asOfDate],
  );

  const recurringGroups = useMemo(
    () => buildRecurringIssueGroups(filteredRecords, asOfDate),
    [filteredRecords, asOfDate],
  );

  const sourceGroups = useMemo(
    () => groupSourcesByTier(initialSources, asOfDate),
    [initialSources, asOfDate],
  );

  const staleSourceCount = useMemo(
    () =>
      sourceGroups.reduce(
        (sum, group) => sum + group.sources.filter((s) => s.freshness.isStale || s.freshness.isUnavailable).length,
        0,
      ),
    [sourceGroups],
  );

  function handleTabKeyDown(event, index) {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const nextKey = TAB_KEYS[nextIndex];
      setActiveTab(nextKey);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  function handlePrint() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  return (
    <div className="dcm-page">
      <div className="dcm-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText="Issue #6481 · Demo Data"
          badgeType="warning"
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: copy.title },
          ]}
          title={copy.title}
          subtitle={copy.subtitle}
        >
          <div className="dcm-toolbar">
            <label className="dcm-inline-control" htmlFor="dcm-locale-select">
              <span>{copy.controls.language}:</span>
              <select
                id="dcm-locale-select"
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

            <label className="dcm-inline-control" htmlFor="dcm-asof-date">
              <span>{copy.controls.asOfDate}:</span>
              <input
                id="dcm-asof-date"
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
              />
            </label>

            <button type="button" className="dcm-btn" onClick={handlePrint}>
              {copy.controls.print}
            </button>
          </div>
        </StandardPageHeader>

        <div className="dcm-callout dcm-callout--warning" role="note">
          <p>{copy.demoBanner}</p>
          <p className="dcm-callout__secondary">{copy.nonOfficialWarning}</p>
          <p className="dcm-related-links">
            Related tools:{' '}
            <Link to="/learn/construction-dust-control-hub">Construction Dust Control Hub</Link>
            {' · '}
            <Link to="/learn/construction-site-observations">Construction-Site Observations Log</Link>
          </p>
        </div>

        {staleSourceCount > 0 && (
          <div className="dcm-callout dcm-callout--danger" role="alert">
            <strong>Source freshness alert:</strong> {staleSourceCount} official source reference(s) are stale
            (&gt;{STALE_AFTER_DAYS} days since last verification as of {asOfDate}) or unavailable. Confirm active
            rules directly with the issuing government agency.
          </div>
        )}

        <div className="dcm-tablist" role="tablist" aria-label="Dust compliance monitor sections">
          {TAB_KEYS.map((key, index) => (
            <button
              key={key}
              id={`dcm-tab-${key}`}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              aria-controls={`dcm-panel-${key}`}
              tabIndex={activeTab === key ? 0 : -1}
              className={`dcm-tab${activeTab === key ? ' dcm-tab--active' : ''}`}
              onClick={() => setActiveTab(key)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {copy.tabs[key]}
            </button>
          ))}
        </div>

        {activeTab === 'monitor' && (
          <div id="dcm-panel-monitor" role="tabpanel" aria-labelledby="dcm-tab-monitor" className="dcm-stack">
            <section className="dcm-metrics" aria-label="Summary metrics">
              <div className="dcm-metric">
                <span className="dcm-metric__value">{metrics.siteNotices}</span>
                <span className="dcm-metric__label">{copy.metrics.officialNotices}</span>
              </div>
              <div className="dcm-metric">
                <span className="dcm-metric__value">{metrics.officialInspections}</span>
                <span className="dcm-metric__label">{copy.metrics.officialInspections}</span>
              </div>
              <div className="dcm-metric">
                <span className="dcm-metric__value">{metrics.correctiveActions}</span>
                <span className="dcm-metric__label">{copy.metrics.correctiveActions}</span>
              </div>
              <div className="dcm-metric dcm-metric--citizen">
                <span className="dcm-metric__value">{metrics.unverifiedCitizenReports}</span>
                <span className="dcm-metric__label">{copy.metrics.citizenReports}</span>
              </div>
              <div className="dcm-metric dcm-metric--attention">
                <span className="dcm-metric__value">{metrics.staleOrFlagged}</span>
                <span className="dcm-metric__label">{copy.metrics.staleOrAttention}</span>
              </div>
            </section>

            <section className="dcm-section" aria-label="Filter ward records">
              <div className="dcm-filter-grid">
                <div className="dcm-field">
                  <label htmlFor="dcm-search">{copy.filters.searchLabel}</label>
                  <input
                    id="dcm-search"
                    type="search"
                    value={filters.query}
                    placeholder={copy.filters.searchPlaceholder}
                    onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                  />
                </div>

                <div className="dcm-field">
                  <label htmlFor="dcm-filter-state">{copy.filters.stateLabel}</label>
                  <select
                    id="dcm-filter-state"
                    value={filters.state}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, state: e.target.value, district: 'all' }))
                    }
                  >
                    <option value="all">{copy.filters.allStates}</option>
                    {STATE_OPTIONS.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dcm-field">
                  <label htmlFor="dcm-filter-district">{copy.filters.districtLabel}</label>
                  <select
                    id="dcm-filter-district"
                    value={filters.district}
                    onChange={(e) => setFilters((prev) => ({ ...prev, district: e.target.value }))}
                  >
                    <option value="all">{copy.filters.allDistricts}</option>
                    {districtChoices.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dcm-field">
                  <label htmlFor="dcm-filter-department">{copy.filters.departmentLabel}</label>
                  <select
                    id="dcm-filter-department"
                    value={filters.department}
                    onChange={(e) => setFilters((prev) => ({ ...prev, department: e.target.value }))}
                  >
                    <option value="all">{copy.filters.allDepartments}</option>
                    {DEPARTMENT_OPTIONS.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dcm-field">
                  <label htmlFor="dcm-filter-category">{copy.filters.categoryLabel}</label>
                  <select
                    id="dcm-filter-category"
                    value={filters.recordCategory}
                    onChange={(e) => setFilters((prev) => ({ ...prev, recordCategory: e.target.value }))}
                  >
                    <option value="all">{copy.filters.allCategories}</option>
                    {Object.values(RECORD_CATEGORIES).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dcm-field">
                  <label htmlFor="dcm-filter-status">{copy.filters.statusLabel}</label>
                  <select
                    id="dcm-filter-status"
                    value={filters.verificationStatus}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, verificationStatus: e.target.value }))
                    }
                  >
                    <option value="all">{copy.filters.allStatuses}</option>
                    {Object.values(VERIFICATION_STATUSES).map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="dcm-toolbar">
                <button
                  type="button"
                  className="dcm-btn"
                  onClick={() => {
                    setFilters(INITIAL_FILTERS);
                    setViewState('ready');
                  }}
                >
                  {copy.filters.reset}
                </button>
                <button
                  type="button"
                  className="dcm-btn"
                  onClick={() => setViewState('loading')}
                >
                  {copy.controls.simulateLoading}
                </button>
                <button
                  type="button"
                  className="dcm-btn"
                  onClick={() => setViewState('error')}
                >
                  {copy.controls.simulateError}
                </button>
              </div>
            </section>

            {viewState === 'loading' && (
              <LoadingState title={copy.loading.title} message={copy.loading.message} />
            )}

            {viewState === 'error' && (
              <ErrorState
                title={copy.error.title}
                message={copy.error.message}
                errorCode="FEED_OFFLINE_DEMO"
                retryLabel={copy.controls.retry}
                onRetry={() => setViewState('ready')}
              />
            )}

            {viewState === 'ready' && filteredRecords.length === 0 && (
              <EmptyState
                title={copy.empty.title}
                message={copy.empty.message}
                actionLabel={copy.filters.reset}
                onAction={() => setFilters(INITIAL_FILTERS)}
                provenanceNote="Official government portal references remain available under Official Sources & Rules."
              />
            )}

            {viewState === 'ready' && filteredRecords.length > 0 && (
              <>
                <section className="dcm-section" aria-labelledby="dcm-official-heading">
                  <h2 id="dcm-official-heading">{copy.sections.officialHeading}</h2>
                  <p className="dcm-muted">{copy.sections.officialNote}</p>
                  {officialRecords.length === 0 ? (
                    <p className="dcm-muted">No official notices, inspections, or corrective actions match the current filters.</p>
                  ) : (
                    <div className="dcm-card-grid">
                      {officialRecords.map((record) => (
                        <WardRecordCard key={record.id} record={record} />
                      ))}
                    </div>
                  )}
                </section>

                <section
                  className="dcm-section dcm-section--citizen"
                  aria-labelledby="dcm-citizen-heading"
                >
                  <h2 id="dcm-citizen-heading">{copy.sections.citizenHeading}</h2>
                  <p className="dcm-muted">{copy.sections.citizenNote}</p>
                  {citizenRecords.length === 0 ? (
                    <p className="dcm-muted">No unverified citizen reports match the current filters.</p>
                  ) : (
                    <div className="dcm-card-grid">
                      {citizenRecords.map((record) => (
                        <WardRecordCard key={record.id} record={record} />
                      ))}
                    </div>
                  )}
                </section>

                <section className="dcm-section" aria-labelledby="dcm-recurring-heading">
                  <h2 id="dcm-recurring-heading">{copy.sections.recurringHeading}</h2>
                  <p className="dcm-muted">{copy.sections.recurringNote}</p>
                  <div className="dcm-table-wrap">
                    <table className="dcm-table">
                      <thead>
                        <tr>
                          <th scope="col">Corridor / Ward</th>
                          <th scope="col">Official notices</th>
                          <th scope="col">Official inspections</th>
                          <th scope="col">Published actions</th>
                          <th scope="col">Unverified citizen reports</th>
                          <th scope="col">Violation status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recurringGroups.map((group) => (
                          <tr key={group.issueKey}>
                            <td>
                              <strong>{group.ward}</strong>
                              <div className="dcm-muted">
                                {group.corridor} ({group.district}, {group.state})
                              </div>
                            </td>
                            <td>{group.officialNotices.length}</td>
                            <td>{group.officialInspections.length}</td>
                            <td>{group.correctiveActions.length}</td>
                            <td>
                              {group.unverifiedCitizenReports.length}
                              {group.isRecurringCitizenPattern ? ' (recurring reports — unverified)' : ''}
                            </td>
                            <td>
                              <span className="dcm-badge dcm-badge--neutral">
                                <span aria-hidden="true">○</span>{' '}
                                {group.hasOfficialInspection
                                  ? 'Official inspection linked (demo)'
                                  : 'Not confirmed officially'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </div>
        )}

        {activeTab === 'controls' && (
          <div id="dcm-panel-controls" role="tabpanel" aria-labelledby="dcm-tab-controls">
            <DustControlsGuideSection asOfDate={asOfDate} />
          </div>
        )}

        {activeTab === 'authority' && (
          <div id="dcm-panel-authority" role="tabpanel" aria-labelledby="dcm-tab-authority">
            <AuthorityAndDraftSection asOfDate={asOfDate} />
          </div>
        )}

        {activeTab === 'sources' && (
          <div id="dcm-panel-sources" role="tabpanel" aria-labelledby="dcm-tab-sources" className="dcm-stack">
            <section className="dcm-section" aria-labelledby="dcm-sources-heading">
              <h2 id="dcm-sources-heading">Official Government Sources &amp; Statutory Rules</h2>
              <p className="dcm-muted">
                Every official source below shows its issuing authority, jurisdiction tier, publication/effective
                dates where applicable, and last-verified date (freshness checked against {asOfDate}).
              </p>

              {sourceGroups.map((group) => (
                <div key={group.id} className="dcm-source-group">
                  <h3>{group.label}</h3>
                  <div className="dcm-card-grid">
                    {group.sources.map((src) => {
                      const statusMeta =
                        VERIFICATION_STATUSES[src.freshness.effectiveStatus] || VERIFICATION_STATUSES.incomplete;
                      return (
                        <article key={src.id} className="dcm-card">
                          <div className="dcm-card__top">
                            <span className={getStatusBadgeClass(src.freshness.effectiveStatus)}>
                              <span aria-hidden="true">{statusMeta.symbol}</span> {statusMeta.label}
                            </span>
                            <span className="dcm-chip">{src.state === 'ALL' ? 'All India' : src.state}</span>
                          </div>
                          <h4 className="dcm-card__title">{src.title}</h4>
                          <p className="dcm-card__body">{src.summary}</p>
                          <dl className="dcm-dl">
                            <div>
                              <dt>Authority</dt>
                              <dd>{src.authority}</dd>
                            </div>
                            {src.publishedAt && (
                              <div>
                                <dt>Published</dt>
                                <dd>{src.publishedAt}</dd>
                              </div>
                            )}
                            {src.effectiveAt && (
                              <div>
                                <dt>Effective</dt>
                                <dd>{src.effectiveAt}</dd>
                              </div>
                            )}
                            <div>
                              <dt>Last verified</dt>
                              <dd>{src.lastVerifiedAt}</dd>
                            </div>
                          </dl>
                          <div className="dcm-card__footer">
                            {src.safeUrl ? (
                              <a
                                href={src.safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="dcm-link"
                              >
                                {src.safeUrl}
                              </a>
                            ) : (
                              <span className="dcm-muted">URL unavailable</span>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {activeTab === 'glossary' && (
          <div id="dcm-panel-glossary" role="tabpanel" aria-labelledby="dcm-tab-glossary">
            <section className="dcm-section" aria-labelledby="dcm-glossary-heading">
              <h2 id="dcm-glossary-heading">Plain-Language Glossary</h2>
              <div className="dcm-card-grid">
                {DUST_GLOSSARY.map((item) => (
                  <article key={item.term} className="dcm-card">
                    <h3 className="dcm-card__title">{item.term}</h3>
                    <p className="dcm-card__body">{item.plainMeaning}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
