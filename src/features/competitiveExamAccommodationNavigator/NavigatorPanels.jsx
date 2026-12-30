import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  CROSS_LINKS,
  ESCALATION_LADDER,
  GLOSSARY,
  OFFICIAL_SOURCES,
  PROCESS_STAGES,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionDraft,
  createPreparationEntry,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  exportGuidanceSummaryText,
  filterSources,
  getEnrichedSource,
  isEntryOverdue,
  summarizePreparationTracker,
} from './engine.js';
import {
  ACCOMMODATION_CATEGORIES,
  CORRECTION_ISSUE_TYPES,
  DATA_QUALITY_LABELS,
  DATA_QUALITY_STATUSES,
  DISABILITY_PATHWAYS,
  EXAM_FAMILIES,
  GOVERNANCE_TIERS,
  GOVERNANCE_TIER_LABELS,
  LOCAL_BODY_TYPES,
  TRACKER_STAGES,
  TRACKER_STAGE_LABELS,
} from './schema.js';

function triggerDownload(filename, content, mimeType) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function SourceMetadataCard({ source }) {
  if (!source) return null;
  const freshness = source.freshness || {
    status: 'incomplete',
    label: DATA_QUALITY_LABELS.incomplete,
    caution: true,
    reason: 'Freshness metadata pending.',
  };

  return (
    <article
      className={`cean-source-card cean-source-card--${freshness.status}`}
      data-source-id={source.id}
    >
      <div className="cean-source-card__header">
        <div>
          <span className="cean-tier-pill">
            {GOVERNANCE_TIER_LABELS[source.tier] || source.tier}
          </span>{' '}
          <span className={`cean-status-pill cean-status-pill--${freshness.status}`}>
            {freshness.label}
          </span>
        </div>
        <span className="cean-rule-tag">Rule: {source.ruleVersion}</span>
      </div>

      <h4 className="cean-source-card__title">{source.title}</h4>
      <p className="cean-source-card__meta">
        <strong>Authority:</strong> {source.authority}
      </p>
      <p className="cean-source-card__meta">
        <strong>Geography:</strong> {source.geography} &middot;{' '}
        <strong>Last verified:</strong>{' '}
        {source.lastVerifiedDate || 'Pending review (missing date)'}
        {freshness.ageDays !== null ? ` (${freshness.ageDays}d ago)` : ''}
      </p>
      <p className="cean-source-card__summary">{source.summary}</p>

      {freshness.caution && (
        <p className="cean-source-card__caution" role="note">
          <strong>Data quality note:</strong> {freshness.reason}
        </p>
      )}

      <p className="cean-source-card__fallback">
        <strong>Offline / physical fallback:</strong> {source.fallbackChannel}
      </p>

      <div className="cean-source-card__actions">
        {source.safeUrl ? (
          <a
            href={source.safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cean-link-btn"
          >
            Open official portal
            <span className="cean-visually-hidden">
              {' '}
              ({source.authority}, opens in new tab)
            </span>
          </a>
        ) : (
          <span className="cean-inline-warn">
            Official URL failed HTTPS allowlist check — use offline fallback.
          </span>
        )}
        <code className="cean-source-id">{source.id}</code>
      </div>
    </article>
  );
}

export function PathwayPanel({
  plan,
  examFamily,
  stateCode,
  pathwayId,
  localBodyType,
  categoryId,
  onChangeExamFamily,
  onChangeStateCode,
  onChangePathwayId,
  onChangeLocalBodyType,
  onChangeCategoryId,
  copy,
}) {
  return (
    <section className="cean-panel" aria-labelledby="cean-pathway-heading">
      <div className="cean-panel__header">
        <div>
          <h2 id="cean-pathway-heading">Guided Jurisdiction & Authority Finder</h2>
          <p>
            Select your exam type, state, certification pathway, local venue type,
            and accommodation need to map the responsible central, state, district,
            and local-body roles.
          </p>
        </div>
        <button
          type="button"
          className="cean-btn cean-btn--secondary"
          onClick={() =>
            triggerDownload(
              `exam-accommodation-summary-${plan.stateCode.toLowerCase()}.txt`,
              exportGuidanceSummaryText(plan),
              'text/plain;charset=utf-8',
            )
          }
        >
          {copy.downloadSummary}
        </button>
      </div>

      <div className="cean-form-grid">
        <div className="cean-field">
          <label htmlFor="cean-exam-family">Examination family</label>
          <select
            id="cean-exam-family"
            value={examFamily}
            onChange={(e) => onChangeExamFamily(e.target.value)}
          >
            {EXAM_FAMILIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-state">State</label>
          <select
            id="cean-state"
            value={stateCode}
            onChange={(e) => onChangeStateCode(e.target.value)}
          >
            {STATE_PROFILES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-pathway">Disability certification pathway</label>
          <select
            id="cean-pathway"
            value={pathwayId}
            onChange={(e) => onChangePathwayId(e.target.value)}
          >
            {DISABILITY_PATHWAYS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-category">Accommodation focus</label>
          <select
            id="cean-category"
            value={categoryId}
            onChange={(e) => onChangeCategoryId(e.target.value)}
          >
            {ACCOMMODATION_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-local-body">Local venue / body context</label>
          <select
            id="cean-local-body"
            value={localBodyType}
            onChange={(e) => onChangeLocalBodyType(e.target.value)}
          >
            {LOCAL_BODY_TYPES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {plan.dataQualityWarnings.length > 0 && (
        <div className="cean-alert cean-alert--warning" role="status">
          <strong>Source freshness & data-quality cautions for this pathway</strong>
          <ul>
            {plan.dataQualityWarnings.map((w) => (
              <li key={w.sourceId}>
                <strong>[{w.label}]</strong> {w.authority}: {w.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {plan.decisionNotices.length > 0 && (
        <div className="cean-alert cean-alert--info" role="note">
          <strong>Decision-point guidance</strong>
          <ul>
            {plan.decisionNotices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="cean-summary-bar">
        <span>
          <strong>Primary approval tier:</strong>{' '}
          {GOVERNANCE_TIER_LABELS[plan.primaryAuthorityTier]}
        </span>
        <span>
          <strong>Offline desk:</strong> {plan.offlineOffice}
        </span>
      </div>

      <div className="cean-tier-stack">
        {plan.authorityChain.map((step) => (
          <article
            key={step.tier}
            className={`cean-tier-card${step.isPrimary ? ' cean-tier-card--primary' : ''}`}
          >
            <div className="cean-tier-card__head">
              <span className="cean-tier-pill">
                {GOVERNANCE_TIER_LABELS[step.tier]}
              </span>
              {step.isPrimary && (
                <span className="cean-primary-badge">Primary Authority</span>
              )}
            </div>
            <h3>{step.heading}</h3>
            <p>{step.responsibility}</p>
            <div className="cean-source-grid">
              {step.sources.map((src) => (
                <SourceMetadataCard key={src.id} source={src} />
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function DocumentsAndStagesPanel({ plan }) {
  return (
    <section className="cean-panel" aria-labelledby="cean-docs-heading">
      <div className="cean-panel__header">
        <div>
          <h2 id="cean-docs-heading">Document Preparation, Stages & Status Meanings</h2>
          <p>
            Tailored for <strong>{plan.pathwayLabel}</strong> and{' '}
            <strong>{plan.categoryLabel}</strong> in <strong>{plan.stateName}</strong>.
            Verify exact annexure templates against your active exam notification.
          </p>
        </div>
      </div>

      <h3>Document Checklist</h3>
      <div className="cean-card-grid">
        {plan.documents.map((doc) => (
          <article key={doc.id} className="cean-info-card">
            <div className="cean-info-card__top">
              <span className="cean-tier-pill">
                {GOVERNANCE_TIER_LABELS[doc.tier]}
              </span>
            </div>
            <h4>{doc.title}</h4>
            <p>{doc.note}</p>
            {doc.source && (
              <p className="cean-mini-provenance">
                Source: {doc.source.authority} &middot;{' '}
                {doc.source.freshness.label} &middot;{' '}
                {doc.source.lastVerifiedDate || 'Pending review'}
                {doc.source.safeUrl && (
                  <>
                    {' '}
                    &middot;{' '}
                    <a
                      href={doc.source.safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Official link
                    </a>
                  </>
                )}
              </p>
            )}
          </article>
        ))}
      </div>

      <h3>Process Stages (End-to-End Flow)</h3>
      <ol className="cean-stage-list">
        {PROCESS_STAGES.map((stage) => (
          <li key={stage.step} className="cean-stage-item">
            <span className="cean-stage-num" aria-hidden="true">
              {stage.step}
            </span>
            <div>
              <h4>{stage.title}</h4>
              <p className="cean-stage-owner">
                <strong>Responsible:</strong> {stage.owner}
              </p>
              <p>{stage.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <h3>Status Explanations & Recommended Checks</h3>
      <div className="cean-table-wrap">
        <table className="cean-table">
          <thead>
            <tr>
              <th scope="col">Status seen</th>
              <th scope="col">What it means</th>
              <th scope="col">Safe next step</th>
            </tr>
          </thead>
          <tbody>
            {STATUS_EXPLANATIONS.map((row) => (
              <tr key={row.status}>
                <td>
                  <strong>{row.status}</strong>
                </td>
                <td>{row.meaning}</td>
                <td>{row.nextAction}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SourcesDirectoryPanel({ referenceDate, copy }) {
  const [tierFilter, setTierFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () =>
      filterSources({
        tier: tierFilter,
        status: statusFilter,
        query,
        referenceDate,
      }),
    [tierFilter, statusFilter, query, referenceDate],
  );

  return (
    <section className="cean-panel" aria-labelledby="cean-sources-heading">
      <div className="cean-panel__header">
        <div>
          <h2 id="cean-sources-heading">Official Source Directory & Freshness Audit</h2>
          <p>
            Every source shows its authority, allowlisted HTTPS link, geography,
            last-verified date, rule version, and offline fallback. Incomplete,
            conflicting, stale, and unavailable entries are flagged transparently.
          </p>
        </div>
        <span className="cean-meta-pill" role="status">
          Showing {filtered.length} of {OFFICIAL_SOURCES.length} sources
        </span>
      </div>

      <div className="cean-form-grid">
        <div className="cean-field">
          <label htmlFor="cean-source-tier">Governance tier</label>
          <select
            id="cean-source-tier"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
          >
            <option value="all">All tiers</option>
            {GOVERNANCE_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {GOVERNANCE_TIER_LABELS[tier]}
              </option>
            ))}
          </select>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-source-status">Freshness / data quality</label>
          <select
            id="cean-source-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            {DATA_QUALITY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {DATA_QUALITY_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-source-search">Search authority or state</label>
          <input
            id="cean-source-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. UPSC, KPSC, Bihar, scribe"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={copy.emptySourcesTitle}
          message={copy.emptySourcesMessage}
          actionLabel="Reset filters"
          onAction={() => {
            setTierFilter('all');
            setStatusFilter('all');
            setQuery('');
          }}
        />
      ) : (
        <div className="cean-source-grid">
          {filtered.map((source) => (
            <SourceMetadataCard key={source.id} source={source} />
          ))}
        </div>
      )}
    </section>
  );
}

export function TrackerAndCorrectionPanel({
  entries,
  storageMode,
  recoveredStorage,
  referenceDate,
  defaultExamFamily,
  defaultStateCode,
  defaultCategoryId,
  onAddEntry,
  onUpdateStage,
  onRemoveEntry,
  onLoadSamples,
  onClearAll,
  copy,
}) {
  const [maskedRef, setMaskedRef] = useState('');
  const [examFamily, setExamFamily] = useState(defaultExamFamily);
  const [stateCode, setStateCode] = useState(defaultStateCode);
  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const [stage, setStage] = useState('preparing_documents');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');

  // Correction draft state
  const [corrSourceId, setCorrSourceId] = useState('src-ka-kpsc');
  const [corrIssueType, setCorrIssueType] = useState('rule_update');
  const [corrUrl, setCorrUrl] = useState('');
  const [corrDescription, setCorrDescription] = useState('');
  const [corrError, setCorrError] = useState('');
  const [corrDraft, setCorrDraft] = useState(null);

  const summary = useMemo(
    () => summarizePreparationTracker(entries, referenceDate),
    [entries, referenceDate],
  );

  function handleEntrySubmit(e) {
    e.preventDefault();
    setFormError('');
    setFormNotice('');
    const result = createPreparationEntry(
      { maskedRef, examFamily, stateCode, categoryId, stage, targetDate, notes },
      { referenceDate },
    );
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    onAddEntry(result.entry);
    setMaskedRef('');
    setTargetDate('');
    setNotes('');
    if (result.redactions.length > 0) {
      const labels = result.redactions.map((r) => r.label).join(', ');
      setFormNotice(
        `Saved locally with automatic privacy redaction applied (${labels}).`,
      );
    } else {
      setFormNotice('Saved locally in this browser (not transmitted anywhere).');
    }
  }

  function handleCorrectionSubmit(e) {
    e.preventDefault();
    setCorrError('');
    setCorrDraft(null);
    const result = buildCorrectionDraft(
      {
        sourceId: corrSourceId,
        issueType: corrIssueType,
        suggestedUrl: corrUrl,
        description: corrDescription,
      },
      referenceDate,
    );
    if (!result.ok) {
      setCorrError(result.error);
      return;
    }
    setCorrDraft(result.draft);
  }

  return (
    <section className="cean-panel" aria-labelledby="cean-tracker-heading">
      <div className="cean-panel__header">
        <div>
          <h2 id="cean-tracker-heading">{copy.trackerTitle}</h2>
          <p>{copy.trackerSubtitle}</p>
        </div>
        <span className="cean-meta-pill">
          {storageMode === 'localStorage'
            ? copy.storageBadgeLocal
            : copy.storageBadgeMemory}
        </span>
      </div>

      {recoveredStorage && (
        <div className="cean-alert cean-alert--warning" role="status">
          Previously saved local data had an invalid schema and was safely reset.
        </div>
      )}

      <div className="cean-kpi-row" aria-label="Preparation summary">
        <div className="cean-kpi">
          <span className="cean-kpi__num">{summary.total}</span>
          <span className="cean-kpi__label">Total reminders</span>
        </div>
        <div className="cean-kpi">
          <span className="cean-kpi__num">{summary.overdueCount}</span>
          <span className="cean-kpi__label">Past target date</span>
        </div>
        <div className="cean-kpi">
          <span className="cean-kpi__num">{summary.userEnteredCount}</span>
          <span className="cean-kpi__label">User entered</span>
        </div>
        <div className="cean-kpi">
          <span className="cean-kpi__num">{summary.sampleCount}</span>
          <span className="cean-kpi__label">Illustrative samples</span>
        </div>
      </div>

      <form className="cean-form-card" onSubmit={handleEntrySubmit} noValidate>
        <h3>Add a Masked Preparation Reminder</h3>
        <div className="cean-form-grid">
          <div className="cean-field">
            <label htmlFor="cean-masked-ref">Masked label (required)</label>
            <input
              id="cean-masked-ref"
              type="text"
              value={maskedRef}
              onChange={(e) => setMaskedRef(e.target.value)}
              placeholder="e.g. SSC-MH-26-XX"
              required
            />
          </div>

          <div className="cean-field">
            <label htmlFor="cean-form-exam">Exam family</label>
            <select
              id="cean-form-exam"
              value={examFamily}
              onChange={(e) => setExamFamily(e.target.value)}
            >
              {EXAM_FAMILIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="cean-field">
            <label htmlFor="cean-form-state">State</label>
            <select
              id="cean-form-state"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
            >
              {STATE_PROFILES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="cean-field">
            <label htmlFor="cean-form-category">Accommodation</label>
            <select
              id="cean-form-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {ACCOMMODATION_CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="cean-field">
            <label htmlFor="cean-form-stage">Current stage</label>
            <select
              id="cean-form-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
            >
              {TRACKER_STAGES.map((st) => (
                <option key={st} value={st}>
                  {TRACKER_STAGE_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="cean-field">
            <label htmlFor="cean-form-date">Target date (optional)</label>
            <input
              id="cean-form-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-form-notes">
            Privacy-safe notes (do not enter IDs, names, or diagnoses)
          </label>
          <textarea
            id="cean-form-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Confirm ground-floor seating appendix format from official PDF."
          />
        </div>

        {formError && (
          <p className="cean-alert cean-alert--error" role="alert">
            {formError}
          </p>
        )}
        {formNotice && (
          <p className="cean-alert cean-alert--info" role="status">
            {formNotice}
          </p>
        )}

        <div className="cean-btn-row">
          <button type="submit" className="cean-btn cean-btn--primary">
            Save local reminder
          </button>
          <button
            type="button"
            className="cean-btn cean-btn--secondary"
            onClick={onLoadSamples}
          >
            {copy.loadSamples}
          </button>
          <button
            type="button"
            className="cean-btn cean-btn--secondary"
            disabled={entries.length === 0}
            onClick={() =>
              triggerDownload(
                'exam-accommodation-tracker.csv',
                exportEntriesAsCsv(entries),
                'text/csv;charset=utf-8',
              )
            }
          >
            {copy.exportCsv}
          </button>
          <button
            type="button"
            className="cean-btn cean-btn--secondary"
            disabled={entries.length === 0}
            onClick={() =>
              triggerDownload(
                'exam-accommodation-tracker.json',
                exportEntriesAsJson(entries),
                'application/json;charset=utf-8',
              )
            }
          >
            {copy.exportJson}
          </button>
          <button
            type="button"
            className="cean-btn cean-btn--danger"
            disabled={entries.length === 0}
            onClick={onClearAll}
          >
            {copy.clearTracker}
          </button>
        </div>
      </form>

      {entries.length === 0 ? (
        <EmptyState
          title={copy.emptyTrackerTitle}
          message={copy.emptyTrackerMessage}
          actionLabel={copy.loadSamples}
          onAction={onLoadSamples}
          provenanceNote="Local entries are strictly user-entered reminders and never indicate official government approval."
        />
      ) : (
        <div className="cean-entry-list">
          {entries.map((entry) => {
            const overdue = isEntryOverdue(entry, referenceDate);
            return (
              <article key={entry.id} className="cean-entry-card">
                <div className="cean-entry-card__top">
                  <strong>{entry.maskedRef}</strong>
                  <div className="cean-pill-group">
                    <span className="cean-meta-pill">
                      {entry.provenance === 'illustrative_sample'
                        ? 'Illustrative sample'
                        : 'User entered (unconfirmed)'}
                    </span>
                    {overdue && (
                      <span className="cean-status-pill cean-status-pill--stale">
                        Past target date
                      </span>
                    )}
                  </div>
                </div>
                <p className="cean-entry-card__meta">
                  {entry.stateCode} &middot;{' '}
                  {EXAM_FAMILIES.find((f) => f.id === entry.examFamily)?.label ||
                    entry.examFamily}{' '}
                  &middot;{' '}
                  {ACCOMMODATION_CATEGORIES.find(
                    (c) => c.id === entry.categoryId,
                  )?.label || entry.categoryId}
                  {entry.targetDate ? ` · Target: ${entry.targetDate}` : ''}
                </p>
                {entry.notes && <p className="cean-entry-card__notes">{entry.notes}</p>}
                <div className="cean-entry-card__controls">
                  <label
                    htmlFor={`cean-stage-${entry.id}`}
                    className="cean-visually-hidden"
                  >
                    Stage for {entry.maskedRef}
                  </label>
                  <select
                    id={`cean-stage-${entry.id}`}
                    value={entry.stage}
                    onChange={(e) => onUpdateStage(entry.id, e.target.value)}
                  >
                    {TRACKER_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {TRACKER_STAGE_LABELS[st]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="cean-btn cean-btn--danger"
                    onClick={() => onRemoveEntry(entry.id)}
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <hr className="cean-divider" />

      <form className="cean-form-card" onSubmit={handleCorrectionSubmit} noValidate>
        <h3>{copy.correctionTitle}</h3>
        <p>{copy.correctionSubtitle}</p>

        <div className="cean-form-grid">
          <div className="cean-field">
            <label htmlFor="cean-corr-source">Catalog source</label>
            <select
              id="cean-corr-source"
              value={corrSourceId}
              onChange={(e) => setCorrSourceId(e.target.value)}
            >
              {OFFICIAL_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.id} — {src.authority}
                </option>
              ))}
            </select>
          </div>

          <div className="cean-field">
            <label htmlFor="cean-corr-type">Issue type</label>
            <select
              id="cean-corr-type"
              value={corrIssueType}
              onChange={(e) => setCorrIssueType(e.target.value)}
            >
              {CORRECTION_ISSUE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="cean-field">
            <label htmlFor="cean-corr-url">
              Suggested official HTTPS URL (optional)
            </label>
            <input
              id="cean-corr-url"
              type="url"
              value={corrUrl}
              onChange={(e) => setCorrUrl(e.target.value)}
              placeholder="https://upsc.gov.in/..."
            />
          </div>
        </div>

        <div className="cean-field">
          <label htmlFor="cean-corr-desc">Factual correction summary</label>
          <textarea
            id="cean-corr-desc"
            rows={2}
            value={corrDescription}
            onChange={(e) => setCorrDescription(e.target.value)}
            placeholder="Describe what changed in the official circular without adding personal data."
          />
        </div>

        {corrError && (
          <p className="cean-alert cean-alert--error" role="alert">
            {corrError}
          </p>
        )}

        <button type="submit" className="cean-btn cean-btn--primary">
          Prepare redacted correction draft
        </button>

        {corrDraft && (
          <div className="cean-draft-box" role="status">
            <strong>Redacted Correction Draft (transmitted: false)</strong>
            {corrDraft.sensitiveInputDetected && (
              <p className="cean-inline-warn">
                Sensitive text was detected and automatically redacted before
                creating this preview.
              </p>
            )}
            <pre>{JSON.stringify(corrDraft, null, 2)}</pre>
          </div>
        )}
      </form>
    </section>
  );
}

export function EscalationAndGlossaryPanel({ referenceDate }) {
  return (
    <section className="cean-panel" aria-labelledby="cean-escalation-heading">
      <div className="cean-panel__header">
        <div>
          <h2 id="cean-escalation-heading">Safe Escalation Ladder & Glossary</h2>
          <p>
            Use written, circular-referenced escalation when an accommodation is
            delayed, missing from your admit card, or refused without reason.
          </p>
        </div>
      </div>

      <div className="cean-card-grid">
        {ESCALATION_LADDER.map((step) => {
          const src = getEnrichedSource(step.sourceId, referenceDate);
          return (
            <article key={step.level} className="cean-info-card">
              <span className="cean-tier-pill">{step.level}</span>
              <h3>{step.authority}</h3>
              <p>
                <strong>When:</strong> {step.when}
              </p>
              <p>
                <strong>How:</strong> {step.channel}
              </p>
              {src && src.safeUrl && (
                <a
                  href={src.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cean-link-btn"
                >
                  Open {src.authority}
                </a>
              )}
            </article>
          );
        })}
      </div>

      <h3>Related Civic Help Setu Guides</h3>
      <ul className="cean-crosslinks">
        {CROSS_LINKS.map((item) => (
          <li key={item.to}>
            <Link to={item.to}>{item.label}</Link> — {item.note}
          </li>
        ))}
      </ul>

      <h3>Plain-Language Glossary</h3>
      <dl className="cean-glossary">
        {GLOSSARY.map((item) => (
          <div key={item.term} className="cean-glossary__item">
            <dt>{item.term}</dt>
            <dd>{item.definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
