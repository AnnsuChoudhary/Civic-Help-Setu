/**
 * @file DisasterBankRejectionNavigator.jsx
 * @description Responsive, accessible, privacy-safe navigator for disaster compensation
 * bank rejection and Aadhaar/NPCI seeding correction (#6485).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CROSS_LINKS,
  DEFAULT_REFERENCE_DATE,
  DEPARTMENTS,
  ESCALATION_LADDER,
  FAILURE_REASONS,
  OFFICIAL_SOURCES,
  SAMPLE_SCENARIOS,
  SCHEMES,
  STATE_VARIATIONS,
} from './catalog.js';
import {
  ACTION_TYPES,
  TRACKER_STATUSES,
  analyzeTimelineChronology,
  buildCorrectionPlan,
  buildCsvExport,
  buildJsonExport,
  buildPrintableSummaryText,
  filterSources,
  validateAndSanitizeEntry,
  validateCatalogSources,
} from './engine.js';
import { getSafeOfficialUrl, scanAndRedactSensitiveText } from './privacy.js';
import { clearDraft, loadDraft, saveDraft } from './storage.js';
import { SUPPORTED_LOCALES, getCopy } from './translations.js';
import './navigator.css';

const TABS = [
  { id: 'navigator', key: 'navigator' },
  { id: 'sources', key: 'sources' },
  { id: 'tracker', key: 'tracker' },
  { id: 'grievance', key: 'grievance' },
];

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function StatusBadge({ status, labels }) {
  const safeStatus = ['verified', 'stale', 'unavailable', 'conflicting', 'incomplete', 'unverified'].includes(status)
    ? status
    : 'unverified';
  return (
    <span className={`dcrn-badge dcrn-badge-${safeStatus}`}>
      {labels[safeStatus] || safeStatus}
    </span>
  );
}

function SourceCard({ source, statusLabels }) {
  const { health } = source;
  const safeUrl = health?.safeUrl || getSafeOfficialUrl(source.url);
  return (
    <article className="dcrn-source-card" data-source-id={source.id}>
      <div className="dcrn-entry-head">
        <strong>{source.title}</strong>
        <StatusBadge status={health?.effectiveStatus || source.status} labels={statusLabels} />
      </div>
      <div className="dcrn-source-meta">
        <span>Authority: {source.authority}</span>
        <span>Jurisdiction: {source.jurisdictionLevel} ({source.stateCode})</span>
        <span>Last verified: {source.lastVerifiedAt || 'Not dated'}</span>
      </div>
      <p style={{ margin: '0.35rem 0' }}>{source.summary}</p>
      {source.note && (
        <p className="dcrn-field-hint" style={{ marginBottom: '0.35rem' }}>
          {source.note}
        </p>
      )}
      {health?.warning && (
        <div className="dcrn-callout dcrn-callout-warn" role="note" style={{ marginTop: '0.45rem' }}>
          {health.warning}
        </div>
      )}
      <p style={{ margin: '0.45rem 0 0', fontSize: '0.88rem' }}>
        {safeUrl ? (
          <a href={safeUrl} target="_blank" rel="noopener noreferrer">
            Official portal: {safeUrl}
          </a>
        ) : (
          <span>Official URL unavailable or blocked (HTTPS required).</span>
        )}
      </p>
    </article>
  );
}

export default function DisasterBankRejectionNavigator({
  initialTab = 'navigator',
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
  simulateLoadError = false,
}) {
  const initialLoaded = useMemo(() => loadDraft(), []);
  const [draft, setDraft] = useState(initialLoaded.draft);
  const [recoveredCorrupt, setRecoveredCorrupt] = useState(initialLoaded.recoveredCorrupt);
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'navigator'
  );
  const [loadError, setLoadError] = useState(Boolean(simulateLoadError));
  const [statusMessage, setStatusMessage] = useState('');

  // Sources tab filters
  const [sourceSchemeFilter, setSourceSchemeFilter] = useState('all');
  const [sourceStateFilter, setSourceStateFilter] = useState('all');
  const [sourceStatusFilter, setSourceStatusFilter] = useState('all');
  const [sourceQuery, setSourceQuery] = useState('');

  // Tracker form state
  const [entryDate, setEntryDate] = useState(referenceDate);
  const [entryAuthority, setEntryAuthority] = useState('');
  const [entryActionType, setEntryActionType] = useState('seeding_requested');
  const [entryRefAlias, setEntryRefAlias] = useState('');
  const [entryStatus, setEntryStatus] = useState('pending');
  const [entryNotes, setEntryNotes] = useState('');
  const [entryErrors, setEntryErrors] = useState([]);
  const [exportPreview, setExportPreview] = useState('');

  const tabRefs = useRef([]);
  const copy = getCopy(draft.locale);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  const catalogHealth = useMemo(() => {
    if (loadError) {
      return { valid: false, errors: ['Simulated catalog fetch error.'], evaluated: [] };
    }
    return validateCatalogSources(sources, referenceDate);
  }, [loadError, sources, referenceDate]);

  const plan = useMemo(
    () => buildCorrectionPlan(draft.config, { sources, referenceDate }),
    [draft.config, sources, referenceDate]
  );

  const filteredSources = useMemo(
    () =>
      filterSources(
        sources,
        {
          schemeId: sourceSchemeFilter,
          stateId: sourceStateFilter,
          status: sourceStatusFilter,
          query: sourceQuery,
        },
        referenceDate
      ),
    [sources, sourceSchemeFilter, sourceStateFilter, sourceStatusFilter, sourceQuery, referenceDate]
  );

  const timeline = useMemo(
    () => analyzeTimelineChronology(draft.entries),
    [draft.entries]
  );

  const entryNotesScan = useMemo(
    () => scanAndRedactSensitiveText(entryNotes),
    [entryNotes]
  );

  const docCount = plan.reason.documents.length;
  const completedDocs = plan.reason.documents.filter((d) =>
    draft.checkedDocIds.includes(d.id)
  ).length;
  const progressPct = docCount > 0 ? Math.round((completedDocs / docCount) * 100) : 0;

  const updateConfig = (patch) => {
    setDraft((prev) => {
      const nextStateId = patch.stateId ?? prev.config.stateId;
      const stateObj = STATE_VARIATIONS.find((s) => s.id === nextStateId) || STATE_VARIATIONS[0];
      const nextDistrictId =
        patch.stateId && !stateObj.districts.some((d) => d.id === prev.config.districtId)
          ? stateObj.districts[0].id
          : patch.districtId ?? prev.config.districtId;
      return {
        ...prev,
        config: {
          ...prev.config,
          ...patch,
          districtId: nextDistrictId,
        },
      };
    });
  };

  const toggleDoc = (docId) => {
    setDraft((prev) => {
      const exists = prev.checkedDocIds.includes(docId);
      return {
        ...prev,
        checkedDocIds: exists
          ? prev.checkedDocIds.filter((id) => id !== docId)
          : [...prev.checkedDocIds, docId],
      };
    });
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleAddEntry = (event) => {
    event.preventDefault();
    const res = validateAndSanitizeEntry(
      {
        eventDate: entryDate,
        authority: entryAuthority,
        actionType: entryActionType,
        referenceAlias: entryRefAlias,
        status: entryStatus,
        notes: entryNotes,
      },
      draft.entries,
      referenceDate
    );

    if (!res.ok) {
      setEntryErrors(res.errors);
      setStatusMessage('Please fix the highlighted tracker validation errors.');
      return;
    }

    setEntryErrors([]);
    setDraft((prev) => ({
      ...prev,
      entries: [...prev.entries, res.entry],
    }));
    setEntryAuthority('');
    setEntryRefAlias('');
    setEntryNotes('');
    setStatusMessage(
      res.redactedCount > 0
        ? `Saved locally with ${res.redactedCount} sensitive item(s) automatically redacted.`
        : 'Tracker entry saved locally (not officially confirmed).'
    );
  };

  const handleDeleteEntry = (entryId) => {
    setDraft((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== entryId),
    }));
    setStatusMessage('Removed local tracker entry.');
  };

  const handleLoadSample = (sample) => {
    setDraft((prev) => ({
      ...prev,
      config: { ...prev.config, ...sample.config },
      entries: sample.entries.map((e) => ({ ...e })),
    }));
    setStatusMessage(`Loaded privacy-safe fictional example: ${sample.label}`);
  };

  const handleClearAll = () => {
    const fresh = clearDraft();
    setDraft(fresh);
    setExportPreview('');
    setEntryErrors([]);
    setRecoveredCorrupt(false);
    setStatusMessage('Cleared all local browser notes and selections.');
  };

  const handleRetryCatalog = () => {
    setLoadError(false);
    setStatusMessage('Catalog reloaded.');
  };

  if (loadError) {
    return (
      <main className="dcrn-page">
        <header className="dcrn-hero">
          <span className="dcrn-kicker">{copy.kicker}</span>
          <h1>{copy.title}</h1>
        </header>
        <section className="dcrn-callout dcrn-callout-danger" role="alert">
          <strong>{copy.states.errorTitle}</strong>
          <p style={{ margin: '0.3rem 0 0.7rem' }}>{copy.states.errorBody}</p>
          <button type="button" className="dcrn-btn dcrn-btn-primary" onClick={handleRetryCatalog}>
            {copy.controls.retry}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className={`dcrn-page${draft.lowBandwidth ? ' dcrn-low-bw' : ''}`}>
      <header className="dcrn-hero">
        <div className="dcrn-hero-top">
          <span className="dcrn-kicker">{copy.kicker}</span>
          <div className="dcrn-controls dcrn-no-print">
            <label htmlFor="dcrn-lang-select" className="dcrn-sr-only">
              {copy.controls.language}
            </label>
            <select
              id="dcrn-lang-select"
              value={draft.locale}
              onChange={(e) => setDraft((prev) => ({ ...prev, locale: e.target.value }))}
              aria-label={copy.controls.language}
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.label}
                </option>
              ))}
            </select>
            <label className="dcrn-inline-check">
              <input
                type="checkbox"
                checked={draft.lowBandwidth}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, lowBandwidth: e.target.checked }))
                }
              />
              {copy.controls.lowBandwidth}
            </label>
            <button
              type="button"
              className="dcrn-btn"
              onClick={() => {
                if (typeof window !== 'undefined' && typeof window.print === 'function') {
                  window.print();
                }
              }}
            >
              {copy.controls.print}
            </button>
          </div>
        </div>

        <h1>{copy.title}</h1>
        <p className="dcrn-subtitle">{copy.subtitle}</p>

        <div className="dcrn-callout dcrn-callout-warn" role="note">
          <strong>{copy.disclaimerTitle}</strong>
          <span>{copy.disclaimerBody}</span>
        </div>

        <div className="dcrn-callout dcrn-callout-info" role="note">
          <span>{copy.privacyNote}</span>
        </div>

        {recoveredCorrupt && (
          <div className="dcrn-callout dcrn-callout-warn" role="status">
            <strong>Recovered from unreadable saved draft</strong>
            <span>Previous browser storage data could not be parsed, so a clean draft was started.</span>
          </div>
        )}

        {!catalogHealth.valid && catalogHealth.errors.length > 0 && (
          <div className="dcrn-callout dcrn-callout-danger" role="alert">
            <strong>Catalog integrity warning</strong>
            <span>{catalogHealth.errors.join(' ')}</span>
          </div>
        )}
      </header>

      <div role="status" aria-live="polite" className="dcrn-sr-only">
        {statusMessage}
      </div>
      {statusMessage && (
        <div className="dcrn-callout dcrn-callout-ok dcrn-no-print" style={{ marginBottom: '1rem' }}>
          {statusMessage}
        </div>
      )}

      <div
        className="dcrn-tablist"
        role="tablist"
        aria-label="Disaster compensation bank rejection navigator sections"
      >
        {TABS.map((tab, idx) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`dcrn-tab-${tab.id}`}
            type="button"
            role="tab"
            className="dcrn-tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`dcrn-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {copy.tabs[tab.key]}
          </button>
        ))}
      </div>

      {/* TAB 1: STEP-BY-STEP NAVIGATOR */}
      <section
        id="dcrn-panel-navigator"
        role="tabpanel"
        aria-labelledby="dcrn-tab-navigator"
        hidden={activeTab !== 'navigator'}
      >
        <div className="dcrn-card">
          <h2>Configure your situation</h2>
          <div className="dcrn-grid">
            <div className="dcrn-field">
              <label htmlFor="dcrn-scheme">{copy.selectors.scheme}</label>
              <select
                id="dcrn-scheme"
                value={draft.config.schemeId}
                onChange={(e) => updateConfig({ schemeId: e.target.value })}
              >
                {SCHEMES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-state">{copy.selectors.state}</label>
              <select
                id="dcrn-state"
                value={draft.config.stateId}
                onChange={(e) => updateConfig({ stateId: e.target.value })}
              >
                {STATE_VARIATIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-district">{copy.selectors.district}</label>
              <select
                id="dcrn-district"
                value={plan.district.id}
                onChange={(e) => updateConfig({ districtId: e.target.value })}
              >
                {plan.state.districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-dept">{copy.selectors.department}</label>
              <select
                id="dcrn-dept"
                value={draft.config.departmentId}
                onChange={(e) => updateConfig({ departmentId: e.target.value })}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-reason">{copy.selectors.reason}</label>
              <select
                id="dcrn-reason"
                value={draft.config.reasonId}
                onChange={(e) => updateConfig({ reasonId: e.target.value })}
              >
                {FAILURE_REASONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-ref">{copy.selectors.referenceAlias}</label>
              <input
                id="dcrn-ref"
                type="text"
                value={draft.config.referenceAlias}
                placeholder="e.g. REL-****-42"
                aria-invalid={!plan.validation.referenceValid}
                aria-describedby="dcrn-ref-hint"
                onChange={(e) => updateConfig({ referenceAlias: e.target.value })}
              />
              {!plan.validation.referenceValid ? (
                <p id="dcrn-ref-hint" className="dcrn-field-error" role="alert">
                  {plan.validation.referenceReason}
                </p>
              ) : (
                <p id="dcrn-ref-hint" className="dcrn-field-hint">
                  Use only masked aliases (no Aadhaar, PAN, phone, or full account number).
                </p>
              )}
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-fail-date">{copy.selectors.failureDate}</label>
              <input
                id="dcrn-fail-date"
                type="date"
                value={draft.config.failureDate}
                max={referenceDate}
                aria-invalid={!plan.validation.failureDateValid}
                aria-describedby="dcrn-date-hint"
                onChange={(e) => updateConfig({ failureDate: e.target.value })}
              />
              {!plan.validation.failureDateValid ? (
                <p id="dcrn-date-hint" className="dcrn-field-error" role="alert">
                  {plan.validation.failureDateError}
                </p>
              ) : (
                <p id="dcrn-date-hint" className="dcrn-field-hint">
                  {plan.daysSinceFailure !== null
                    ? `${plan.daysSinceFailure} day(s) since failure notice (reference date: ${referenceDate}).`
                    : 'Helps you track follow-up dates.'}
                </p>
              )}
            </div>
          </div>

          <div className="dcrn-btn-row dcrn-no-print">
            {SAMPLE_SCENARIOS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="dcrn-btn"
                onClick={() => handleLoadSample(sample)}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {plan.hasAttentionSources && (
          <div className="dcrn-callout dcrn-callout-warn" role="alert" style={{ marginBottom: '1rem' }}>
            <strong>Source freshness / availability alert</strong>
            <span>{copy.states.staleAlert}</span>
          </div>
        )}

        <div className="dcrn-grid-2">
          <div className="dcrn-card">
            <h2>{copy.sections.meaningHeading}</h2>
            <p>{plan.reason.plainMeaning}</p>
            <div className="dcrn-callout dcrn-callout-info">
              <strong>Bank rejection ≠ Eligibility revoked</strong>
              <span>{plan.nonImpersonationNote}</span>
            </div>
            <h3 style={{ marginTop: '1rem' }}>{copy.sections.authorityHeading}</h3>
            <p><strong>{plan.primaryContact}</strong></p>
            <p className="dcrn-field-hint">{plan.reason.estimatedActionWindow}</p>
          </div>

          <div className="dcrn-card">
            <h2>{copy.sections.channelsHeading}</h2>
            <p><strong>Scheme:</strong> {plan.scheme.name}</p>
            <p><strong>Payer / Rail:</strong> {plan.scheme.payer} ({plan.scheme.disbursementRail})</p>
            <p><strong>Correction channel:</strong> {plan.scheme.correctionChannel}</p>
            <p><strong>State / District variation ({plan.state.name} · {plan.district.name}):</strong> {plan.state.variationSummary}</p>
            <p className="dcrn-field-hint"><strong>Local forms:</strong> {plan.state.localForms}</p>
            <p className="dcrn-field-hint"><strong>Portal note:</strong> {plan.state.portalNote}</p>
          </div>
        </div>

        <div className="dcrn-grid-2">
          <div className="dcrn-card">
            <h2>{copy.sections.stepsHeading}</h2>
            <ol className="dcrn-steps">
              {plan.reason.steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <p style={{ margin: '0.25rem 0 0' }}>{step.detail}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="dcrn-card">
            <h2>
              {copy.sections.documentsHeading} ({completedDocs}/{docCount})
            </h2>
            <div className="dcrn-progress-track" aria-label={`Document checklist progress: ${progressPct}%`}>
              <div className="dcrn-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <ul className="dcrn-checklist">
              {plan.reason.documents.map((doc) => (
                <li key={doc.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.checkedDocIds.includes(doc.id)}
                      onChange={() => toggleDoc(doc.id)}
                    />
                    <span>
                      {doc.label}{' '}
                      {doc.required && <span className="dcrn-badge dcrn-badge-user">Required</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="dcrn-card">
          <h2>{copy.sections.sourcesHeading} ({plan.relevantSources.length})</h2>
          {plan.relevantSources.map((src) => (
            <SourceCard key={src.id} source={src} statusLabels={copy.statusLabels} />
          ))}
        </div>
      </section>

      {/* TAB 2: OFFICIAL SOURCES & VARIATIONS */}
      <section
        id="dcrn-panel-sources"
        role="tabpanel"
        aria-labelledby="dcrn-tab-sources"
        hidden={activeTab !== 'sources'}
      >
        <div className="dcrn-card">
          <h2>Filter official government &amp; regulator sources</h2>
          <p className="dcrn-field-hint">
            All time-sensitive entries include jurisdiction, official HTTPS URL, and last-verified date (stale threshold: 180 days from {referenceDate}).
          </p>
          <div className="dcrn-grid">
            <div className="dcrn-field">
              <label htmlFor="dcrn-src-scheme">Scheme</label>
              <select
                id="dcrn-src-scheme"
                value={sourceSchemeFilter}
                onChange={(e) => setSourceSchemeFilter(e.target.value)}
              >
                <option value="all">All schemes</option>
                {SCHEMES.map((s) => (
                  <option key={s.id} value={s.id}>{s.shortName}</option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-src-state">Jurisdiction / State</label>
              <select
                id="dcrn-src-state"
                value={sourceStateFilter}
                onChange={(e) => setSourceStateFilter(e.target.value)}
              >
                <option value="all">All jurisdictions</option>
                {STATE_VARIATIONS.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-src-status">Verification status</label>
              <select
                id="dcrn-src-status"
                value={sourceStatusFilter}
                onChange={(e) => setSourceStatusFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                {Object.entries(copy.statusLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-src-query">Search sources</label>
              <input
                id="dcrn-src-query"
                type="search"
                value={sourceQuery}
                placeholder="e.g. NPCI, PFMS, PMFBY, UP"
                onChange={(e) => setSourceQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {filteredSources.length === 0 ? (
          <div className="dcrn-card" role="status">
            <h3>{copy.states.emptyTitle}</h3>
            <p>{copy.states.emptyBody}</p>
            <button
              type="button"
              className="dcrn-btn"
              onClick={() => {
                setSourceSchemeFilter('all');
                setSourceStateFilter('all');
                setSourceStatusFilter('all');
                setSourceQuery('');
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="dcrn-card">
            {filteredSources.map((src) => (
              <SourceCard key={src.id} source={src} statusLabels={copy.statusLabels} />
            ))}
          </div>
        )}
      </section>

      {/* TAB 3: PRIVACY-SAFE TRACKER */}
      <section
        id="dcrn-panel-tracker"
        role="tabpanel"
        aria-labelledby="dcrn-tab-tracker"
        hidden={activeTab !== 'tracker'}
      >
        <div className="dcrn-card">
          <h2>{copy.sections.trackerHeading}</h2>
          <p className="dcrn-field-hint">
            Entries stay strictly in your browser&apos;s local storage, are labeled <strong>{copy.userEnteredBadge}</strong>, and never contact any government or bank server.
          </p>

          <form onSubmit={handleAddEntry} noValidate>
            <div className="dcrn-grid">
              <div className="dcrn-field">
                <label htmlFor="dcrn-entry-date">Event date</label>
                <input
                  id="dcrn-entry-date"
                  type="date"
                  value={entryDate}
                  max={referenceDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  required
                />
              </div>

              <div className="dcrn-field">
                <label htmlFor="dcrn-entry-action">Action / event type</label>
                <select
                  id="dcrn-entry-action"
                  value={entryActionType}
                  onChange={(e) => setEntryActionType(e.target.value)}
                >
                  {ACTION_TYPES.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </div>

              <div className="dcrn-field">
                <label htmlFor="dcrn-entry-authority">Office / bank branch (generic)</label>
                <input
                  id="dcrn-entry-authority"
                  type="text"
                  value={entryAuthority}
                  placeholder="e.g. Tehsil Relief Cell or Home Bank Branch"
                  onChange={(e) => setEntryAuthority(e.target.value)}
                  required
                />
              </div>

              <div className="dcrn-field">
                <label htmlFor="dcrn-entry-ref">Masked reference alias</label>
                <input
                  id="dcrn-entry-ref"
                  type="text"
                  value={entryRefAlias}
                  placeholder="e.g. GRV-****-12"
                  onChange={(e) => setEntryRefAlias(e.target.value)}
                />
              </div>

              <div className="dcrn-field">
                <label htmlFor="dcrn-entry-status">Status (self-noted)</label>
                <select
                  id="dcrn-entry-status"
                  value={entryStatus}
                  onChange={(e) => setEntryStatus(e.target.value)}
                >
                  {TRACKER_STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="dcrn-field">
              <label htmlFor="dcrn-entry-notes">Notes (auto-scanned for sensitive data)</label>
              <textarea
                id="dcrn-entry-notes"
                rows={3}
                value={entryNotes}
                maxLength={600}
                placeholder="Write summary notes only. Do not include Aadhaar, OTP, PIN, PAN, phone, email, or full bank account numbers."
                onChange={(e) => setEntryNotes(e.target.value)}
              />
              {entryNotesScan.hadSensitiveData && (
                <p className="dcrn-field-error" role="alert">
                  Sensitive data detected ({entryNotesScan.findings.map((f) => f.label).join(', ')}). It will be automatically redacted before saving.
                </p>
              )}
            </div>

            {entryErrors.length > 0 && (
              <div className="dcrn-callout dcrn-callout-danger" role="alert">
                <strong>Could not save entry</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                  {entryErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="dcrn-btn-row">
              <button type="submit" className="dcrn-btn dcrn-btn-primary">
                Save local tracker entry
              </button>
              <button
                type="button"
                className="dcrn-btn"
                onClick={() => handleLoadSample(SAMPLE_SCENARIOS[0])}
              >
                Load fictional sample
              </button>
              <button type="button" className="dcrn-btn dcrn-btn-danger" onClick={handleClearAll}>
                Clear all local data
              </button>
            </div>
          </form>
        </div>

        <div className="dcrn-card">
          <h3>Saved timeline ({timeline.sorted.length})</h3>
          {timeline.warnings.map((w) => (
            <div key={w} className="dcrn-callout dcrn-callout-warn" role="alert" style={{ marginBottom: '0.75rem' }}>
              {w}
            </div>
          ))}
          {timeline.sorted.length === 0 ? (
            <p className="dcrn-field-hint">
              No entries yet. Add a masked correction attempt above or load a privacy-safe fictional sample scenario.
            </p>
          ) : (
            timeline.sorted.map((entry) => (
              <article key={entry.id} className="dcrn-entry-card">
                <div className="dcrn-entry-head">
                  <div>
                    <strong>{entry.eventDate}</strong> · {entry.authority}{' '}
                    <span className="dcrn-badge dcrn-badge-user">{copy.userEnteredBadge}</span>
                  </div>
                  <button
                    type="button"
                    className="dcrn-btn dcrn-btn-danger dcrn-no-print"
                    onClick={() => handleDeleteEntry(entry.id)}
                  >
                    Remove
                  </button>
                </div>
                <p style={{ margin: '0.2rem 0', fontSize: '0.9rem' }}>
                  <strong>Action:</strong> {ACTION_TYPES.find((a) => a.id === entry.actionType)?.label || entry.actionType} ·{' '}
                  <strong>Masked Ref:</strong> {entry.referenceAlias || 'None'} ·{' '}
                  <strong>Status:</strong> {entry.status}
                </p>
                {entry.notes && <p style={{ margin: '0.25rem 0 0' }}>{entry.notes}</p>}
              </article>
            ))
          )}

          <div className="dcrn-btn-row dcrn-no-print">
            <button
              type="button"
              className="dcrn-btn"
              onClick={() => {
                const text = buildPrintableSummaryText(plan, draft.entries, draft.checkedDocIds);
                setExportPreview(text);
                triggerDownload('disaster-bank-correction-summary.txt', text, 'text/plain;charset=utf-8');
              }}
            >
              Export printable TXT summary
            </button>
            <button
              type="button"
              className="dcrn-btn"
              onClick={() => {
                const json = buildJsonExport(plan, draft.entries, draft.checkedDocIds);
                setExportPreview(json);
                triggerDownload('disaster-bank-correction-export.json', json, 'application/json;charset=utf-8');
              }}
            >
              Export safe JSON
            </button>
            <button
              type="button"
              className="dcrn-btn"
              onClick={() => {
                const csv = buildCsvExport(draft.entries);
                setExportPreview(csv);
                triggerDownload('disaster-bank-correction-tracker.csv', csv, 'text/csv;charset=utf-8');
              }}
            >
              Export safe CSV
            </button>
          </div>
          {exportPreview && (
            <pre className="dcrn-export-preview" aria-label="Export preview">
              {exportPreview}
            </pre>
          )}
        </div>
      </section>

      {/* TAB 4: GRIEVANCE LADDER & GLOSSARY */}
      <section
        id="dcrn-panel-grievance"
        role="tabpanel"
        aria-labelledby="dcrn-tab-grievance"
        hidden={activeTab !== 'grievance'}
      >
        <div className="dcrn-card">
          <h2>{copy.sections.ladderHeading}</h2>
          <p className="dcrn-field-hint">
            Selected scheme escalation hint: <strong>{plan.scheme.grievanceHint}</strong>
          </p>
          <ol className="dcrn-steps">
            {ESCALATION_LADDER.map((step) => {
              const safeUrl = getSafeOfficialUrl(step.url);
              return (
                <li key={step.level}>
                  <strong>{step.level}: {step.who}</strong>
                  <p style={{ margin: '0.25rem 0' }}><strong>When:</strong> {step.when}</p>
                  <p style={{ margin: '0.25rem 0' }}><strong>Bring:</strong> {step.bring}</p>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
                    <strong>Channel:</strong> {step.officialChannel}
                    {safeUrl && (
                      <>
                        {' · '}
                        <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                          {safeUrl}
                        </a>
                      </>
                    )}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="dcrn-card">
          <h2>{copy.sections.glossaryHeading}</h2>
          <dl style={{ margin: 0 }}>
            {copy.glossary.map((item) => (
              <div
                key={item.term}
                style={{ padding: '0.65rem 0', borderBottom: '1px solid var(--border-light, rgba(255,255,255,0.1))' }}
              >
                <dt style={{ fontWeight: 700 }}>{item.term}</dt>
                <dd style={{ margin: '0.2rem 0 0', color: 'var(--text-secondary, #cbd5e1)' }}>
                  {item.plain}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="dcrn-card">
          <h2>{copy.sections.crossLinksHeading}</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {CROSS_LINKS.map((link) => (
              <li key={link.to} style={{ marginBottom: '0.7rem' }}>
                <Link to={link.to} style={{ fontWeight: 700, color: 'var(--accent-main, #7dd3fc)' }}>
                  {link.label}
                </Link>
                <p className="dcrn-field-hint" style={{ marginTop: '0.15rem' }}>{link.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
