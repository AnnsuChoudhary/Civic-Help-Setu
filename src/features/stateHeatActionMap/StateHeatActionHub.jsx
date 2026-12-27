import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import CoolingCentreMap from './CoolingCentreMap.jsx';
import {
  CATEGORY_LABELS,
  DEPARTMENT_LABELS,
  HEAT_CATALOG,
  ISSUE_GUIDES,
  NATIONAL_OFFICIAL_LINKS,
  PREPAREDNESS_CHECKLIST,
  STATE_AUTHORITY_GUIDES,
} from './catalog.js';
import {
  buildPrintableSummary,
  filterHeatRecords,
  getTodayIstIso,
  parseAndEnrichCatalog,
  resolveAccessibleAlternative,
  resolveAuthorityGuide,
  summarizeRecords,
} from './engine.js';
import { buildRedactedReferenceEntry, safeOfficialHttpsUrl } from './privacy.js';
import {
  clearReferenceNotes,
  loadSavedReferenceNotes,
  saveReferenceNotes,
} from './storage.js';
import { GLOSSARY_ITEMS, TRANSLATIONS } from './translations.js';
import './workspace.css';

const defaultLoader = async () => HEAT_CATALOG;

function formatAmenityValue(value, t) {
  if (value === true) return t.yesLabel;
  if (value === false) return t.noLabel;
  return t.unknownLabel;
}

function StatusBadge({ statusKey, t }) {
  const isWarn = ['stale', 'conflict', 'cancelled', 'unavailable', 'expired'].includes(statusKey);
  const isInfo = ['incomplete', 'future'].includes(statusKey);
  const cls = isWarn
    ? 'heat-badge heat-badge--warn'
    : isInfo
      ? 'heat-badge heat-badge--info'
      : 'heat-badge heat-badge--ok';
  return <span className={cls}>{t.freshnessLabels[statusKey] || statusKey}</span>;
}

export default function StateHeatActionHub({
  loadData = defaultLoader,
  today = undefined,
}) {
  const referenceDate = useMemo(() => today || getTodayIstIso(), [today]);
  const [lang, setLang] = useState('en');
  const t = TRANSLATIONS[lang];

  const [loadState, setLoadState] = useState('loading');
  const [records, setRecords] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const [activeTab, setActiveTab] = useState('hub');
  const [viewMode, setViewMode] = useState('map');
  const [selectedId, setSelectedId] = useState('up-lko-demo-hall');

  const [filters, setFilters] = useState({
    stateCode: '',
    district: '',
    department: '',
    category: '',
    status: '',
    accessibleOnly: false,
    waterOnly: false,
    search: '',
  });

  const [authorityState, setAuthorityState] = useState('DL');
  const [issueKey, setIssueKey] = useState('cooling_centre');
  const [checkedIds, setCheckedIds] = useState([]);

  const [refCode, setRefCode] = useState('');
  const [wardNote, setWardNote] = useState('');
  const [formError, setFormError] = useState('');
  const [lastRedactions, setLastRedactions] = useState([]);
  const [savedNotes, setSavedNotes] = useState(() => loadSavedReferenceNotes());
  const [copyFeedback, setCopyFeedback] = useState('');

  useEffect(() => {
    let active = true;

    Promise.resolve()
      .then(loadData)
      .then((rows) => parseAndEnrichCatalog(rows, referenceDate))
      .then((enriched) => {
        if (!active) return;
        setRecords(enriched);
        setLoadError('');
        setLoadState('ready');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Unable to validate heat action catalog.');
        setLoadState('error');
      });

    return () => {
      active = false;
    };
  }, [loadData, referenceDate, attempt]);

  const stateOptions = useMemo(
    () =>
      [...new Map(records.map((r) => [r.stateCode, r.state])).entries()].sort((a, b) =>
        a[1].localeCompare(b[1]),
      ),
    [records],
  );

  const districtOptions = useMemo(() => {
    const scoped = filters.stateCode
      ? records.filter((r) => r.stateCode === filters.stateCode)
      : records;
    return [...new Set(scoped.map((r) => r.district))].sort((a, b) => a.localeCompare(b));
  }, [records, filters.stateCode]);

  const filteredRecords = useMemo(
    () => filterHeatRecords(records, filters),
    [records, filters],
  );

  const stats = useMemo(() => summarizeRecords(filteredRecords), [filteredRecords]);

  const selectedRecord = useMemo(() => {
    if (!filteredRecords.length) return null;
    return (
      filteredRecords.find((item) => item.id === selectedId) ||
      records.find((item) => item.id === selectedId) ||
      filteredRecords[0]
    );
  }, [filteredRecords, records, selectedId]);

  const alternativeRecord = useMemo(
    () => resolveAccessibleAlternative(selectedRecord, records),
    [selectedRecord, records],
  );

  const activeAuthorityGuide = useMemo(
    () => resolveAuthorityGuide(authorityState),
    [authorityState],
  );

  const activeIssueGuide = ISSUE_GUIDES[issueKey] || ISSUE_GUIDES.cooling_centre;

  const updateFilter = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'stateCode') next.district = '';
      return next;
    });
  };

  const resetFilters = () => {
    setFilters({
      stateCode: '',
      district: '',
      department: '',
      category: '',
      status: '',
      accessibleOnly: false,
      waterOnly: false,
      search: '',
    });
  };

  const handleSaveNote = (e) => {
    e.preventDefault();
    setFormError('');
    setLastRedactions([]);

    const result = buildRedactedReferenceEntry({
      referenceCode: refCode,
      note: wardNote,
      stateCode: filters.stateCode || selectedRecord?.stateCode || '',
      district: filters.district || selectedRecord?.district || '',
      ward: selectedRecord?.ward || '',
    });

    if (!result.ok) {
      setFormError(
        result.errorCode === 'invalid_ref' ? t.validationErrorRef : t.validationErrorEmpty,
      );
      return;
    }

    const updated = [result.entry, ...savedNotes].slice(0, 25);
    setSavedNotes(updated);
    saveReferenceNotes(updated);
    setLastRedactions(result.entry.redactions);
    setRefCode('');
    setWardNote('');
  };

  const handleClearNotes = () => {
    clearReferenceNotes();
    setSavedNotes([]);
    setLastRedactions([]);
  };

  const handleCopySummary = async () => {
    const summaryText = buildPrintableSummary({
      record: selectedRecord,
      notes: savedNotes,
      today: referenceDate,
    });
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
        setCopyFeedback(t.copiedFeedback);
      } else {
        setCopyFeedback('Clipboard API unavailable in this browser — use Print instead.');
      }
    } catch {
      setCopyFeedback('Could not copy automatically — use Print instead.');
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const toggleChecklist = (id) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="section heat-hub-root" lang={lang}>
      <div className="container heat-hub-container">
        <div className="heat-top-bar">
          <Link to="/learn" className="heat-back-link">
            ← {t.backToLearn}
          </Link>
          <div className="heat-lang-wrap">
            <label htmlFor="heat-lang-select">{t.languageLabel}</label>
            <select
              id="heat-lang-select"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
        </div>

        <StandardPageHeader
          eyebrow={t.eyebrow}
          badgeText={t.badge}
          badgeType="warning"
          align="left"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: t.title },
          ]}
          title={t.title}
          subtitle={t.subtitle}
        />

        <aside className="heat-banner heat-banner--notice" role="note" aria-label={t.disclaimerTitle}>
          <strong>{t.disclaimerTitle}:</strong> {t.disclaimerBody}
        </aside>

        <aside className="heat-banner heat-banner--emergency" role="note" aria-label={t.emergencyStripTitle}>
          <strong>{t.emergencyStripTitle}:</strong> {t.emergencyStripBody}
        </aside>

        <nav className="heat-tabs" aria-label="Heat action hub sections">
          {[
            ['hub', t.navOverview],
            ['authorities', t.navAuthorities],
            ['checkin', t.navCheckIn],
            ['glossary', t.navGlossary],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`heat-tab-btn${activeTab === key ? ' heat-tab-btn--active' : ''}`}
              aria-current={activeTab === key ? 'page' : undefined}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        {activeTab === 'hub' && (
          <main className="heat-main-panel">
            {loadState === 'loading' && (
              <LoadingState title={t.loadingTitle} message={t.loadingMessage} />
            )}

            {loadState === 'error' && (
              <ErrorState
                title={t.errorTitle}
                message={loadError}
                retryLabel={t.retryButton}
                onRetry={() => {
                  setLoadState('loading');
                  setLoadError('');
                  setAttempt((prev) => prev + 1);
                }}
                fallbackContent={
                  <div className="heat-error-fallback">
                    <p>{t.errorFallbackNote}</p>
                    <ul>
                      {NATIONAL_OFFICIAL_LINKS.slice(0, 3).map((link) => (
                        <li key={link.id}>
                          <a href={safeOfficialHttpsUrl(link.url)} target="_blank" rel="noopener noreferrer">
                            {link.label[lang]}
                          </a>{' '}
                          ({link.lastVerified})
                        </li>
                      ))}
                    </ul>
                  </div>
                }
              />
            )}

            {loadState === 'ready' && (
              <>
                <section className="heat-summary-grid" aria-label="Catalog summary metrics">
                  <div className="heat-stat-card">
                    <span className="heat-stat-value">{stats.total}</span>
                    <span className="heat-stat-label">{t.summaryCards.total}</span>
                  </div>
                  <div className="heat-stat-card">
                    <span className="heat-stat-value">{stats.official}</span>
                    <span className="heat-stat-label">{t.summaryCards.official}</span>
                  </div>
                  <div className="heat-stat-card">
                    <span className="heat-stat-value">{stats.sample}</span>
                    <span className="heat-stat-label">{t.summaryCards.sample}</span>
                  </div>
                  <div className="heat-stat-card heat-stat-card--warn">
                    <span className="heat-stat-value">{stats.flagged}</span>
                    <span className="heat-stat-label">{t.summaryCards.flagged}</span>
                  </div>
                </section>

                <section className="heat-filters-card" aria-labelledby="heat-filters-title">
                  <div className="heat-filters-top">
                    <h2 id="heat-filters-title">{t.filtersHeading}</h2>
                    <button type="button" className="heat-btn-secondary" onClick={resetFilters}>
                      {t.resetFilters}
                    </button>
                  </div>

                  <div className="heat-filters-grid">
                    <label>
                      <span>{t.filterState}</span>
                      <select
                        value={filters.stateCode}
                        onChange={(e) => updateFilter('stateCode', e.target.value)}
                      >
                        <option value="">{t.allOption}</option>
                        {stateOptions.map(([code, name]) => (
                          <option key={code} value={code}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>{t.filterDistrict}</span>
                      <select
                        value={filters.district}
                        onChange={(e) => updateFilter('district', e.target.value)}
                      >
                        <option value="">{t.allOption}</option>
                        {districtOptions.map((district) => (
                          <option key={district} value={district}>
                            {district}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>{t.filterDepartment}</span>
                      <select
                        value={filters.department}
                        onChange={(e) => updateFilter('department', e.target.value)}
                      >
                        <option value="">{t.allOption}</option>
                        {Object.entries(DEPARTMENT_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label[lang]}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>{t.filterCategory}</span>
                      <select
                        value={filters.category}
                        onChange={(e) => updateFilter('category', e.target.value)}
                      >
                        <option value="">{t.allOption}</option>
                        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label[lang]}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>{t.filterStatus}</span>
                      <select
                        value={filters.status}
                        onChange={(e) => updateFilter('status', e.target.value)}
                      >
                        <option value="">{t.allOption}</option>
                        {[
                          'current',
                          'stale',
                          'conflict',
                          'cancelled',
                          'unavailable',
                          'incomplete',
                        ].map((key) => (
                          <option key={key} value={key}>
                            {t.freshnessLabels[key]}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      <span>{t.filterSearch}</span>
                      <input
                        type="search"
                        value={filters.search}
                        placeholder={t.filterSearchPlaceholder}
                        onChange={(e) => updateFilter('search', e.target.value)}
                      />
                    </label>
                  </div>

                  <div className="heat-filter-checks">
                    <label className="heat-checkbox">
                      <input
                        type="checkbox"
                        checked={filters.accessibleOnly}
                        onChange={(e) => updateFilter('accessibleOnly', e.target.checked)}
                      />
                      <span>{t.filterAccessibleOnly}</span>
                    </label>
                    <label className="heat-checkbox">
                      <input
                        type="checkbox"
                        checked={filters.waterOnly}
                        onChange={(e) => updateFilter('waterOnly', e.target.checked)}
                      />
                      <span>{t.filterWaterOnly}</span>
                    </label>

                    <div className="heat-view-toggle" role="group" aria-label={t.viewToggleLabel}>
                      <button
                        type="button"
                        className={`heat-chip-btn${viewMode === 'map' ? ' heat-chip-btn--active' : ''}`}
                        aria-pressed={viewMode === 'map'}
                        onClick={() => setViewMode('map')}
                      >
                        {t.viewMap}
                      </button>
                      <button
                        type="button"
                        className={`heat-chip-btn${viewMode === 'list' ? ' heat-chip-btn--active' : ''}`}
                        aria-pressed={viewMode === 'list'}
                        onClick={() => setViewMode('list')}
                      >
                        {t.viewList}
                      </button>
                    </div>
                  </div>
                </section>

                <p className="heat-live-count" role="status" aria-live="polite">
                  {filteredRecords.length} {t.summaryCards.total}
                </p>

                {filteredRecords.length === 0 ? (
                  <EmptyState
                    title={t.emptyTitle}
                    message={t.emptyMessage}
                    actionLabel={t.resetFilters}
                    onAction={resetFilters}
                  />
                ) : (
                  <div className={`heat-workspace-layout${viewMode === 'list' ? ' heat-workspace-layout--list' : ''}`}>
                    {viewMode === 'map' && (
                      <div className="heat-workspace-map-col">
                        <CoolingCentreMap
                          records={filteredRecords}
                          selectedId={selectedRecord?.id}
                          onSelect={setSelectedId}
                          lang={lang}
                          t={t}
                        />
                      </div>
                    )}

                    <div className="heat-workspace-detail-col">
                      {selectedRecord ? (
                        <article
                          className="heat-detail-card"
                          aria-labelledby="heat-selected-entry-title"
                        >
                          <div className="heat-card-meta-row">
                            <span
                              className={`heat-origin-pill heat-origin-pill--${selectedRecord.dataOrigin}`}
                            >
                              {t.originLabels[selectedRecord.dataOrigin]}
                            </span>
                            <StatusBadge statusKey={selectedRecord.status.primaryStatus} t={t} />
                          </div>

                          <h3 id="heat-selected-entry-title">
                            {selectedRecord.latest.title[lang]}
                          </h3>
                          <p className="heat-jurisdiction-line">
                            {selectedRecord.state} · {selectedRecord.district} · {selectedRecord.ward}
                          </p>
                          <p className="heat-authority-line">
                            <strong>{selectedRecord.authority}</strong> ·{' '}
                            {DEPARTMENT_LABELS[selectedRecord.department]?.[lang]}
                          </p>

                          <p className="heat-entry-summary">{selectedRecord.latest.summary[lang]}</p>

                          <div className="heat-subblock">
                            <h4>{t.timestampsHeading}</h4>
                            <dl className="heat-dl">
                              <div>
                                <dt>{t.publishedLabel}</dt>
                                <dd>{selectedRecord.latest.published || t.unconfirmed}</dd>
                              </div>
                              <div>
                                <dt>{t.verifiedLabel}</dt>
                                <dd>
                                  {selectedRecord.latest.lastVerified} (window:{' '}
                                  {selectedRecord.status.windowDays}d)
                                </dd>
                              </div>
                              <div>
                                <dt>{t.effectiveLabel}</dt>
                                <dd>
                                  {selectedRecord.latest.effectiveFrom || t.unconfirmed} →{' '}
                                  {selectedRecord.latest.effectiveTo || t.unconfirmed}
                                </dd>
                              </div>
                              <div>
                                <dt>{t.hoursLabel}</dt>
                                <dd>{selectedRecord.latest.hoursNote || t.unconfirmed}</dd>
                              </div>
                              <div>
                                <dt>{t.statusTimestampLabel}</dt>
                                <dd>{selectedRecord.latest.statusCheckedAt || t.unconfirmed}</dd>
                              </div>
                            </dl>
                          </div>

                          <div className="heat-subblock">
                            <h4>{t.accessibleAltHeading}</h4>
                            <dl className="heat-dl heat-dl--compact">
                              <div>
                                <dt>{t.stepFreeLabel}</dt>
                                <dd>{formatAmenityValue(selectedRecord.amenities?.stepFree, t)}</dd>
                              </div>
                              <div>
                                <dt>{t.seatingLabel}</dt>
                                <dd>{formatAmenityValue(selectedRecord.amenities?.seating, t)}</dd>
                              </div>
                              <div>
                                <dt>{t.waterLabel}</dt>
                                <dd>{formatAmenityValue(selectedRecord.amenities?.water, t)}</dd>
                              </div>
                              <div>
                                <dt>{t.orsLabel}</dt>
                                <dd>{formatAmenityValue(selectedRecord.amenities?.ors, t)}</dd>
                              </div>
                              <div>
                                <dt>{t.restroomLabel}</dt>
                                <dd>{formatAmenityValue(selectedRecord.amenities?.restroom, t)}</dd>
                              </div>
                            </dl>

                            {alternativeRecord && (
                              <div className="heat-alt-box">
                                <strong>{t.alternativeActionLabel}:</strong>{' '}
                                {alternativeRecord.latest.title[lang]} ({alternativeRecord.district},{' '}
                                {alternativeRecord.ward}){' '}
                                <button
                                  type="button"
                                  className="heat-link-btn"
                                  onClick={() => setSelectedId(alternativeRecord.id)}
                                >
                                  Inspect
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="heat-source-actions">
                            {selectedRecord.latest.sourceUrl &&
                            selectedRecord.latest.state !== 'unavailable' ? (
                              <a
                                className="heat-btn-primary"
                                href={safeOfficialHttpsUrl(selectedRecord.latest.sourceUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {t.sourceOpenLabel} ↗
                              </a>
                            ) : selectedRecord.latest.state === 'unavailable' ? (
                              <span className="heat-badge heat-badge--warn">
                                {t.sourceUnavailableLabel}
                              </span>
                            ) : null}
                            <button type="button" className="heat-btn-secondary" onClick={handlePrint}>
                              {t.printCard}
                            </button>
                            <button
                              type="button"
                              className="heat-btn-secondary"
                              onClick={handleCopySummary}
                            >
                              {t.copySummaryBtn}
                            </button>
                          </div>

                          {copyFeedback && (
                            <p className="heat-feedback" role="status">
                              {copyFeedback}
                            </p>
                          )}

                          {Array.isArray(selectedRecord.latest.extraLinks) &&
                            selectedRecord.latest.extraLinks.length > 0 && (
                              <ul className="heat-extra-links">
                                {selectedRecord.latest.extraLinks.map((link) => (
                                  <li key={link.url}>
                                    <a
                                      href={safeOfficialHttpsUrl(link.url)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      {link.label} ↗
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            )}

                          {selectedRecord.history.length > 1 && (
                            <details className="heat-history-details">
                              <summary>
                                {t.historyHeading} ({selectedRecord.history.length})
                              </summary>
                              <ol className="heat-history-list">
                                {selectedRecord.history
                                  .slice()
                                  .reverse()
                                  .map((ver, idx) => (
                                    <li key={ver.version}>
                                      <strong>
                                        {ver.version} · {ver.state}
                                        {idx > 0 ? ` (${t.freshnessLabels.superseded})` : ''}
                                      </strong>{' '}
                                      — {ver.title[lang]} (verified {ver.lastVerified})
                                    </li>
                                  ))}
                              </ol>
                            </details>
                          )}
                        </article>
                      ) : (
                        <p>{t.noSelection}</p>
                      )}
                    </div>
                  </div>
                )}

                {filteredRecords.length > 0 && (
                  <section className="heat-cards-section" aria-label="Ward heat records list">
                    <div className="heat-cards-grid">
                      {filteredRecords.map((item) => {
                        const isSelected = selectedRecord?.id === item.id;
                        return (
                          <article
                            key={item.id}
                            className={`heat-record-card${isSelected ? ' heat-record-card--selected' : ''}`}
                          >
                            <div className="heat-card-meta-row">
                              <span
                                className={`heat-origin-pill heat-origin-pill--${item.dataOrigin}`}
                              >
                                {t.originLabels[item.dataOrigin]}
                              </span>
                              <StatusBadge statusKey={item.status.primaryStatus} t={t} />
                            </div>
                            <h3>{item.latest.title[lang]}</h3>
                            <p className="heat-jurisdiction-line">
                              {item.state} · {item.district} · {item.ward}
                            </p>
                            <p className="heat-card-date-line">
                              {t.verifiedLabel}: {item.latest.lastVerified} ·{' '}
                              {CATEGORY_LABELS[item.category]?.[lang]}
                            </p>
                            <button
                              type="button"
                              className="heat-btn-secondary"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedId(item.id)}
                            >
                              Inspect details
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </main>
        )}

        {activeTab === 'authorities' && (
          <main className="heat-panel-card">
            <h2>{t.authorityHeading}</h2>
            <p>{t.authorityIntro}</p>

            <div className="heat-filters-grid">
              <label>
                <span>{t.filterState}</span>
                <select
                  value={authorityState}
                  onChange={(e) => setAuthorityState(e.target.value)}
                >
                  {STATE_AUTHORITY_GUIDES.map((guide) => (
                    <option key={guide.stateCode} value={guide.stateCode}>
                      {guide.stateName}
                    </option>
                  ))}
                  <option value="OTHER">{t.unlistedStateOption}</option>
                </select>
              </label>

              <label>
                <span>{t.authorityIssueLabel}</span>
                <select value={issueKey} onChange={(e) => setIssueKey(e.target.value)}>
                  {Object.entries(ISSUE_GUIDES).map(([key, guide]) => (
                    <option key={key} value={key}>
                      {guide.label[lang]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="heat-subblock" role="region" aria-label="Resolved authority details">
              <h3>{activeAuthorityGuide.primaryAuthority}</h3>
              {activeAuthorityGuide.isFallback && (
                <p className="heat-badge heat-badge--info">National fallback active</p>
              )}
              <p>{activeAuthorityGuide.departmentNote[lang]}</p>
              <p>
                <strong>{t.verifiedLabel}:</strong> {activeAuthorityGuide.lastVerified} ·{' '}
                <a
                  href={safeOfficialHttpsUrl(activeAuthorityGuide.portalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.sourceOpenLabel} ↗
                </a>
              </p>
              <p>
                <strong>{t.escalationHeading}:</strong>{' '}
                {activeAuthorityGuide.escalationPath[lang]}
              </p>
            </div>

            <div className="heat-two-col">
              <div className="heat-subblock">
                <h3>{t.stepsHeading}</h3>
                <ol className="heat-list">
                  {activeIssueGuide.steps[lang].map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
              <div className="heat-subblock">
                <h3>{t.documentsHeading}</h3>
                <ul className="heat-list">
                  {activeIssueGuide.documents[lang].map((doc) => (
                    <li key={doc}>{doc}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="heat-subblock">
              <h3>{t.checklistHeading}</h3>
              <p className="heat-muted">{t.checklistHint}</p>
              <div className="heat-checklist">
                {PREPAREDNESS_CHECKLIST.map((item) => (
                  <label key={item.id} className="heat-checkbox">
                    <input
                      type="checkbox"
                      checked={checkedIds.includes(item.id)}
                      onChange={() => toggleChecklist(item.id)}
                    />
                    <span>{item[lang]}</span>
                  </label>
                ))}
              </div>
              <p role="status">
                {checkedIds.length} / {PREPAREDNESS_CHECKLIST.length} checked
              </p>
              <button type="button" className="heat-btn-secondary" onClick={handlePrint}>
                {t.printCard}
              </button>
            </div>
          </main>
        )}

        {activeTab === 'checkin' && (
          <main className="heat-panel-card">
            <h2>{t.checkInHeading}</h2>
            <p>{t.checkInIntro}</p>

            <form className="heat-note-form" onSubmit={handleSaveNote} noValidate>
              <label>
                <span>{t.refInputLabel}</span>
                <input
                  type="text"
                  value={refCode}
                  placeholder={t.refInputPlaceholder}
                  onChange={(e) => setRefCode(e.target.value)}
                />
              </label>
              <label>
                <span>{t.wardNoteLabel}</span>
                <textarea
                  rows={3}
                  value={wardNote}
                  placeholder={t.wardNotePlaceholder}
                  onChange={(e) => setWardNote(e.target.value)}
                />
              </label>

              {formError && (
                <p className="heat-form-error" role="alert">
                  {formError}
                </p>
              )}

              {lastRedactions.length > 0 && (
                <p className="heat-feedback" role="status">
                  {t.redactionNoticePrefix} {lastRedactions.join(', ')}
                </p>
              )}

              <div className="heat-form-actions">
                <button type="submit" className="heat-btn-primary">
                  {t.saveNoteBtn}
                </button>
                {savedNotes.length > 0 && (
                  <button type="button" className="heat-btn-secondary" onClick={handleClearNotes}>
                    {t.clearNotesBtn}
                  </button>
                )}
              </div>
            </form>

            <section className="heat-subblock" aria-labelledby="saved-notes-heading">
              <h3 id="saved-notes-heading">{t.savedNotesHeading}</h3>
              {savedNotes.length === 0 ? (
                <p className="heat-muted">{t.noSavedNotes}</p>
              ) : (
                <ul className="heat-saved-list">
                  {savedNotes.map((item) => (
                    <li key={item.id}>
                      {item.maskedReference && (
                        <strong className="heat-masked-ref">{item.maskedReference}</strong>
                      )}{' '}
                      <span>{item.note}</span>
                      <span className="heat-note-meta">
                        {item.district ? ` · ${item.district}` : ''} · {item.createdAt.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </main>
        )}

        {activeTab === 'glossary' && (
          <main className="heat-panel-card">
            <h2>{t.glossaryHeading}</h2>
            <dl className="heat-glossary-list">
              {GLOSSARY_ITEMS.map((entry) => (
                <div key={entry.term.en} className="heat-glossary-item">
                  <dt>{entry.term[lang]}</dt>
                  <dd>{entry.definition[lang]}</dd>
                </div>
              ))}
            </dl>

            <section className="heat-subblock">
              <h3>Official National Reference Links</h3>
              <ul className="heat-official-list">
                {NATIONAL_OFFICIAL_LINKS.map((link) => (
                  <li key={link.id}>
                    <a
                      href={safeOfficialHttpsUrl(link.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.label[lang]} ↗
                    </a>
                    <div className="heat-note-meta">
                      {link.authority} · {link.jurisdiction} · {t.verifiedLabel}: {link.lastVerified}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
