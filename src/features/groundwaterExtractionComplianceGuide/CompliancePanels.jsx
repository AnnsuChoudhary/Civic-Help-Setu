import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  Info,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  ASSESSMENT_UNITS,
  COMPLIANCE_OBLIGATIONS_CHECKLIST,
  GUIDE_META,
  OFFICIAL_SOURCES,
  RENEWAL_REFERENCE_ROWS,
  STATE_PROFILES,
  USE_CATEGORIES,
} from './catalog.js';
import {
  buildComplianceExportCsv,
  buildComplianceExportJson,
  buildGapReportDraft,
  calculateRenewalWindow,
  evaluateSourceFreshness,
  filterStateMatrix,
  resolvePermissionPathway,
  summarizeCatalogHealth,
} from './engine.js';
import { redactGroundwaterText, safeHttpsUrl, sanitizeComplianceLogEntry } from './privacy.js';
import {
  validateComplianceLogEntry,
  validateGapReportInput,
  validatePathwayInput,
  validateRenewalInput,
} from './schema.js';
import { GLOSSARY_TERMS } from './translations.js';

function statusClass(code) {
  if (code === 'verified') return 'gwg-badge gwg-badge--verified';
  if (code === 'stale') return 'gwg-badge gwg-badge--stale';
  if (code === 'incomplete') return 'gwg-badge gwg-badge--incomplete';
  if (code === 'conflicting') return 'gwg-badge gwg-badge--conflicting';
  if (code === 'unavailable') return 'gwg-badge gwg-badge--unavailable';
  if (code === 'superseded') return 'gwg-badge gwg-badge--superseded';
  return 'gwg-badge';
}

function StatusSymbol({ code }) {
  const symbol =
    code === 'verified'
      ? '✓'
      : code === 'stale' || code === 'incomplete'
        ? '!'
        : code === 'conflicting'
          ? '⚠'
          : code === 'unavailable'
            ? '×'
            : code === 'superseded'
              ? '↺'
              : '•';
  return <span aria-hidden="true">{symbol}</span>;
}

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Reusable point-of-use official source provenance card.
 * Displays authority, jurisdiction, HTTPS URL, last-verified date,
 * applicable version, freshness status, and limitations inline.
 */
function SourceCard({ source }) {
  const freshness = source.freshness || evaluateSourceFreshness(source);
  const safeUrl = source.safeUrl !== undefined ? source.safeUrl : safeHttpsUrl(source.url);

  return (
    <article className="gwg-source-card" aria-label={source.title}>
      <div className="gwg-source-card__top">
        <strong>{source.title}</strong>
        <span className={statusClass(freshness.code)}>
          <StatusSymbol code={freshness.code} />
          {freshness.badge}
        </span>
      </div>
      {source.dataKind === 'illustrative_edge_case' && (
        <span className="gwg-badge">Illustrative Edge Case (Not a Real Circular)</span>
      )}
      <p className="gwg-source-card__meta">
        <strong>Authority:</strong> {source.authority}
      </p>
      <p className="gwg-source-card__meta">
        <strong>Jurisdiction:</strong> {source.jurisdiction}
      </p>
      <p className="gwg-source-card__meta">
        <strong>Applicable version:</strong> {source.applicableVersion}
      </p>
      <p className="gwg-source-card__meta">
        <strong>Last verified:</strong> {source.lastVerifiedDate || 'Missing — treat as unverified'}
      </p>
      <p className="gwg-source-card__meta">{source.summary}</p>
      <p className="gwg-source-card__meta">
        <strong>Limitations:</strong> {source.limitations}
      </p>
      {freshness.needsVerification && (
        <p className="gwg-source-card__meta" role="note">
          <AlertTriangle size={14} aria-hidden="true" /> {freshness.detail}
        </p>
      )}
      {safeUrl ? (
        <a href={safeUrl} target="_blank" rel="noopener noreferrer">
          Open official link <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <span className="gwg-muted">No active verified HTTPS link available.</span>
      )}
    </article>
  );
}

/**
 * Tab 1: Guided 3-step Permission Pathway Finder with validation & inline provenance.
 */
export function PathwayFinderPanel({ onAddToLog, onPrefillRenewal }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    stateCode: '',
    districtLabel: '',
    assessmentUnit: 'unknown',
    notifiedArea: 'unknown',
    useCategory: '',
    wellType: 'existing_borewell',
    extractionKld: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [result, setResult] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  const stateCodes = useMemo(() => STATE_PROFILES.map((s) => s.code), []);
  const useIds = useMemo(() => USE_CATEGORIES.map((u) => u.id), []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleStep1Next = () => {
    const check = validatePathwayInput(
      { ...form, useCategory: form.useCategory || 'individual_domestic' },
      stateCodes,
      useIds
    );
    const step1Errors = {};
    for (const k of ['stateCode', 'districtLabel', 'assessmentUnit', 'notifiedArea']) {
      if (check.fieldErrors[k]) step1Errors[k] = check.fieldErrors[k];
    }
    if (Object.keys(step1Errors).length > 0) {
      setFieldErrors(step1Errors);
      setStatusMessage('Please fix the highlighted location fields before continuing.');
      return;
    }
    setFieldErrors({});
    setStatusMessage('Step 1 validated. Now select your groundwater use category.');
    setStep(2);
  };

  const handleResolve = (event) => {
    event.preventDefault();
    const check = validatePathwayInput(form, stateCodes, useIds);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setStatusMessage('Please correct the highlighted fields to view your compliance pathway.');
      if (check.fieldErrors.stateCode || check.fieldErrors.districtLabel) {
        setStep(1);
      } else {
        setStep(2);
      }
      return;
    }
    setFieldErrors({});
    const resolved = resolvePermissionPathway(form);
    setResult(resolved);
    setStep(3);
    setStatusMessage(`Pathway generated for ${resolved.state.name} — ${resolved.use.label}.`);
  };

  const handleReset = () => {
    setForm({
      stateCode: '',
      districtLabel: '',
      assessmentUnit: 'unknown',
      notifiedArea: 'unknown',
      useCategory: '',
      wellType: 'existing_borewell',
      extractionKld: '',
    });
    setFieldErrors({});
    setResult(null);
    setStep(1);
    setStatusMessage('Pathway finder cleared.');
  };

  return (
    <section className="gwg-panel" aria-labelledby="gwg-pathway-heading">
      <h2 id="gwg-pathway-heading">Guided Groundwater Permission Pathway Finder</h2>
      <p className="gwg-muted">
        Complete steps 1 and 2 to identify the likely central, state, or district regulator,
        renewal expectations, caveats, and official source links. Do not enter personal names,
        exact GPS coordinates, plot/khasra numbers, or borewell IDs.
      </p>

      <ol className="gwg-steps" aria-label="Workflow steps">
        <li>
          <button
            type="button"
            className={`gwg-step-btn ${step === 1 ? 'gwg-step-btn--active' : step > 1 ? 'gwg-step-btn--done' : ''}`}
            aria-current={step === 1 ? 'step' : undefined}
            onClick={() => setStep(1)}
          >
            Step 1: Jurisdiction &amp; Area
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`gwg-step-btn ${step === 2 ? 'gwg-step-btn--active' : step > 2 ? 'gwg-step-btn--done' : ''}`}
            aria-current={step === 2 ? 'step' : undefined}
            onClick={() => setStep(2)}
          >
            Step 2: Use &amp; Well Details
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`gwg-step-btn ${step === 3 ? 'gwg-step-btn--active' : ''}`}
            aria-current={step === 3 ? 'step' : undefined}
            onClick={() => {
              if (result) setStep(3);
            }}
            disabled={!result}
          >
            Step 3: Regulator &amp; Rules
          </button>
        </li>
      </ol>

      {statusMessage && (
        <p className="gwg-muted" role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}

      <form onSubmit={handleResolve} noValidate>
        {step === 1 && (
          <div className="gwg-form-grid">
            <div className="gwg-field">
              <label htmlFor="gwg-state">State / Union Territory *</label>
              <select
                id="gwg-state"
                value={form.stateCode}
                onChange={(e) => updateField('stateCode', e.target.value)}
                aria-invalid={Boolean(fieldErrors.stateCode)}
                aria-describedby={fieldErrors.stateCode ? 'gwg-state-err' : undefined}
              >
                <option value="">-- Select State or UT --</option>
                {STATE_PROFILES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
              {fieldErrors.stateCode && (
                <span id="gwg-state-err" className="gwg-field-error" role="alert">
                  {fieldErrors.stateCode}
                </span>
              )}
            </div>

            <div className="gwg-field">
              <label htmlFor="gwg-district">District / Block / Taluk (optional, non-PII)</label>
              <input
                id="gwg-district"
                type="text"
                maxLength={80}
                value={form.districtLabel}
                onChange={(e) => updateField('districtLabel', e.target.value)}
                placeholder="e.g., Pune or Bengaluru Urban"
                aria-invalid={Boolean(fieldErrors.districtLabel)}
                aria-describedby="gwg-district-hint"
              />
              <span id="gwg-district-hint" className="gwg-field-hint">
                Administrative name only. Omit street address, plot/khasra number, or coordinates.
              </span>
              {fieldErrors.districtLabel && (
                <span className="gwg-field-error" role="alert">
                  {fieldErrors.districtLabel}
                </span>
              )}
            </div>

            <div className="gwg-field">
              <label htmlFor="gwg-assessment">Assessment Unit Category (IN-GRES)</label>
              <select
                id="gwg-assessment"
                value={form.assessmentUnit}
                onChange={(e) => updateField('assessmentUnit', e.target.value)}
              >
                {ASSESSMENT_UNITS.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="gwg-field">
              <label htmlFor="gwg-notified">Notified Area Status</label>
              <select
                id="gwg-notified"
                value={form.notifiedArea}
                onChange={(e) => updateField('notifiedArea', e.target.value)}
              >
                <option value="unknown">Unknown / Not yet checked</option>
                <option value="notified">Notified area (stricter controls)</option>
                <option value="non_notified">Non-notified area</option>
              </select>
            </div>

            <div className="gwg-actions gwg-field--full">
              <button type="button" className="gwg-btn" onClick={handleStep1Next}>
                Continue to Use Category
              </button>
              <button type="button" className="gwg-btn gwg-btn--secondary" onClick={handleReset}>
                Reset
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="gwg-form-grid">
            <div className="gwg-field gwg-field--full">
              <label htmlFor="gwg-use">Groundwater Use Category *</label>
              <select
                id="gwg-use"
                value={form.useCategory}
                onChange={(e) => updateField('useCategory', e.target.value)}
                aria-invalid={Boolean(fieldErrors.useCategory)}
                aria-describedby={fieldErrors.useCategory ? 'gwg-use-err' : 'gwg-use-hint'}
              >
                <option value="">-- Select groundwater use --</option>
                {USE_CATEGORIES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
              <span id="gwg-use-hint" className="gwg-field-hint">
                Exemptions depend on both use category and State/district notifications.
              </span>
              {fieldErrors.useCategory && (
                <span id="gwg-use-err" className="gwg-field-error" role="alert">
                  {fieldErrors.useCategory}
                </span>
              )}
            </div>

            <div className="gwg-field">
              <label htmlFor="gwg-well-type">Well / Borewell Status</label>
              <select
                id="gwg-well-type"
                value={form.wellType}
                onChange={(e) => updateField('wellType', e.target.value)}
              >
                <option value="existing_borewell">Existing borewell / tubewell</option>
                <option value="proposed_borewell">Proposed new borewell / drilling</option>
                <option value="open_well_or_dugwell">Open well / dugwell</option>
                <option value="not_sure">Not sure</option>
              </select>
            </div>

            <div className="gwg-field">
              <label htmlFor="gwg-kld">Estimated Extraction (KLD, optional)</label>
              <input
                id="gwg-kld"
                type="number"
                min="0"
                max="100000"
                step="0.1"
                value={form.extractionKld}
                onChange={(e) => updateField('extractionKld', e.target.value)}
                placeholder="e.g., 15 (leave blank if unknown)"
                aria-invalid={Boolean(fieldErrors.extractionKld)}
                aria-describedby="gwg-kld-hint"
              />
              <span id="gwg-kld-hint" className="gwg-field-hint">
                1 KLD = 1,000 litres/day = 1 m³/day. Helps highlight 5, 10, and 100 KLD thresholds.
              </span>
              {fieldErrors.extractionKld && (
                <span className="gwg-field-error" role="alert">
                  {fieldErrors.extractionKld}
                </span>
              )}
            </div>

            <div className="gwg-actions gwg-field--full">
              <button type="button" className="gwg-btn gwg-btn--secondary" onClick={() => setStep(1)}>
                Back to Jurisdiction
              </button>
              <button type="submit" className="gwg-btn">
                Show Compliance Pathway
              </button>
            </div>
          </div>
        )}
      </form>

      {step === 3 && result && (
        <div className="gwg-result-card" aria-live="polite">
          <div className="gwg-result-header">
            <div>
              <h3>{result.pathwayHeadline}</h3>
              <p className="gwg-muted">
                {result.state.name}
                {result.districtLabel ? ` · ${result.districtLabel}` : ''} · {result.use.label} ·{' '}
                {result.assessment.label}
              </p>
            </div>
            <span className="gwg-badge">{result.pathwayBadge}</span>
          </div>

          <p>{result.pathwayDetail}</p>

          <p className="gwg-source-card__meta">
            <strong>Primary regulator:</strong> {result.state.regulator}
          </p>
          <p className="gwg-source-card__meta">
            <strong>Legal framework:</strong> {result.state.legalFramework}
          </p>
          <p className="gwg-source-card__meta">
            <strong>District &amp; local differences:</strong> {result.state.districtDifferences}
          </p>
          <p className="gwg-source-card__meta">
            <strong>Fees &amp; SLA:</strong> {result.state.feeAndSla}
          </p>

          {result.alerts.map((alert) => (
            <div
              key={`${alert.title}-${alert.message.slice(0, 12)}`}
              className={`gwg-banner ${alert.severity === 'warning' ? 'gwg-banner--warning' : 'gwg-banner--scope'}`}
              role="note"
            >
              <strong>{alert.title}</strong>
              {alert.message}
            </div>
          ))}

          <h3>Recommended Verification Steps</h3>
          <ol className="gwg-list">
            {result.nextSteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>

          <h3>Renewal &amp; Ongoing Reporting Expectations</h3>
          <p className="gwg-source-card__meta">
            <strong>Renewal:</strong> {result.renewalSummary}
          </p>
          <ul className="gwg-list">
            {result.reportingDuties.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>

          <div className="gwg-banner gwg-banner--scope" role="note">
            <strong>Limitations</strong>
            {result.limitationNote}
          </div>

          <h3>Point-of-Use Official Sources &amp; Freshness</h3>
          {result.hasStaleOrUncertainSource && (
            <p className="gwg-field-error" role="status">
              <ShieldAlert size={14} aria-hidden="true" /> One or more official references for this
              pathway are flagged stale, incomplete, conflicting, or superseded. Check the live
              portal before relying on them.
            </p>
          )}
          <div className="gwg-card-grid">
            {result.sources.map((src) => (
              <SourceCard key={src.id} source={src} />
            ))}
          </div>

          <div className="gwg-actions">
            <button
              type="button"
              className="gwg-btn"
              onClick={() =>
                onAddToLog({
                  label: `${result.state.code} ${result.use.id.replaceAll('_', ' ')} check`,
                  stateCode: result.state.code,
                  useCategory: result.use.id,
                  category: 'authority_query',
                  status: 'planned',
                  dueDate: '',
                  notes: `Review ${result.state.regulator} requirements${result.districtLabel ? ` (${result.districtLabel})` : ''}.`,
                })
              }
            >
              Save Reminder to Local Log
            </button>
            <button
              type="button"
              className="gwg-btn gwg-btn--secondary"
              onClick={onPrefillRenewal}
            >
              Open Renewal Planner
            </button>
            <button type="button" className="gwg-btn gwg-btn--secondary" onClick={() => setStep(1)}>
              Edit Inputs
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Tab 2: Renewal window calculator, validity reference table & reporting checklist.
 */
export function RenewalPlannerPanel() {
  const [expiryDate, setExpiryDate] = useState('');
  const [submissionDate, setSubmissionDate] = useState('');
  const [advanceDays, setAdvanceDays] = useState('90');
  const [checkedIds, setCheckedIds] = useState(() => new Set());
  const [errors, setErrors] = useState({});
  const [calcResult, setCalcResult] = useState(null);

  const toggleCheck = (id) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCalculate = (event) => {
    event.preventDefault();
    const check = validateRenewalInput({
      expiryDate,
      submissionDate,
      advanceDays: Number(advanceDays),
    });
    if (!check.valid) {
      setErrors(check.fieldErrors);
      setCalcResult(null);
      return;
    }
    setErrors({});
    const computed = calculateRenewalWindow({
      expiryDate,
      submissionDate,
      advanceDays: Number(advanceDays),
    });
    if (!computed.ok) {
      setErrors({ expiryDate: computed.error });
      setCalcResult(null);
      return;
    }
    setCalcResult(computed);
  };

  return (
    <section className="gwg-panel" aria-labelledby="gwg-renewal-heading">
      <h2 id="gwg-renewal-heading">NOC Renewal &amp; Ongoing Reporting Planner</h2>
      <p className="gwg-muted">
        National CGWA reference guidelines generally require renewal applications at least{' '}
        <strong>90 days before expiry</strong>. State SGWA renewal windows and validity periods
        vary — always verify the exact dates printed on your issued NOC or State order.
      </p>

      <form onSubmit={handleCalculate} noValidate>
        <div className="gwg-form-grid">
          <div className="gwg-field">
            <label htmlFor="gwg-expiry-date">Existing NOC Expiry Date *</label>
            <input
              id="gwg-expiry-date"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              aria-invalid={Boolean(errors.expiryDate)}
            />
            {errors.expiryDate && (
              <span className="gwg-field-error" role="alert">
                {errors.expiryDate}
              </span>
            )}
          </div>

          <div className="gwg-field">
            <label htmlFor="gwg-sub-date">Renewal Submission Date (optional)</label>
            <input
              id="gwg-sub-date"
              type="date"
              value={submissionDate}
              onChange={(e) => setSubmissionDate(e.target.value)}
              aria-invalid={Boolean(errors.submissionDate)}
            />
            {errors.submissionDate && (
              <span className="gwg-field-error" role="alert">
                {errors.submissionDate}
              </span>
            )}
          </div>

          <div className="gwg-field">
            <label htmlFor="gwg-advance-days">Advance Filing Window (days)</label>
            <input
              id="gwg-advance-days"
              type="number"
              min="1"
              max="365"
              value={advanceDays}
              onChange={(e) => setAdvanceDays(e.target.value)}
              aria-invalid={Boolean(errors.advanceDays)}
            />
            <span className="gwg-field-hint">Default 90 days (CGWA reference); adjust for State rules.</span>
            {errors.advanceDays && (
              <span className="gwg-field-error" role="alert">
                {errors.advanceDays}
              </span>
            )}
          </div>
        </div>
        <div className="gwg-actions">
          <button type="submit" className="gwg-btn">
            Calculate Filing Window
          </button>
        </div>
      </form>

      {calcResult && (
        <div
          className={`gwg-banner ${
            calcResult.status === 'filed_on_time' || calcResult.status === 'on_track'
              ? 'gwg-banner--success'
              : 'gwg-banner--warning'
          }`}
          role="status"
          aria-live="polite"
        >
          <strong>{calcResult.headline}</strong>
          <p style={{ margin: '0.35rem 0' }}>
            Target advance filing date: <strong>{calcResult.filingDeadlineDate}</strong> (
            {calcResult.advanceDays} days before expiry on {calcResult.expiryDate}).
          </p>
          <p style={{ margin: '0.35rem 0' }}>{calcResult.guidance}</p>
          <p style={{ margin: '0.35rem 0', fontSize: '0.84rem' }}>{calcResult.caveat}</p>
        </div>
      )}

      <h3>Validity &amp; Reporting Reference (National vs. State)</h3>
      <div className="gwg-table-wrap">
        <table className="gwg-table">
          <thead>
            <tr>
              <th scope="col">Sector / Context</th>
              <th scope="col">Regime</th>
              <th scope="col">Typical Validity</th>
              <th scope="col">Renewal Window</th>
              <th scope="col">Key Reporting Duties</th>
              <th scope="col">Caveat</th>
            </tr>
          </thead>
          <tbody>
            {RENEWAL_REFERENCE_ROWS.map((row) => (
              <tr key={row.sector}>
                <td>{row.sector}</td>
                <td>{row.regime}</td>
                <td>{row.typicalValidity}</td>
                <td>{row.renewalWindow}</td>
                <td>{row.keyReporting}</td>
                <td>{row.caveat}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Pre-Renewal Compliance Preparation Checklist ({checkedIds.size}/{COMPLIANCE_OBLIGATIONS_CHECKLIST.length})</h3>
      <ul className="gwg-checklist">
        {COMPLIANCE_OBLIGATIONS_CHECKLIST.map((item) => (
          <li key={item.id}>
            <label className="gwg-checkbox-label">
              <input
                type="checkbox"
                checked={checkedIds.has(item.id)}
                onChange={() => toggleCheck(item.id)}
              />
              <span>
                {item.title} — <em className="gwg-muted">{item.thresholdHint}</em>
              </span>
            </label>
            <p className="gwg-source-card__meta" style={{ marginLeft: '1.65rem' }}>
              {item.detail}
            </p>
          </li>
        ))}
      </ul>

      <div className="gwg-banner gwg-banner--scope" role="note">
        <strong>Authoritative Reference</strong>
        <span style={{ display: 'block' }}>
          National rules: {GUIDE_META.nationalGuidelineVersion} · Last verified {GUIDE_META.lastReviewedDate}.
          Check{' '}
          <a href="https://cgwa-bhuneer.mowr.gov.in/" target="_blank" rel="noopener noreferrer">
            Bhu-Neer (cgwa-bhuneer.mowr.gov.in)
          </a>{' '}
          for CGWA-regulated areas or your State SGWA portal listed under Tab 3.
        </span>
      </div>
    </section>
  );
}

/**
 * Tab 3: National vs. State & District Rules Comparison Matrix.
 */
export function JurisdictionMatrixPanel() {
  const [regime, setRegime] = useState('all');
  const [query, setQuery] = useState('');
  const [onlyCaveats, setOnlyCaveats] = useState(false);

  const filtered = useMemo(
    () => filterStateMatrix(STATE_PROFILES, { regime, query, onlyCaveats }),
    [regime, query, onlyCaveats]
  );

  const clearFilters = () => {
    setRegime('all');
    setQuery('');
    setOnlyCaveats(false);
  };

  return (
    <section className="gwg-panel" aria-labelledby="gwg-matrix-heading">
      <h2 id="gwg-matrix-heading">National vs. State &amp; District Rules Comparison</h2>
      <p className="gwg-muted">
        Water is a State subject under the Constitution of India. States with notified SGWAs enforce
        their own Acts, portals, and district notifications, while remaining States/UTs generally
        fall under CGWA (Bhu-Neer).
      </p>

      <div className="gwg-form-grid">
        <div className="gwg-field">
          <label htmlFor="gwg-regime-filter">Regulatory Regime</label>
          <select
            id="gwg-regime-filter"
            value={regime}
            onChange={(e) => setRegime(e.target.value)}
          >
            <option value="all">All jurisdictions ({STATE_PROFILES.length})</option>
            <option value="state_sgwa">State Ground Water Authority (SGWA)</option>
            <option value="ut_joint">UT Joint Authority (NCT of Delhi)</option>
            <option value="national_cgwa">Central CGWA-regulated (Bhu-Neer)</option>
            <option value="verify_jurisdiction">Fallback / Verify jurisdiction</option>
          </select>
        </div>

        <div className="gwg-field">
          <label htmlFor="gwg-matrix-search">Search state, authority, or Act</label>
          <input
            id="gwg-matrix-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., Delhi, WALTA, GSDA, notified taluk"
          />
        </div>

        <div className="gwg-field" style={{ justifyContent: 'flex-end' }}>
          <label className="gwg-checkbox-label">
            <input
              type="checkbox"
              checked={onlyCaveats}
              onChange={(e) => setOnlyCaveats(e.target.checked)}
            />
            Show only stale, conflicting, or incomplete entries
          </label>
        </div>
      </div>

      <p className="gwg-muted" role="status" aria-live="polite">
        Showing {filtered.length} of {STATE_PROFILES.length} jurisdiction profiles.
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching jurisdictions"
          message="No state or UT profile matches your current search and filter."
          actionLabel="Clear Filters"
          onAction={clearFilters}
          compact
        />
      ) : (
        <div className="gwg-table-wrap">
          <table className="gwg-table">
            <thead>
              <tr>
                <th scope="col">State / UT</th>
                <th scope="col">Regulator &amp; Framework</th>
                <th scope="col">District &amp; Local Differences</th>
                <th scope="col">Portal &amp; Fee/SLA Note</th>
                <th scope="col">Data Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.code}>
                  <td>
                    <strong>{row.name}</strong>
                    <div className="gwg-muted">
                      {row.regime === 'national_cgwa'
                        ? 'CGWA (National)'
                        : row.regime === 'ut_joint'
                          ? 'UT Joint Framework'
                          : row.regime === 'state_sgwa'
                            ? 'State SGWA'
                            : 'Verify'}
                    </div>
                  </td>
                  <td>
                    <div>{row.regulator}</div>
                    <div className="gwg-muted">{row.legalFramework}</div>
                  </td>
                  <td>{row.districtDifferences}</td>
                  <td>
                    <div>{row.portalSummary}</div>
                    <div className="gwg-muted">{row.feeAndSla}</div>
                  </td>
                  <td>
                    <span className={statusClass(row.dataStatus)}>
                      <StatusSymbol code={row.dataStatus} />
                      {row.dataStatus}
                    </span>
                    {row.conflictOrGapNote && (
                      <p className="gwg-source-card__meta" style={{ marginTop: '0.35rem' }}>
                        {row.conflictOrGapNote}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/**
 * Tab 4: Privacy-minimized, browser-only Local Compliance Log.
 */
export function ComplianceLogPanel({
  entries,
  storageMode,
  storageError,
  onSaveEntry,
  onDeleteEntry,
  onClearAll,
}) {
  const [form, setForm] = useState({
    label: '',
    stateCode: 'OTHER',
    useCategory: 'industrial',
    category: 'noc_renewal',
    status: 'planned',
    dueDate: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const check = validateComplianceLogEntry(form);
    if (!check.valid) {
      setErrors(check.fieldErrors);
      setFeedback('');
      return;
    }
    setErrors({});
    const { entry, wasRedacted } = sanitizeComplianceLogEntry({
      ...form,
      id: `gw-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    onSaveEntry(entry);
    setForm({
      label: '',
      stateCode: form.stateCode,
      useCategory: form.useCategory,
      category: 'noc_renewal',
      status: 'planned',
      dueDate: '',
      notes: '',
    });
    setFeedback(
      wasRedacted
        ? 'Reminder saved locally. Sensitive patterns (IDs, contact info, coordinates, or permit numbers) were automatically redacted.'
        : 'Reminder saved locally in this browser only.'
    );
  };

  return (
    <section className="gwg-panel" aria-labelledby="gwg-log-heading">
      <h2 id="gwg-log-heading">Local Compliance Log (Browser-Only)</h2>
      <div className="gwg-banner gwg-banner--privacy" role="note">
        <strong>Storage mode: {storageMode === 'localStorage' ? 'Browser localStorage' : 'Temporary in-memory fallback'}</strong>
        Nothing saved here leaves your device or is exposed publicly. Do not enter personal names,
        Aadhaar, PAN, phone numbers, emails, plot/khasra numbers, or exact borewell identifiers —
        any detected sensitive patterns are automatically scrubbed before saving.
      </div>

      {storageError && (
        <div className="gwg-banner gwg-banner--error" role="alert">
          <strong>Storage Warning</strong>
          {storageError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="gwg-form-grid">
          <div className="gwg-field">
            <label htmlFor="gwg-log-label">Short Non-Personal Label *</label>
            <input
              id="gwg-log-label"
              type="text"
              maxLength={100}
              value={form.label}
              onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
              placeholder="e.g., Facility A meter calibration"
              aria-invalid={Boolean(errors.label)}
            />
            {errors.label && (
              <span className="gwg-field-error" role="alert">
                {errors.label}
              </span>
            )}
          </div>

          <div className="gwg-field">
            <label htmlFor="gwg-log-category">Task Type</label>
            <select
              id="gwg-log-category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="noc_application">NOC Application Check</option>
              <option value="noc_renewal">NOC Renewal Filing</option>
              <option value="meter_calibration">Flow Meter Calibration</option>
              <option value="telemetry_check">Telemetry Sync Check</option>
              <option value="water_audit">Water Audit</option>
              <option value="rwh_maintenance">RWH / Recharge Maintenance</option>
              <option value="annual_compliance">Annual Compliance Report</option>
              <option value="authority_query">Authority Verification</option>
            </select>
          </div>

          <div className="gwg-field">
            <label htmlFor="gwg-log-status">Status</label>
            <select
              id="gwg-log-status"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="submitted_officially">Submitted on Official Portal</option>
              <option value="awaiting_authority">Awaiting Authority</option>
              <option value="verified_on_portal">Verified on Portal</option>
              <option value="needs_recheck">Needs Recheck</option>
            </select>
          </div>

          <div className="gwg-field">
            <label htmlFor="gwg-log-due">Target Date (optional)</label>
            <input
              id="gwg-log-due"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              aria-invalid={Boolean(errors.dueDate)}
            />
            {errors.dueDate && (
              <span className="gwg-field-error" role="alert">
                {errors.dueDate}
              </span>
            )}
          </div>

          <div className="gwg-field gwg-field--full">
            <label htmlFor="gwg-log-notes">Notes (optional, auto-redacted)</label>
            <textarea
              id="gwg-log-notes"
              maxLength={500}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Summary reminder only — omit owner name, phone, plot/khasra, coordinates, or NOC number."
              aria-invalid={Boolean(errors.notes)}
            />
            {errors.notes && (
              <span className="gwg-field-error" role="alert">
                {errors.notes}
              </span>
            )}
          </div>
        </div>

        <div className="gwg-actions">
          <button type="submit" className="gwg-btn">
            Save Local Reminder
          </button>
          <button
            type="button"
            className="gwg-btn gwg-btn--secondary"
            disabled={entries.length === 0}
            onClick={() =>
              triggerDownload(
                'groundwater-compliance-log.json',
                buildComplianceExportJson(entries),
                'application/json'
              )
            }
          >
            <Download size={15} aria-hidden="true" /> Export JSON
          </button>
          <button
            type="button"
            className="gwg-btn gwg-btn--secondary"
            disabled={entries.length === 0}
            onClick={() =>
              triggerDownload(
                'groundwater-compliance-log.csv',
                buildComplianceExportCsv(entries),
                'text/csv;charset=utf-8'
              )
            }
          >
            <Download size={15} aria-hidden="true" /> Export CSV
          </button>
          {entries.length > 0 && (
            <button type="button" className="gwg-btn gwg-btn--danger" onClick={onClearAll}>
              <Trash2 size={15} aria-hidden="true" /> Clear All Saved Data
            </button>
          )}
        </div>
      </form>

      {feedback && (
        <p className="gwg-banner gwg-banner--success" role="status" aria-live="polite">
          <CheckCircle2 size={15} aria-hidden="true" /> {feedback}
        </p>
      )}

      <h3>Saved Local Reminders ({entries.length})</h3>
      {entries.length === 0 ? (
        <EmptyState
          title="No local compliance reminders yet"
          message="Add an optional reminder above, or save one from your Pathway Finder result. Nothing is transmitted off your device."
          compact
        />
      ) : (
        entries.map((entry) => (
          <article key={entry.id} className="gwg-log-item">
            <div className="gwg-log-item__header">
              <strong>{entry.label}</strong>
              <span className="gwg-badge">{entry.status.replaceAll('_', ' ')}</span>
            </div>
            <p className="gwg-source-card__meta">
              {entry.category.replaceAll('_', ' ')}
              {entry.dueDate ? ` · Due ${entry.dueDate}` : ''} · Saved {entry.createdAt}
            </p>
            {entry.notes && <p className="gwg-source-card__meta">{entry.notes}</p>}
            <div className="gwg-actions">
              <button
                type="button"
                className="gwg-btn gwg-btn--secondary"
                onClick={() => onDeleteEntry(entry.id)}
              >
                <Trash2 size={14} aria-hidden="true" /> Remove
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );
}

/**
 * Tab 5: Authoritative Sources & Freshness Directory.
 */
export function OfficialSourcesPanel() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');

  const health = useMemo(() => summarizeCatalogHealth(OFFICIAL_SOURCES), []);
  const sources = useMemo(
    () =>
      OFFICIAL_SOURCES.map((source) => ({
        ...source,
        safeUrl: safeHttpsUrl(source.url),
        freshness: evaluateSourceFreshness(source),
      })).filter((src) => {
        if (statusFilter !== 'all' && src.freshness.code !== statusFilter) return false;
        if (levelFilter !== 'all' && src.level !== levelFilter) return false;
        return true;
      }),
    [statusFilter, levelFilter]
  );

  return (
    <section className="gwg-panel" aria-labelledby="gwg-sources-heading">
      <h2 id="gwg-sources-heading">Official Sources &amp; Freshness Audit</h2>
      <p className="gwg-muted">
        Every reference shows its issuing authority, jurisdiction, HTTPS source URL, last-verified
        date, applicable version, freshness status, and limitations. Stale (&gt;180 days),
        conflicting, incomplete, superseded, and unavailable entries are surfaced explicitly.
      </p>

      <div className="gwg-kpi-grid" aria-label="Catalog freshness summary">
        <div className="gwg-kpi">
          <div className="gwg-kpi__value">{health.total}</div>
          <div className="gwg-kpi__label">Total sources</div>
        </div>
        <div className="gwg-kpi">
          <div className="gwg-kpi__value">{health.verified}</div>
          <div className="gwg-kpi__label">Verified references</div>
        </div>
        <div className="gwg-kpi">
          <div className="gwg-kpi__value">{health.stale + health.incomplete}</div>
          <div className="gwg-kpi__label">Stale / Incomplete</div>
        </div>
        <div className="gwg-kpi">
          <div className="gwg-kpi__value">{health.conflicting + health.unavailable + health.superseded}</div>
          <div className="gwg-kpi__label">Conflicting / Unavailable / Legacy</div>
        </div>
      </div>

      <div className="gwg-form-grid">
        <div className="gwg-field">
          <label htmlFor="gwg-source-status">Freshness Status</label>
          <select
            id="gwg-source-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="stale">Stale (&gt;180 days)</option>
            <option value="incomplete">Incomplete metadata</option>
            <option value="conflicting">Conflicting / Ambiguous</option>
            <option value="unavailable">Unavailable / Offline</option>
            <option value="superseded">Superseded (Legacy)</option>
          </select>
        </div>

        <div className="gwg-field">
          <label htmlFor="gwg-source-level">Jurisdiction Level</label>
          <select
            id="gwg-source-level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="all">All levels</option>
            <option value="national">National</option>
            <option value="state">State</option>
            <option value="ut">Union Territory</option>
            <option value="district">District (Example)</option>
            <option value="illustrative">Illustrative Edge Cases</option>
          </select>
        </div>
      </div>

      {sources.length === 0 ? (
        <EmptyState
          title="No sources match these filters"
          message="Try resetting the freshness or jurisdiction-level filter."
          actionLabel="Reset Source Filters"
          onAction={() => {
            setStatusFilter('all');
            setLevelFilter('all');
          }}
          compact
        />
      ) : (
        <div className="gwg-card-grid">
          {sources.map((src) => (
            <SourceCard key={src.id} source={src} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Tab 6: Outdated Information & Data Gap Reporting Draft Builder.
 */
export function GapReportPanel() {
  const [form, setForm] = useState({
    issueType: 'outdated_notification',
    jurisdiction: '',
    suggestedUrl: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [draft, setDraft] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const handleBuildDraft = (event) => {
    event.preventDefault();
    const check = validateGapReportInput(form);
    if (!check.valid) {
      setErrors(check.fieldErrors);
      setDraft('');
      return;
    }
    setErrors({});
    setDraft(buildGapReportDraft(form));
    setCopyStatus('');
  };

  const handleCopy = async () => {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus('Sanitized draft copied to clipboard.');
    } catch {
      setCopyStatus('Clipboard unavailable. Select and copy the draft text manually below.');
    }
  };

  return (
    <section className="gwg-panel" aria-labelledby="gwg-report-heading">
      <h2 id="gwg-report-heading">Report Outdated, Missing, or Conflicting Information</h2>
      <p className="gwg-muted">
        Generate a privacy-scrubbed report draft to flag a broken official portal link, newer
        Gazette notification, missing district rule, or conflicting guidance. Nothing is sent
        automatically from this page — review and share the draft via repository issues.
      </p>

      <form onSubmit={handleBuildDraft} noValidate>
        <div className="gwg-form-grid">
          <div className="gwg-field">
            <label htmlFor="gwg-issue-type">Issue Type</label>
            <select
              id="gwg-issue-type"
              value={form.issueType}
              onChange={(e) => setForm((p) => ({ ...p, issueType: e.target.value }))}
            >
              <option value="broken_link">Broken or moved official portal link</option>
              <option value="outdated_notification">Outdated Gazette / State notification</option>
              <option value="conflicting_rule">Conflicting official notices</option>
              <option value="missing_state_or_district">Missing State/UT or district rule</option>
              <option value="incorrect_threshold_or_timeline">Incorrect threshold or renewal window</option>
              <option value="accessibility_or_clarity">Accessibility or clarity issue</option>
            </select>
          </div>

          <div className="gwg-field">
            <label htmlFor="gwg-report-jurisdiction">Affected State / UT / District *</label>
            <input
              id="gwg-report-jurisdiction"
              type="text"
              maxLength={100}
              value={form.jurisdiction}
              onChange={(e) => setForm((p) => ({ ...p, jurisdiction: e.target.value }))}
              placeholder="e.g., Tamil Nadu — Coimbatore block"
              aria-invalid={Boolean(errors.jurisdiction)}
            />
            {errors.jurisdiction && (
              <span className="gwg-field-error" role="alert">
                {errors.jurisdiction}
              </span>
            )}
          </div>

          <div className="gwg-field gwg-field--full">
            <label htmlFor="gwg-report-url">Suggested Official HTTPS URL (optional)</label>
            <input
              id="gwg-report-url"
              type="url"
              value={form.suggestedUrl}
              onChange={(e) => setForm((p) => ({ ...p, suggestedUrl: e.target.value }))}
              placeholder="https://example.gov.in/notification"
              aria-invalid={Boolean(errors.suggestedUrl)}
            />
            <span className="gwg-field-hint">
              Query strings and fragments are stripped automatically before including the URL.
            </span>
            {errors.suggestedUrl && (
              <span className="gwg-field-error" role="alert">
                {errors.suggestedUrl}
              </span>
            )}
          </div>

          <div className="gwg-field gwg-field--full">
            <label htmlFor="gwg-report-desc">What changed or looks wrong? *</label>
            <textarea
              id="gwg-report-desc"
              maxLength={1000}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe the notification date, section, or discrepancy without personal or plot details."
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description && (
              <span className="gwg-field-error" role="alert">
                {errors.description}
              </span>
            )}
          </div>
        </div>

        <div className="gwg-actions">
          <button type="submit" className="gwg-btn">
            Generate Sanitized Report Draft
          </button>
        </div>
      </form>

      {draft && (
        <div role="region" aria-label="Sanitized report draft">
          <pre className="gwg-draft-box">{draft}</pre>
          <div className="gwg-actions">
            <button type="button" className="gwg-btn gwg-btn--secondary" onClick={handleCopy}>
              <ClipboardCopy size={15} aria-hidden="true" /> Copy Draft
            </button>
            <button
              type="button"
              className="gwg-btn gwg-btn--secondary"
              onClick={() =>
                triggerDownload(
                  'groundwater-guide-outdated-report.txt',
                  redactGroundwaterText(draft, { max: 2000 }),
                  'text/plain;charset=utf-8'
                )
              }
            >
              <Download size={15} aria-hidden="true" /> Download Draft (.txt)
            </button>
          </div>
          {copyStatus && (
            <p className="gwg-muted" role="status" aria-live="polite">
              {copyStatus}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Tab 7: Glossary, Scope Boundaries & Maintenance Overview.
 */
export function GlossaryPanel() {
  return (
    <section className="gwg-panel" aria-labelledby="gwg-glossary-heading">
      <h2 id="gwg-glossary-heading">Glossary, Scope Boundaries &amp; Maintenance</h2>
      <div className="gwg-banner gwg-banner--scope" role="note">
        <strong>
          <Info size={15} aria-hidden="true" /> What this guide is NOT
        </strong>
        Not a government service, portal, legal determination, hydrogeological yield assessment,
        emergency dispatch system, or guarantee of permit eligibility or NOC approval. For emergencies
        involving unsafe open/abandoned borewells or water contamination hazards, contact local
        authorities or emergency helpline 112 immediately.
      </div>

      <h3>Key Regulatory Terms</h3>
      <div className="gwg-card-grid">
        {GLOSSARY_TERMS.map((item) => (
          <article key={item.term} className="gwg-source-card">
            <strong>{item.term}</strong>
            <p className="gwg-source-card__meta">{item.definition}</p>
          </article>
        ))}
      </div>

      <h3>Maintenance Cadence</h3>
      <p className="gwg-muted">
        Catalog version: <strong>{GUIDE_META.catalogVersion}</strong> · Last reviewed:{' '}
        <strong>{GUIDE_META.lastReviewedDate}</strong>. {GUIDE_META.maintenanceCadence}
      </p>
    </section>
  );
}
