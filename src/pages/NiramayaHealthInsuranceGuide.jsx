import { useContext, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HeartPulse,
  Loader2,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions';
import {
  NIRAMAYA_CLAIM_CHECKLIST_ITEMS,
  NIRAMAYA_COVERAGE_SCHEDULE,
  NIRAMAYA_ELIGIBLE_CATEGORIES,
  NIRAMAYA_SCHEME_RULES,
  NIRAMAYA_SUPPORT_RECORDS,
  NON_GUARANTEE_DISCLAIMER,
} from '../data/niramayaGuideData';
import {
  PRIVATE_OMITTED_URL_NOTE,
  buildSafeNiramayaShareUrl,
  evaluateNiramayaEligibility,
  filterNiramayaRules,
  filterSupportRecords,
  getEffectiveRuleState,
  getLocalizedRuleContent,
} from '../services/niramayaGuideService';
import {
  NIRAMAYA_PROGRESS_STATUSES,
  deleteNiramayaProgress,
  exportNiramayaProgress,
  readNiramayaProgress,
  saveNiramayaProgress,
} from '../services/niramayaGuideStorage';
import { copyLinkToClipboard } from '../services/directoryShareLinkService';
import { safeHttpUrl } from '../utils/safeContent';
import { FALLBACK_NOTE, isServiceContentTranslated } from '../utils/translationCoverage';
import './NiramayaHealthInsuranceGuide.css';

const RULE_CATEGORY_LABELS = {
  all: 'All rule topics',
  eligibility: 'Eligibility & UDID',
  enrolment: 'Enrolment route',
  premium: 'Annual premium',
  coverage: 'Coverage & sub-limits',
  exclusions: 'Exclusions & pre-existing',
  tpa_process: 'TPA & claim process',
  renewal: 'Annual renewal',
  policy_year_changes: 'Policy-year alerts',
};

const STATUS_LABELS = {
  all: 'All statuses',
  active: 'Active reference',
  awaiting_verification: 'Awaiting verification',
  awaiting_reverification: 'Needs re-verification',
  paused: 'Paused',
  unavailable: 'Unavailable',
  expired: 'Expired',
};

const PROGRESS_STATUS_LABELS = {
  not_started: 'Not started',
  udid_consent_ready: 'UDID & consent ready',
  enrolled_active: 'Enrolled / E-card active',
  claim_preparing: 'Preparing claim documents',
  claim_submitted: 'Claim submitted to TPA',
};

export default function NiramayaHealthInsuranceGuide({
  loadingOverride = false,
  offlineOverride,
  serviceUnavailableOverride = false,
  referenceDate,
} = {}) {
  const [searchParams] = useSearchParams();
  const { language = 'en', t = (_k, fallback) => fallback } = useContext(LanguageContext) || {};
  const network = useNetwork() || { isOnline: true };
  const isOnline = typeof offlineOverride === 'boolean' ? !offlineOverride : network.isOnline !== false;

  const isLoading = Boolean(loadingOverride);
  const [dismissedUnavailable, setDismissedUnavailable] = useState(false);
  const serviceUnavailable = Boolean(serviceUnavailableOverride) && !dismissedUnavailable;

  // Eligibility quick check state (never persisted to URL or analytics)
  const [disabilityCategory, setDisabilityCategory] = useState('');
  const [hasUdidOrCertificate, setHasUdidOrCertificate] = useState('unknown');
  const coverage = NIRAMAYA_SCHEME_RULES.find(rule => rule.id === NIRAMAYA_COVERAGE_SCHEDULE[0].sourceId);
  const eligibility = NIRAMAYA_SCHEME_RULES.find(rule => rule.id === NIRAMAYA_ELIGIBLE_CATEGORIES[0].sourceId);
  const enrolment = NIRAMAYA_SCHEME_RULES.find(rule => rule.category === 'enrolment');
  const claims = NIRAMAYA_SUPPORT_RECORDS.find(record => record.id === NIRAMAYA_CLAIM_CHECKLIST_ITEMS[0].sourceId);
  const fresh = record => getEffectiveRuleState(record, referenceDate).canShowVerifiedDetails;
  const [eligibilityResult, setEligibilityResult] = useState(null);
  const [eligibilityError, setEligibilityError] = useState('');

  // Rule & support filters
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || 'all');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [stateFilter, setStateFilter] = useState(searchParams.get('state') || 'all');
  const [queryFilter, setQueryFilter] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');

  // Local-only progress notes & claim checklist
  const [progress, setProgress] = useState(() => {
    try {
      return readNiramayaProgress();
    } catch {
      return { progressStatus: 'not_started', note: '', completedChecklist: {}, updatedAt: '' };
    }
  });
  const [noteError, setNoteError] = useState('');
  const [noteAnnouncement, setNoteAnnouncement] = useState('');

  const filteredRules = useMemo(
    () =>
      filterNiramayaRules({
        rules: NIRAMAYA_SCHEME_RULES,
        category: categoryFilter,
        status: statusFilter,
        state: stateFilter,
        query: queryFilter,
        referenceDate,
      }),
    [categoryFilter, statusFilter, stateFilter, queryFilter, referenceDate]
  );

  const filteredSupport = useMemo(
    () =>
      filterSupportRecords({
        records: NIRAMAYA_SUPPORT_RECORDS,
        state: stateFilter,
        status: statusFilter,
        query: queryFilter,
        referenceDate,
      }),
    [stateFilter, statusFilter, queryFilter, referenceDate]
  );

  const completedCount = useMemo(
    () =>
      NIRAMAYA_CLAIM_CHECKLIST_ITEMS.filter((item) => Boolean(progress.completedChecklist?.[item.id]))
        .length,
    [progress.completedChecklist]
  );

  const handleEligibilitySubmit = (event) => {
    event.preventDefault();
    const result = evaluateNiramayaEligibility({
      disabilityCategory,
      hasUdidOrCertificate,
      referenceDate,
    });
    if (result.validationError) {
      setEligibilityError(result.validationError);
      setEligibilityResult(null);
      return;
    }
    setEligibilityError('');
    setEligibilityResult(result);
  };

  const handleResetFilters = () => {
    setCategoryFilter('all');
    setStatusFilter('all');
    setStateFilter('all');
    setQueryFilter('');
    setShareFeedback('');
  };

  const handleShareSafeLink = async () => {
    const { path, omitted } = buildSafeNiramayaShareUrl('/niramaya-guide', {
      category: categoryFilter,
      state: stateFilter,
      status: statusFilter,
      q: queryFilter,
    });
    const fullUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}${path}`
        : path;
    if (await copyLinkToClipboard(fullUrl) !== 'copied') {
      setShareFeedback('Copy this filter link manually: ' + fullUrl);
      return;
    }
    setShareFeedback(
      omitted.length > 0
        ? `Copied safe link (${path}). Excluded private/sensitive fields: ${omitted.join(', ')}.`
        : `Copied safe link (${path}).`
    );
  };

  const handleToggleChecklistItem = (itemId) => {
    setNoteAnnouncement('');
    const nextChecklist = {
      ...(progress.completedChecklist || {}),
      [itemId]: !progress.completedChecklist?.[itemId],
    };
    try {
      const saved = saveNiramayaProgress({
        ...readNiramayaProgress(),
        completedChecklist: nextChecklist,
      });
      setProgress({ ...progress, completedChecklist: saved.completedChecklist });
      setNoteError('');
      setNoteAnnouncement('Checklist progress saved locally on this device.');
    } catch (err) {
      setNoteError(err.message || 'Unable to save checklist progress.');
    }
  };

  const handleSaveNotes = (event) => {
    event.preventDefault();
    try {
      setNoteAnnouncement('');
      const saved = saveNiramayaProgress(progress);
      setProgress(saved);
      setNoteError('');
      setNoteAnnouncement('Private progress notes saved locally on this device.');
    } catch (err) {
      setNoteError(err.message || 'Unable to save notes.');
    }
  };

  const handleExportNotes = () => {
    setNoteAnnouncement('');
    let payload;
    try {
      payload = exportNiramayaProgress();
      setNoteError('');
    } catch {
      setNoteError('Cannot export saved progress. Check browser storage.');
      return;
    }
    if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'niramaya-private-progress-notes.json';
      link.click();
      URL.revokeObjectURL(url);
    }
    setNoteAnnouncement('Exported local Niramaya progress notes as JSON.');
  };

  const handleDeleteNotes = () => {
    setNoteAnnouncement('');
    try {
      deleteNiramayaProgress();
    } catch {
      setNoteError('Could not delete saved notes. Check browser storage.');
      return;
    }
    setProgress({ progressStatus: 'not_started', note: '', completedChecklist: {}, updatedAt: '' });
    setNoteError('');
    setNoteAnnouncement('Deleted all local Niramaya progress notes.');
  };

  return (
    <main className="niramaya-guide-page container" aria-label="National Trust Niramaya Health Insurance Guide">
      <nav className="niramaya-skip-links" aria-label="Quick section links">
        <a className="niramaya-skip-link" href="#niramaya-eligibility">
          Jump to Eligibility Check
        </a>
        <a className="niramaya-skip-link" href="#niramaya-rules">
          Rules &amp; Policy-Year Alerts
        </a>
        <a className="niramaya-skip-link" href="#niramaya-coverage">
          Coverage &amp; Exclusions
        </a>
        <a className="niramaya-skip-link" href="#niramaya-checklist">
          Claim Checklist
        </a>
        <a className="niramaya-skip-link" href="#niramaya-notes">
          Local Progress Notes
        </a>
      </nav>

      <StandardPageHeader
        title={t('niramaya.title', 'National Trust Niramaya Health Insurance Guide')}
        subtitle={t(
          'niramaya.subtitle',
          'Check enrolment documents, policy limits, renewal and claims. Confirm current terms with the National Trust.'
        )}
        icon={HeartPulse}
      />

      {isLoading && (
        <div className="niramaya-banner" role="status" aria-live="polite">
          <Loader2 size={20} aria-hidden="true" />
          <span>Loading Niramaya scheme rules and verification metadata…</span>
        </div>
      )}

      {!isOnline && (
        <div className="niramaya-banner niramaya-banner--offline" role="status" aria-live="polite">
          <WifiOff size={20} aria-hidden="true" />
          <div>
            <strong>Offline mode:</strong> Scheme rules, the claim checklist, and your local progress
            notes remain available offline. Official links need an internet connection.
          </div>
        </div>
      )}

      {serviceUnavailable && (
        <div className="niramaya-banner niramaya-banner--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div>
            <strong>Live portal sync unavailable:</strong> Unable to reach remote verification
            status right now. You can still use the verified local guide and claim checklist below,
            or retry or visit{' '}
            <a
              className="niramaya-link"
              href="https://thenationaltrust.in/content/innerpage/schemes.php"
              target="_blank"
              rel="noopener noreferrer"
            >
              thenationaltrust.in <ExternalLink size={14} aria-hidden="true" />
            </a>
            .
            <div className="niramaya-actions">
              <button
                type="button"
                className="niramaya-btn"
                onClick={() => setDismissedUnavailable(true)}
              >
                <RefreshCw size={16} aria-hidden="true" /> Continue with local guide
              </button>
            </div>
          </div>
        </div>
      )}

      {!isServiceContentTranslated(language) && (
        <div className="niramaya-banner niramaya-banner--warning" role="status">
          <AlertTriangle size={20} aria-hidden="true" />
          <div>
            <strong>Language fallback active ({language}):</strong> {FALLBACK_NOTE} Any rule
            without a reviewed translation displays in English with a fallback label.
          </div>
        </div>
      )}

      <div className="niramaya-banner niramaya-banner--privacy" role="note">
        <ShieldAlert size={20} aria-hidden="true" />
        <div>
          <strong>No reimbursement guarantee:</strong> {NON_GUARANTEE_DISCLAIMER}
        </div>
      </div>

      {/* Section 1: Eligibility Quick Check */}
      <section id="niramaya-eligibility" className="niramaya-section" aria-labelledby="niramaya-elig-heading">
        <h2 id="niramaya-elig-heading" className="niramaya-section-title">
          {t('niramayaGuide.documents', '1. Eligibility and document check')}
        </h2>
        <p className="niramaya-section-subtitle">
          Check the category and Unique Disability ID (UDID) documents without entering numbers.
          {' '}<a href={eligibility.officialSourceUrl}>Scheme overview</a>
          {' · '}<a href={enrolment.officialSourceUrl}>Application terms (PDF)</a>
          {' · '}National Trust, India · Checked {enrolment.lastVerifiedAt}
        </p>

        <form onSubmit={handleEligibilitySubmit} onChange={() => setEligibilityResult(null)} noValidate>
          <div className="niramaya-grid">
            <div className="niramaya-field">
              <label htmlFor="niramaya-disability-category" className="niramaya-label">
                Disability Category
              </label>
              <select
                id="niramaya-disability-category"
                className="niramaya-select"
                value={disabilityCategory}
                onChange={(e) => setDisabilityCategory(e.target.value)}
              >
                <option value="">-- Select category --</option>
                {NIRAMAYA_ELIGIBLE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.translations?.[language]?.label || cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="niramaya-field">
              <label htmlFor="niramaya-udid-status" className="niramaya-label">
                UDID Card / Disability Certificate
              </label>
              <select
                id="niramaya-udid-status"
                className="niramaya-select"
                value={hasUdidOrCertificate}
                onChange={(e) => setHasUdidOrCertificate(e.target.value)}
              >
                <option value="unknown">Not sure yet</option>
                <option value="yes">Valid UDID card</option>
                <option value="under_seven">Child under seven with enrolment number and disability certificate</option>
                <option value="no">No, not yet issued</option>
              </select>
            </div>
          </div>

          <div className="niramaya-actions">
            <button type="submit" className="niramaya-btn niramaya-btn--primary">
              Check Niramaya Eligibility
            </button>
          </div>
        </form>

        {eligibilityError && (
          <div className="niramaya-alert" role="alert">
            {eligibilityError}
          </div>
        )}

        {eligibilityResult && (
          <div className="niramaya-result-box" role="status" aria-live="polite">
            <h3 className="niramaya-card-title">{eligibilityResult.headline}</h3>
            <p>{eligibilityResult.explanation}</p>
            {eligibilityResult.nextSteps.length > 0 && (
              <ul>
                {eligibilityResult.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            )}
            <p className="niramaya-meta">{eligibilityResult.disclaimer}</p>
          </div>
        )}
      </section>

      {/* Section 2: Verified Rules, Policy-Year Alerts & Source Citations */}
      <section id="niramaya-rules" className="niramaya-section" aria-labelledby="niramaya-rules-heading">
        <h2 id="niramaya-rules-heading" className="niramaya-section-title">
          2. Scheme Rules, Policy-Year Alerts &amp; Source Citations
        </h2>
        <p className="niramaya-section-subtitle">
          Every factual rule lists its issuing authority, official source URL, jurisdiction,
          last-verified date, and policy-year sensitivity flag.
        </p>

        <div className="niramaya-grid" role="search" aria-label="Filter scheme rules">
          <div className="niramaya-field">
            <label htmlFor="niramaya-filter-category" className="niramaya-label">
              Rule Topic
            </label>
            <select
              id="niramaya-filter-category"
              className="niramaya-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {Object.entries(RULE_CATEGORY_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="niramaya-field">
            <label htmlFor="niramaya-filter-status" className="niramaya-label">
              Verification Status
            </label>
            <select
              id="niramaya-filter-status"
              className="niramaya-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {Object.entries(STATUS_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="niramaya-field">
            <label htmlFor="niramaya-filter-state" className="niramaya-label">
              State / UT Jurisdiction
            </label>
            <select
              id="niramaya-filter-state"
              className="niramaya-select"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
            >
              <option value="all">All India / National</option>
              {INDIAN_STATES_AND_UTS.map((stateName) => (
                <option key={stateName} value={stateName}>
                  {stateName}
                </option>
              ))}
            </select>
          </div>

          <div className="niramaya-field">
            <label htmlFor="niramaya-filter-query" className="niramaya-label">
              Search Rules &amp; Contacts
            </label>
            <input
              id="niramaya-filter-query"
              type="search"
              className="niramaya-input"
              placeholder="e.g. renewal, dental, UDID, TPA"
              value={queryFilter}
              onChange={(e) => setQueryFilter(e.target.value)}
            />
          </div>
        </div>

        <div className="niramaya-actions">
          <button type="button" className="niramaya-btn" onClick={handleResetFilters}>
            <RotateCcw size={16} aria-hidden="true" /> Reset filters
          </button>
          <button type="button" className="niramaya-btn" onClick={handleShareSafeLink}>
            <Share2 size={16} aria-hidden="true" /> Share safe link
          </button>
        </div>

        {shareFeedback && (
          <p className="niramaya-meta" role="status" aria-live="polite">
            {shareFeedback}
          </p>
        )}

        {filteredRules.length === 0 ? (
          <div className="niramaya-result-box" role="status">
            <strong>No matching Niramaya rules found.</strong> Try clearing your search term or
            resetting filters.
            <div className="niramaya-actions">
              <button type="button" className="niramaya-btn" onClick={handleResetFilters}>
                Reset all filters
              </button>
            </div>
          </div>
        ) : (
          <div className="niramaya-cards" style={{ marginTop: '1rem' }}>
            {filteredRules.map((rule) => {
              const effective = getEffectiveRuleState(rule, referenceDate);
              const localized = getLocalizedRuleContent(rule, language);
              const safeUrl = safeHttpUrl(rule.officialSourceUrl);
              return (
                <article key={rule.id} className="niramaya-card">
                  <div className="niramaya-card-header">
                    <h3 className="niramaya-card-title">{localized.title}</h3>
                    <div className="niramaya-badges">
                      <span className={`niramaya-badge niramaya-badge--${effective.effectiveLabel}`}>
                        {STATUS_LABELS[effective.effectiveLabel] || effective.effectiveLabel}
                      </span>
                      {rule.policyYearFlag?.isPolicyYearSensitive && (
                        <span className="niramaya-badge niramaya-badge--policy-year">
                          Policy-year sensitive
                        </span>
                      )}
                    </div>
                  </div>

                  {!effective.isStale && <p>{localized.plainLanguage}</p>}

                  {localized.isFallback && (
                    <p className="niramaya-meta">
                      <em>{localized.fallbackNotice}</em>
                    </p>
                  )}

                  {effective.transparencyNotice && (
                    <p className="niramaya-meta">
                      <strong>Transparency notice:</strong> {effective.transparencyNotice}
                    </p>
                  )}

                  {rule.policyYearFlag?.isPolicyYearSensitive && (
                    <p className="niramaya-meta">
                      <strong>Policy-year change alert:</strong> {rule.policyYearFlag.policyYearNote}
                    </p>
                  )}

                  <div className="niramaya-meta">
                    <span>
                      <strong>Authority:</strong> {rule.issuingAuthority}
                    </span>
                    <span>
                      <strong>Jurisdiction:</strong>{' '}
                      {rule.jurisdiction.level === 'national'
                        ? 'All India (National)'
                        : rule.jurisdiction.states.join(', ')}
                    </span>
                    <span>
                      <strong>Publication / Effective date:</strong>{' '}
                      {rule.publicationDate || 'Unconfirmed'} /{' '}
                      {rule.effectiveDate || 'Unconfirmed'}
                    </span>
                    <span>
                      <strong>Last verified:</strong> {rule.lastVerifiedAt}
                    </span>
                    {safeUrl && (
                      <a
                        className="niramaya-link"
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Official source for {localized.title} <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Coverage Sub-Limits & Exclusions */}
      <section id="niramaya-coverage" className="niramaya-section" aria-labelledby="niramaya-cov-heading">
        <h2 id="niramaya-cov-heading" className="niramaya-section-title">
          {t('niramayaGuide.chart', '3. Published benefit chart')}
        </h2>
        <p className="niramaya-section-subtitle">
          <a href={coverage.officialSourceUrl}>National Trust benefit chart (PDF)</a> · Checked {coverage.lastVerifiedAt}.
          {' '}{fresh(coverage) ? coverage.plainLanguage : 'Chart withheld until reverified.'}
        </p>

        {fresh(coverage) && <div className="niramaya-table-wrap" role="region" aria-label="Benefit limits" tabIndex={0}>
          <table className="niramaya-table">
            <caption>Published section limits, subject to your policy year</caption>
            <thead>
              <tr>
                <th scope="col">Benefit Head</th>
                <th scope="col">Indicative Sub-Limit</th>
                <th scope="col">Details &amp; Policy-Year Note</th>
              </tr>
            </thead>
            <tbody>
              {NIRAMAYA_COVERAGE_SCHEDULE.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.head}</th>
                  <td>{row.maxLimit}</td>
                  <td>
                    <div>{row.details}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
      </section>

      {/* Section 4: Claim Documents Checklist */}
      <section id="niramaya-checklist" className="niramaya-section" aria-labelledby="niramaya-check-heading">
        <h2 id="niramaya-check-heading" className="niramaya-section-title">
          4. Reimbursement Claim Documents Checklist ({completedCount} of{' '}
          {NIRAMAYA_CLAIM_CHECKLIST_ITEMS.length} ready)
        </h2>
        <p className="niramaya-section-subtitle">
          <a href={claims.officialSourceUrl}>National Trust claim evidence (PDF)</a> · Checked {claims.lastVerifiedAt}.
          Check the list for your treatment. Ticks save locally until deleted. Never upload documents here.
        </p>

        {!fresh(claims) ? <p role="status">Checklist needs re-verification. Confirm current documents with the Trust.</p> :
        <ul className="niramaya-checklist">
          {NIRAMAYA_CLAIM_CHECKLIST_ITEMS.map((item) => {
            const checked = Boolean(progress.completedChecklist?.[item.id]);
            return (
              <li key={item.id} className="niramaya-checklist-item">
                <input
                  id={`check-${item.id}`}
                  type="checkbox"
                  className="niramaya-checkbox"
                  checked={checked}
                  onChange={() => handleToggleChecklistItem(item.id)}
                />
                <label htmlFor={`check-${item.id}`}>
                  <strong>{item.step}</strong>

                  <span> — {item.detail}</span>
                </label>
              </li>
            );
          })}
        </ul>}
      </section>

      {/* Section 5: Jurisdiction-Aware TPA & State/UT Facilitation */}
      <section id="niramaya-support" className="niramaya-section" aria-labelledby="niramaya-support-heading">
        <h2 id="niramaya-support-heading" className="niramaya-section-title">
          5. TPA Claims Desk &amp; State/UT Facilitation ({filteredSupport.length})
        </h2>
        <p className="niramaya-section-subtitle">
          National support is listed alongside available state guidance. Missing state details are unverified.
        </p>

        {!filteredSupport.length && <p role="status">No matching support routes. Reset the filters above.</p>}
        <div className="niramaya-cards">
          {filteredSupport.map((rec) => {
            const effective = getEffectiveRuleState(rec, referenceDate);
            const portalLink = safeHttpUrl(rec.portalUrl || rec.officialSourceUrl);
            return (
              <article key={rec.id} className="niramaya-card">
                <div className="niramaya-card-header">
                  <h3 className="niramaya-card-title">{rec.title}</h3>
                  <span className={`niramaya-badge niramaya-badge--${effective.effectiveLabel}`}>
                    {STATUS_LABELS[effective.effectiveLabel] || effective.effectiveLabel}
                  </span>
                </div>
                <p>{effective.canShowVerifiedDetails ? rec.plainLanguage : effective.transparencyNotice}</p>
                <p>
                  <strong>Contact / Route:</strong> {effective.canShowVerifiedDetails ? rec.contactSummary : 'Confirm directly'}
                </p>
                <div className="niramaya-meta">
                  <span>
                    <strong>Authority:</strong> {rec.issuingAuthority}
                  </span>
                  <span>
                    {rec.jurisdiction.states.join(', ') || 'All India'} · Published {rec.publicationDate || 'date unconfirmed'} · Checked {rec.lastVerifiedAt}
                  </span>
                  {portalLink && (
                    <a
                      className="niramaya-link"
                      href={portalLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open {rec.title} <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 6: Privacy-Safe Local Progress Notes */}
      <section id="niramaya-notes" className="niramaya-section" aria-labelledby="niramaya-notes-heading">
        <h2 id="niramaya-notes-heading" className="niramaya-section-title">
          6. Privacy-Safe Local Progress Notes
        </h2>
        <p className="niramaya-section-subtitle">{PRIVATE_OMITTED_URL_NOTE} Saved notes are unencrypted on this browser until deleted. Avoid shared devices. Keep downloaded files private.</p>

        <form onSubmit={handleSaveNotes}>
          <div className="niramaya-grid">
            <div className="niramaya-field">
              <label htmlFor="niramaya-progress-status" className="niramaya-label">
                Application / Claim Stage
              </label>
              <select
                id="niramaya-progress-status"
                className="niramaya-select"
                value={progress.progressStatus}
                onChange={(e) => setProgress((prev) => ({ ...prev, progressStatus: e.target.value }))}
              >
                {NIRAMAYA_PROGRESS_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {PROGRESS_STATUS_LABELS[st] || st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="niramaya-field" style={{ marginTop: '0.85rem' }}>
            <label htmlFor="niramaya-private-note" className="niramaya-label">
              Private Notes (do NOT enter Aadhaar, UDID numbers, phone numbers, or bank/IFSC)
            </label>
            <textarea
              id="niramaya-private-note"
              className="niramaya-textarea"
              value={progress.note}
              onChange={(e) => setProgress((prev) => ({ ...prev, note: e.target.value }))}
              placeholder="Example: Ask for a receipt."
            />
          </div>

          <div className="niramaya-actions">
            <button type="submit" className="niramaya-btn niramaya-btn--primary">
              <CheckCircle2 size={16} aria-hidden="true" /> Save local notes
            </button>
            <button type="button" className="niramaya-btn" onClick={handleExportNotes}>
              <Download size={16} aria-hidden="true" /> Export saved JSON
            </button>
            <button type="button" className="niramaya-btn niramaya-btn--danger" onClick={handleDeleteNotes}>
              <Trash2 size={16} aria-hidden="true" /> Delete all local notes
            </button>
          </div>
        </form>

        {noteError && (
          <div className="niramaya-alert" role="alert">
            {noteError}
          </div>
        )}

        {noteAnnouncement && (
          <p className="niramaya-meta" role="status" aria-live="polite">
            {noteAnnouncement}
          </p>
        )}
      </section>
    </main>
  );
}
