import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  AREA_CONTEXT_OPTIONS,
  DATA_QUALITY_EXPLANATIONS,
  ESCALATION_LADDER,
  GAP_CATEGORIES,
  GAP_DOMAIN_OPTIONS,
  GLOSSARY_ITEMS,
  LOCAL_BODY_OPTIONS,
  OFFICIAL_SOURCES,
  SAFE_ESCALATION_TIPS,
  SAFETY_AND_EMERGENCY_CONTACTS,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import {
  buildCorrectionReport,
  buildGrievanceDraft,
  computeGapSummary,
  filterSources,
  getCategoriesByDomain,
} from './engine.js';
import {
  buildSanitizedCsvExport,
  buildSanitizedJsonExport,
  redactSensitiveText,
  sanitizeGapEntry,
} from './privacy.js';
import {
  CORRECTION_ISSUE_TYPES,
  DATA_QUALITY_STATUSES,
  ENTRY_STATUSES,
  GAP_SEVERITIES,
  isSafeOfficialUrl,
  validateGapEntry,
} from './schema.js';

function QualityBadge({ status, language = 'en' }) {
  const meta =
    DATA_QUALITY_EXPLANATIONS[status] || DATA_QUALITY_EXPLANATIONS.incomplete;
  const label = language === 'hi' ? meta.badgeHi : meta.badgeEn;
  const toneClass = `agm-chip agm-chip--${meta.tone || 'neutral'}`;
  return <span className={toneClass}>{label}</span>;
}

function OfficialLink({ url, label }) {
  if (!isSafeOfficialUrl(url)) {
    return <span className="agm-muted">Official URL unavailable</span>;
  }
  return (
    <a
      className="agm-link"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label || url}
    </a>
  );
}

function triggerFileDownload(content, filename, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return false;
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
  return true;
}

export function GapMapperPanel({
  copy,
  language,
  stateCode,
  setStateCode,
  localBodyType,
  setLocalBodyType,
  areaContext,
  setAreaContext,
  gapDomain,
  setGapDomain,
  categoryId,
  setCategoryId,
  acuteSafetyRisk,
  setAcuteSafetyRisk,
  plan,
}) {
  const domainCategories = useMemo(
    () => getCategoriesByDomain(gapDomain),
    [gapDomain],
  );

  const handleDomainChange = (nextDomain) => {
    setGapDomain(nextDomain);
    const nextList = getCategoriesByDomain(nextDomain);
    if (nextList.length > 0 && !nextList.some((c) => c.id === categoryId)) {
      setCategoryId(nextList[0].id);
    }
  };

  return (
    <div className="agm-panel">
      <section className="agm-card" aria-labelledby="agm-mapper-heading">
        <h2 id="agm-mapper-heading">{copy.mapper.heading}</h2>
        <p className="agm-muted">{copy.mapper.intro}</p>

        <div className="agm-grid-2" style={{ marginTop: '1rem' }}>
          <div className="agm-field">
            <label htmlFor="agm-state">{copy.mapper.stateLabel}</label>
            <select
              id="agm-state"
              className="agm-select"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
            >
              {STATE_PROFILES.map((st) => (
                <option key={st.code} value={st.code}>
                  {language === 'hi' ? `${st.nameHi} (${st.nameEn})` : st.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="agm-field">
            <label htmlFor="agm-local-body">{copy.mapper.localBodyLabel}</label>
            <select
              id="agm-local-body"
              className="agm-select"
              value={localBodyType}
              onChange={(e) => setLocalBodyType(e.target.value)}
            >
              {LOCAL_BODY_OPTIONS.map((lb) => (
                <option key={lb.id} value={lb.id}>
                  {language === 'hi' ? lb.labelHi : lb.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="agm-field">
            <label htmlFor="agm-area-context">{copy.mapper.areaContextLabel}</label>
            <select
              id="agm-area-context"
              className="agm-select"
              value={areaContext}
              onChange={(e) => setAreaContext(e.target.value)}
            >
              {AREA_CONTEXT_OPTIONS.map((ctx) => (
                <option key={ctx.id} value={ctx.id}>
                  {language === 'hi' ? ctx.labelHi : ctx.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="agm-field">
            <label htmlFor="agm-gap-domain">{copy.mapper.domainLabel}</label>
            <select
              id="agm-gap-domain"
              className="agm-select"
              value={gapDomain}
              onChange={(e) => handleDomainChange(e.target.value)}
            >
              {GAP_DOMAIN_OPTIONS.map((dom) => (
                <option key={dom.id} value={dom.id}>
                  {language === 'hi' ? dom.labelHi : dom.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="agm-field" style={{ marginTop: '1rem' }}>
          <label htmlFor="agm-gap-category">{copy.mapper.categoryLabel}</label>
          <select
            id="agm-gap-category"
            className="agm-select"
            value={plan.category.id}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {domainCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {language === 'hi' ? cat.labelHi : cat.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <label className="agm-checkbox-row" htmlFor="agm-acute-safety">
            <input
              id="agm-acute-safety"
              type="checkbox"
              checked={acuteSafetyRisk}
              onChange={(e) => setAcuteSafetyRisk(e.target.checked)}
            />
            <span>{copy.mapper.acuteSafetyLabel}</span>
          </label>
        </div>

        {plan.emergencyHandoffRequired && (
          <div
            className="agm-banner agm-banner--danger"
            role="alert"
            style={{ marginTop: '1rem', marginBottom: 0 }}
          >
            <strong>{copy.mapper.emergencyHeading}</strong>
            <p style={{ margin: '0.3rem 0 0' }}>{copy.mapper.emergencyBody}</p>
          </div>
        )}
      </section>

      <section className="agm-card" aria-labelledby="agm-notices-heading">
        <h2 id="agm-notices-heading">{copy.mapper.dataNoticesHeading}</h2>
        <div className="agm-meta-row" style={{ marginBottom: '0.75rem' }}>
          <span>
            <strong>{copy.mapper.metaRule}:</strong> {plan.metadata.ruleVersion}
          </span>
          <span>
            <strong>{copy.mapper.metaVerified}:</strong> {plan.metadata.lastVerified}
          </span>
          <span>
            <strong>{copy.mapper.metaGeography}:</strong> {plan.metadata.geography}
          </span>
          <span className="agm-chip agm-chip--success">{plan.metadata.feeNotice}</span>
        </div>

        <ul className="agm-list">
          {plan.dataNotices.map((notice) => (
            <li key={notice.id} className="agm-list-item">
              <div className="agm-meta-row">
                <QualityBadge status={notice.status} language={language} />
                <strong>{notice.title}</strong>
              </div>
              <p className="agm-muted">{notice.detail}</p>
              <div className="agm-meta-row">
                <span>
                  {copy.mapper.metaSource}: <OfficialLink url={notice.sourceUrl} />
                </span>
                <span>
                  {copy.mapper.metaVerified}: {notice.lastVerified || 'Unavailable'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="agm-card" aria-labelledby="agm-authority-chain-heading">
        <h2 id="agm-authority-chain-heading">{copy.mapper.authorityChainHeading}</h2>
        <p className="agm-muted" style={{ marginBottom: '0.85rem' }}>
          {plan.category.keyNormSummary}
        </p>
        <div className="agm-grid-2">
          {plan.authorityChain.map((item) => (
            <article key={item.tier} className="agm-list-item">
              <div className="agm-meta-row" style={{ justifyContent: 'space-between' }}>
                <strong>{language === 'hi' ? item.labelHi : item.labelEn}</strong>
                <QualityBadge status={item.dataQuality} language={language} />
              </div>
              <div style={{ fontWeight: 600 }}>{item.authority}</div>
              <p className="agm-muted">{item.role}</p>
              <div className="agm-meta-row">
                <span>
                  <strong>{copy.mapper.metaGeography}:</strong> {item.geography}
                </span>
                <span>
                  <strong>{copy.mapper.metaRule}:</strong> {item.ruleVersion}
                </span>
                <span>
                  <strong>{copy.mapper.metaVerified}:</strong>{' '}
                  {item.lastVerified || 'Unavailable'} ({item.freshness.labelEn})
                </span>
              </div>
              <div className="agm-meta-row">
                <OfficialLink url={item.sourceUrl} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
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
  const [draftType, setDraftType] = useState('cdpo_report');
  const [draftCentre, setDraftCentre] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const draftResult = useMemo(
    () =>
      buildGrievanceDraft({
        draftType,
        plan,
        centreLabel: draftCentre || '[Public AWC Code / Ward / GP]',
        observationSummary:
          draftSummary ||
          '[Describe gap type, dates observed, and building ownership — no child names or Aadhaar]',
        referenceDate,
      }),
    [draftType, plan, draftCentre, draftSummary, referenceDate],
  );

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(draftResult.text);
        setCopyStatus(copy.evidence.copied);
        onAnnounce(copy.evidence.copied);
        return;
      }
      setCopyStatus(copy.evidence.copyFailed);
    } catch {
      setCopyStatus(copy.evidence.copyFailed);
    }
  };

  return (
    <div className="agm-panel">
      <section className="agm-card" aria-labelledby="agm-evidence-checklist-heading">
        <h2 id="agm-evidence-checklist-heading">{copy.evidence.checklistHeading}</h2>
        <ul className="agm-list">
          {plan.applicableDocs.map((doc) => {
            const isChecked = checkedDocs.includes(doc.id);
            return (
              <li key={doc.id} className="agm-list-item">
                <label className="agm-checkbox-row" htmlFor={`agm-doc-${doc.id}`}>
                  <input
                    id={`agm-doc-${doc.id}`}
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleDoc(doc.id)}
                  />
                  <span>
                    <strong>{language === 'hi' ? doc.titleHi : doc.titleEn}</strong>{' '}
                    {doc.required && (
                      <span className="agm-chip agm-chip--info">Core</span>
                    )}
                    <br />
                    <span className="agm-muted">
                      {language === 'hi' ? doc.detailHi : doc.detailEn}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="agm-card" aria-labelledby="agm-stages-heading">
        <h2 id="agm-stages-heading">{copy.evidence.stagesHeading}</h2>
        <ol className="agm-list">
          {plan.processStages.map((stage) => (
            <li key={stage.id} className="agm-list-item">
              <div className="agm-meta-row">
                <span className="agm-chip agm-chip--info">Step {stage.step}</span>
                <strong>{language === 'hi' ? stage.titleHi : stage.titleEn}</strong>
              </div>
              <p className="agm-muted">
                <strong>Actor:</strong> {stage.actor}
              </p>
              <p className="agm-muted">
                {language === 'hi' ? stage.descriptionHi : stage.descriptionEn}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="agm-card" aria-labelledby="agm-statuses-heading">
        <h2 id="agm-statuses-heading">{copy.evidence.statusesHeading}</h2>
        <div className="agm-grid-2">
          {STATUS_EXPLANATIONS.map((st) => (
            <div key={st.code} className="agm-list-item">
              <strong>{language === 'hi' ? st.labelHi : st.labelEn}</strong>
              <p className="agm-muted">
                {language === 'hi' ? st.meaningHi : st.meaningEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="agm-card" aria-labelledby="agm-draft-heading">
        <h2 id="agm-draft-heading">{copy.evidence.draftHeading}</h2>
        <div className="agm-grid-2">
          <div className="agm-field">
            <label htmlFor="agm-draft-type">{copy.evidence.draftTypeLabel}</label>
            <select
              id="agm-draft-type"
              className="agm-select"
              value={draftType}
              onChange={(e) => setDraftType(e.target.value)}
            >
              <option value="community_resolution">
                ALMC / Gram Sabha / Ward Committee Resolution
              </option>
              <option value="cdpo_report">Written Gap Report to CDPO</option>
              <option value="rti_query">RTI Request (Upgrade & Budget Status)</option>
              <option value="cpgrams_summary">CPGRAMS / State Portal Summary</option>
            </select>
          </div>
          <div className="agm-field">
            <label htmlFor="agm-draft-centre">{copy.evidence.draftCentreLabel}</label>
            <input
              id="agm-draft-centre"
              className="agm-input"
              type="text"
              value={draftCentre}
              onChange={(e) => setDraftCentre(e.target.value)}
              placeholder="e.g., AWC-014 / Ward 7"
              maxLength={80}
            />
          </div>
        </div>
        <div className="agm-field" style={{ marginTop: '0.85rem' }}>
          <label htmlFor="agm-draft-summary">{copy.evidence.draftSummaryLabel}</label>
          <textarea
            id="agm-draft-summary"
            className="agm-textarea"
            value={draftSummary}
            onChange={(e) => setDraftSummary(e.target.value)}
            placeholder="Describe what was observed and dates (do not include names, phone numbers, Aadhaar, or child details)."
            maxLength={500}
          />
        </div>

        {draftResult.hadSensitiveData && (
          <div
            className="agm-banner agm-banner--warning"
            role="status"
            style={{ marginTop: '0.75rem' }}
          >
            <strong>{copy.evidence.redactionWarning}</strong>{' '}
            {draftResult.redactions.join(', ')}
          </div>
        )}

        <pre className="agm-pre" style={{ marginTop: '0.85rem' }}>
          {draftResult.text}
        </pre>

        <div className="agm-actions-row" style={{ marginTop: '0.75rem' }}>
          <button
            type="button"
            className="agm-btn agm-btn--primary"
            onClick={handleCopy}
          >
            {copy.evidence.copyDraft}
          </button>
          {copyStatus && <span className="agm-muted">{copyStatus}</span>}
        </div>
      </section>
    </div>
  );
}

export function GapRegisterPanel({
  copy,
  language,
  stateCode,
  localBodyType,
  areaContext,
  persisted,
  storageMode,
  onToggleConsent,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
  onLoadSamples,
  onClearAll,
  referenceDate,
  onAnnounce,
}) {
  const [title, setTitle] = useState('');
  const [centreLabel, setCentreLabel] = useState('');
  const [wardOrBlock, setWardOrBlock] = useState('');
  const [domain, setDomain] = useState('infrastructure');
  const [categoryId, setCategoryId] = useState('drinking_water');
  const [severity, setSeverity] = useState('medium');
  const status = 'observed';
  const [dataQuality, setDataQuality] = useState('incomplete');
  const [observationDate, setObservationDate] = useState(referenceDate);
  const [notes, setNotes] = useState('');
  const [photoSafetyConfirmed, setPhotoSafetyConfirmed] = useState(false);
  const [errors, setErrors] = useState({});
  const [filterDomain, setFilterDomain] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [lastRedactions, setLastRedactions] = useState([]);

  const summary = useMemo(
    () => computeGapSummary(persisted.entries, referenceDate),
    [persisted.entries, referenceDate],
  );

  const filteredEntries = useMemo(
    () =>
      persisted.entries.filter((item) => {
        if (filterDomain !== 'all' && item.domain !== filterDomain) return false;
        if (filterStatus !== 'all' && item.status !== filterStatus) return false;
        return true;
      }),
    [persisted.entries, filterDomain, filterStatus],
  );

  const domainCategories = useMemo(
    () => getCategoriesByDomain(domain),
    [domain],
  );

  const handleDomainSelect = (next) => {
    setDomain(next);
    const list = getCategoriesByDomain(next);
    if (list.length > 0) setCategoryId(list[0].id);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const raw = {
      id: `gap-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title,
      centreLabel,
      wardOrBlock,
      stateCode,
      localBodyType,
      areaContext,
      domain,
      categoryId,
      severity,
      status,
      dataQuality,
      observationDate,
      notes,
      photoSafetyConfirmed,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const validation = validateGapEntry(raw);
    if (!validation.valid) {
      setErrors(validation.errors);
      onAnnounce('Please fix the highlighted validation errors before saving.');
      return;
    }

    const { entry, redactions } = sanitizeGapEntry(raw);
    setErrors({});
    setLastRedactions(redactions);
    onAddEntry(entry, redactions);
    setTitle('');
    setCentreLabel('');
    setWardOrBlock('');
    setNotes('');
    setPhotoSafetyConfirmed(false);
  };

  const handleExportJson = () => {
    const json = buildSanitizedJsonExport(persisted);
    triggerFileDownload(
      json,
      `anganwadi-gap-mapping-${referenceDate}.json`,
      'application/json;charset=utf-8',
    );
    onAnnounce('Exported sanitized JSON locally.');
  };

  const handleExportCsv = () => {
    const csv = buildSanitizedCsvExport(persisted.entries);
    triggerFileDownload(
      csv,
      `anganwadi-gap-mapping-${referenceDate}.csv`,
      'text/csv;charset=utf-8',
    );
    onAnnounce('Exported sanitized CSV locally.');
  };

  return (
    <div className="agm-panel">
      <section className="agm-card" aria-labelledby="agm-storage-heading">
        <h2 id="agm-storage-heading">{copy.storage.consentTitle}</h2>
        <p className="agm-muted">{copy.storage.consentDesc}</p>
        <div className="agm-storage-bar" style={{ marginTop: '0.75rem' }}>
          <span
            className={`agm-chip ${
              storageMode === 'localStorage' && persisted.storageConsent
                ? 'agm-chip--success'
                : 'agm-chip--neutral'
            }`}
          >
            {storageMode === 'localStorage' && persisted.storageConsent
              ? copy.storage.local
              : copy.storage.memory}
          </span>
          <div className="agm-actions-row">
            <button
              type="button"
              className="agm-btn agm-btn--sm"
              onClick={onToggleConsent}
            >
              {persisted.storageConsent
                ? copy.storage.disablePersist
                : copy.storage.enablePersist}
            </button>
            <button
              type="button"
              className="agm-btn agm-btn--sm agm-btn--danger"
              onClick={onClearAll}
            >
              {copy.storage.clearAll}
            </button>
          </div>
        </div>
      </section>

      <section className="agm-card" aria-labelledby="agm-summary-heading">
        <h2 id="agm-summary-heading">{copy.register.heading}</h2>
        <div className="agm-grid-4" style={{ marginTop: '0.75rem' }}>
          <div className="agm-metric">
            <div className="agm-metric__value">{summary.total}</div>
            <div className="agm-metric__label">Total mapped gaps</div>
          </div>
          <div className="agm-metric">
            <div className="agm-metric__value">{summary.openCount}</div>
            <div className="agm-metric__label">Open / pending</div>
          </div>
          <div className="agm-metric">
            <div className="agm-metric__value">
              {summary.bySeverity.high + summary.bySeverity.acute_safety}
            </div>
            <div className="agm-metric__label">High / acute safety</div>
          </div>
          <div className="agm-metric">
            <div className="agm-metric__value">
              {summary.byQuality.conflicting + summary.byQuality.outdated}
            </div>
            <div className="agm-metric__label">Conflicting / outdated</div>
          </div>
        </div>
      </section>

      <section className="agm-card" aria-labelledby="agm-add-entry-heading">
        <h2 id="agm-add-entry-heading">{copy.register.addHeading}</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="agm-grid-2">
            <div className="agm-field">
              <label htmlFor="agm-entry-title">Short gap title *</label>
              <input
                id="agm-entry-title"
                className="agm-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'agm-err-title' : undefined}
                placeholder="e.g., Broken handwash tap near kitchen"
              />
              {errors.title && (
                <p id="agm-err-title" className="agm-field-error">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="agm-field">
              <label htmlFor="agm-entry-centre">
                Public AWC code / GP / Ward *
              </label>
              <input
                id="agm-entry-centre"
                className="agm-input"
                type="text"
                value={centreLabel}
                onChange={(e) => setCentreLabel(e.target.value)}
                aria-invalid={Boolean(errors.centreLabel)}
                aria-describedby={
                  errors.centreLabel ? 'agm-err-centre' : undefined
                }
                placeholder="e.g., AWC-014 (no home address)"
              />
              {errors.centreLabel && (
                <p id="agm-err-centre" className="agm-field-error">
                  {errors.centreLabel}
                </p>
              )}
            </div>

            <div className="agm-field">
              <label htmlFor="agm-entry-ward">Block / Ward (optional)</label>
              <input
                id="agm-entry-ward"
                className="agm-input"
                type="text"
                value={wardOrBlock}
                onChange={(e) => setWardOrBlock(e.target.value)}
                placeholder="e.g., Ward 7 / North Block"
              />
            </div>

            <div className="agm-field">
              <label htmlFor="agm-entry-date">Observation date</label>
              <input
                id="agm-entry-date"
                className="agm-input"
                type="date"
                value={observationDate}
                onChange={(e) => setObservationDate(e.target.value)}
                aria-invalid={Boolean(errors.observationDate)}
              />
              {errors.observationDate && (
                <p className="agm-field-error">{errors.observationDate}</p>
              )}
            </div>

            <div className="agm-field">
              <label htmlFor="agm-entry-domain">Domain</label>
              <select
                id="agm-entry-domain"
                className="agm-select"
                value={domain}
                onChange={(e) => handleDomainSelect(e.target.value)}
              >
                {GAP_DOMAIN_OPTIONS.map((dom) => (
                  <option key={dom.id} value={dom.id}>
                    {language === 'hi' ? dom.labelHi : dom.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="agm-field">
              <label htmlFor="agm-entry-category">Category</label>
              <select
                id="agm-entry-category"
                className="agm-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {domainCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {language === 'hi' ? cat.labelHi : cat.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="agm-field">
              <label htmlFor="agm-entry-severity">Severity</label>
              <select
                id="agm-entry-severity"
                className="agm-select"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                {GAP_SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="agm-field">
              <label htmlFor="agm-entry-quality">Data confidence state</label>
              <select
                id="agm-entry-quality"
                className="agm-select"
                value={dataQuality}
                onChange={(e) => setDataQuality(e.target.value)}
              >
                {DATA_QUALITY_STATUSES.map((dq) => (
                  <option key={dq} value={dq}>
                    {dq}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="agm-field" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="agm-entry-notes">
              Notes (auto-redacts Aadhaar, phone, email, child names, precise GPS)
            </label>
            <textarea
              id="agm-entry-notes"
              className="agm-textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              placeholder="Factual centre-level details only."
            />
          </div>

          <div style={{ marginTop: '0.85rem' }}>
            <label className="agm-checkbox-row" htmlFor="agm-entry-privacy">
              <input
                id="agm-entry-privacy"
                type="checkbox"
                checked={photoSafetyConfirmed}
                onChange={(e) => setPhotoSafetyConfirmed(e.target.checked)}
                aria-invalid={Boolean(errors.photoSafetyConfirmed)}
              />
              <span>{copy.register.privacyConfirm}</span>
            </label>
            {errors.photoSafetyConfirmed && (
              <p className="agm-field-error" style={{ marginTop: '0.3rem' }}>
                {errors.photoSafetyConfirmed}
              </p>
            )}
          </div>

          {lastRedactions.length > 0 && (
            <div
              className="agm-banner agm-banner--warning"
              role="status"
              style={{ marginTop: '0.85rem' }}
            >
              <strong>{copy.evidence.redactionWarning}</strong>{' '}
              {lastRedactions.join(', ')}
            </div>
          )}

          <div className="agm-actions-row" style={{ marginTop: '0.95rem' }}>
            <button type="submit" className="agm-btn agm-btn--primary">
              {copy.register.submitBtn}
            </button>
            <button
              type="button"
              className="agm-btn"
              onClick={handleExportJson}
            >
              {copy.register.exportJson}
            </button>
            <button
              type="button"
              className="agm-btn"
              onClick={handleExportCsv}
            >
              {copy.register.exportCsv}
            </button>
          </div>
        </form>
      </section>

      <section className="agm-card" aria-labelledby="agm-entries-list-heading">
        <div
          className="agm-storage-bar"
          style={{ marginBottom: '0.85rem' }}
        >
          <h2 id="agm-entries-list-heading" style={{ margin: 0 }}>
            Mapped Entries ({filteredEntries.length})
          </h2>
          <div className="agm-actions-row">
            <select
              aria-label="Filter entries by domain"
              className="agm-select"
              style={{ width: 'auto' }}
              value={filterDomain}
              onChange={(e) => setFilterDomain(e.target.value)}
            >
              <option value="all">Domain: {copy.register.filterAll}</option>
              {GAP_DOMAIN_OPTIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter entries by status"
              className="agm-select"
              style={{ width: 'auto' }}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">Status: {copy.register.filterAll}</option>
              {ENTRY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        {persisted.entries.length === 0 ? (
          <EmptyState
            title={copy.register.emptyTitle}
            message={copy.register.emptyMessage}
            actionLabel={copy.register.loadSamples}
            onAction={onLoadSamples}
            provenanceNote="Sample records are invented for practice and contain no real people or live centres."
          />
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            title="No entries match the active filters"
            message="Reset domain or status filters to view all mapped observations."
            actionLabel="Reset filters"
            onAction={() => {
              setFilterDomain('all');
              setFilterStatus('all');
            }}
          />
        ) : (
          <ul className="agm-list">
            {filteredEntries.map((item) => {
              const cat = GAP_CATEGORIES.find((c) => c.id === item.categoryId);
              return (
                <li key={item.id} className="agm-list-item">
                  <div
                    className="agm-meta-row"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <strong>{item.title}</strong>
                    <div className="agm-actions-row">
                      <span
                        className={`agm-chip ${
                          item.severity === 'acute_safety' ||
                          item.severity === 'high'
                            ? 'agm-chip--danger'
                            : 'agm-chip--neutral'
                        }`}
                      >
                        {item.severity}
                      </span>
                      <QualityBadge status={item.dataQuality} language={language} />
                    </div>
                  </div>
                  <div className="agm-meta-row">
                    <span>
                      <strong>Centre:</strong> {item.centreLabel}
                    </span>
                    <span>
                      <strong>State:</strong> {item.stateCode}
                    </span>
                    <span>
                      <strong>Category:</strong> {cat ? cat.labelEn : item.categoryId}
                    </span>
                    {item.observationDate && (
                      <span>
                        <strong>Date:</strong> {item.observationDate}
                      </span>
                    )}
                    {item.redactionCount > 0 && (
                      <span className="agm-chip agm-chip--warning">
                        Redacted: {item.redactionCount}
                      </span>
                    )}
                  </div>
                  {item.notes && <p className="agm-muted">{item.notes}</p>}
                  <div className="agm-actions-row" style={{ marginTop: '0.25rem' }}>
                    <label
                      className="agm-sr-only"
                      htmlFor={`agm-status-${item.id}`}
                    >
                      Update status for {item.title}
                    </label>
                    <select
                      id={`agm-status-${item.id}`}
                      className="agm-select"
                      style={{ width: 'auto' }}
                      value={item.status}
                      onChange={(e) => onUpdateStatus(item.id, e.target.value)}
                    >
                      {ENTRY_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="agm-btn agm-btn--sm agm-btn--danger"
                      onClick={() => onDeleteEntry(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export function SourcesAndCorrectionsPanel({
  copy,
  language,
  referenceDate,
  correctionDrafts,
  onSaveCorrectionDraft,
  onAnnounce,
}) {
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [qualityFilter, setQualityFilter] = useState('all');

  const [sourceId, setSourceId] = useState(OFFICIAL_SOURCES[0].id);
  const [issueType, setIssueType] = useState('outdated_source');
  const [summary, setSummary] = useState('');
  const [suggestedUrl, setSuggestedUrl] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [latestMarkdown, setLatestMarkdown] = useState('');

  const filteredSources = useMemo(
    () =>
      filterSources(
        { query, tier: tierFilter, quality: qualityFilter },
        referenceDate,
      ),
    [query, tierFilter, qualityFilter, referenceDate],
  );

  const handleBuildCorrection = (e) => {
    e.preventDefault();
    const res = buildCorrectionReport(
      { sourceId, issueType, summary, suggestedUrl },
      referenceDate,
    );
    if (!res.valid) {
      setFormErrors(res.errors);
      onAnnounce('Please fix the correction form errors.');
      return;
    }
    setFormErrors({});
    setLatestMarkdown(res.markdown);
    onSaveCorrectionDraft(res.draft);
    setSummary('');
    setSuggestedUrl('');
    onAnnounce('Created local source correction draft.');
  };

  const liveRedactionPreview = useMemo(
    () => (summary ? redactSensitiveText(summary) : null),
    [summary],
  );

  return (
    <div className="agm-panel">
      <section className="agm-card" aria-labelledby="agm-sources-heading">
        <h2 id="agm-sources-heading">{copy.sources.heading}</h2>
        <div className="agm-grid-2" style={{ marginTop: '0.75rem' }}>
          <div className="agm-field">
            <label htmlFor="agm-src-search">{copy.sources.searchLabel}</label>
            <input
              id="agm-src-search"
              className="agm-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Maharashtra, NFSA, Poshan, JJM"
            />
          </div>
          <div className="agm-grid-2">
            <div className="agm-field">
              <label htmlFor="agm-src-tier">{copy.sources.tierFilterLabel}</label>
              <select
                id="agm-src-tier"
                className="agm-select"
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
              >
                <option value="all">All tiers</option>
                <option value="central">Central</option>
                <option value="state">State / UT</option>
                <option value="district">District</option>
                <option value="local_body">Local Body</option>
              </select>
            </div>
            <div className="agm-field">
              <label htmlFor="agm-src-quality">
                {copy.sources.qualityFilterLabel}
              </label>
              <select
                id="agm-src-quality"
                className="agm-select"
                value={qualityFilter}
                onChange={(e) => setQualityFilter(e.target.value)}
              >
                <option value="all">All states</option>
                {DATA_QUALITY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '1rem' }}>
          {filteredSources.length === 0 ? (
            <EmptyState
              title={copy.sources.emptyTitle}
              message={copy.sources.emptyMessage}
              actionLabel={copy.sources.resetFilters}
              onAction={() => {
                setQuery('');
                setTierFilter('all');
                setQualityFilter('all');
              }}
            />
          ) : (
            <ul className="agm-list">
              {filteredSources.map((src) => (
                <li key={src.id} className="agm-list-item">
                  <div
                    className="agm-meta-row"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <strong>{src.title}</strong>
                    <QualityBadge
                      status={src.effectiveQuality}
                      language={language}
                    />
                  </div>
                  <p className="agm-muted">{src.covers}</p>
                  {src.conflictNote && (
                    <p
                      className="agm-muted"
                      style={{ fontWeight: 600, color: 'var(--agm-warning)' }}
                    >
                      Notice: {src.conflictNote}
                    </p>
                  )}
                  <div className="agm-meta-row">
                    <span>
                      <strong>Authority:</strong> {src.authority}
                    </span>
                    <span>
                      <strong>Tier:</strong> {src.tier}
                    </span>
                    <span>
                      <strong>Geography:</strong> {src.geography}
                    </span>
                    <span>
                      <strong>Rule:</strong> {src.ruleVersion}
                    </span>
                    <span>
                      <strong>Verified:</strong> {src.lastVerified} (
                      {src.freshness.labelEn})
                    </span>
                  </div>
                  <div className="agm-meta-row">
                    <OfficialLink url={src.sourceUrl} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="agm-card" aria-labelledby="agm-correction-heading">
        <h2 id="agm-correction-heading">{copy.sources.correctionHeading}</h2>
        <p className="agm-muted" style={{ marginBottom: '0.85rem' }}>
          {copy.sources.correctionNote}
        </p>

        <form onSubmit={handleBuildCorrection} noValidate>
          <div className="agm-grid-2">
            <div className="agm-field">
              <label htmlFor="agm-corr-source">Affected source / rule</label>
              <select
                id="agm-corr-source"
                className="agm-select"
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
              >
                {OFFICIAL_SOURCES.map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.id} — {src.geography}
                  </option>
                ))}
              </select>
            </div>
            <div className="agm-field">
              <label htmlFor="agm-corr-type">Issue type</label>
              <select
                id="agm-corr-type"
                className="agm-select"
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
              >
                {CORRECTION_ISSUE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="agm-field" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="agm-corr-url">
              Suggested official https URL (optional)
            </label>
            <input
              id="agm-corr-url"
              className="agm-input"
              type="url"
              value={suggestedUrl}
              onChange={(e) => setSuggestedUrl(e.target.value)}
              placeholder="https://..."
              aria-invalid={Boolean(formErrors.suggestedUrl)}
            />
            {formErrors.suggestedUrl && (
              <p className="agm-field-error">{formErrors.suggestedUrl}</p>
            )}
          </div>

          <div className="agm-field" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="agm-corr-summary">
              What should be corrected? * (no personal data)
            </label>
            <textarea
              id="agm-corr-summary"
              className="agm-textarea"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={500}
              aria-invalid={Boolean(formErrors.summary)}
              placeholder="Cite the outdated circular, broken link, or conflicting department note."
            />
            {formErrors.summary && (
              <p className="agm-field-error">{formErrors.summary}</p>
            )}
          </div>

          {liveRedactionPreview?.hadSensitiveData && (
            <div
              className="agm-banner agm-banner--warning"
              role="status"
              style={{ marginTop: '0.75rem' }}
            >
              <strong>{copy.evidence.redactionWarning}</strong>{' '}
              {liveRedactionPreview.redactions.join(', ')}
            </div>
          )}

          <div className="agm-actions-row" style={{ marginTop: '0.85rem' }}>
            <button type="submit" className="agm-btn agm-btn--primary">
              {copy.sources.buildCorrectionBtn}
            </button>
          </div>
        </form>

        {latestMarkdown && (
          <pre className="agm-pre" style={{ marginTop: '0.9rem' }}>
            {latestMarkdown}
          </pre>
        )}

        {correctionDrafts.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <h3>Saved Local Correction Drafts ({correctionDrafts.length})</h3>
            <ul className="agm-list">
              {correctionDrafts.map((d) => (
                <li key={d.id} className="agm-list-item">
                  <div className="agm-meta-row">
                    <strong>{d.sourceId}</strong>
                    <span className="agm-chip agm-chip--neutral">
                      {d.issueType.replaceAll('_', ' ')}
                    </span>
                    <span className="agm-chip agm-chip--info">Local draft only</span>
                  </div>
                  <p className="agm-muted">{d.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

export function EscalationAndSafetyPanel({
  copy,
  language,
  checkedSafetySteps,
  onToggleSafetyStep,
}) {
  return (
    <div className="agm-panel">
      <section className="agm-card" aria-labelledby="agm-emergency-scope-heading">
        <div className="agm-banner agm-banner--danger" role="alert" style={{ marginBottom: 0 }}>
          <h2 id="agm-emergency-scope-heading" style={{ marginTop: 0 }}>
            {copy.escalation.emergencyBoxTitle}
          </h2>
          <p style={{ margin: '0 0 0.75rem' }}>{copy.escalation.emergencyBoxBody}</p>
          <div className="agm-grid-4">
            {SAFETY_AND_EMERGENCY_CONTACTS.map((c) => (
              <div
                key={c.number}
                className="agm-list-item"
                style={{ background: 'var(--agm-surface)' }}
              >
                <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                  {c.number}
                </div>
                <strong>{language === 'hi' ? c.labelHi : c.labelEn}</strong>
                <p className="agm-muted">{c.purposeEn}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="agm-card" aria-labelledby="agm-safe-tips-heading">
        <h2 id="agm-safe-tips-heading">{copy.escalation.tipsHeading}</h2>
        <ul className="agm-list">
          {SAFE_ESCALATION_TIPS.map((tip) => (
            <li key={tip.id} className="agm-list-item">
              <label className="agm-checkbox-row" htmlFor={`agm-tip-${tip.id}`}>
                <input
                  id={`agm-tip-${tip.id}`}
                  type="checkbox"
                  checked={checkedSafetySteps.includes(tip.id)}
                  onChange={() => onToggleSafetyStep(tip.id)}
                />
                <span>{language === 'hi' ? tip.labelHi : tip.labelEn}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="agm-card" aria-labelledby="agm-ladder-heading">
        <h2 id="agm-ladder-heading">{copy.escalation.ladderHeading}</h2>
        <ol className="agm-list">
          {ESCALATION_LADDER.map((rung) => (
            <li key={rung.labelEn} className="agm-list-item">
              <strong>{language === 'hi' ? rung.labelHi : rung.labelEn}</strong>
              <p className="agm-muted">
                <strong>Authorities:</strong> {rung.authorities}
              </p>
              <p className="agm-muted">
                <strong>Best for:</strong> {rung.bestFor}
              </p>
              <p className="agm-muted">
                <strong>Safety note:</strong> {rung.safeNote}
              </p>
              <div className="agm-meta-row">
                <OfficialLink url={rung.officialUrl} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="agm-card" aria-labelledby="agm-glossary-heading">
        <h2 id="agm-glossary-heading">{copy.escalation.glossaryHeading}</h2>
        <div className="agm-grid-2">
          {GLOSSARY_ITEMS.map((g) => (
            <div key={g.term} className="agm-list-item">
              <strong>{g.term}</strong>
              <p className="agm-muted">
                {language === 'hi' ? g.defHi : g.defEn}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
