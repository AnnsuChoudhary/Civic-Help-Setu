/**
 * @file BiodiversityPbrDirectory.jsx
 * @description Main accessible, responsive workspace for the District Biodiversity
 * Management Committee (BMC) and People's Biodiversity Register (PBR) Directory (#6483).
 *
 * Reuses StandardPageHeader and AsyncStatePanel (LoadingState, EmptyState, ErrorState).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/AsyncStatePanel.jsx';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_DIRECTORY_RECORDS,
  JURISDICTION_RULES,
  JURISDICTION_TIERS,
  LOCAL_BODY_TYPES,
  OFFICIAL_SOURCE_REFERENCES,
  PBR_STATUSES,
  STALE_AFTER_DAYS,
  STATE_OPTIONS,
  VERIFICATION_STATUSES,
} from './catalog.js';
import {
  evaluateRecordFreshness,
  filterDirectoryRecords,
  groupRulesByJurisdiction,
  summarizeDirectoryHealth,
} from './engine.js';
import { safeHttpUrl } from './privacy.js';
import { BIODIVERSITY_GLOSSARY, getCopy, SUPPORTED_LOCALES } from './translations.js';
import { CommunityKnowledgeSection, ProcessGuideSection } from './ProcessAndKnowledgeGuide.jsx';
import './workspace.css';

const TAB_KEYS = ['directory', 'process', 'knowledge', 'rules', 'sources', 'glossary'];

const INITIAL_FILTERS = {
  query: '',
  state: 'all',
  district: 'all',
  localBodyType: 'all',
  pbrStatus: 'all',
  verificationStatus: 'all',
};

function badgeClass(status) {
  if (status === 'verified') return 'bpd-badge bpd-badge--verified';
  if (status === 'unavailable' || status === 'conflicting') return 'bpd-badge bpd-badge--danger';
  if (status === 'superseded') return 'bpd-badge bpd-badge--superseded';
  return 'bpd-badge bpd-badge--warning';
}

function knowledgeFlagLabel(flag) {
  switch (flag) {
    case 'restricted_tk_redacted':
      return 'Sensitive TK redacted from public summary';
    case 'location_sensitive':
      return 'Exact habitat / sacred-grove coordinates withheld';
    case 'pic_review_required':
      return 'Prior Informed Consent (PIC) review advised';
    default:
      return 'General public summary only';
  }
}

export default function BiodiversityPbrDirectory({
  initialLoadState = 'ready',
  asOfDate = DEFAULT_AS_OF_DATE,
  initialDraftState = null,
}) {
  const [locale, setLocale] = useState('en');
  const [activeTab, setActiveTab] = useState('directory');
  const [loadState, setLoadState] = useState(initialLoadState);
  const [retryCount, setRetryCount] = useState(0);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [ruleStateFilter, setRuleStateFilter] = useState('all');
  const tabRefs = useRef([]);

  const copy = getCopy(locale);
  const offline = simulateOffline || !isOnline;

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

  const districtOptions = useMemo(() => {
    const base =
      filters.state === 'all'
        ? DEMO_DIRECTORY_RECORDS
        : DEMO_DIRECTORY_RECORDS.filter((r) => r.state === filters.state);
    return Array.from(new Set(base.map((r) => r.district))).sort();
  }, [filters.state]);

  const filteredRecords = useMemo(
    () => filterDirectoryRecords(DEMO_DIRECTORY_RECORDS, filters, asOfDate),
    [filters, asOfDate],
  );

  const healthSummary = useMemo(
    () => summarizeDirectoryHealth(DEMO_DIRECTORY_RECORDS, asOfDate),
    [asOfDate],
  );

  const groupedRules = useMemo(
    () => groupRulesByJurisdiction(JURISDICTION_RULES, ruleStateFilter),
    [ruleStateFilter],
  );

  function updateFilter(key, value) {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'state') next.district = 'all';
      return next;
    });
  }

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
  }

  function handleTabKeyDown(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    else return;

    event.preventDefault();
    setActiveTab(TAB_KEYS[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  }

  function handleRetry() {
    setRetryCount((count) => count + 1);
    setLoadState('loading');
    setTimeout(() => setLoadState('ready'), 50);
  }

  return (
    <div className="bpd-page">
      <div className="bpd-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={copy.badgeText}
          badgeType="accent"
          title={copy.title}
          subtitle={copy.subtitle}
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'BMC & PBR Directory' },
          ]}
        >
          <div className="bpd-toolbar" role="group" aria-label="Workspace controls">
            <label className="bpd-inline-control">
              <span>Language</span>
              <select value={locale} onChange={(e) => setLocale(e.target.value)} aria-label="Language">
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.id} value={loc.id}>{loc.label}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="bpd-btn"
              onClick={() => setSimulateOffline((prev) => !prev)}
              aria-pressed={simulateOffline}
            >
              {simulateOffline ? 'Exit offline preview' : 'Preview offline mode'}
            </button>
            <button
              type="button"
              className="bpd-btn"
              onClick={() => setLoadState('error')}
            >
              Preview error state
            </button>
          </div>
        </StandardPageHeader>

        <section className="bpd-callout bpd-callout--disclaimer" aria-label="Independent platform disclaimer">
          <h2>{copy.disclaimerTitle}</h2>
          <p>{copy.disclaimerBody}</p>
          <p className="bpd-subtle">
            Reference review date: <strong>{asOfDate}</strong> · Freshness threshold: {STALE_AFTER_DAYS} days ·
            Live government feed: <strong>Not connected</strong>
          </p>
        </section>

        {offline && (
          <div className="bpd-callout bpd-callout--warning" role="status" aria-live="polite">
            <strong>Offline mode active:</strong> {copy.states.offlineNotice}
          </div>
        )}

        {loadState === 'loading' && (
          <LoadingState
            title={copy.states.loadingTitle}
            message={copy.states.loadingMessage}
          />
        )}

        {loadState === 'error' && (
          <ErrorState
            title={copy.states.errorTitle}
            message={copy.states.errorMessage}
            errorCode="BPD-PREVIEW-ERR"
            retryLabel="Retry loading directory"
            retryCount={retryCount}
            onRetry={handleRetry}
          />
        )}

        {loadState === 'ready' && (
          <>
            <div className="bpd-tablist" role="tablist" aria-label="BMC and PBR directory sections">
              {TAB_KEYS.map((key, index) => {
                const selected = activeTab === key;
                return (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    id={`bpd-tab-${key}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`bpd-panel-${key}`}
                    tabIndex={selected ? 0 : -1}
                    className={`bpd-tab${selected ? ' bpd-tab--active' : ''}`}
                    onClick={() => setActiveTab(key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                  >
                    {copy.tabs[key]}
                  </button>
                );
              })}
            </div>

            <div
              id="bpd-panel-directory"
              role="tabpanel"
              aria-labelledby="bpd-tab-directory"
              hidden={activeTab !== 'directory'}
              className="bpd-panel"
            >
              <section className="bpd-health-bar" aria-label="Directory data-quality summary">
                <span className="bpd-health-item">
                  <strong>{healthSummary.total}</strong> sample records
                </span>
                <span className="bpd-badge bpd-badge--verified">[OK] {healthSummary.verified} verified</span>
                <span className="bpd-badge bpd-badge--warning">[STALE] {healthSummary.stale} stale (&gt;{STALE_AFTER_DAYS}d)</span>
                <span className="bpd-badge bpd-badge--danger">[OFFLINE] {healthSummary.unavailable} unavailable</span>
                <span className="bpd-badge bpd-badge--danger">[CONFLICT] {healthSummary.conflicting} conflicting</span>
                <span className="bpd-badge bpd-badge--warning">[PARTIAL] {healthSummary.incomplete} incomplete</span>
                <span className="bpd-badge bpd-badge--superseded">[OLD] {healthSummary.superseded} superseded</span>
              </section>

              <section className="bpd-card bpd-filters" aria-label="Locality and status filters">
                <div className="bpd-filter-grid">
                  <label className="bpd-field bpd-field--wide">
                    <span>{copy.filters.searchLabel}</span>
                    <input
                      type="search"
                      value={filters.query}
                      onChange={(e) => updateFilter('query', e.target.value)}
                      placeholder={copy.filters.searchPlaceholder}
                    />
                  </label>

                  <label className="bpd-field">
                    <span>{copy.filters.stateLabel}</span>
                    <select
                      value={filters.state}
                      onChange={(e) => updateFilter('state', e.target.value)}
                    >
                      <option value="all">{copy.filters.allOption}</option>
                      {STATE_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </label>

                  <label className="bpd-field">
                    <span>{copy.filters.districtLabel}</span>
                    <select
                      value={filters.district}
                      onChange={(e) => updateFilter('district', e.target.value)}
                    >
                      <option value="all">{copy.filters.allOption}</option>
                      {districtOptions.map((dist) => (
                        <option key={dist} value={dist}>{dist}</option>
                      ))}
                    </select>
                  </label>

                  <label className="bpd-field">
                    <span>{copy.filters.bodyTypeLabel}</span>
                    <select
                      value={filters.localBodyType}
                      onChange={(e) => updateFilter('localBodyType', e.target.value)}
                    >
                      <option value="all">{copy.filters.allOption}</option>
                      {LOCAL_BODY_TYPES.map((bt) => (
                        <option key={bt} value={bt}>{bt}</option>
                      ))}
                    </select>
                  </label>

                  <label className="bpd-field">
                    <span>{copy.filters.pbrStatusLabel}</span>
                    <select
                      value={filters.pbrStatus}
                      onChange={(e) => updateFilter('pbrStatus', e.target.value)}
                    >
                      <option value="all">{copy.filters.allOption}</option>
                      {Object.entries(PBR_STATUSES).map(([id, label]) => (
                        <option key={id} value={id}>{label}</option>
                      ))}
                    </select>
                  </label>

                  <label className="bpd-field">
                    <span>{copy.filters.verificationLabel}</span>
                    <select
                      value={filters.verificationStatus}
                      onChange={(e) => updateFilter('verificationStatus', e.target.value)}
                    >
                      <option value="all">{copy.filters.allOption}</option>
                      {Object.values(VERIFICATION_STATUSES).map((st) => (
                        <option key={st.id} value={st.id}>{st.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="bpd-filter-footer">
                  <p role="status" aria-live="polite" className="bpd-subtle">
                    Showing <strong>{filteredRecords.length}</strong> of {DEMO_DIRECTORY_RECORDS.length}{' '}
                    illustrative sample records
                  </p>
                  <button type="button" className="bpd-btn" onClick={resetFilters}>
                    {copy.filters.resetBtn}
                  </button>
                </div>
              </section>

              {filteredRecords.length === 0 ? (
                <EmptyState
                  title={copy.states.emptyTitle}
                  message={copy.states.emptyMessage}
                  actionLabel={copy.filters.resetBtn}
                  onAction={resetFilters}
                  provenanceNote="Sample records demonstrate directory filters; verify real BMC/PBR listings on your State Biodiversity Board portal."
                />
              ) : (
                <div className="bpd-card-grid">
                  {filteredRecords.map((record) => {
                    const freshness = evaluateRecordFreshness(record, asOfDate);
                    const statusMeta =
                      VERIFICATION_STATUSES[freshness.effectiveStatus] ||
                      VERIFICATION_STATUSES.incomplete;
                    const safeUrl = safeHttpUrl(record.sourceUrl);
                    const replacement = record.supersededById
                      ? DEMO_DIRECTORY_RECORDS.find((r) => r.id === record.supersededById)
                      : null;

                    return (
                      <article key={record.id} className="bpd-card">
                        <div className="bpd-card__header">
                          <div>
                            <span className="bpd-badge bpd-badge--neutral">Illustrative Sample</span>
                            <h3>{record.committeeName}</h3>
                          </div>
                          <span className={badgeClass(freshness.effectiveStatus)}>
                            {statusMeta.glyph} {statusMeta.label}
                          </span>
                        </div>

                        <dl className="bpd-meta-grid">
                          <div>
                            <dt>Locality</dt>
                            <dd>{record.district}, {record.state}</dd>
                          </div>
                          <div>
                            <dt>Local body</dt>
                            <dd>{record.localBodyType}</dd>
                          </div>
                          <div>
                            <dt>Sample code</dt>
                            <dd>{record.bmcCode}</dd>
                          </div>
                          <div>
                            <dt>PBR status</dt>
                            <dd>{PBR_STATUSES[record.pbrStatus] || 'Unverified'}</dd>
                          </div>
                          <div>
                            <dt>Published date</dt>
                            <dd>{record.publishedAt || 'Missing / incomplete'}</dd>
                          </div>
                          <div>
                            <dt>Last verified</dt>
                            <dd>{record.lastVerifiedAt || 'Missing'}</dd>
                          </div>
                        </dl>

                        <p className="bpd-meta">
                          <strong>Register:</strong> {record.pbrTitle}{' '}
                          {record.pbrVersion ? `(${record.pbrVersion})` : '(version missing)'}
                        </p>
                        <p className="bpd-meta">
                          <strong>Department / Board:</strong> {record.department}
                        </p>
                        <p className="bpd-meta">
                          <strong>How to access:</strong> {record.accessMode}
                        </p>
                        <p className="bpd-meta">
                          <strong>Correction route:</strong> {record.correctionAuthority}
                        </p>
                        <p className="bpd-meta">
                          <strong>Community knowledge safeguard:</strong>{' '}
                          {knowledgeFlagLabel(record.communityKnowledgeFlag)}
                        </p>

                        {freshness.warnings.length > 0 && (
                          <div className="bpd-inline-alert" role="note">
                            <strong>Data-quality warnings:</strong>
                            <ul className="bpd-list">
                              {freshness.warnings.map((w) => (
                                <li key={w}>{w}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {replacement && (
                          <p className="bpd-subtle">
                            Replaced by newer sample record: <strong>{replacement.bmcCode}</strong> ({replacement.pbrTitle}).
                          </p>
                        )}

                        {record.highlights?.length > 0 && (
                          <ul className="bpd-list">
                            {record.highlights.map((h) => (
                              <li key={h}>{h}</li>
                            ))}
                          </ul>
                        )}

                        <div className="bpd-card__footer">
                          {safeUrl ? (
                            <a
                              className="bpd-link"
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Check parent official portal
                            </a>
                          ) : (
                            <span className="bpd-subtle">
                              Direct link unavailable — use Official Sources tab for parent SBB/NBA portal.
                            </span>
                          )}
                          <button
                            type="button"
                            className="bpd-btn"
                            onClick={() => setActiveTab('process')}
                          >
                            View access &amp; correction steps
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              id="bpd-panel-process"
              role="tabpanel"
              aria-labelledby="bpd-tab-process"
              hidden={activeTab !== 'process'}
              className="bpd-panel"
            >
              <ProcessGuideSection asOfDate={asOfDate} initialDraftState={initialDraftState} />
            </div>

            <div
              id="bpd-panel-knowledge"
              role="tabpanel"
              aria-labelledby="bpd-tab-knowledge"
              hidden={activeTab !== 'knowledge'}
              className="bpd-panel"
            >
              <CommunityKnowledgeSection />
            </div>

            <div
              id="bpd-panel-rules"
              role="tabpanel"
              aria-labelledby="bpd-tab-rules"
              hidden={activeTab !== 'rules'}
              className="bpd-panel"
            >
              <div className="bpd-section-stack">
                <div className="bpd-card bpd-filters">
                  <div className="bpd-filter-footer">
                    <label className="bpd-inline-control">
                      <span>Filter by state variation</span>
                      <select
                        value={ruleStateFilter}
                        onChange={(e) => setRuleStateFilter(e.target.value)}
                      >
                        <option value="all">All states &amp; national framework</option>
                        {STATE_OPTIONS.map((st) => (
                          <option key={st} value={st}>{st} (+ national rules)</option>
                        ))}
                      </select>
                    </label>
                    <p className="bpd-subtle">
                      Rules are separated by jurisdiction tier so national obligations are never
                      confused with state or department variations.
                    </p>
                  </div>
                </div>

                {JURISDICTION_TIERS.map((tier) => {
                  const tierRules = groupedRules[tier.id] || [];
                  if (tierRules.length === 0) return null;
                  return (
                    <section key={tier.id} className="bpd-section-stack">
                      <h3 className="bpd-tier-heading">{tier.label}</h3>
                      <div className="bpd-card-grid">
                        {tierRules.map((rule) => {
                          const safeUrl = safeHttpUrl(rule.sourceUrl);
                          const statusMeta =
                            VERIFICATION_STATUSES[rule.verificationStatus] ||
                            VERIFICATION_STATUSES.incomplete;
                          return (
                            <article key={rule.id} className="bpd-card">
                              <div className="bpd-card__header">
                                <h4>{rule.title}</h4>
                                <span className={badgeClass(rule.verificationStatus)}>
                                  {statusMeta.glyph} {statusMeta.label}
                                </span>
                              </div>
                              <p className="bpd-meta">
                                <strong>Jurisdiction:</strong> {rule.state} · <strong>Version:</strong> {rule.version}
                              </p>
                              <p className="bpd-meta">
                                <strong>Department / Body:</strong> {rule.department}
                              </p>
                              <p>{rule.summary}</p>
                              <p className="bpd-subtle">
                                Published: {rule.publishedAt} · Last verified: {rule.lastVerifiedAt}
                              </p>
                              {safeUrl && (
                                <a className="bpd-link" href={safeUrl} target="_blank" rel="noopener noreferrer">
                                  Official source link
                                </a>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>

            <div
              id="bpd-panel-sources"
              role="tabpanel"
              aria-labelledby="bpd-tab-sources"
              hidden={activeTab !== 'sources'}
              className="bpd-panel"
            >
              <div className="bpd-section-stack">
                <p className="bpd-subtle">
                  Every statutory link below shows its jurisdiction, issuing authority, provenance
                  type (<code>official_reference</code> vs <code>illustrative_demo</code>), and last-verified date.
                </p>
                <div className="bpd-table-wrap">
                  <table className="bpd-table">
                    <thead>
                      <tr>
                        <th scope="col">Source</th>
                        <th scope="col">Provenance &amp; Status</th>
                        <th scope="col">Jurisdiction</th>
                        <th scope="col">Last Verified</th>
                        <th scope="col">Link</th>
                      </tr>
                    </thead>
                    <tbody>
                      {OFFICIAL_SOURCE_REFERENCES.map((src) => {
                        const freshness = evaluateRecordFreshness(src, asOfDate);
                        const statusMeta =
                          VERIFICATION_STATUSES[freshness.effectiveStatus] ||
                          VERIFICATION_STATUSES.incomplete;
                        const safeUrl = safeHttpUrl(src.url);
                        return (
                          <tr key={src.id}>
                            <td>
                              <strong>{src.title}</strong>
                              <div className="bpd-subtle">{src.authority}</div>
                              <div className="bpd-subtle">{src.summary}</div>
                            </td>
                            <td>
                              <span className="bpd-badge bpd-badge--neutral">
                                {src.dataKind === 'official_reference'
                                  ? 'Official Reference'
                                  : 'Illustrative Demo'}
                              </span>
                              <div className="bpd-spacer-xs" />
                              <span className={badgeClass(freshness.effectiveStatus)}>
                                {statusMeta.glyph} {statusMeta.label}
                              </span>
                            </td>
                            <td>
                              {src.state}
                              <div className="bpd-subtle">{src.jurisdictionTier}</div>
                            </td>
                            <td>
                              {src.lastVerifiedAt}
                              {freshness.isStale && (
                                <div className="bpd-error">Re-verification overdue</div>
                              )}
                            </td>
                            <td>
                              {safeUrl ? (
                                <a
                                  className="bpd-link"
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {safeUrl}
                                </a>
                              ) : (
                                <span className="bpd-error">Link unavailable</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div
              id="bpd-panel-glossary"
              role="tabpanel"
              aria-labelledby="bpd-tab-glossary"
              hidden={activeTab !== 'glossary'}
              className="bpd-panel"
            >
              <div className="bpd-card-grid">
                {BIODIVERSITY_GLOSSARY.map((item) => (
                  <article key={item.term} className="bpd-card">
                    <div className="bpd-card__header">
                      <h3>{item.term}</h3>
                      <span className="bpd-badge bpd-badge--neutral">{item.kind}</span>
                    </div>
                    <p>{item.plain}</p>
                  </article>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
