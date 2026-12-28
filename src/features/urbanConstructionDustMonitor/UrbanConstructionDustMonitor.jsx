/**
 * @file UrbanConstructionDustMonitor.jsx
 * @description Accessible, responsive ward-level workspace for the Urban Construction
 * Dust Mitigation Inspection and Roadside Compliance Monitor (#6481).
 *
 * Reuses StandardPageHeader and AsyncStatePanel (LoadingState, EmptyState, ErrorState).
 * Keeps unverified citizen reports strictly separate from official published findings.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/AsyncStatePanel.jsx';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_WARD_RECORDS,
  ISSUE_TYPE_OPTIONS,
  OFFICIAL_SOURCE_REFERENCES,
  STATE_OPTIONS,
} from './catalog.js';
import {
  buildPrintableSummary,
  evaluateRecordFreshness,
  filterWardRecords,
  summarizeWardHealth,
} from './engine.js';
import { detectSensitiveContent, safeOfficialHref } from './privacy.js';
import {
  FRESHNESS_STATUSES,
  RECORD_CLASSES,
  validateLocalNoteDraft,
} from './schema.js';
import {
  clearLocalNotes,
  deleteLocalNote,
  loadLocalNotes,
  saveLocalNote,
} from './storage.js';
import {
  DUST_GLOSSARY,
  getCopy,
  SUPPORTED_LOCALES,
} from './translations.js';
import AuthorityAndMeasuresPanel from './AuthorityAndMeasuresPanel.jsx';
import IssueAndActionTracker from './IssueAndActionTracker.jsx';
import './workspace.css';

const TAB_KEYS = ['ward', 'measures', 'tracker', 'notes', 'sources', 'glossary'];

const INITIAL_FILTERS = {
  query: '',
  state: 'all',
  ward: 'all',
  recordClass: 'all',
  freshness: 'all',
};

const INITIAL_NOTE_DRAFT = {
  stateId: 'DL',
  wardLabel: '',
  corridorLabel: '',
  issueType: 'uncovered_stockpile',
  observedDate: DEFAULT_AS_OF_DATE,
  summary: '',
  externalRefCode: '',
  sourceUrl: '',
  unverifiedAcknowledged: false,
};

function statusBadgeClass(status) {
  if (status === FRESHNESS_STATUSES.VERIFIED || status === 'published_closed') {
    return 'ucdm-badge ucdm-badge--verified';
  }
  if (
    status === FRESHNESS_STATUSES.UNAVAILABLE
    || status === FRESHNESS_STATUSES.CONFLICTING
    || status === FRESHNESS_STATUSES.REVOKED
  ) {
    return 'ucdm-badge ucdm-badge--danger';
  }
  if (
    status === FRESHNESS_STATUSES.STALE
    || status === FRESHNESS_STATUSES.SUPERSEDED
    || status === FRESHNESS_STATUSES.INCOMPLETE
    || status === FRESHNESS_STATUSES.EFFECTIVE_LATER
    || status === 'overdue_reported'
  ) {
    return 'ucdm-badge ucdm-badge--warning';
  }
  return 'ucdm-badge ucdm-badge--citizen';
}

function statusSymbol(status) {
  if (status === FRESHNESS_STATUSES.VERIFIED) return '✓ ';
  if (status === FRESHNESS_STATUSES.UNAVAILABLE || status === FRESHNESS_STATUSES.REVOKED) return '✕ ';
  if (
    status === FRESHNESS_STATUSES.CONFLICTING
    || status === FRESHNESS_STATUSES.STALE
    || status === FRESHNESS_STATUSES.SUPERSEDED
    || status === FRESHNESS_STATUSES.INCOMPLETE
  ) {
    return '⚠ ';
  }
  return '○ ';
}

export default function UrbanConstructionDustMonitor() {
  const [locale, setLocale] = useState('en');
  const [activeTab, setActiveTab] = useState('ward');
  const [asOfDate, setAsOfDate] = useState(DEFAULT_AS_OF_DATE);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loadState, setLoadState] = useState('ready');
  const [retryCount, setRetryCount] = useState(0);
  const [localNotes, setLocalNotes] = useState([]);
  const [noteDraft, setNoteDraft] = useState(INITIAL_NOTE_DRAFT);
  const [noteErrors, setNoteErrors] = useState({});
  const [noteFeedback, setNoteFeedback] = useState('');
  const [showPrintable, setShowPrintable] = useState(false);

  const tabRefs = useRef([]);
  const copy = getCopy(locale);

  useEffect(() => {
    setLocalNotes(loadLocalNotes());
  }, []);

  const wardOptions = useMemo(() => {
    const scoped = filters.state === 'all'
      ? DEMO_WARD_RECORDS
      : DEMO_WARD_RECORDS.filter((rec) => rec.stateId === filters.state);
    return Array.from(new Set(scoped.map((rec) => rec.wardLabel))).sort();
  }, [filters.state]);

  const filteredItems = useMemo(
    () => filterWardRecords(DEMO_WARD_RECORDS, filters, asOfDate),
    [filters, asOfDate],
  );

  const health = useMemo(
    () => summarizeWardHealth(DEMO_WARD_RECORDS, asOfDate),
    [asOfDate],
  );

  const printableText = useMemo(
    () => buildPrintableSummary({
      records: filteredItems.map((item) => item.record),
      localNotes,
      asOfDate,
      stateFilter: filters.state,
    }),
    [filteredItems, localNotes, asOfDate, filters.state],
  );

  const hasSensitiveDraftWarning = useMemo(
    () =>
      detectSensitiveContent(noteDraft.summary)
      || detectSensitiveContent(noteDraft.corridorLabel)
      || detectSensitiveContent(noteDraft.wardLabel),
    [noteDraft.summary, noteDraft.corridorLabel, noteDraft.wardLabel],
  );

  function handleTabKeyDown(event, currentIndex) {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TAB_KEYS.length;
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;
    if (nextIndex >= 0) {
      event.preventDefault();
      setActiveTab(TAB_KEYS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  function handleRetry() {
    setRetryCount((prev) => prev + 1);
    setLoadState('ready');
  }

  function handleSaveNote(event) {
    event.preventDefault();
    const validation = validateLocalNoteDraft(noteDraft);
    if (!validation.valid) {
      setNoteErrors(validation.errors);
      setNoteFeedback('');
      return;
    }
    const result = saveLocalNote(noteDraft, asOfDate);
    setLocalNotes(result.notes);
    setNoteErrors({});
    setNoteFeedback(
      `${copy.localNote.savedBanner}${result.saved.redactionApplied ? ' Personal/sensitive patterns were automatically redacted.' : ''}`,
    );
    setNoteDraft({
      ...INITIAL_NOTE_DRAFT,
      stateId: noteDraft.stateId,
      observedDate: noteDraft.observedDate,
    });
  }

  function handleDeleteNote(id) {
    setLocalNotes(deleteLocalNote(id));
  }

  function handleClearNotes() {
    setLocalNotes(clearLocalNotes());
    setNoteFeedback('All local observation notes cleared from this browser.');
  }

  function handleResetFilters() {
    setFilters(INITIAL_FILTERS);
  }

  return (
    <main className="ucdm-page" lang={locale}>
      <div className="ucdm-container">
        <StandardPageHeader
          eyebrow={copy.eyebrow}
          badgeText={copy.badgeText}
          badgeType="neutral"
          title={copy.title}
          subtitle={copy.subtitle}
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Learn', to: '/learn' },
            { label: 'Construction Dust Monitor' },
          ]}
        >
          <div className="ucdm-toolbar">
            <label className="ucdm-inline-control" htmlFor="ucdm-locale-select">
              <span>{copy.languageLabel}</span>
              <select
                id="ucdm-locale-select"
                value={locale}
                onChange={(event) => setLocale(event.target.value)}
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="ucdm-inline-control" htmlFor="ucdm-asof-date">
              <span>{copy.asOfLabel}</span>
              <input
                id="ucdm-asof-date"
                type="date"
                value={asOfDate}
                onChange={(event) => setAsOfDate(event.target.value || DEFAULT_AS_OF_DATE)}
              />
            </label>

            <button
              type="button"
              className="ucdm-btn"
              onClick={() => setShowPrintable((prev) => !prev)}
            >
              {copy.controls.printSummary}
            </button>
          </div>
        </StandardPageHeader>

        <div className="ucdm-banner ucdm-banner--warning" role="note">
          <strong>{copy.disclaimerTitle}.</strong> {copy.disclaimerBody}
        </div>

        <section className="ucdm-metrics-grid" aria-label="Ward record provenance summary">
          <div className="ucdm-metric-card">
            <span className="ucdm-metric-value">{health.total}</span>
            <span className="ucdm-metric-label">{copy.metrics.totalRecords}</span>
          </div>
          <div className="ucdm-metric-card">
            <span className="ucdm-metric-value">{health.officialCount}</span>
            <span className="ucdm-metric-label">{copy.metrics.officialCount}</span>
          </div>
          <div className="ucdm-metric-card">
            <span className="ucdm-metric-value">{health.citizenReportCount}</span>
            <span className="ucdm-metric-label">{copy.metrics.citizenCount}</span>
          </div>
          <div className="ucdm-metric-card">
            <span className="ucdm-metric-value">{health.attentionCount}</span>
            <span className="ucdm-metric-label">{copy.metrics.staleOrUnavailable}</span>
          </div>
        </section>

        {showPrintable && (
          <section className="ucdm-card" aria-label="Printable redacted summary">
            <div className="ucdm-card-head">
              <h2>Redacted plain-text summary</h2>
              <button
                type="button"
                className="ucdm-btn"
                onClick={() => {
                  if (typeof window !== 'undefined' && typeof window.print === 'function') {
                    window.print();
                  }
                }}
              >
                Print page
              </button>
            </div>
            <pre className="ucdm-summary-pre">{printableText}</pre>
          </section>
        )}

        <div className="ucdm-tablist" role="tablist" aria-label="Construction dust monitor sections">
          {TAB_KEYS.map((key, index) => (
            <button
              key={key}
              ref={(el) => { tabRefs.current[index] = el; }}
              id={`ucdm-tab-${key}`}
              type="button"
              role="tab"
              className="ucdm-tab"
              aria-selected={activeTab === key}
              aria-controls={`ucdm-panel-${key}`}
              tabIndex={activeTab === key ? 0 : -1}
              onClick={() => setActiveTab(key)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {copy.tabs[key]}
            </button>
          ))}
        </div>

        <div
          id={`ucdm-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`ucdm-tab-${activeTab}`}
          className="ucdm-stack"
        >
          {activeTab === 'ward' && (
            <section className="ucdm-stack" aria-label="Ward construction dust records">
              <div className="ucdm-card">
                <div className="ucdm-filters-grid">
                  <div className="ucdm-field">
                    <label htmlFor="ucdm-filter-query">{copy.filters.searchLabel}</label>
                    <input
                      id="ucdm-filter-query"
                      type="search"
                      placeholder={copy.filters.searchPlaceholder}
                      value={filters.query}
                      onChange={(event) => setFilters((prev) => ({ ...prev, query: event.target.value }))}
                    />
                  </div>

                  <div className="ucdm-field">
                    <label htmlFor="ucdm-filter-state">{copy.filters.stateLabel}</label>
                    <select
                      id="ucdm-filter-state"
                      value={filters.state}
                      onChange={(event) => setFilters((prev) => ({
                        ...prev,
                        state: event.target.value,
                        ward: 'all',
                      }))}
                    >
                      <option value="all">{copy.filters.all}</option>
                      {STATE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="ucdm-field">
                    <label htmlFor="ucdm-filter-ward">{copy.filters.wardLabel}</label>
                    <select
                      id="ucdm-filter-ward"
                      value={filters.ward}
                      onChange={(event) => setFilters((prev) => ({ ...prev, ward: event.target.value }))}
                    >
                      <option value="all">{copy.filters.all}</option>
                      {wardOptions.map((ward) => (
                        <option key={ward} value={ward}>{ward}</option>
                      ))}
                    </select>
                  </div>

                  <div className="ucdm-field">
                    <label htmlFor="ucdm-filter-class">{copy.filters.recordClassLabel}</label>
                    <select
                      id="ucdm-filter-class"
                      value={filters.recordClass}
                      onChange={(event) => setFilters((prev) => ({ ...prev, recordClass: event.target.value }))}
                    >
                      <option value="all">{copy.filters.all}</option>
                      {Object.values(RECORD_CLASSES).map((cls) => (
                        <option key={cls} value={cls}>
                          {copy.recordClassLabels[cls] || cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="ucdm-field">
                    <label htmlFor="ucdm-filter-status">{copy.filters.freshnessLabel}</label>
                    <select
                      id="ucdm-filter-status"
                      value={filters.freshness}
                      onChange={(event) => setFilters((prev) => ({ ...prev, freshness: event.target.value }))}
                    >
                      <option value="all">{copy.filters.all}</option>
                      {Object.values(FRESHNESS_STATUSES).map((st) => (
                        <option key={st} value={st}>
                          {copy.statusLabels[st] || st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="ucdm-card-head">
                  <button type="button" className="ucdm-btn" onClick={handleResetFilters}>
                    {copy.filters.reset}
                  </button>
                  <button type="button" className="ucdm-btn" onClick={() => setLoadState('loading')}>
                    {copy.controls.simulateLoading}
                  </button>
                  <button type="button" className="ucdm-btn" onClick={() => setLoadState('error')}>
                    {copy.controls.simulateError}
                  </button>
                  {loadState !== 'ready' && (
                    <button type="button" className="ucdm-btn ucdm-btn--primary" onClick={() => setLoadState('ready')}>
                      {copy.controls.restoreData}
                    </button>
                  )}
                </div>
              </div>

              {loadState === 'loading' && (
                <LoadingState title={copy.loadingTitle} message={copy.loadingMessage} />
              )}

              {loadState === 'error' && (
                <ErrorState
                  title={copy.errorTitle}
                  message={copy.errorMessage}
                  errorCode="SOURCE_UNAVAILABLE"
                  onRetry={handleRetry}
                  retryCount={retryCount}
                  maxRetries={3}
                  retryLabel="Retry source check"
                />
              )}

              {loadState === 'ready' && filteredItems.length === 0 && (
                <EmptyState
                  title={copy.emptyTitle}
                  message={copy.emptyMessage}
                  actionLabel={copy.filters.reset}
                  onAction={handleResetFilters}
                />
              )}

              {loadState === 'ready' && filteredItems.length > 0 && (
                <div className="ucdm-grid">
                  {filteredItems.map(({ record, freshness, source }) => {
                    const href = safeOfficialHref(source?.url || '');
                    const isCitizen = record.recordClass === RECORD_CLASSES.CITIZEN_REPORT;
                    return (
                      <article key={record.id} className="ucdm-card">
                        <div className="ucdm-card-head">
                          <span className={isCitizen ? 'ucdm-badge ucdm-badge--citizen' : 'ucdm-chip'}>
                            {copy.recordClassLabels[record.recordClass] || record.recordClass}
                          </span>
                          <span className={statusBadgeClass(freshness.status)}>
                            {statusSymbol(freshness.status)}
                            {copy.statusLabels[freshness.status] || freshness.status}
                          </span>
                          <span className="ucdm-chip ucdm-chip--sample">{record.dataKind}</span>
                        </div>

                        <h3>{record.title}</h3>
                        <p className="ucdm-muted">
                          {record.stateId} · {record.districtLabel} · {record.wardLabel}
                        </p>
                        <p>{record.summary}</p>

                        {freshness.warning && (
                          <p className="ucdm-warning-text">{freshness.warning}</p>
                        )}

                        {record.supersedesId && (
                          <p className="ucdm-muted">
                            Supersedes earlier notice record <code>{record.supersedesId}</code>.
                          </p>
                        )}

                        <div className="ucdm-meta-row">
                          <span>Authority: {record.authorityLabel}</span>
                          <span>Last verified: {record.lastVerifiedAt || 'missing'}</span>
                        </div>

                        <div className="ucdm-meta-row">
                          <span>Corridor: {record.corridorLabel}</span>
                          {href && record.sourceAvailable !== false ? (
                            <a href={href} target="_blank" rel="noopener noreferrer">
                              {source.title}
                            </a>
                          ) : (
                            <span className="ucdm-muted">
                              {isCitizen ? 'No official source (unverified report)' : 'Official link unavailable'}
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === 'measures' && (
            <AuthorityAndMeasuresPanel
              asOfDate={asOfDate}
              copy={copy}
              statusBadgeClass={statusBadgeClass}
            />
          )}

          {activeTab === 'tracker' && (
            <IssueAndActionTracker
              records={filteredItems.map((item) => item.record)}
              asOfDate={asOfDate}
              copy={copy}
              statusBadgeClass={statusBadgeClass}
            />
          )}

          {activeTab === 'notes' && (
            <section className="ucdm-stack" aria-labelledby="ucdm-notes-heading">
              <div className="ucdm-card">
                <h2 id="ucdm-notes-heading">{copy.localNote.heading}</h2>
                <p className="ucdm-muted">{copy.localNote.intro}</p>
                <div className="ucdm-banner ucdm-banner--info" role="note">
                  {copy.localNote.privacyNotice}
                </div>

                {hasSensitiveDraftWarning && (
                  <div className="ucdm-banner ucdm-banner--warning" role="status">
                    Personal, credential, plate, or reference-ID pattern detected. It will be
                    automatically redacted before saving locally.
                  </div>
                )}

                {noteFeedback && (
                  <div className="ucdm-banner ucdm-banner--success" role="status" aria-live="polite">
                    {noteFeedback}
                  </div>
                )}

                <form onSubmit={handleSaveNote} noValidate className="ucdm-stack">
                  <div className="ucdm-filters-grid">
                    <div className="ucdm-field">
                      <label htmlFor="ucdm-note-state">State / UT</label>
                      <select
                        id="ucdm-note-state"
                        value={noteDraft.stateId}
                        onChange={(event) => setNoteDraft((prev) => ({ ...prev, stateId: event.target.value }))}
                      >
                        {STATE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>{opt.label}</option>
                        ))}
                      </select>
                      {noteErrors.stateId && <span className="ucdm-field-error">{noteErrors.stateId}</span>}
                    </div>

                    <div className="ucdm-field">
                      <label htmlFor="ucdm-note-ward">Ward / zone label</label>
                      <input
                        id="ucdm-note-ward"
                        type="text"
                        placeholder="e.g. Ward 14"
                        value={noteDraft.wardLabel}
                        onChange={(event) => setNoteDraft((prev) => ({ ...prev, wardLabel: event.target.value }))}
                      />
                      {noteErrors.wardLabel && <span className="ucdm-field-error">{noteErrors.wardLabel}</span>}
                    </div>

                    <div className="ucdm-field">
                      <label htmlFor="ucdm-note-date">Observation date</label>
                      <input
                        id="ucdm-note-date"
                        type="date"
                        value={noteDraft.observedDate}
                        onChange={(event) => setNoteDraft((prev) => ({ ...prev, observedDate: event.target.value }))}
                      />
                      {noteErrors.observedDate && <span className="ucdm-field-error">{noteErrors.observedDate}</span>}
                    </div>
                  </div>

                  <div className="ucdm-filters-grid">
                    <div className="ucdm-field">
                      <label htmlFor="ucdm-note-corridor">Public road / landmark</label>
                      <input
                        id="ucdm-note-corridor"
                        type="text"
                        placeholder="Public corridor or landmark (no private home address)"
                        value={noteDraft.corridorLabel}
                        onChange={(event) => setNoteDraft((prev) => ({ ...prev, corridorLabel: event.target.value }))}
                      />
                      {noteErrors.corridorLabel && <span className="ucdm-field-error">{noteErrors.corridorLabel}</span>}
                    </div>

                    <div className="ucdm-field">
                      <label htmlFor="ucdm-note-issue">Dust / debris category</label>
                      <select
                        id="ucdm-note-issue"
                        value={noteDraft.issueType}
                        onChange={(event) => setNoteDraft((prev) => ({ ...prev, issueType: event.target.value }))}
                      >
                        {ISSUE_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>{opt.label}</option>
                        ))}
                      </select>
                      {noteErrors.issueType && <span className="ucdm-field-error">{noteErrors.issueType}</span>}
                    </div>
                  </div>

                  <div className="ucdm-field">
                    <label htmlFor="ucdm-note-summary">Factual observation summary</label>
                    <textarea
                      id="ucdm-note-summary"
                      rows={3}
                      placeholder="Describe visible dust or debris from a public area. Avoid names, phone numbers, and vehicle plates."
                      value={noteDraft.summary}
                      onChange={(event) => setNoteDraft((prev) => ({ ...prev, summary: event.target.value }))}
                    />
                    {noteErrors.summary && <span className="ucdm-field-error">{noteErrors.summary}</span>}
                  </div>

                  <div className="ucdm-filters-grid">
                    <div className="ucdm-field">
                      <label htmlFor="ucdm-note-ref">External complaint reference (stored masked)</label>
                      <input
                        id="ucdm-note-ref"
                        type="text"
                        placeholder="Optional e.g. MCD-2026-4821"
                        value={noteDraft.externalRefCode}
                        onChange={(event) => setNoteDraft((prev) => ({ ...prev, externalRefCode: event.target.value }))}
                      />
                      {noteErrors.externalRefCode && (
                        <span className="ucdm-field-error">{noteErrors.externalRefCode}</span>
                      )}
                    </div>

                    <div className="ucdm-field">
                      <label htmlFor="ucdm-note-url">Official notice link (optional .gov.in / .nic.in)</label>
                      <input
                        id="ucdm-note-url"
                        type="url"
                        placeholder="https://cpcb.nic.in/..."
                        value={noteDraft.sourceUrl}
                        onChange={(event) => setNoteDraft((prev) => ({ ...prev, sourceUrl: event.target.value }))}
                      />
                      {noteErrors.sourceUrl && <span className="ucdm-field-error">{noteErrors.sourceUrl}</span>}
                    </div>
                  </div>

                  <label className="ucdm-checkbox" htmlFor="ucdm-note-ack">
                    <input
                      id="ucdm-note-ack"
                      type="checkbox"
                      checked={noteDraft.unverifiedAcknowledged}
                      onChange={(event) => setNoteDraft((prev) => ({
                        ...prev,
                        unverifiedAcknowledged: event.target.checked,
                      }))}
                    />
                    <span>{copy.localNote.ackText}</span>
                  </label>
                  {noteErrors.unverifiedAcknowledged && (
                    <span className="ucdm-field-error">{noteErrors.unverifiedAcknowledged}</span>
                  )}

                  <div className="ucdm-card-head">
                    <button type="submit" className="ucdm-btn ucdm-btn--primary">
                      {copy.localNote.saveBtn}
                    </button>
                    {localNotes.length > 0 && (
                      <button type="button" className="ucdm-btn ucdm-btn--danger" onClick={handleClearNotes}>
                        {copy.localNote.clearAllBtn}
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {localNotes.length === 0 ? (
                <EmptyState
                  title="No local notes saved"
                  message={copy.localNote.emptySaved}
                  compact
                />
              ) : (
                <div className="ucdm-grid">
                  {localNotes.map((note) => (
                    <article key={note.id} className="ucdm-card">
                      <div className="ucdm-card-head">
                        <span className="ucdm-badge ucdm-badge--citizen">
                          ○ Unverified local note (not submitted)
                        </span>
                        <span className="ucdm-chip">{note.observedDate}</span>
                      </div>
                      <h3>{note.corridorLabel}</h3>
                      <p className="ucdm-muted">{note.stateId} · {note.wardLabel} · {note.issueType}</p>
                      <p>{note.summary}</p>
                      <div className="ucdm-meta-row">
                        <span>Masked ref: {note.maskedRefCode || 'none'}</span>
                        <button
                          type="button"
                          className="ucdm-btn ucdm-btn--danger"
                          onClick={() => handleDeleteNote(note.id)}
                        >
                          {copy.localNote.deleteBtn}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'sources' && (
            <section className="ucdm-stack" aria-labelledby="ucdm-sources-heading">
              <h2 id="ucdm-sources-heading">Verified official government sources ({OFFICIAL_SOURCE_REFERENCES.length})</h2>
              <div className="ucdm-grid">
                {OFFICIAL_SOURCE_REFERENCES.map((src) => {
                  const freshness = evaluateRecordFreshness(src, asOfDate);
                  const href = safeOfficialHref(src.url);
                  return (
                    <article key={src.id} className="ucdm-card">
                      <div className="ucdm-card-head">
                        <span className="ucdm-chip">Tier: {src.tier}</span>
                        <span className={statusBadgeClass(freshness.status)}>
                          {statusSymbol(freshness.status)}
                          {copy.statusLabels[freshness.status] || freshness.status}
                        </span>
                      </div>
                      <h3>{src.title}</h3>
                      <p className="ucdm-muted">{src.authority} · {src.jurisdiction}</p>
                      <p>{src.summary}</p>
                      {freshness.warning && <p className="ucdm-warning-text">{freshness.warning}</p>}
                      <div className="ucdm-meta-row">
                        <span>Last verified: {src.lastVerifiedAt}</span>
                        {src.publishedDate && <span>Published: {src.publishedDate}</span>}
                        {src.effectiveDate && <span>Effective: {src.effectiveDate}</span>}
                        {src.revokedDate && <span>Revoked: {src.revokedDate}</span>}
                      </div>
                      {href && (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {href}
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'glossary' && (
            <section className="ucdm-stack" aria-labelledby="ucdm-glossary-heading">
              <h2 id="ucdm-glossary-heading">Plain-language glossary</h2>
              <div className="ucdm-grid">
                {DUST_GLOSSARY.map((item) => (
                  <article key={item.term} className="ucdm-card">
                    <h3>{item.term}</h3>
                    <p>{item.plain}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
