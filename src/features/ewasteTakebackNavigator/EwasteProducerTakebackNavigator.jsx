/**
 * @file EwasteProducerTakebackNavigator.jsx
 * @description Main responsive, accessible workspace for the Public E-Waste
 * Producer Take-Back Obligation and Authorized Collection Route Navigator (#6478).
 *
 * Reuses StandardPageHeader and AsyncStatePanel (LoadingState, EmptyState, ErrorState).
 */

import { useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  AUDIENCE_PROFILES,
  CHANNEL_TYPES,
  DEFAULT_AS_OF_DATE,
  DEMO_COLLECTION_ROUTES,
  DEPARTMENT_VARIATIONS,
  OFFICIAL_SOURCE_REFERENCES,
  STALE_AFTER_DAYS,
  STATE_OPTIONS,
  VERIFICATION_STATUSES,
} from './catalog.js';
import {
  evaluateSourceFreshness,
  filterTakebackRoutes,
  summarizeDataHealth,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import {
  AuthorityNavigatorPanel,
  MisleadingClaimReportPanel,
  ReceiptAndRegistrationPanel,
} from './TakebackGuidancePanels.jsx';
import { EWASTE_GLOSSARY, getCopy, SUPPORTED_LOCALES } from './translations.js';
import './workspace.css';

const TAB_KEYS = ['navigator', 'routes', 'receipt', 'report', 'sources', 'glossary'];

const INITIAL_FILTERS = {
  query: '',
  audience: 'all',
  state: 'all',
  district: 'all',
  channelType: 'all',
  department: 'all',
  verificationStatus: 'all',
};

function badgeClass(status) {
  if (status === 'verified') return 'etn-badge etn-badge--verified';
  if (status === 'unavailable' || status === 'conflicting') return 'etn-badge etn-badge--danger';
  if (status === 'superseded') return 'etn-badge etn-badge--superseded';
  return 'etn-badge etn-badge--warning';
}

function channelLabel(id) {
  return CHANNEL_TYPES.find((c) => c.id === id)?.label || id;
}

export default function EwasteProducerTakebackNavigator({
  initialTab = 'navigator',
  initialState = 'ready',
  routesData = DEMO_COLLECTION_ROUTES,
  sourcesData = OFFICIAL_SOURCE_REFERENCES,
  asOfDate = DEFAULT_AS_OF_DATE,
}) {
  const [activeTab, setActiveTab] = useState(TAB_KEYS.includes(initialTab) ? initialTab : 'navigator');
  const [locale, setLocale] = useState('en');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState(initialState);
  const tabRefs = useRef([]);

  const copy = useMemo(() => getCopy(locale), [locale]);

  const districtOptions = useMemo(() => {
    const set = new Set();
    for (const r of routesData) {
      if (filters.state === 'all' || r.state === filters.state) {
        if (r.district) set.add(r.district);
      }
    }
    return Array.from(set).sort();
  }, [routesData, filters.state]);

  const filteredRoutes = useMemo(
    () => filterTakebackRoutes(routesData, filters, asOfDate),
    [routesData, filters, asOfDate],
  );

  const routeHealth = useMemo(
    () => summarizeDataHealth(routesData, asOfDate),
    [routesData, asOfDate],
  );

  const sourceHealth = useMemo(
    () => summarizeDataHealth(sourcesData, asOfDate),
    [sourcesData, asOfDate],
  );

  function handleTabKeyDown(event, index) {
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
  }

  function handleJumpToRoutes({ audience, state }) {
    setFilters({
      ...INITIAL_FILTERS,
      audience: audience || 'all',
      state: state && state !== 'All India' ? state : 'all',
    });
    setActiveTab('routes');
  }

  function updateFilter(key, value) {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'state') next.district = 'all';
      return next;
    });
  }

  return (
    <main className="etn-page">
      <div className="etn-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          title={copy.title}
          subtitle={copy.subtitle}
          badgeText={`${copy.asOfLabel}: ${asOfDate}`}
          badgeType="accent"
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'E-Waste Take-Back Navigator' },
          ]}
        >
          <div className="etn-toolbar">
            <label className="etn-inline-control" htmlFor="etn-locale-select">
              <span>{copy.languageLabel}:</span>
              <select
                id="etn-locale-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="etn-btn" onClick={() => window.print()}>
              {copy.printSummary}
            </button>
          </div>
        </StandardPageHeader>

        <section className="etn-alert etn-alert--info" role="note" aria-label={copy.disclaimerTitle}>
          <strong>{copy.disclaimerTitle}:</strong> {copy.disclaimerBody}
        </section>

        <div className="etn-metrics" aria-label={copy.dataHealthTitle}>
          <div className="etn-metric">
            <span className="etn-metric__value">{sourcesData.length}</span>
            <span className="etn-metric__label">Official portal sources</span>
          </div>
          <div className="etn-metric">
            <span className="etn-metric__value">{routeHealth.verified}</span>
            <span className="etn-metric__label">Verified sample routes</span>
          </div>
          <div className="etn-metric">
            <span className="etn-metric__value">{routeHealth.needsAttention}</span>
            <span className="etn-metric__label">Stale / flagged routes</span>
          </div>
          <div className="etn-metric">
            <span className="etn-metric__value">{sourceHealth.incomplete}</span>
            <span className="etn-metric__label">Partial-metadata sources</span>
          </div>
        </div>

        <div className="etn-tablist" role="tablist" aria-label="E-Waste navigator sections">
          {TAB_KEYS.map((key, index) => (
            <button
              key={key}
              id={`etn-tab-${key}`}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              aria-controls={`etn-panel-${key}`}
              tabIndex={activeTab === key ? 0 : -1}
              className={`etn-tab ${activeTab === key ? 'etn-tab--active' : ''}`}
              onClick={() => setActiveTab(key)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {copy.tabs[key]}
            </button>
          ))}
        </div>

        <div
          id={`etn-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`etn-tab-${activeTab}`}
          className="etn-panel"
        >
          {activeTab === 'navigator' && (
            <AuthorityNavigatorPanel onJumpToRoutes={handleJumpToRoutes} />
          )}

          {activeTab === 'routes' && (
            <div className="etn-stack">
              <section className="etn-card" aria-labelledby="etn-routes-filter-heading">
                <div className="etn-card-head">
                  <h2 id="etn-routes-filter-heading">
                    Sample Collection Route Directory (Illustrative Data)
                  </h2>
                  <button
                    type="button"
                    className="etn-btn"
                    onClick={() => {
                      setFilters(INITIAL_FILTERS);
                      setViewMode('ready');
                    }}
                  >
                    {copy.resetFilters}
                  </button>
                </div>
                <p className="etn-muted">
                  All route cards below are clearly labeled fictional samples (
                  <code>illustrative_demo</code>) showing verified, stale (&gt;{STALE_AFTER_DAYS}{' '}
                  days), superseded, unavailable, and conflicting states.
                </p>

                <div className="etn-grid etn-grid--3">
                  <div className="etn-field">
                    <label htmlFor="etn-filter-query">Search</label>
                    <input
                      id="etn-filter-query"
                      type="search"
                      value={filters.query}
                      onChange={(e) => updateFilter('query', e.target.value)}
                      placeholder="City, authority, device category..."
                    />
                  </div>
                  <div className="etn-field">
                    <label htmlFor="etn-filter-audience">Audience</label>
                    <select
                      id="etn-filter-audience"
                      value={filters.audience}
                      onChange={(e) => updateFilter('audience', e.target.value)}
                    >
                      <option value="all">All audiences</option>
                      {AUDIENCE_PROFILES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="etn-field">
                    <label htmlFor="etn-filter-state">State / UT</label>
                    <select
                      id="etn-filter-state"
                      value={filters.state}
                      onChange={(e) => updateFilter('state', e.target.value)}
                    >
                      <option value="all">All States / UTs</option>
                      {STATE_OPTIONS.filter((s) => s !== 'All India').map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="etn-field">
                    <label htmlFor="etn-filter-district">District</label>
                    <select
                      id="etn-filter-district"
                      value={filters.district}
                      onChange={(e) => updateFilter('district', e.target.value)}
                    >
                      <option value="all">All Districts</option>
                      {districtOptions.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="etn-field">
                    <label htmlFor="etn-filter-channel">Channel Type</label>
                    <select
                      id="etn-filter-channel"
                      value={filters.channelType}
                      onChange={(e) => updateFilter('channelType', e.target.value)}
                    >
                      <option value="all">All channels</option>
                      {CHANNEL_TYPES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="etn-field">
                    <label htmlFor="etn-filter-status">Verification Status</label>
                    <select
                      id="etn-filter-status"
                      value={filters.verificationStatus}
                      onChange={(e) => updateFilter('verificationStatus', e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      {Object.values(VERIFICATION_STATUSES).map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="etn-field">
                    <label htmlFor="etn-filter-dept">Department</label>
                    <select
                      id="etn-filter-dept"
                      value={filters.department}
                      onChange={(e) => updateFilter('department', e.target.value)}
                    >
                      <option value="all">All departments</option>
                      {DEPARTMENT_VARIATIONS.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {viewMode === 'loading' && (
                <LoadingState
                  title="Loading sample route directory"
                  message="Checking local verification metadata..."
                />
              )}

              {viewMode === 'error' && (
                <ErrorState
                  title="Sample route directory unavailable"
                  message="Could not refresh route metadata. Use the Official Sources tab to verify directly on CPCB or SPCB portals."
                  onRetry={() => setViewMode('ready')}
                  retryLabel="Reload sample directory"
                />
              )}

              {viewMode === 'ready' && filteredRoutes.length === 0 && (
                <EmptyState
                  title={copy.noRoutesTitle}
                  message={copy.noRoutesMessage}
                  actionLabel={copy.resetFilters}
                  onAction={() => setFilters(INITIAL_FILTERS)}
                  provenanceNote="No live government collection feed is connected to this workspace."
                />
              )}

              {viewMode === 'ready' && filteredRoutes.length > 0 && (
                <div className="etn-grid etn-grid--2" aria-live="polite">
                  {filteredRoutes.map((route) => {
                    const freshness = evaluateSourceFreshness(route, asOfDate);
                    const link = safeHttpUrl(route.sourceUrl);
                    return (
                      <article key={route.id} className="etn-card">
                        <div className="etn-card-head">
                          <span className="etn-sample-tag">Illustrative sample</span>
                          <span className={badgeClass(freshness.status)}>
                            {freshness.badge.glyph} {freshness.badge.label}
                          </span>
                        </div>
                        <h3>{route.name}</h3>
                        <p className="etn-meta">
                          {route.district}, {route.state} &middot; {channelLabel(route.channelType)}
                        </p>
                        <p>{route.notes}</p>
                        <p className="etn-warning-note">{freshness.reason}</p>
                        <dl className="etn-dl etn-dl--compact">
                          <div>
                            <dt>Authority Reference</dt>
                            <dd>{route.issuingAuthority}</dd>
                          </div>
                          <div>
                            <dt>Last Verified</dt>
                            <dd>{route.lastVerifiedAt || 'Not recorded'}</dd>
                          </div>
                          <div>
                            <dt>Accepted Categories</dt>
                            <dd>{(route.acceptedCategories || []).join(', ')}</dd>
                          </div>
                          <div>
                            <dt>Receipt Guidance</dt>
                            <dd>{route.receiptPolicy}</dd>
                          </div>
                        </dl>
                        {link && (
                          <a href={link} target="_blank" rel="noopener noreferrer">
                            Check official portal
                          </a>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'receipt' && <ReceiptAndRegistrationPanel />}

          {activeTab === 'report' && <MisleadingClaimReportPanel />}

          {activeTab === 'sources' && (
            <section className="etn-card" aria-labelledby="etn-sources-heading">
              <h2 id="etn-sources-heading">Official Government Sources &amp; Verification Dates</h2>
              <p className="etn-muted">
                Time-sensitive claims and rules trace to the official statutory portals listed
                below.
              </p>
              <div className="etn-grid etn-grid--2">
                {sourcesData.map((source) => {
                  const freshness = evaluateSourceFreshness(source, asOfDate);
                  const url = safeHttpUrl(source.url);
                  return (
                    <article key={source.id} className="etn-subpanel">
                      <div className="etn-card-head">
                        <span className="etn-meta">{source.jurisdictionTier} &middot; {source.state}</span>
                        <span className={badgeClass(freshness.status)}>
                          {freshness.badge.glyph} {freshness.badge.label}
                        </span>
                      </div>
                      <h3>{source.title}</h3>
                      <p className="etn-meta">{source.authority}</p>
                      <p>{source.summary}</p>
                      <p className="etn-meta">
                        Published: {source.publishedAt || 'Not specified'} &middot; Verified:{' '}
                        {source.lastVerifiedAt || 'Missing'}
                      </p>
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          {url}
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'glossary' && (
            <section className="etn-card" aria-labelledby="etn-glossary-heading">
              <h2 id="etn-glossary-heading">Plain-Language Glossary</h2>
              <dl className="etn-glossary">
                {EWASTE_GLOSSARY.map((entry) => (
                  <div key={entry.term} className="etn-subpanel">
                    <dt>{entry.term}</dt>
                    <dd>{entry.meaning}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
