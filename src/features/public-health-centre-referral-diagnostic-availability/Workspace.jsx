import { useEffect, useMemo, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { FEATURE, EMPTY_SOURCE } from './data.js';
import {
  COMPARISON_RECORDS,
  compareFacilities,
  comparisonFreshness,
  correctionIssueUrl,
  searchComparisons,
} from './comparison.js';
import {
  buildPreparationSummary,
  filterTasks,
  getProgress,
  readDraft,
  sourceFreshness,
  sourcesToCsv,
  summarizeSources,
  validateSource,
} from './engine.js';
import './workspace.css';

const STORAGE_PREFIX = [FEATURE.slug, 'draft', 'v1'].join(':');

function emptyDraft() {
  return { checked: [], sources: [], notes: '', comparisons: [] };
}

function initialDraft(storageKey) {
  if (typeof window === 'undefined') return emptyDraft();
  const draft = readDraft(window.localStorage, storageKey);
  return { ...emptyDraft(), ...draft, comparisons: Array.isArray(draft.comparisons) ? draft.comparisons : [] };
}

function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function createSourceId() {
  return globalThis.crypto?.randomUUID?.()
    || [Date.now(), Math.random().toString(36).slice(2)].join('-');
}

function SourceField({ label, value, onChange, type = 'text', placeholder = '' }) {
  return (
    <label className="source-field">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export default function Workspace() {
  const auth = useOptionalAuth();
  const { t } = useLanguage();
  const storageKey = auth?.user?.id ? STORAGE_PREFIX + ':user:' + auth.user.id : STORAGE_PREFIX + ':guest';
  return <DiagnosticWorkspace key={storageKey} storageKey={storageKey} t={t} />;
}

function DiagnosticWorkspace({ storageKey, t }) {
  const [draft, setDraft] = useState(() => initialDraft(storageKey));
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [source, setSource] = useState(EMPTY_SOURCE);
  const [errors, setErrors] = useState([]);
  const [sourceFormOpen, setSourceFormOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [comparisonQuery, setComparisonQuery] = useState('');
  const [comparisonState, setComparisonState] = useState('');
  const [comparisonDistrict, setComparisonDistrict] = useState('');
  const [comparisonFacility, setComparisonFacility] = useState('');
  const [comparisonFreshnessFilter, setComparisonFreshnessFilter] = useState('');
  const [summaryText, setSummaryText] = useState('');
  const [summaryReviewed, setSummaryReviewed] = useState(false);

  const progress = getProgress(FEATURE.tasks, draft.checked);
  const visibleTasks = useMemo(
    () => filterTasks(FEATURE.tasks, query, group),
    [query, group],
  );
  const sourceSummary = summarizeSources(draft.sources);
  const comparisonRecords = useMemo(() => COMPARISON_RECORDS.map((record) => ({
    ...record,
    freshnessLabel: comparisonFreshness(record),
  })), []);
  const comparisonGroups = useMemo(() => compareFacilities(comparisonRecords), [comparisonRecords]);
  const visibleComparisons = useMemo(() => searchComparisons(comparisonRecords, {
    query: comparisonQuery,
    state: comparisonState,
    district: comparisonDistrict,
    facilityId: comparisonFacility,
    freshness: comparisonFreshnessFilter,
  }), [comparisonRecords, comparisonQuery, comparisonState, comparisonDistrict, comparisonFacility, comparisonFreshnessFilter]);
  const selectedComparisons = comparisonRecords.filter((record) => draft.comparisons.includes(record.id));

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      window.setTimeout(() => {
        setStatus('Browser storage is unavailable. Export your work before leaving this page.');
      }, 0);
    }
  }, [draft, storageKey]);

  function updateSource(field, value) {
    setSource((current) => ({ ...current, [field]: value }));
  }

  function toggleTask(taskId) {
    setDraft((current) => ({
      ...current,
      checked: current.checked.includes(taskId)
        ? current.checked.filter((id) => id !== taskId)
        : [...current.checked, taskId],
    }));
    setSummaryText('');
    setSummaryReviewed(false);
  }

  function toggleComparison(id) {
    setDraft((current) => ({
      ...current,
      comparisons: current.comparisons.includes(id)
        ? current.comparisons.filter((recordId) => recordId !== id)
        : [...current.comparisons, id],
    }));
    setSummaryText('');
    setSummaryReviewed(false);
  }

  function addSource(event) {
    event.preventDefault();
    const result = validateSource(source);
    setErrors(result.errors);
    if (!result.valid) return;

    setDraft((current) => ({
      ...current,
      sources: [...current.sources, { ...source, id: createSourceId() }],
    }));
    setSource(EMPTY_SOURCE);
    setErrors([]);
    setSourceFormOpen(false);
    setStatus('Official source metadata saved on this device.');
    setSummaryText('');
    setSummaryReviewed(false);
  }

  function removeSource(sourceId) {
    setDraft((current) => ({
      ...current,
      sources: current.sources.filter((item) => item.id !== sourceId),
    }));
    setSummaryText('');
    setSummaryReviewed(false);
  }

  function updateSourceStatus(sourceId, nextStatus) {
    setDraft((current) => ({
      ...current,
      sources: current.sources.map((item) => (
        item.id === sourceId ? { ...item, status: nextStatus } : item
      )),
    }));
    setSummaryText('');
    setSummaryReviewed(false);
  }

  function exportSummary() {
    downloadFile(
      [FEATURE.slug, 'summary.txt'].join('-'),
      summaryText,
    );
    setStatus('Preparation summary downloaded.');
  }

  function exportSources() {
    downloadFile(
      [FEATURE.slug, 'sources.csv'].join('-'),
      sourcesToCsv(draft.sources),
      'text/csv;charset=utf-8',
    );
    setStatus('Source register exported as CSV.');
  }

  function clearDraft() {
    if (!window.confirm('Clear this saved browser draft?')) return;
    setDraft(emptyDraft());
    setSummaryText('');
    setSummaryReviewed(false);
    setStatus('Local draft cleared.');
  }

  return (
    <main className="civic-workspace">
      <header className="civic-hero">
        <p className="eyebrow">{t('diagnosticPriceAvailability.eyebrow', 'Civic service preparation workspace')}</p>
        <h1>{FEATURE.title}</h1>
        <p>{FEATURE.summary}</p>
        <div className="notice">
          <strong>{t('diagnosticPriceAvailability.important', 'Important')}:</strong> {FEATURE.warning}
        </div>
      </header>

      <section className="progress-card" aria-label="Checklist progress">
        <div className="progress-label">
          <strong>Preparation progress</strong>
          <span>{progress.complete}/{progress.total} complete · {progress.percent}%</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Checklist completion"
        >
          <span style={{ width: progress.percent + '%' }} />
        </div>
        <p>{progress.requiredComplete} of {progress.required} required checks complete.</p>
      </section>

      <div className="workspace-grid">
        <section className="workspace-main" aria-label="Preparation tools">
          <article className="panel comparison-panel" aria-labelledby="comparison-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t('diagnosticPriceAvailability.publishedInfo', 'Published public-facility information')}</p>
                <h2 id="comparison-heading">{t('diagnosticPriceAvailability.heading', 'Compare diagnostic listings')}</h2>
              </div>
              <span>{visibleComparisons.length} shown</span>
            </div>
            <p className="muted">
              {t('diagnosticPriceAvailability.scope', 'A listing confirms only what the cited page published. It does not confirm availability today, eligibility, appointment access or the exact panel a clinician may order.')}
              {' '}{t('diagnosticPriceAvailability.sourceLanguage', 'Official source wording and facility names remain in the language published by the authority.')}
            </p>
            <div className="comparison-filters">
              <label className="field">
                <span>{t('diagnosticPriceAvailability.search', 'Search test, facility, district or record ID')}</span>
                <input type="search" value={comparisonQuery} onChange={(event) => setComparisonQuery(event.target.value)} />
              </label>
              <label className="field">
                <span>{t('diagnosticPriceAvailability.state', 'State')}</span>
                <select value={comparisonState} onChange={(event) => { setComparisonState(event.target.value); setComparisonDistrict(''); setComparisonFacility(''); }}>
                  <option value="">{t('diagnosticPriceAvailability.allStates', 'All listed states')}</option>
                  {[...new Set(comparisonRecords.map((record) => record.state))].sort().map((state) => <option key={state}>{state}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('diagnosticPriceAvailability.district', 'District')}</span>
                <select value={comparisonDistrict} onChange={(event) => { setComparisonDistrict(event.target.value); setComparisonFacility(''); }}>
                  <option value="">{t('diagnosticPriceAvailability.allDistricts', 'All listed districts')}</option>
                  {[...new Set(comparisonRecords.filter((record) => !comparisonState || record.state === comparisonState).map((record) => record.district))]
                    .sort().map((district) => <option key={district}>{district}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('diagnosticPriceAvailability.facility', 'Facility')}</span>
                <select value={comparisonFacility} onChange={(event) => setComparisonFacility(event.target.value)}>
                  <option value="">{t('diagnosticPriceAvailability.allFacilities', 'All facilities')}</option>
                  {comparisonRecords.filter((record) => (!comparisonState || record.state === comparisonState) && (!comparisonDistrict || record.district === comparisonDistrict))
                    .map((record) => <option key={record.facilityId} value={record.facilityId}>{record.facility}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t('diagnosticPriceAvailability.freshness', 'Source review status')}</span>
                <select value={comparisonFreshnessFilter} onChange={(event) => setComparisonFreshnessFilter(event.target.value)}>
                  <option value="">{t('diagnosticPriceAvailability.allStatuses', 'All statuses')}</option>
                  <option value="current">{t('diagnosticPriceAvailability.withinWindow', 'Within 180-day review interval')}</option>
                  <option value="stale">{t('diagnosticPriceAvailability.stale', 'Stale publication')}</option>
                  <option value="unverified">{t('diagnosticPriceAvailability.unverified', 'Unverified')}</option>
                  <option value="unavailable">{t('diagnosticPriceAvailability.unavailable', 'Unavailable')}</option>
                  <option value="retired">{t('diagnosticPriceAvailability.retired', 'Retired')}</option>
                </select>
              </label>
            </div>
            <p className="muted">{t('diagnosticPriceAvailability.matching', 'Results match all search words and selected filters. They sort by test code, facility name and record ID.')}</p>
            <div className="actions">
              <button type="button" className="secondary" onClick={() => {
                setComparisonQuery('');
                setComparisonState('');
                setComparisonDistrict('');
                setComparisonFacility('');
                setComparisonFreshnessFilter('');
              }}>{t('diagnosticPriceAvailability.reset', 'Reset comparison filters')}</button>
            </div>
            {comparisonGroups.length === 0 && <p className="empty">{t('diagnosticPriceAvailability.noCatalog', 'No comparison data is available for unlisted states. Check the official state health department or facility directly.')}</p>}
            {comparisonGroups.map((group) => {
              const shown = group.records.filter((record) => visibleComparisons.some((visible) => visible.id === record.id));
              if (!shown.length) return null;
              return (
                <section className="comparison-group" key={group.testCode} aria-labelledby={'test-' + group.testCode}>
                  <h3 id={'test-' + group.testCode}>{group.testLabel}</h3>
                  <div className="comparison-cards">
                    {shown.map((record) => {
                      const issueUrl = correctionIssueUrl(record);
                      const freshnessCopy = {
                        current: t('diagnosticPriceAvailability.withinWindow', 'Within 180-day review interval'),
                        stale: t('diagnosticPriceAvailability.staleNotice', 'Stale published price'),
                        unverified: t('diagnosticPriceAvailability.unverified', 'Unverified'),
                        unavailable: t('diagnosticPriceAvailability.unavailable', 'Unavailable'),
                        retired: t('diagnosticPriceAvailability.retired', 'Retired'),
                      }[record.freshnessLabel] || t('diagnosticPriceAvailability.unavailable', 'Unavailable');
                      return (
                        <article className="comparison-record" key={record.id}>
                          <h4>{record.facility}</h4>
                          <p>{record.district}, {record.state} · {record.authority}</p>
                          <p><strong>{t('diagnosticPriceAvailability.listedTest', 'Facility-listed test')}</strong> · {record.sourceTestName}</p>
                          <p className="published-price"><strong>{t('diagnosticPriceAvailability.price', 'Published price')}</strong> · ₹{record.publishedPrice.amount} {record.publishedPrice.currency}</p>
                          <p className={'stale-notice freshness-' + record.freshnessLabel} role="note">
                            {freshnessCopy}
                            {' · '}{t('diagnosticPriceAvailability.sourceDated', 'source page dated')} {record.source.publicationDate}. {t('diagnosticPriceAvailability.confirmPrice', 'Confirm the current price directly.')}
                          </p>
                          <p><strong>{t('diagnosticPriceAvailability.availability', 'Availability today')}</strong> · {t('diagnosticPriceAvailability.unconfirmedAvailability', 'Unconfirmed. The page lists this test, but live capacity or reagent availability is not reported.')}</p>
                          <p><strong>{t('diagnosticPriceAvailability.eligibility', 'Eligibility')}</strong> · {record.eligibility}</p>
                          <p><strong>{t('diagnosticPriceAvailability.panelCaveat', 'Panel caveat')}</strong> · {record.panelCaveat}</p>
                          <p className="source-meta">{record.source.title} · Published / updated {record.source.publicationDate} · Page checked {record.source.lastVerifiedDate} · {record.id}</p>
                          <a href={record.source.url} target="_blank" rel="noopener noreferrer">{t('diagnosticPriceAvailability.openSource', 'Open official facility source (leaves Civic Help Setu)')}</a>
                          <div className="actions">
                            <button type="button" onClick={() => toggleComparison(record.id)}>
                              {draft.comparisons.includes(record.id)
                                ? t('diagnosticPriceAvailability.removeSummary', 'Remove from summary')
                                : t('diagnosticPriceAvailability.addSummary', 'Add to summary')}
                            </button>
                            <a className="button-link" href={issueUrl} target="_blank" rel="noopener noreferrer">{t('diagnosticPriceAvailability.reportCorrection', 'Report stale or changed listing')}</a>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            {comparisonRecords.length > 0 && visibleComparisons.length === 0 && (
              <p className="empty">{t('diagnosticPriceAvailability.noMatches', 'No records match these filters. Reset filters or confirm the listing directly with the facility.')}</p>
            )}
          </article>

          <article className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 1</p>
                <h2>Preparation checklist</h2>
              </div>
              <span>{visibleTasks.length} shown</span>
            </div>

            <label className="field">
              <span>Search checklist</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search requirements…"
              />
            </label>

            <label className="field">
              <span>Filter section</span>
              <select value={group} onChange={(event) => setGroup(event.target.value)}>
                <option value="all">All sections</option>
                {FEATURE.groups.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <div className="task-list">
              {visibleTasks.map((task) => (
                <label
                  className={'task ' + (draft.checked.includes(task.id) ? 'done' : '')}
                  key={task.id}
                >
                  <input
                    type="checkbox"
                    checked={draft.checked.includes(task.id)}
                    onChange={() => toggleTask(task.id)}
                  />
                  <span>
                    <strong>{task.label}</strong>
                    <small>{task.group} · {task.required ? 'Required' : 'Additional'} check</small>
                  </span>
                </label>
              ))}
              {visibleTasks.length === 0 && (
                <p className="empty">No checklist items match this search.</p>
              )}
            </div>
          </article>

          <article className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 2</p>
                <h2>Official source register</h2>
              </div>
              <span>{draft.sources.length} sources</span>
            </div>
            <p className="muted">
              Record public official sources, jurisdiction and verification dates.
              A URL alone does not establish that a requirement is current.
            </p>

            <div className="source-stats" aria-label="Source freshness summary">
              <span>Current: {sourceSummary.current}</span>
              <span>Stale: {sourceSummary.stale}</span>
              <span>Unverified: {sourceSummary.unverified}</span>
              <span>Superseded: {sourceSummary.superseded}</span>
            </div>

            <div className="actions">
              <button type="button" onClick={() => setSourceFormOpen((open) => !open)}>
                {sourceFormOpen ? 'Close form' : 'Add official source'}
              </button>
              <button type="button" className="secondary" onClick={exportSources}>
                Export CSV
              </button>
            </div>

            {sourceFormOpen && (
              <form className="source-form" onSubmit={addSource} noValidate>
                <SourceField
                  label="Issuing authority"
                  value={source.authority}
                  onChange={(value) => updateSource('authority', value)}
                />
                <SourceField
                  label="Jurisdiction"
                  value={source.jurisdiction}
                  onChange={(value) => updateSource('jurisdiction', value)}
                />
                <SourceField
                  label="Source title"
                  value={source.title}
                  onChange={(value) => updateSource('title', value)}
                />
                <SourceField
                  label="HTTPS URL"
                  value={source.url}
                  onChange={(value) => updateSource('url', value)}
                  type="url"
                  placeholder="https://…"
                />
                <SourceField
                  label="Publication date"
                  value={source.publishedAt}
                  onChange={(value) => updateSource('publishedAt', value)}
                  type="date"
                />
                <SourceField
                  label="Last verified"
                  value={source.verifiedAt}
                  onChange={(value) => updateSource('verifiedAt', value)}
                  type="date"
                />
                <SourceField
                  label="Relevant page or section"
                  value={source.section}
                  onChange={(value) => updateSource('section', value)}
                />

                {errors.length > 0 && (
                  <ul className="errors" role="alert">
                    {errors.map((error) => <li key={error}>{error}</li>)}
                  </ul>
                )}
                <div className="wide">
                  <button type="submit">Save source</button>
                </div>
              </form>
            )}

            <div className="source-list">
              {draft.sources.map((item) => (
                <div className="source-item" key={item.id}>
                  <div className="source-details">
                    <strong>{item.title}</strong>
                    <p>{item.authority} · {item.jurisdiction}</p>
                    <a href={item.url} target="_blank" rel="noopener noreferrer">{item.url}</a>
                    <small>
                      Verified {item.verifiedAt || 'date not recorded'} · {item.status === 'current' ? 'User-marked current · confirm with authority' : sourceFreshness(item)}
                    </small>
                  </div>
                  <div className="source-controls">
                    <label>
                      <span className="sr-only">Status for {item.title}</span>
                      <select
                        value={item.status}
                        onChange={(event) => updateSourceStatus(item.id, event.target.value)}
                      >
                        <option value="unverified">Unverified</option>
                        <option value="current">I checked this source</option>
                        <option value="superseded">Superseded</option>
                      </select>
                    </label>
                    <button className="text-button" type="button" onClick={() => removeSource(item.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              {draft.sources.length === 0 && (
                <p className="empty">No sources recorded. Unknown details remain unverified.</p>
              )}
            </div>
          </article>

          <article className="panel">
            <p className="eyebrow">Step 3</p>
            <h2>Private preparation notes</h2>
            <p className="muted">
              Use general reminders only. Do not enter passwords, OTPs, full identity numbers
              or confidential records.
            </p>
            <label className="field">
              <span>Non-sensitive notes</span>
              <textarea
                rows="5"
                maxLength="1500"
                value={draft.notes}
                onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                placeholder="Add non-sensitive reminders…"
              />
            </label>
            <div className="actions">
              <button type="button" className="secondary" onClick={() => window.print()}>
                Print checklist
              </button>
              <button type="button" className="danger" onClick={clearDraft}>Clear local draft</button>
            </div>
            {draft.comparisons.length > 0 && (
              <ul>
                {selectedComparisons.map((record) => (
                  <li key={record.id}>{record.testLabel} · {record.facility} · ₹{record.publishedPrice.amount} · {record.freshnessLabel}</li>
                ))}
              </ul>
            )}
            <div className="actions">
              <button type="button" onClick={() => {
                const next = buildPreparationSummary(FEATURE, draft, selectedComparisons);
                setSummaryText(next);
                setSummaryReviewed(false);
                setStatus('Review the editable summary before copying, downloading or printing.');
              }}>Prepare editable summary</button>
            </div>
            {summaryText && (
              <div className="summary-review" data-reviewed={summaryReviewed}>
                <label className="field">
                  <span>Editable preparation summary</span>
                  <textarea rows="14" maxLength="12000" value={summaryText} onChange={(event) => {
                    setSummaryText(event.target.value);
                    setSummaryReviewed(false);
                  }} />
                </label>
                <label className="summary-confirm">
                  <input type="checkbox" checked={summaryReviewed} onChange={(event) => setSummaryReviewed(event.target.checked)} />
                  <span>I reviewed the summary and removed private information.</span>
                </label>
                <div className="actions">
                  <button type="button" disabled={!summaryReviewed} onClick={exportSummary}>Download reviewed summary</button>
                  <button type="button" className="secondary" disabled={!summaryReviewed} onClick={() => {
                    document.body.classList.add('diagnostic-summary-print');
                    window.print();
                    document.body.classList.remove('diagnostic-summary-print');
                  }}>Print reviewed summary</button>
                </div>
                <pre className="summary-print">{summaryText}</pre>
              </div>
            )}
            <p role="status" aria-live="polite" className="muted">{status}</p>
          </article>
        </section>

        <aside className="workspace-side">
          <article className="panel">
            <p className="eyebrow">Source review</p>
            <h2>Before relying on a detail</h2>
            <ul>
              <li>Confirm issuing authority and jurisdiction.</li>
              <li>Check notice date and effective period.</li>
              <li>Look for amendments or superseding notices.</li>
              <li>Separate official requirements from general guidance.</li>
              <li>Mark missing details as unavailable, not assumed.</li>
            </ul>
          </article>
          <article className="panel">
            <p className="eyebrow">Checklist sections</p>
            <h2>Sections</h2>
            <ul>{FEATURE.groups.map((item) => <li key={item}>{item}</li>)}</ul>
          </article>
          <article className="panel">
            <p className="eyebrow">Local draft</p>
            <h2>Saved on this device</h2>
            <p className="muted">
              Your checklist, source metadata and notes remain in this browser.
              They are not submitted to a government department.
            </p>
            <p className="muted">Source types: {FEATURE.sourceTypes.join(' · ')}</p>
          </article>
        </aside>
      </div>
    </main>
  );
}
