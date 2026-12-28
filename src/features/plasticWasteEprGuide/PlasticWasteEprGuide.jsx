/**
 * @file PlasticWasteEprGuide.jsx
 * @description Main accessible, responsive workspace for the State Plastic Waste
 * Extended Producer Responsibility (EPR) Certificate Verification Guide (#6479).
 *
 * Reuses `StandardPageHeader` and `AsyncStatePanel` (`LoadingState`, `EmptyState`, `ErrorState`).
 */

import { useEffect, useMemo, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_EPR_RECORDS,
  ENTITY_ROLES,
  JURISDICTION_RULES,
  JURISDICTION_TIERS,
  OFFICIAL_SOURCE_REFERENCES,
  RECORD_TYPES,
  STATE_OPTIONS,
  VERIFICATION_STATUSES,
} from './catalog.js';
import {
  evaluateRecordFreshness,
  filterEprRecords,
  groupRulesByJurisdiction,
  summarizeDataHealth,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import RolePathwaysAndDraft from './RolePathwaysAndDraft.jsx';
import { EPR_GLOSSARY, getCopy, SUPPORTED_LOCALES } from './translations.js';
import './workspace.css';

const TAB_KEYS = ['explorer', 'pathways', 'rules', 'sources', 'glossary'];

const INITIAL_FILTERS = {
  query: '',
  state: 'all',
  role: 'all',
  recordType: 'all',
  status: 'all',
};

function badgeClass(status) {
  if (status === 'verified') return 'epr-badge epr-badge--verified';
  if (status === 'unavailable' || status === 'conflicting') return 'epr-badge epr-badge--danger';
  if (status === 'superseded') return 'epr-badge epr-badge--superseded';
  return 'epr-badge epr-badge--warning';
}

function roleLabel(roleId) {
  return ENTITY_ROLES.find((item) => item.id === roleId)?.label || roleId;
}

function recordTypeLabel(typeId) {
  return RECORD_TYPES.find((item) => item.id === typeId)?.label || typeId;
}

export default function PlasticWasteEprGuide({
  initialLoadState = 'ready',
  asOfDate = DEFAULT_AS_OF_DATE,
  initialDraftState = null,
}) {
  const [locale, setLocale] = useState('en');
  const [activeTab, setActiveTab] = useState('explorer');
  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' || typeof navigator.onLine !== 'boolean'
      ? true
      : navigator.onLine,
  );
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [ruleStateFilter, setRuleStateFilter] = useState('all');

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

  const copy = getCopy(locale);
  const offline = simulateOffline || !isOnline;

  const filteredRecords = useMemo(
    () => filterEprRecords(DEMO_EPR_RECORDS, filters, asOfDate),
    [filters, asOfDate],
  );

  const health = useMemo(
    () => summarizeDataHealth(filteredRecords, asOfDate),
    [filteredRecords, asOfDate],
  );

  const sourceMap = useMemo(
    () => Object.fromEntries(OFFICIAL_SOURCE_REFERENCES.map((src) => [src.id, src])),
    [],
  );

  const groupedRules = useMemo(
    () => groupRulesByJurisdiction(JURISDICTION_RULES, ruleStateFilter),
    [ruleStateFilter],
  );

  const handleResetFilters = () => setFilters(INITIAL_FILTERS);

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
  };

  return (
    <main className="epr-guide" aria-label={copy.title}>
      <StandardPageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
        badgeText={copy.badgeText}
        badgeType="warning"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: copy.title },
        ]}
      >
        <div className="epr-toolbar">
          <div role="group" aria-label="Language selection" className="epr-toolbar">
            {SUPPORTED_LOCALES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`epr-btn${locale === item.id ? ' epr-btn--active' : ''}`}
                aria-pressed={locale === item.id}
                onClick={() => setLocale(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`epr-btn${simulateOffline ? ' epr-btn--active' : ''}`}
            aria-pressed={simulateOffline}
            onClick={() => setSimulateOffline((prev) => !prev)}
          >
            {simulateOffline ? copy.simulateOnline : copy.simulateOffline}
          </button>
        </div>
      </StandardPageHeader>

      <div className="epr-banner" role="note" aria-label={copy.complianceWarningTitle}>
        <strong>{copy.complianceWarningTitle}</strong>
        <span>{copy.complianceWarningBody}</span>
      </div>

      {offline && (
        <div className="epr-banner epr-banner--offline" role="status" aria-live="polite">
          <strong>Offline notice</strong>
          <span>{copy.offlineBanner}</span>
        </div>
      )}

      <div className="epr-tabs" role="tablist" aria-label="Verification guide sections">
        {TAB_KEYS.map((tab) => (
          <button
            key={tab}
            id={`epr-tab-${tab}`}
            type="button"
            role="tab"
            className="epr-tab"
            aria-selected={activeTab === tab}
            aria-controls={`epr-panel-${tab}`}
            onClick={() => setActiveTab(tab)}
          >
            {copy.tabs[tab]}
          </button>
        ))}
      </div>

      {activeTab === 'explorer' && (
        <section
          id="epr-panel-explorer"
          role="tabpanel"
          aria-labelledby="epr-tab-explorer"
        >
          <div className="epr-banner epr-banner--info" role="note">
            <strong>{copy.sampleBannerTitle}</strong>
            <span>{copy.sampleBannerBody}</span>
          </div>

          <section aria-label={copy.dataHealthHeading} className="epr-metrics">
            <div className="epr-metric">
              <span className="epr-metric__label">{copy.healthTotal}</span>
              <span className="epr-metric__value">{health.total}</span>
            </div>
            <div className="epr-metric">
              <span className="epr-metric__label">{copy.healthVerified}</span>
              <span className="epr-metric__value">{health.verified}</span>
            </div>
            <div className="epr-metric">
              <span className="epr-metric__label">{copy.healthStale}</span>
              <span className="epr-metric__value">{health.stale}</span>
            </div>
            <div className="epr-metric">
              <span className="epr-metric__label">{copy.healthRisk}</span>
              <span className="epr-metric__value">{health.unavailable + health.conflicting}</span>
            </div>
          </section>

          <section className="epr-card" aria-labelledby="epr-filters-heading">
            <h2 id="epr-filters-heading">{copy.filtersHeading}</h2>
            <div className="epr-filters">
              <div className="epr-field epr-field--full">
                <label htmlFor="epr-search">{copy.searchLabel}</label>
                <input
                  id="epr-search"
                  className="epr-input"
                  type="search"
                  value={filters.query}
                  onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                  placeholder={copy.searchPlaceholder}
                />
              </div>

              <div className="epr-field">
                <label htmlFor="epr-filter-state">{copy.stateLabel}</label>
                <select
                  id="epr-filter-state"
                  className="epr-select"
                  value={filters.state}
                  onChange={(e) => setFilters((prev) => ({ ...prev, state: e.target.value }))}
                >
                  <option value="all">{copy.allOption}</option>
                  {STATE_OPTIONS.filter((item) => item.code !== 'ALL').map((item) => (
                    <option key={item.code} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="epr-field">
                <label htmlFor="epr-filter-role">{copy.roleLabel}</label>
                <select
                  id="epr-filter-role"
                  className="epr-select"
                  value={filters.role}
                  onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value }))}
                >
                  <option value="all">{copy.allOption}</option>
                  {ENTITY_ROLES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="epr-field">
                <label htmlFor="epr-filter-type">{copy.recordTypeLabel}</label>
                <select
                  id="epr-filter-type"
                  className="epr-select"
                  value={filters.recordType}
                  onChange={(e) => setFilters((prev) => ({ ...prev, recordType: e.target.value }))}
                >
                  <option value="all">{copy.allOption}</option>
                  {RECORD_TYPES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="epr-field">
                <label htmlFor="epr-filter-status">{copy.statusLabel}</label>
                <select
                  id="epr-filter-status"
                  className="epr-select"
                  value={filters.status}
                  onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                >
                  <option value="all">{copy.allOption}</option>
                  {Object.values(VERIFICATION_STATUSES).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="epr-result-bar">
              <p className="epr-muted" role="status" aria-live="polite" style={{ margin: 0 }}>
                {copy.resultsCount(filteredRecords.length, DEMO_EPR_RECORDS.length)}
              </p>
              <button type="button" className="epr-btn" onClick={handleResetFilters}>
                {copy.resetFilters}
              </button>
            </div>
          </section>

          {loadState === 'loading' && (
            <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
          )}

          {loadState === 'error' && (
            <ErrorState
              title={copy.errorTitle}
              message={copy.errorMessage}
              errorCode="EPR_SAMPLE_UNAVAILABLE"
              retryCount={retryCount}
              maxRetries={3}
              onRetry={handleRetry}
            />
          )}

          {loadState === 'ready' && filteredRecords.length === 0 && (
            <EmptyState
              title={copy.emptyTitle}
              message={copy.emptyMessage}
              actionLabel={copy.resetFilters}
              onAction={handleResetFilters}
              provenanceNote="Sample records use dataKind: illustrative_demo."
            />
          )}

          {loadState === 'ready' && filteredRecords.length > 0 && (
            <div className="epr-grid">
              {filteredRecords.map((record) => {
                const freshness = evaluateRecordFreshness(record, asOfDate);
                const statusMeta =
                  VERIFICATION_STATUSES[freshness.effectiveStatus] || VERIFICATION_STATUSES.incomplete;

                return (
                  <article key={record.id} className="epr-card" aria-label={record.entityName}>
                    <div className="epr-record-head">
                      <div>
                        <h3 style={{ marginBottom: 4 }}>{record.entityName}</h3>
                        <span className="epr-muted">
                          {record.state} · {record.district}
                        </span>
                      </div>
                      <div className="epr-badges">
                        <span className={badgeClass(freshness.effectiveStatus)}>
                          <span aria-hidden="true">{statusMeta.symbol}</span>
                          <span>{statusMeta.label}</span>
                        </span>
                        <span className="epr-badge epr-badge--demo">Sample · illustrative_demo</span>
                      </div>
                    </div>

                    <p style={{ marginTop: 8 }}>{record.summary}</p>

                    <dl className="epr-meta">
                      <div>
                        <dt>{copy.roleLabel}</dt>
                        <dd>{roleLabel(record.entityRole)}</dd>
                      </div>
                      <div>
                        <dt>{copy.recordTypeLabel}</dt>
                        <dd>{recordTypeLabel(record.recordType)}</dd>
                      </div>
                      <div>
                        <dt>{copy.authorityLabel}</dt>
                        <dd>{record.authority}</dd>
                      </div>
                      <div>
                        <dt>{copy.reportingPeriodLabel}</dt>
                        <dd>{record.reportingPeriod || 'Not specified'}</dd>
                      </div>
                      <div>
                        <dt>{copy.ruleVersionLabel}</dt>
                        <dd>{record.ruleVersion || 'Not specified'}</dd>
                      </div>
                      <div>
                        <dt>{copy.lastReviewedLabel}</dt>
                        <dd>
                          {record.lastVerifiedAt || 'Missing'}
                          {freshness.daysSinceReview !== null && (
                            <span className="epr-muted">
                              {' '}
                              ({copy.staleDaysNote(freshness.daysSinceReview)})
                            </span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>{copy.publishedLabel}</dt>
                        <dd>{record.publishedAt || 'Missing'}</dd>
                      </div>
                    </dl>

                    <p className="epr-muted">
                      <strong>Note:</strong> {record.uncertaintyNote}
                    </p>

                    {freshness.hasValidUrl && !offline ? (
                      <a
                        className="epr-link"
                        href={freshness.validSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {copy.openOfficialPortal}
                      </a>
                    ) : (
                      <p className="epr-muted" style={{ marginBottom: 0 }}>
                        {offline ? copy.offlineBanner : copy.linkUnavailable}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'pathways' && (
        <section
          id="epr-panel-pathways"
          role="tabpanel"
          aria-labelledby="epr-tab-pathways"
        >
          <RolePathwaysAndDraft asOfDate={asOfDate} initialDraftState={initialDraftState} />
        </section>
      )}

      {activeTab === 'rules' && (
        <section
          id="epr-panel-rules"
          role="tabpanel"
          aria-labelledby="epr-tab-rules"
        >
          <div className="epr-card">
            <h2>Jurisdiction tiers &amp; statutory variations</h2>
            <div className="epr-field" style={{ maxWidth: 320, marginBottom: 14 }}>
              <label htmlFor="epr-rule-state">Filter by State / UT</label>
              <select
                id="epr-rule-state"
                className="epr-select"
                value={ruleStateFilter}
                onChange={(e) => setRuleStateFilter(e.target.value)}
              >
                <option value="all">All States / UTs</option>
                {STATE_OPTIONS.filter((item) => item.code !== 'ALL').map((item) => (
                  <option key={item.code} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {JURISDICTION_TIERS.map((tier) => {
              const items = groupedRules[tier.id] || [];
              return (
                <section key={tier.id} className="epr-card" style={{ marginTop: 12 }}>
                  <h3>{tier.label} — {tier.authority}</h3>
                  <p className="epr-muted">{tier.summary}</p>
                  {items.length > 0 ? (
                    <ul>
                      {items.map((rule) => {
                        const src = sourceMap[rule.sourceId];
                        const href = safeHttpUrl(src?.url || '');
                        return (
                          <li key={rule.id} style={{ marginBottom: 10 }}>
                            <strong>{rule.title}</strong> (Effective: {rule.effectiveDate} · Reviewed:{' '}
                            {rule.lastVerifiedAt})
                            <div className="epr-muted">{rule.summary}</div>
                            {href && (
                              <a className="epr-link" href={href} target="_blank" rel="noopener noreferrer">
                                Source: {src.title}
                              </a>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="epr-muted">
                      Use the Official Sources tab for state-specific board links and CPGRAMS escalation.
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'sources' && (
        <section
          id="epr-panel-sources"
          role="tabpanel"
          aria-labelledby="epr-tab-sources"
        >
          <div className="epr-card">
            <h2>Official government sources &amp; dated references</h2>
            <p className="epr-muted">
              Every reference below is tagged with its issuing authority, jurisdiction, and review date (as of {asOfDate}).
              Legacy URLs are explicitly marked superseded.
            </p>
            <div className="epr-grid">
              {OFFICIAL_SOURCE_REFERENCES.map((src) => {
                const freshness = evaluateRecordFreshness(src, asOfDate);
                const statusMeta =
                  VERIFICATION_STATUSES[freshness.effectiveStatus] || VERIFICATION_STATUSES.incomplete;
                return (
                  <article key={src.id} className="epr-card">
                    <div className="epr-record-head">
                      <h3 style={{ marginBottom: 4 }}>{src.title}</h3>
                      <span className={badgeClass(freshness.effectiveStatus)}>
                        <span aria-hidden="true">{statusMeta.symbol}</span>
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>
                    <p className="epr-muted">{src.scopeNote}</p>
                    <dl className="epr-meta">
                      <div>
                        <dt>{copy.authorityLabel}</dt>
                        <dd>{src.authority}</dd>
                      </div>
                      <div>
                        <dt>Jurisdiction</dt>
                        <dd>{src.state}</dd>
                      </div>
                      <div>
                        <dt>{copy.publishedLabel}</dt>
                        <dd>{src.publishedAt}</dd>
                      </div>
                      <div>
                        <dt>{copy.lastReviewedLabel}</dt>
                        <dd>{src.lastVerifiedAt}</dd>
                      </div>
                    </dl>
                    {freshness.hasValidUrl && (
                      <a
                        className="epr-link"
                        href={freshness.validSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {freshness.validSourceUrl}
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'glossary' && (
        <section
          id="epr-panel-glossary"
          role="tabpanel"
          aria-labelledby="epr-tab-glossary"
        >
          <div className="epr-card">
            <h2>Plain-language glossary</h2>
            <dl>
              {EPR_GLOSSARY.map((item) => (
                <div key={item.term} style={{ marginBottom: 14 }}>
                  <dt style={{ fontWeight: 700 }}>
                    {item.term} — {item.full}
                  </dt>
                  <dd className="epr-muted" style={{ margin: '4px 0 0' }}>
                    {item.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      <footer className="epr-footer">
        <p style={{ margin: 0 }}>{copy.footerDisclaimer}</p>
      </footer>
    </main>
  );
}
