/**
 * @file DistrictAirPollutionTracker.jsx
 * @description Responsive, accessible workspace for preparing privacy-safe industrial
 * air pollution complaint notes, routing to the appropriate regulator (SPCB/PCC, CAQM,
 * CPCB, district authority, NGT/CPGRAMS), reviewing evidence safety guidance, and
 * following published inspection/action-taken disclosures with visible source dates.
 */

import { useMemo, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CATALOG_REVIEW_DATE,
  DEMO_DISCLOSURE_RECORDS,
  DISCLOSURE_STATUS_META,
  JURISDICTION_TIERS,
  OFFICIAL_SOURCES,
  POLLUTION_CATEGORIES,
  STATE_AUTHORITY_DIRECTORY,
} from './catalog.js';
import {
  computeHealthSummary,
  enrichDisclosureRecords,
  filterDisclosureRecords,
  getDistrictOptions,
  getTimelineProgress,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { GLOSSARY_TERMS, TRANSLATIONS } from './translations.js';
import EvidenceSafetyAndRoutingPanel from './EvidenceSafetyAndRoutingPanel.jsx';
import ComplaintDraftBuilder from './ComplaintDraftBuilder.jsx';
import './workspace.css';

const DEFAULT_FILTERS = {
  query: '',
  state: 'all',
  district: 'all',
  category: 'all',
  tier: 'all',
  status: 'all',
};

export default function DistrictAirPollutionTracker({
  initialLoadState = 'ready',
  initialTab = 'disclosures',
  records = DEMO_DISCLOSURE_RECORDS,
  referenceDate = CATALOG_REVIEW_DATE,
}) {
  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loadState, setLoadState] = useState(initialLoadState);
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [expandedTimelineId, setExpandedTimelineId] = useState('');

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const enrichedRecords = useMemo(
    () => enrichDisclosureRecords(records, referenceDate),
    [records, referenceDate],
  );

  const health = useMemo(
    () => computeHealthSummary(enrichedRecords),
    [enrichedRecords],
  );

  const stateOptions = useMemo(() => {
    const names = new Set([
      ...enrichedRecords.map((r) => r.state),
      ...STATE_AUTHORITY_DIRECTORY.map((s) => s.state),
    ]);
    return [...names].filter(Boolean).sort((a, b) => a.localeCompare(b));
  }, [enrichedRecords]);

  const districtOptions = useMemo(
    () => getDistrictOptions(enrichedRecords, filters.state),
    [enrichedRecords, filters.state],
  );

  const filteredRecords = useMemo(
    () => filterDisclosureRecords(enrichedRecords, filters),
    [enrichedRecords, filters],
  );

  const updateFilter = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'state' ? { district: 'all' } : {}),
    }));
  };

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
  };

  const categoryLabel = (categoryId) =>
    POLLUTION_CATEGORIES.find((c) => c.id === categoryId)?.label || categoryId;

  const tierLabel = (tierId) =>
    JURISDICTION_TIERS.find((tier) => tier.id === tierId)?.shortLabel || tierId;

  return (
    <main className="dapt-page" lang={lang}>
      <StandardPageHeader
        eyebrow={t.eyebrow}
        badgeText={t.badge}
        badgeType="warning"
        title={t.title}
        subtitle={t.subtitle}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: 'District Air Pollution Tracker' },
        ]}
      >
        <div className="dapt-top-controls">
          <button
            type="button"
            className="dapt-btn"
            onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
          >
            {lang === 'en' ? 'हिन्दी में देखें' : 'View in English'}
          </button>
          <button
            type="button"
            className="dapt-btn"
            aria-pressed={offlinePreview}
            onClick={() => setOfflinePreview((prev) => !prev)}
          >
            {offlinePreview ? t.exitOffline : t.previewOffline}
          </button>
          <button
            type="button"
            className="dapt-btn"
            onClick={() => setLoadState('error')}
          >
            {t.simulateError}
          </button>
        </div>
      </StandardPageHeader>

      <section className="dapt-alert dapt-alert--disclaimer" role="note" aria-label={t.disclaimerTitle}>
        <strong>{t.disclaimerTitle}</strong>
        <p>
          {t.disclaimerBody} Official reference links reviewed: <strong>{referenceDate}</strong>.
        </p>
      </section>

      <section className="dapt-alert dapt-alert--critical" role="region" aria-label="Emergency safety notice">
        <strong>Safety notice:</strong> {t.emergencyBanner}
      </section>

      {offlinePreview && (
        <div className="dapt-alert dapt-alert--warning" role="status" aria-live="polite">
          {t.offlineBanner}
        </div>
      )}

      <section className="dapt-stats-grid" aria-label="Disclosure data health summary">
        <div className="dapt-stat-card">
          <span className="dapt-stat-value">{health.total}</span>
          <span className="dapt-stat-label">{t.stats.total}</span>
        </div>
        <div className="dapt-stat-card">
          <span className="dapt-stat-value">{health.fresh}</span>
          <span className="dapt-stat-label">{t.stats.fresh}</span>
        </div>
        <div className="dapt-stat-card">
          <span className="dapt-stat-value">{health.stale}</span>
          <span className="dapt-stat-label">{t.stats.stale}</span>
        </div>
        <div className="dapt-stat-card">
          <span className="dapt-stat-value">{health.unavailable}</span>
          <span className="dapt-stat-label">{t.stats.unavailable}</span>
        </div>
        <div className="dapt-stat-card">
          <span className="dapt-stat-value">{health.attention}</span>
          <span className="dapt-stat-label">{t.stats.attention}</span>
        </div>
      </section>

      <nav className="dapt-tabs" role="tablist" aria-label="Air pollution tracker sections">
        {Object.entries(t.tabs).map(([key, label]) => (
          <button
            key={key}
            id={`dapt-tab-${key}`}
            type="button"
            role="tab"
            className="dapt-tab"
            aria-selected={activeTab === key}
            aria-controls={`dapt-panel-${key}`}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {loadState === 'loading' && (
        <LoadingState
          title="Loading disclosure records"
          message="Checking bundled official references and sample inspection records..."
        />
      )}

      {loadState === 'error' && (
        <ErrorState
          title="Disclosure source temporarily unavailable"
          message="Live inspection feeds are not connected or simulated outage is active. Retry to return to bundled official references and clearly labeled sample records."
          errorCode="SOURCE_UNAVAILABLE"
          retryCount={retryCount}
          onRetry={handleRetry}
          retryLabel="Restore bundled view"
        />
      )}

      {loadState === 'ready' && activeTab === 'disclosures' && (
        <section
          id="dapt-panel-disclosures"
          role="tabpanel"
          aria-labelledby="dapt-tab-disclosures"
          className="dapt-stack"
        >
          <div className="dapt-card">
            <h2 className="dapt-section-title">{t.filtersHeading}</h2>
            <div className="dapt-filter-grid">
              <div className="dapt-field">
                <label htmlFor="dapt-search">{t.searchLabel}</label>
                <input
                  id="dapt-search"
                  type="search"
                  value={filters.query}
                  onChange={(e) => updateFilter('query', e.target.value)}
                  placeholder="e.g., Pune, foundry, chemical, pending"
                />
              </div>

              <div className="dapt-field">
                <label htmlFor="dapt-state">{t.stateLabel}</label>
                <select
                  id="dapt-state"
                  value={filters.state}
                  onChange={(e) => updateFilter('state', e.target.value)}
                >
                  <option value="all">{t.allStates}</option>
                  {stateOptions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dapt-field">
                <label htmlFor="dapt-district">{t.districtLabel}</label>
                <select
                  id="dapt-district"
                  value={filters.district}
                  onChange={(e) => updateFilter('district', e.target.value)}
                >
                  <option value="all">{t.allDistricts}</option>
                  {districtOptions.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dapt-field">
                <label htmlFor="dapt-category">{t.categoryLabel}</label>
                <select
                  id="dapt-category"
                  value={filters.category}
                  onChange={(e) => updateFilter('category', e.target.value)}
                >
                  <option value="all">{t.allCategories}</option>
                  {POLLUTION_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dapt-field">
                <label htmlFor="dapt-tier">{t.tierLabel}</label>
                <select
                  id="dapt-tier"
                  value={filters.tier}
                  onChange={(e) => updateFilter('tier', e.target.value)}
                >
                  <option value="all">{t.allTiers}</option>
                  {JURISDICTION_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dapt-field">
                <label htmlFor="dapt-status">{t.statusLabel}</label>
                <select
                  id="dapt-status"
                  value={filters.status}
                  onChange={(e) => updateFilter('status', e.target.value)}
                >
                  <option value="all">{t.allStatuses}</option>
                  {Object.values(DISCLOSURE_STATUS_META).map((meta) => (
                    <option key={meta.id} value={meta.id}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="dapt-actions">
              <button
                type="button"
                className="dapt-btn"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                {t.resetFilters}
              </button>
              <span className="dapt-muted" role="status" aria-live="polite" style={{ margin: 0 }}>
                Showing {filteredRecords.length} of {enrichedRecords.length} fictional sample records.
              </span>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <EmptyState
              title="No matching disclosure records"
              message="Try clearing one or more filters to view all sample inspection and action-taken records."
              provenanceNote="Sample records are fictional demonstrations (dataKind: illustrative_demo)."
              actionLabel={t.resetFilters}
              onAction={() => setFilters(DEFAULT_FILTERS)}
            />
          ) : (
            <div className="dapt-record-list">
              {filteredRecords.map((record) => {
                const safeSource = safeHttpUrl(record.sourceUrl);
                const timelineOpen = expandedTimelineId === record.id;
                return (
                  <article
                    key={record.id}
                    className={`dapt-record-card dapt-record-card--${record.statusMeta.tone}`}
                  >
                    <div className="dapt-record-head">
                      <div>
                        <span className="dapt-pill">
                          {record.dataKind === 'illustrative_demo' ? 'FICTIONAL SAMPLE' : 'OFFICIAL REF'} · {record.version}
                        </span>
                        <h3>{record.unitCode} — {record.sector}</h3>
                      </div>
                      <div className="dapt-badge-row">
                        <span className={`dapt-badge dapt-badge--${record.statusMeta.tone}`}>
                          {record.statusMeta.symbol} {record.statusMeta.label}
                        </span>
                      </div>
                    </div>

                    <p style={{ margin: '0.35rem 0' }}>{record.actionSummary}</p>

                    <div className="dapt-meta-grid">
                      <div>
                        <span className="dapt-meta-label">Location</span>
                        <p className="dapt-meta-value">{record.district}, {record.state}</p>
                      </div>
                      <div>
                        <span className="dapt-meta-label">Regulator &amp; Tier</span>
                        <p className="dapt-meta-value">{record.authorityName} ({tierLabel(record.authorityTier)})</p>
                      </div>
                      <div>
                        <span className="dapt-meta-label">Category</span>
                        <p className="dapt-meta-value">{categoryLabel(record.category)}</p>
                      </div>
                      <div>
                        <span className="dapt-meta-label">Complaint / Inspection</span>
                        <p className="dapt-meta-value">
                          {record.complaintDate || 'Not listed'} / {record.inspectionDate || 'Pending'}
                        </p>
                      </div>
                      <div>
                        <span className="dapt-meta-label">Disclosure date</span>
                        <p className="dapt-meta-value">{record.disclosureDate || 'Not published'}</p>
                      </div>
                      <div>
                        <span className="dapt-meta-label">Last verified</span>
                        <p className="dapt-meta-value">
                          {record.lastVerifiedAt || 'Missing date'}
                          {typeof record.ageDays === 'number' ? ` (${record.ageDays}d ago)` : ''}
                        </p>
                      </div>
                    </div>

                    {record.effectiveStatus === 'conflicting' && (
                      <div className="dapt-alert dapt-alert--warning" role="note">
                        <strong>Conflicting record notice:</strong> Published entries differ. Check the official
                        SPCB/PCC portal directly or request the signed inspection report via RTI.
                      </div>
                    )}

                    {record.supersededById && (
                      <p className="dapt-muted" style={{ marginBottom: '0.45rem' }}>
                        Note: This v1 record is superseded by follow-up record <code>{record.supersededById}</code>.
                      </p>
                    )}

                    {record.supersedesId && (
                      <p className="dapt-muted" style={{ marginBottom: '0.45rem' }}>
                        Supersedes earlier record <code>{record.supersedesId}</code>.
                      </p>
                    )}

                    <div className="dapt-actions">
                      {safeSource ? (
                        <a
                          href={safeSource}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="dapt-link"
                        >
                          {record.sourceLabel} ({safeSource})
                        </a>
                      ) : (
                        <span className="dapt-error">
                          Source link unavailable — verify directly on your State PCB portal.
                        </span>
                      )}
                      <button
                        type="button"
                        className="dapt-btn"
                        aria-expanded={timelineOpen}
                        onClick={() => setExpandedTimelineId(timelineOpen ? '' : record.id)}
                      >
                        {timelineOpen ? 'Hide lifecycle timeline' : 'Show lifecycle timeline'}
                      </button>
                    </div>

                    {timelineOpen && (
                      <ol className="dapt-timeline" aria-label={`Lifecycle stages for ${record.unitCode}`}>
                        {getTimelineProgress(record.timelineStage).map((stage) => (
                          <li key={stage.id} data-state={stage.state}>
                            <strong>
                              {stage.step}. {stage.title}
                            </strong>
                            <div>
                              {stage.state === 'completed'
                                ? '[Done]'
                                : stage.state === 'current'
                                  ? '[Current stage]'
                                  : '[Upcoming]'}
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {loadState === 'ready' && activeTab === 'routing' && (
        <div id="dapt-panel-routing" role="tabpanel" aria-labelledby="dapt-tab-routing">
          <EvidenceSafetyAndRoutingPanel />
        </div>
      )}

      {loadState === 'ready' && activeTab === 'draft' && (
        <div id="dapt-panel-draft" role="tabpanel" aria-labelledby="dapt-tab-draft">
          <ComplaintDraftBuilder />
        </div>
      )}

      {loadState === 'ready' && activeTab === 'sources' && (
        <div id="dapt-panel-sources" role="tabpanel" aria-labelledby="dapt-tab-sources" className="dapt-stack">
          <section className="dapt-card" aria-labelledby="dapt-official-sources-heading">
            <h2 id="dapt-official-sources-heading" className="dapt-section-title">
              National &amp; Regional Official Sources
            </h2>
            <p className="dapt-muted">
              Every rule, portal reference, and escalation pathway links only to official government domains
              with a visible last-verified date.
            </p>
            <div className="dapt-table-wrap">
              <table className="dapt-table">
                <thead>
                  <tr>
                    <th>Source &amp; Authority</th>
                    <th>Jurisdiction</th>
                    <th>Purpose &amp; Privacy Note</th>
                    <th>Last Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {OFFICIAL_SOURCES.map((source) => {
                    const url = safeHttpUrl(source.url);
                    return (
                      <tr key={source.id}>
                        <td>
                          <strong>{source.title}</strong>
                          <div>{source.authority}</div>
                          {url && (
                            <a href={url} target="_blank" rel="noopener noreferrer" className="dapt-link">
                              {url}
                            </a>
                          )}
                        </td>
                        <td>{source.jurisdiction}</td>
                        <td>
                          {source.purpose}
                          <div className="dapt-muted" style={{ margin: '0.25rem 0 0', fontSize: '0.84rem' }}>
                            Privacy: {source.anonymityNote}
                          </div>
                        </td>
                        <td>{source.lastVerifiedAt}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dapt-card" aria-labelledby="dapt-state-boards-heading">
            <h2 id="dapt-state-boards-heading" className="dapt-section-title">
              State Pollution Control Boards (Quick Directory)
            </h2>
            <div className="dapt-table-wrap">
              <table className="dapt-table">
                <thead>
                  <tr>
                    <th>State / Board</th>
                    <th>Official Portal</th>
                    <th>Department / Local Variation</th>
                    <th>Last Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {STATE_AUTHORITY_DIRECTORY.map((item) => {
                    const url = safeHttpUrl(item.url);
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.state}</strong>
                          <div>{item.boardName} ({item.boardCode})</div>
                        </td>
                        <td>
                          {url && (
                            <a href={url} target="_blank" rel="noopener noreferrer" className="dapt-link">
                              {url}
                            </a>
                          )}
                        </td>
                        <td>{item.departmentVariation}</td>
                        <td>{item.lastVerifiedAt}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dapt-card" aria-labelledby="dapt-glossary-heading">
            <h2 id="dapt-glossary-heading" className="dapt-section-title">
              Plain-Language Glossary
            </h2>
            <div className="dapt-grid-2">
              {GLOSSARY_TERMS.map((entry) => (
                <article key={entry.term} className="dapt-safety-card">
                  <h3>{entry.term} — {entry.fullName}</h3>
                  <p>{entry.meaning}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
