import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  AREA_CONTEXT_OPTIONS,
  DOMAIN_OPTIONS,
  INTERRUPTION_DURATION_OPTIONS,
  ISSUE_CATEGORIES,
  KITCHEN_MODEL_OPTIONS,
  LOCAL_BODY_OPTIONS,
  OFFICIAL_SOURCES,
  SAFE_ESCALATION_CHANNELS,
  SCHOOL_TYPE_OPTIONS,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionReport,
  buildRepresentationDraft,
  computeMonitorSummary,
  filterSources,
  getCategoriesForDomain,
} from './engine.js';
import {
  buildSanitizedCsvExport,
  buildSanitizedJsonExport,
  sanitizeMonitorEntry,
} from './privacy.js';
import {
  CORRECTION_ISSUE_TYPES,
  DATA_QUALITY_STATUSES,
  ENTRY_STATUSES,
  ISSUE_SEVERITIES,
  isSafeOfficialUrl,
  validateMonitorEntry,
} from './schema.js';

function SafeExternalLink({ url, label }) {
  if (!isSafeOfficialUrl(url)) {
    return <span className="mmc-muted">Link unavailable</span>;
  }
  return (
    <a
      className="mmc-link"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label || url}
    </a>
  );
}

function downloadLocalFile(content, filename, mimeType) {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return false;
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export function AuthorityMonitorPanel({
  copy,
  language,
  plan,
  stateCode,
  schoolType,
  kitchenModel,
  localBodyType,
  areaContext,
  domain,
  categoryId,
  interruptionDuration,
  acuteSafetyRisk,
  onChange,
}) {
  const isHi = language === 'hi';
  const categories = getCategoriesForDomain(domain);
  const stateOptions = Object.values(STATE_PROFILES);

  return (
    <section aria-labelledby="mmc-monitor-heading" className="mmc-panel">
      <h2 id="mmc-monitor-heading" className="mmc-section-heading">
        {copy.monitor.heading}
      </h2>
      <p className="mmc-muted">{copy.monitor.intro}</p>

      <div className="mmc-card" style={{ marginTop: '0.9rem' }}>
        <div className="mmc-grid mmc-grid--2">
          <div className="mmc-field">
            <label htmlFor="mmc-state" className="mmc-label">
              {copy.monitor.stateLabel}
            </label>
            <select
              id="mmc-state"
              className="mmc-select"
              value={stateCode}
              onChange={(e) => onChange({ stateCode: e.target.value })}
            >
              {stateOptions.map((st) => (
                <option key={st.code} value={st.code}>
                  {isHi ? st.nameHi : st.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-school-type" className="mmc-label">
              {copy.monitor.schoolTypeLabel}
            </label>
            <select
              id="mmc-school-type"
              className="mmc-select"
              value={schoolType}
              onChange={(e) => onChange({ schoolType: e.target.value })}
            >
              {SCHOOL_TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isHi ? opt.labelHi : opt.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-kitchen-model" className="mmc-label">
              {copy.monitor.kitchenModelLabel}
            </label>
            <select
              id="mmc-kitchen-model"
              className="mmc-select"
              value={kitchenModel}
              onChange={(e) => onChange({ kitchenModel: e.target.value })}
            >
              {KITCHEN_MODEL_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isHi ? opt.labelHi : opt.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-local-body" className="mmc-label">
              {copy.monitor.localBodyLabel}
            </label>
            <select
              id="mmc-local-body"
              className="mmc-select"
              value={localBodyType}
              onChange={(e) => onChange({ localBodyType: e.target.value })}
            >
              {LOCAL_BODY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isHi ? opt.labelHi : opt.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-area-context" className="mmc-label">
              {copy.monitor.areaContextLabel}
            </label>
            <select
              id="mmc-area-context"
              className="mmc-select"
              value={areaContext}
              onChange={(e) => onChange({ areaContext: e.target.value })}
            >
              {AREA_CONTEXT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isHi ? opt.labelHi : opt.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-domain" className="mmc-label">
              {copy.monitor.domainLabel}
            </label>
            <select
              id="mmc-domain"
              className="mmc-select"
              value={domain}
              onChange={(e) => {
                const nextDomain = e.target.value;
                const firstCat = getCategoriesForDomain(nextDomain)[0]?.id || categoryId;
                onChange({ domain: nextDomain, categoryId: firstCat });
              }}
            >
              {DOMAIN_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isHi ? opt.labelHi : opt.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-category" className="mmc-label">
              {copy.monitor.categoryLabel}
            </label>
            <select
              id="mmc-category"
              className="mmc-select"
              value={categoryId}
              onChange={(e) => onChange({ categoryId: e.target.value })}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {isHi ? cat.labelHi : cat.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-duration" className="mmc-label">
              {copy.monitor.durationLabel}
            </label>
            <select
              id="mmc-duration"
              className="mmc-select"
              value={interruptionDuration}
              onChange={(e) => onChange({ interruptionDuration: e.target.value })}
            >
              {INTERRUPTION_DURATION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isHi ? opt.labelHi : opt.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginTop: '0.9rem' }}>
          <label className="mmc-checkbox-row" htmlFor="mmc-acute-safety">
            <input
              id="mmc-acute-safety"
              type="checkbox"
              checked={acuteSafetyRisk}
              onChange={(e) => onChange({ acuteSafetyRisk: e.target.checked })}
            />
            <span>{copy.monitor.acuteSafetyLabel}</span>
          </label>
        </div>
      </div>

      {acuteSafetyRisk && (
        <div
          className="mmc-banner mmc-banner--emergency"
          role="alert"
          style={{ marginTop: '1rem' }}
        >
          <strong>{copy.monitor.emergencyHeading}</strong>
          <p style={{ margin: '0.35rem 0 0' }}>{copy.monitor.emergencyBody}</p>
        </div>
      )}

      <h3 className="mmc-subheading">{copy.monitor.authorityChainHeading}</h3>
      <div className="mmc-grid mmc-grid--2">
        {plan.authorityChain.map((tierItem) => (
          <article key={tierItem.tier} className="mmc-card">
            <div className="mmc-card-header">
              <div>
                <div className="mmc-muted" style={{ fontWeight: 700, fontSize: '0.78rem' }}>
                  {tierItem.labelEn}
                </div>
                <h4 style={{ margin: '0.15rem 0 0', fontSize: '1rem' }}>
                  {tierItem.authority}
                </h4>
              </div>
              <span className={`mmc-badge mmc-badge--${tierItem.dataQuality}`}>
                {tierItem.dataQuality}
              </span>
            </div>
            <p className="mmc-muted" style={{ margin: '0.3rem 0 0' }}>
              {tierItem.roleEn}
            </p>
            <dl className="mmc-meta-list">
              <dt>{copy.monitor.metaGeography}</dt>
              <dd>{tierItem.geography}</dd>
              <dt>{copy.monitor.metaRule}</dt>
              <dd>{tierItem.ruleVersion}</dd>
              <dt>{copy.monitor.metaVerified}</dt>
              <dd>
                {tierItem.lastVerified || 'Unavailable'}{' '}
                <span className={`mmc-badge mmc-badge--${tierItem.freshness.level}`}>
                  {isHi ? tierItem.freshness.labelHi : tierItem.freshness.labelEn}
                </span>
              </dd>
              <dt>{copy.monitor.metaSource}</dt>
              <dd>
                <SafeExternalLink url={tierItem.sourceUrl} />
              </dd>
            </dl>
          </article>
        ))}
      </div>

      <h3 className="mmc-subheading">{copy.monitor.dataNoticesHeading}</h3>
      <ul className="mmc-notice-list">
        {plan.dataNotices.map((notice) => (
          <li key={notice.id} className="mmc-card">
            <div className="mmc-card-header">
              <strong>{notice.titleEn}</strong>
              <span className={`mmc-badge mmc-badge--${notice.status}`}>
                {notice.status}
              </span>
            </div>
            <p className="mmc-muted" style={{ margin: 0 }}>
              {notice.bodyEn}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EvidenceAndStagesPanel({
  copy,
  language,
  plan,
  checkedDocs,
  onToggleDoc,
  referenceDate,
  onAnnounce,
}) {
  const isHi = language === 'hi';
  const [draftType, setDraftType] = useState('continuity_follow_up');
  const [schoolLabel, setSchoolLabel] = useState('');
  const [summary, setSummary] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const draft = useMemo(
    () =>
      buildRepresentationDraft({
        draftType,
        schoolLabel,
        summary,
        plan,
        referenceDate,
      }),
    [draftType, schoolLabel, summary, plan, referenceDate],
  );

  const handleCopyDraft = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(draft.text);
        setCopyStatus(copy.evidence.copied);
        onAnnounce(copy.evidence.copied);
      } else {
        setCopyStatus(copy.evidence.copyFailed);
        onAnnounce(copy.evidence.copyFailed);
      }
    } catch {
      setCopyStatus(copy.evidence.copyFailed);
      onAnnounce(copy.evidence.copyFailed);
    }
  };

  return (
    <section aria-labelledby="mmc-evidence-heading" className="mmc-panel">
      <h2 id="mmc-evidence-heading" className="mmc-section-heading">
        {copy.evidence.heading}
      </h2>

      <h3 className="mmc-subheading">{copy.evidence.checklistHeading}</h3>
      <div className="mmc-grid mmc-grid--2">
        <div className="mmc-card">
          <h4 style={{ marginTop: 0 }}>{copy.evidence.recommendedHeading}</h4>
          <ul className="mmc-checklist">
            {plan.recommendedDocs.map((doc) => (
              <li key={doc.id}>
                <label className="mmc-checkbox-row" htmlFor={`mmc-doc-${doc.id}`}>
                  <input
                    id={`mmc-doc-${doc.id}`}
                    type="checkbox"
                    checked={checkedDocs.includes(doc.id)}
                    onChange={() => onToggleDoc(doc.id)}
                  />
                  <span>
                    <strong>{isHi ? doc.labelHi : doc.labelEn}</strong>
                    <br />
                    <span className="mmc-muted">{doc.privacyNote}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>

        <div className="mmc-card">
          <h4 style={{ marginTop: 0 }}>{copy.evidence.additionalHeading}</h4>
          <ul className="mmc-checklist">
            {plan.additionalDocs.map((doc) => (
              <li key={doc.id}>
                <label className="mmc-checkbox-row" htmlFor={`mmc-doc-${doc.id}`}>
                  <input
                    id={`mmc-doc-${doc.id}`}
                    type="checkbox"
                    checked={checkedDocs.includes(doc.id)}
                    onChange={() => onToggleDoc(doc.id)}
                  />
                  <span>
                    {isHi ? doc.labelHi : doc.labelEn}
                    <br />
                    <span className="mmc-muted">{doc.privacyNote}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h3 className="mmc-subheading">{copy.evidence.stagesHeading}</h3>
      <ol className="mmc-stage-list">
        {plan.processStages.map((stage) => (
          <li key={stage.step} className="mmc-card mmc-stage-item">
            <span className="mmc-stage-num" aria-hidden="true">
              {stage.step}
            </span>
            <div>
              <strong>{isHi ? stage.titleHi : stage.titleEn}</strong>{' '}
              <span className="mmc-badge mmc-badge--incomplete">{stage.timelineNote}</span>
              <p className="mmc-muted" style={{ margin: '0.25rem 0 0' }}>
                {isHi ? stage.descHi : stage.descEn}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mmc-subheading">{copy.evidence.statusesHeading}</h3>
      <div className="mmc-card mmc-table-wrap">
        <table className="mmc-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>What it means</th>
              <th>What it does NOT mean</th>
            </tr>
          </thead>
          <tbody>
            {STATUS_EXPLANATIONS.map((item) => (
              <tr key={item.status}>
                <td>
                  <strong>{item.labelEn}</strong>
                </td>
                <td>{item.meaningEn}</td>
                <td className="mmc-muted">{item.notMeaningEn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mmc-subheading">{copy.evidence.draftHeading}</h3>
      <div className="mmc-card">
        <div className="mmc-grid mmc-grid--2">
          <div className="mmc-field">
            <label htmlFor="mmc-draft-type" className="mmc-label">
              {copy.evidence.draftTypeLabel}
            </label>
            <select
              id="mmc-draft-type"
              className="mmc-select"
              value={draftType}
              onChange={(e) => setDraftType(e.target.value)}
            >
              <option value="continuity_follow_up">Meal continuity follow-up</option>
              <option value="quality_hygiene">Quality / hygiene check request</option>
              <option value="fsa_verification">Food Security Allowance (FSA) check</option>
              <option value="rti_records">RTI public-record draft</option>
            </select>
          </div>
          <div className="mmc-field">
            <label htmlFor="mmc-draft-school" className="mmc-label">
              {copy.evidence.draftSchoolLabel}
            </label>
            <input
              id="mmc-draft-school"
              type="text"
              className="mmc-input"
              value={schoolLabel}
              onChange={(e) => setSchoolLabel(e.target.value)}
              placeholder="e.g., Public School Code / Ward 12"
            />
          </div>
        </div>

        <div className="mmc-field" style={{ marginTop: '0.75rem' }}>
          <label htmlFor="mmc-draft-summary" className="mmc-label">
            {copy.evidence.draftSummaryLabel}
          </label>
          <textarea
            id="mmc-draft-summary"
            className="mmc-textarea"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe dates, observed meal status, or fuel/stock issue. Student names, Aadhaar, and phone numbers are auto-redacted."
          />
        </div>

        {draft.hadSensitiveData && (
          <div className="mmc-banner mmc-banner--disclaimer" role="status" style={{ marginTop: '0.75rem' }}>
            <strong>{copy.evidence.redactionWarning}</strong>{' '}
            {draft.redactions.join(', ')}
          </div>
        )}

        <pre className="mmc-draft-pre" aria-label="Generated local representation draft">
          {draft.text}
        </pre>

        <div className="mmc-row-actions mmc-no-print">
          <button
            type="button"
            className="mmc-btn mmc-btn--primary"
            onClick={handleCopyDraft}
          >
            {copy.evidence.copyDraft}
          </button>
          {copyStatus && <span className="mmc-muted">{copyStatus}</span>}
        </div>
      </div>
    </section>
  );
}

export function LocalLogbookPanel({
  copy,
  entries,
  defaultContext,
  onAddEntry,
  onDeleteEntry,
  onLoadSamples,
  onAnnounce,
}) {
  const [form, setForm] = useState({
    title: '',
    schoolLabel: '',
    wardOrBlock: '',
    domain: defaultContext.domain,
    categoryId: defaultContext.categoryId,
    kitchenModel: defaultContext.kitchenModel,
    localBodyType: defaultContext.localBodyType,
    interruptionDuration: defaultContext.interruptionDuration,
    missedMealDays: '0',
    severity: 'medium',
    status: 'observed',
    dataQuality: 'incomplete',
    observationDate: defaultContext.referenceDate,
    notes: '',
    photoSafetyConfirmed: false,
  });
  const [errors, setErrors] = useState({});
  const [lastRedactions, setLastRedactions] = useState([]);

  const summary = useMemo(() => computeMonitorSummary(entries), [entries]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      stateCode: defaultContext.stateCode,
      schoolType: defaultContext.schoolType,
      areaContext: defaultContext.areaContext,
      missedMealDays: Number(form.missedMealDays || 0),
    };
    const validation = validateMonitorEntry(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      onAnnounce('Please fix the highlighted validation errors before saving.');
      return;
    }
    const { entry: sanitized, redactions } = sanitizeMonitorEntry({
      ...payload,
      id: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    onAddEntry(sanitized);
    setErrors({});
    setLastRedactions(redactions);
    setForm((prev) => ({
      ...prev,
      title: '',
      schoolLabel: '',
      wardOrBlock: '',
      missedMealDays: '0',
      notes: '',
      photoSafetyConfirmed: false,
    }));
  };

  return (
    <section aria-labelledby="mmc-logbook-heading" className="mmc-panel">
      <h2 id="mmc-logbook-heading" className="mmc-section-heading">
        {copy.logbook.heading}
      </h2>
      <p className="mmc-muted">{copy.logbook.intro}</p>

      <div className="mmc-grid mmc-grid--4" style={{ margin: '0.9rem 0' }}>
        <div className="mmc-stat-card">
          <div className="mmc-stat-value">{summary.total}</div>
          <div className="mmc-stat-label">Logged observations</div>
        </div>
        <div className="mmc-stat-card">
          <div className="mmc-stat-value">{summary.totalMissedMealDays}</div>
          <div className="mmc-stat-label">Total missed meal days</div>
        </div>
        <div className="mmc-stat-card">
          <div className="mmc-stat-value">{summary.fsaCheckCount}</div>
          <div className="mmc-stat-label">FSA check flags (3+ days)</div>
        </div>
        <div className="mmc-stat-card">
          <div className="mmc-stat-value">{summary.acuteSafetyCount}</div>
          <div className="mmc-stat-label">Acute safety flags</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mmc-card mmc-no-print" noValidate>
        <h3 style={{ marginTop: 0 }}>{copy.logbook.addTitle}</h3>

        <div className="mmc-grid mmc-grid--2">
          <div className="mmc-field">
            <label htmlFor="mmc-entry-title" className="mmc-label">
              Short title *
            </label>
            <input
              id="mmc-entry-title"
              type="text"
              className="mmc-input"
              value={form.title}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'mmc-err-title' : undefined}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., LPG refill delay paused lunch"
            />
            {errors.title && (
              <span id="mmc-err-title" className="mmc-field-error" role="alert">
                {errors.title}
              </span>
            )}
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-entry-school" className="mmc-label">
              Public school code / Ward label *
            </label>
            <input
              id="mmc-entry-school"
              type="text"
              className="mmc-input"
              value={form.schoolLabel}
              aria-invalid={Boolean(errors.schoolLabel)}
              aria-describedby={errors.schoolLabel ? 'mmc-err-school' : undefined}
              onChange={(e) => setForm((p) => ({ ...p, schoolLabel: e.target.value }))}
              placeholder="e.g., SCH-CODE-104 (no student names)"
            />
            {errors.schoolLabel && (
              <span id="mmc-err-school" className="mmc-field-error" role="alert">
                {errors.schoolLabel}
              </span>
            )}
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-entry-category" className="mmc-label">
              Issue category
            </label>
            <select
              id="mmc-entry-category"
              className="mmc-select"
              value={form.categoryId}
              onChange={(e) => {
                const match = ISSUE_CATEGORIES.find((c) => c.id === e.target.value);
                setForm((p) => ({
                  ...p,
                  categoryId: e.target.value,
                  domain: match?.domain || p.domain,
                }));
              }}
            >
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-entry-date" className="mmc-label">
              Observation date (YYYY-MM-DD)
            </label>
            <input
              id="mmc-entry-date"
              type="text"
              className="mmc-input"
              value={form.observationDate}
              aria-invalid={Boolean(errors.observationDate)}
              onChange={(e) => setForm((p) => ({ ...p, observationDate: e.target.value }))}
              placeholder="2026-12-30"
            />
            {errors.observationDate && (
              <span className="mmc-field-error" role="alert">
                {errors.observationDate}
              </span>
            )}
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-entry-missed" className="mmc-label">
              Missed meal days (0–366)
            </label>
            <input
              id="mmc-entry-missed"
              type="number"
              min="0"
              max="366"
              className="mmc-input"
              value={form.missedMealDays}
              aria-invalid={Boolean(errors.missedMealDays)}
              onChange={(e) => setForm((p) => ({ ...p, missedMealDays: e.target.value }))}
            />
            {errors.missedMealDays && (
              <span className="mmc-field-error" role="alert">
                {errors.missedMealDays}
              </span>
            )}
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-entry-severity" className="mmc-label">
              Severity
            </label>
            <select
              id="mmc-entry-severity"
              className="mmc-select"
              value={form.severity}
              onChange={(e) => setForm((p) => ({ ...p, severity: e.target.value }))}
            >
              {ISSUE_SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-entry-status" className="mmc-label">
              Self-tracked status
            </label>
            <select
              id="mmc-entry-status"
              className="mmc-select"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              {ENTRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-entry-quality" className="mmc-label">
              Evidence confidence
            </label>
            <select
              id="mmc-entry-quality"
              className="mmc-select"
              value={form.dataQuality}
              onChange={(e) => setForm((p) => ({ ...p, dataQuality: e.target.value }))}
            >
              {DATA_QUALITY_STATUSES.map((dq) => (
                <option key={dq} value={dq}>
                  {dq}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mmc-field" style={{ marginTop: '0.75rem' }}>
          <label htmlFor="mmc-entry-notes" className="mmc-label">
            Notes (auto-redacts Aadhaar, phones, student/cook names, roll numbers, precise GPS)
          </label>
          <textarea
            id="mmc-entry-notes"
            className="mmc-textarea"
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Factual institutional note only..."
          />
          {errors.notes && (
            <span className="mmc-field-error" role="alert">
              {errors.notes}
            </span>
          )}
        </div>

        <div style={{ marginTop: '0.75rem' }}>
          <label className="mmc-checkbox-row" htmlFor="mmc-entry-safety">
            <input
              id="mmc-entry-safety"
              type="checkbox"
              checked={form.photoSafetyConfirmed}
              aria-invalid={Boolean(errors.photoSafetyConfirmed)}
              onChange={(e) =>
                setForm((p) => ({ ...p, photoSafetyConfirmed: e.target.checked }))
              }
            />
            <span>
              I confirm this entry excludes children’s faces, student names, roll numbers, Aadhaar numbers, and private home addresses.
            </span>
          </label>
          {errors.photoSafetyConfirmed && (
            <span className="mmc-field-error" role="alert">
              {errors.photoSafetyConfirmed}
            </span>
          )}
        </div>

        <div className="mmc-row-actions" style={{ marginTop: '0.9rem' }}>
          <button type="submit" className="mmc-btn mmc-btn--primary">
            {copy.logbook.saveEntry}
          </button>
          <button
            type="button"
            className="mmc-btn"
            onClick={() => {
              const csv = buildSanitizedCsvExport(entries);
              downloadLocalFile(csv, 'midday-meal-continuity-log.csv', 'text/csv;charset=utf-8');
              onAnnounce('Prepared sanitized CSV export locally.');
            }}
          >
            {copy.logbook.exportCsv}
          </button>
          <button
            type="button"
            className="mmc-btn"
            onClick={() => {
              const json = buildSanitizedJsonExport({ entries });
              downloadLocalFile(json, 'midday-meal-continuity-log.json', 'application/json');
              onAnnounce('Prepared sanitized JSON export locally.');
            }}
          >
            {copy.logbook.exportJson}
          </button>
        </div>

        {lastRedactions.length > 0 && (
          <div className="mmc-banner mmc-banner--disclaimer" role="status" style={{ marginTop: '0.75rem' }}>
            Sensitive data automatically redacted before saving: {lastRedactions.join(', ')}
          </div>
        )}
      </form>

      <div style={{ marginTop: '1.1rem' }}>
        {entries.length === 0 ? (
          <EmptyState
            title={copy.logbook.emptyTitle}
            message={copy.logbook.emptyMessage}
            actionLabel={copy.logbook.loadSample}
            onAction={onLoadSamples}
            provenanceNote="Illustrative examples are invented demo records — not live government complaints."
          />
        ) : (
          <div className="mmc-grid">
            {entries.map((entry) => (
              <article key={entry.id} className="mmc-card mmc-entry-card">
                <div className="mmc-card-header">
                  <div>
                    <strong>{entry.title}</strong>
                    <div className="mmc-muted">
                      {entry.schoolLabel} · {entry.stateCode} · Missed days: {entry.missedMealDays}
                    </div>
                  </div>
                  <div className="mmc-row-actions">
                    <span className={`mmc-badge mmc-badge--${entry.dataQuality}`}>
                      {entry.dataQuality}
                    </span>
                    <span className={`mmc-badge mmc-badge--${entry.severity}`}>
                      {entry.severity.replace(/_/g, ' ')}
                    </span>
                    <button
                      type="button"
                      className="mmc-btn mmc-no-print"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`${copy.logbook.deleteEntry} ${entry.title}`}
                    >
                      {copy.logbook.deleteEntry}
                    </button>
                  </div>
                </div>
                <p className="mmc-muted" style={{ margin: 0 }}>
                  {entry.notes || 'No notes recorded.'}
                </p>
                {entry.redactionCount > 0 && (
                  <small className="mmc-muted">
                    Auto-redacted categories: {(entry.redactedTypes || []).join(', ')}
                  </small>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function SourcesAndCorrectionsPanel({
  copy,
  language,
  referenceDate,
  correctionDrafts,
  onSaveCorrection,
  onAnnounce,
}) {
  const isHi = language === 'hi';
  const [tier, setTier] = useState('all');
  const [dataQuality, setDataQuality] = useState('all');
  const [query, setQuery] = useState('');

  const [corrSourceId, setCorrSourceId] = useState(OFFICIAL_SOURCES[0].id);
  const [corrIssueType, setCorrIssueType] = useState('outdated_source');
  const [corrSummary, setCorrSummary] = useState('');
  const [corrUrl, setCorrUrl] = useState('');
  const [corrErrors, setCorrErrors] = useState({});

  const filtered = useMemo(
    () => filterSources({ tier, dataQuality, query, referenceDate }),
    [tier, dataQuality, query, referenceDate],
  );

  const handleCorrectionSubmit = (event) => {
    event.preventDefault();
    const res = buildCorrectionReport(
      {
        sourceId: corrSourceId,
        issueType: corrIssueType,
        summary: corrSummary,
        suggestedUrl: corrUrl,
      },
      referenceDate,
    );
    if (!res.valid) {
      setCorrErrors(res.errors);
      onAnnounce('Please correct the highlighted fields in the correction draft.');
      return;
    }
    onSaveCorrection(res.draft);
    setCorrErrors({});
    setCorrSummary('');
    setCorrUrl('');
  };

  return (
    <section aria-labelledby="mmc-sources-heading" className="mmc-panel">
      <h2 id="mmc-sources-heading" className="mmc-section-heading">
        {copy.sources.heading}
      </h2>
      <p className="mmc-muted">{copy.sources.intro}</p>

      <div className="mmc-card mmc-grid mmc-grid--3" style={{ marginTop: '0.85rem' }}>
        <div className="mmc-field">
          <label htmlFor="mmc-filter-tier" className="mmc-label">
            {copy.sources.filterTierLabel}
          </label>
          <select
            id="mmc-filter-tier"
            className="mmc-select"
            value={tier}
            onChange={(e) => setTier(e.target.value)}
          >
            <option value="all">All tiers</option>
            <option value="central">Central</option>
            <option value="state">State / UT</option>
            <option value="district">District / Block</option>
            <option value="local_body">Local body</option>
          </select>
        </div>

        <div className="mmc-field">
          <label htmlFor="mmc-filter-quality" className="mmc-label">
            {copy.sources.filterQualityLabel}
          </label>
          <select
            id="mmc-filter-quality"
            className="mmc-select"
            value={dataQuality}
            onChange={(e) => setDataQuality(e.target.value)}
          >
            <option value="all">All data states</option>
            {DATA_QUALITY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="mmc-field">
          <label htmlFor="mmc-filter-search" className="mmc-label">
            {copy.sources.searchLabel}
          </label>
          <input
            id="mmc-filter-search"
            type="search"
            className="mmc-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search portal, state, or rule..."
          />
        </div>
      </div>

      <p className="mmc-muted" style={{ marginTop: '0.65rem' }}>
        Showing {filtered.length} of {OFFICIAL_SOURCES.length} catalog records (reference date: {referenceDate}).
      </p>

      <div className="mmc-grid mmc-grid--2">
        {filtered.map((source) => (
          <article key={source.id} className="mmc-card">
            <div className="mmc-card-header">
              <strong>{source.title}</strong>
              <span className={`mmc-badge mmc-badge--${source.effectiveDataQuality}`}>
                {source.effectiveDataQuality}
              </span>
            </div>
            <p className="mmc-muted" style={{ margin: '0.2rem 0 0' }}>
              {source.summary}
            </p>
            {source.conflictNote && (
              <p className="mmc-muted" style={{ margin: '0.35rem 0 0', fontWeight: 600 }}>
                Caveat: {source.conflictNote}
              </p>
            )}
            <dl className="mmc-meta-list">
              <dt>Authority</dt>
              <dd>{source.authority}</dd>
              <dt>Geography</dt>
              <dd>{source.geography}</dd>
              <dt>Rule version</dt>
              <dd>{source.ruleVersion}</dd>
              <dt>Last verified</dt>
              <dd>
                {source.lastVerified || 'Unavailable'}{' '}
                <span className={`mmc-badge mmc-badge--${source.freshness.level}`}>
                  {isHi ? source.freshness.labelHi : source.freshness.labelEn}
                </span>
              </dd>
              <dt>Official URL</dt>
              <dd>
                <SafeExternalLink url={source.sourceUrl} />
              </dd>
            </dl>
          </article>
        ))}
      </div>

      <h3 className="mmc-subheading">{copy.sources.correctionHeading}</h3>
      <p className="mmc-muted">{copy.sources.correctionIntro}</p>
      <form onSubmit={handleCorrectionSubmit} className="mmc-card" noValidate>
        <div className="mmc-grid mmc-grid--2">
          <div className="mmc-field">
            <label htmlFor="mmc-corr-source" className="mmc-label">
              Affected source
            </label>
            <select
              id="mmc-corr-source"
              className="mmc-select"
              value={corrSourceId}
              onChange={(e) => setCorrSourceId(e.target.value)}
            >
              {OFFICIAL_SOURCES.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.title}
                </option>
              ))}
            </select>
          </div>

          <div className="mmc-field">
            <label htmlFor="mmc-corr-type" className="mmc-label">
              Issue type
            </label>
            <select
              id="mmc-corr-type"
              className="mmc-select"
              value={corrIssueType}
              onChange={(e) => setCorrIssueType(e.target.value)}
            >
              {CORRECTION_ISSUE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mmc-field" style={{ marginTop: '0.75rem' }}>
          <label htmlFor="mmc-corr-url" className="mmc-label">
            Suggested official https:// URL (optional)
          </label>
          <input
            id="mmc-corr-url"
            type="url"
            className="mmc-input"
            value={corrUrl}
            aria-invalid={Boolean(corrErrors.suggestedUrl)}
            onChange={(e) => setCorrUrl(e.target.value)}
            placeholder="https://..."
          />
          {corrErrors.suggestedUrl && (
            <span className="mmc-field-error" role="alert">
              {corrErrors.suggestedUrl}
            </span>
          )}
        </div>

        <div className="mmc-field" style={{ marginTop: '0.75rem' }}>
          <label htmlFor="mmc-corr-summary" className="mmc-label">
            What needs updating? *
          </label>
          <textarea
            id="mmc-corr-summary"
            className="mmc-textarea"
            value={corrSummary}
            aria-invalid={Boolean(corrErrors.summary)}
            onChange={(e) => setCorrSummary(e.target.value)}
            placeholder="Describe the outdated rule, broken URL, or jurisdiction conflict (no personal data)."
          />
          {corrErrors.summary && (
            <span className="mmc-field-error" role="alert">
              {corrErrors.summary}
            </span>
          )}
        </div>

        <div className="mmc-row-actions" style={{ marginTop: '0.85rem' }}>
          <button type="submit" className="mmc-btn mmc-btn--primary">
            {copy.sources.submitCorrection}
          </button>
        </div>

        {correctionDrafts.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <h4>Saved Local Correction Drafts ({correctionDrafts.length})</h4>
            <ul className="mmc-notice-list">
              {correctionDrafts.map((draft) => (
                <li key={draft.id} className="mmc-card">
                  <strong>{draft.sourceTitle}</strong>{' '}
                  <span className="mmc-badge mmc-badge--incomplete">
                    {draft.issueType.replace(/_/g, ' ')}
                  </span>
                  <p className="mmc-muted" style={{ margin: '0.25rem 0 0' }}>
                    {draft.summary}
                  </p>
                  <small className="mmc-muted">
                    Local draft only — not submitted externally.
                  </small>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </section>
  );
}

export function EscalationAndSafetyPanel({ copy, plan }) {
  return (
    <section aria-labelledby="mmc-escalation-heading" className="mmc-panel">
      <h2 id="mmc-escalation-heading" className="mmc-section-heading">
        {copy.escalation.heading}
      </h2>
      <p className="mmc-muted">{copy.escalation.intro}</p>

      <div className="mmc-grid mmc-grid--2" style={{ marginTop: '0.85rem' }}>
        {SAFE_ESCALATION_CHANNELS.map((channel) => (
          <article
            key={channel.id}
            className={`mmc-card ${channel.isEmergency ? 'mmc-banner--emergency' : ''}`}
          >
            <div className="mmc-card-header">
              <strong>{channel.titleEn}</strong>
              {channel.isEmergency && (
                <span className="mmc-badge mmc-badge--acute_safety">Emergency</span>
              )}
            </div>
            <p className="mmc-muted" style={{ margin: '0.25rem 0' }}>
              {channel.scopeEn}
            </p>
            <dl className="mmc-meta-list">
              <dt>Authority</dt>
              <dd>{channel.authority}</dd>
              <dt>Contact / Route</dt>
              <dd>{channel.contactDisplay}</dd>
              <dt>Official URL</dt>
              <dd>
                <SafeExternalLink url={channel.sourceUrl} />
              </dd>
            </dl>
          </article>
        ))}
      </div>

      <div className="mmc-card" style={{ marginTop: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>State-selected official grievance route</h3>
        <p className="mmc-muted" style={{ marginBottom: '0.35rem' }}>
          For <strong>{plan.state.nameEn}</strong> ({plan.ruleVersion}):
        </p>
        <SafeExternalLink url={plan.officialGrievanceUrl} />
      </div>

      <div className="mmc-grid mmc-grid--2" style={{ marginTop: '1rem' }}>
        <div className="mmc-card">
          <h3 style={{ marginTop: 0 }}>{copy.escalation.scopeHeading}</h3>
          <ul>
            <li>Does NOT deliver, cook, inspect, or approve school meals.</li>
            <li>Does NOT file or track live complaints with any government portal.</li>
            <li>Does NOT connect to live PM POSHAN AMS, stock, or PFMS feeds.</li>
            <li>Does NOT issue legal determinations on Food Security Allowance eligibility.</li>
            <li>Does NOT act as an emergency dispatch system (call 112 / 108 / 1098).</li>
          </ul>
        </div>
        <div className="mmc-card">
          <h3 style={{ marginTop: 0 }}>{copy.escalation.privacyHeading}</h3>
          <ul>
            <li>Institutional/school-level codes only — never student names or roll numbers.</li>
            <li>Auto-redacts Aadhaar, phone, email, PAN, IFSC, ration card IDs, DOBs, and names.</li>
            <li>Rounds precise GPS coordinates to ~1 km (2 decimal places).</li>
            <li>Neutralizes spreadsheet formula injection on CSV export.</li>
            <li>Session memory by default; browser localStorage requires explicit opt-in.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
