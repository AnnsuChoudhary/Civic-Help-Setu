import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  RotateCcw,
  Scale,
  Share2,
  ShieldAlert,
  Trash2,
  WifiOff,
} from 'lucide-react';
import StandardPageHeader from '../components/common/StandardPageHeader';
import UntranslatedBadge from '../components/common/UntranslatedBadge';
import { LanguageContext } from '../context/LanguageContext';
import { useNetwork } from '../context/NetworkContext';
import { copyLinkToClipboard } from '../services/directoryShareLinkService';
import {
  AGE_STAGE_OPTIONS,
  APPLICANT_ROLE_OPTIONS,
  CONDITION_OPTIONS,
  GUARDIANSHIP_SCOPE_OPTIONS,
  INDIAN_STATES_AND_UTS,
  LEGAL_GUARDIANSHIP_RULES,
  LEGAL_GUARDIANSHIP_STATUSES,
  LLC_JURISDICTION_RECORDS,
  NON_LEGAL_ADVICE_DISCLAIMER,
  PRIVATE_PLANNER_PRIVACY_NOTE,
  RESIDENCE_CONFIRMATION_OPTIONS,
  ROLE_BOUNDARY_AND_GRIEVANCE_ROUTES,
  RULE_CATEGORIES,
  STATUS_LABELS,
  SUPPORTING_DOCUMENT_CHECKLIST,
  buildSafeGuardianshipAnalyticsEvent,
  buildSafeGuardianshipShareUrl,
  evaluateRecordProvenance,
  filterGuardianshipRules,
  filterLlcJurisdictions,
  generateGuardianshipApplicationPlan,
  getLocalizedRuleContent,
  hasSensitivePersonalData,
} from '../services/legalGuardianshipService';
import {
  EMPTY_GUARDIANSHIP_PREP_STATE,
  GUARDIANSHIP_PREP_STAGES,
  deleteGuardianshipPrep,
  exportGuardianshipPrep,
  readGuardianshipPrep,
  saveGuardianshipPrep,
  setGuardianshipStorageConsent,
} from '../services/legalGuardianshipStorage';
import { safeHttpUrl } from '../utils/safeContent';
import { FALLBACK_NOTE, isServiceContentTranslated } from '../utils/translationCoverage';
import './LegalGuardianshipPlannerPage.css';

const PREP_STAGE_LABELS = Object.freeze({
  not_started: 'Not started',
  verifying_llc_jurisdiction: 'Confirming District LLC jurisdiction',
  gathering_documents: 'Gathering Form A supporting documents',
  form_a_prepared: 'Form A & consent ready to submit',
  submitted_to_llc: 'Submitted to LLC / awaiting inquiry',
  form_b_issued_tracking_returns: 'Form B received — tracking Form C & D',
});

export default function LegalGuardianshipPlannerPage({
  loadDirectorySnapshot,
  loadingOverride = false,
  offlineOverride,
  serviceUnavailableOverride = false,
  referenceDate,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const language = langCtx?.language || 'en';
  const t = useCallback(
    (key, fallback) => (langCtx?.t ? langCtx.t(key, fallback) : fallback),
    [langCtx]
  );

  const network = useNetwork();
  const isOffline =
    typeof offlineOverride === 'boolean'
      ? offlineOverride
      : network
        ? network.isOnline === false
        : typeof navigator !== 'undefined'
          ? navigator.onLine === false
          : false;

  const [searchParams, setSearchParams] = useSearchParams();

  // Directory & remote snapshot state
  const [directoryRecords, setDirectoryRecords] = useState(() => LLC_JURISDICTION_RECORDS);
  const [isLoading, setIsLoading] = useState(() => Boolean(loadingOverride || loadDirectorySnapshot));
  const [serviceUnavailable, setServiceUnavailable] = useState(() => Boolean(serviceUnavailableOverride));
  const [serviceNotice, setServiceNotice] = useState('');

  // Filters initialized safely from shareable URL params (never reads private notes or planner answers)
  const [activeCategory, setActiveCategory] = useState(() => searchParams.get('category') || 'all');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'all');
  const [stateFilter, setStateFilter] = useState(() => searchParams.get('state') || 'all');
  const [jurisdictionType, setJurisdictionType] = useState('all');
  const [searchQuery, setSearchQuery] = useState(() => {
    const raw = searchParams.get('q') || '';
    return hasSensitivePersonalData(raw) ? '' : raw;
  });
  const [searchError, setSearchError] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  // Step-by-step LLC Application Planner state (coarse, non-identifying selections only)
  const [condition, setCondition] = useState('');
  const [ageStage, setAgeStage] = useState('');
  const [applicantRole, setApplicantRole] = useState('');
  const [scope, setScope] = useState('person_and_property');
  const [wardFemaleWithMarriedMaleApplicant, setWardFemaleWithMarriedMaleApplicant] = useState('no');
  const [residenceStatus, setResidenceStatus] = useState('same_district');
  const [plannerState, setPlannerState] = useState('all');
  const [plannerError, setPlannerError] = useState('');
  const [plannerResult, setPlannerResult] = useState(null);

  // Consent-gated local checklist & private preparation notes
  const [prepState, setPrepState] = useState(() => {
    try {
      return readGuardianshipPrep();
    } catch {
      return { ...EMPTY_GUARDIANSHIP_PREP_STATE, completedChecklist: {} };
    }
  });
  const [noteError, setNoteError] = useState('');
  const [noteStatus, setNoteStatus] = useState('');
  const [exportPreview, setExportPreview] = useState('');

  const syncDirectory = useCallback(async () => {
    if (!loadDirectorySnapshot) {
      setDirectoryRecords(LLC_JURISDICTION_RECORDS);
      setServiceUnavailable(Boolean(serviceUnavailableOverride));
      setServiceNotice('');
      setIsLoading(Boolean(loadingOverride));
      return;
    }

    setIsLoading(true);
    setServiceUnavailable(false);
    setServiceNotice('');
    try {
      const next = await loadDirectorySnapshot();
      if (!Array.isArray(next) || next.length === 0) {
        throw new Error('Empty LLC directory snapshot.');
      }
      setDirectoryRecords(next);
      setLiveAnnouncement('Local Level Committee directory records updated.');
    } catch {
      setDirectoryRecords(LLC_JURISDICTION_RECORDS);
      setServiceUnavailable(true);
      setServiceNotice(
        'Live directory sync is unavailable. Showing locally bundled verified statutory rules and awaiting-verification State/UT entries.'
      );
      setLiveAnnouncement('Live directory sync unavailable; bundled offline records remain active.');
    } finally {
      setIsLoading(false);
    }
  }, [loadDirectorySnapshot, loadingOverride, serviceUnavailableOverride]);

  useEffect(() => {
    if (!loadDirectorySnapshot) return undefined;
    let mounted = true;
    (async () => {
      if (mounted) await syncDirectory();
    })();
    return () => {
      mounted = false;
    };
  }, [loadDirectorySnapshot, syncDirectory]);

  const evalDate = useMemo(() => referenceDate || new Date(), [referenceDate]);

  const rulesQueryResult = useMemo(
    () =>
      filterGuardianshipRules({
        rules: LEGAL_GUARDIANSHIP_RULES,
        category: activeCategory,
        status: statusFilter,
        state: stateFilter,
        query: searchQuery,
        referenceDate: evalDate,
      }),
    [activeCategory, statusFilter, stateFilter, searchQuery, evalDate]
  );

  const directoryQueryResult = useMemo(
    () =>
      filterLlcJurisdictions({
        records: directoryRecords,
        state: stateFilter,
        jurisdictionType,
        status: statusFilter,
        query: searchQuery,
        referenceDate: evalDate,
      }),
    [directoryRecords, stateFilter, jurisdictionType, statusFilter, searchQuery, evalDate]
  );

  const completedChecklistCount = useMemo(
    () =>
      SUPPORTING_DOCUMENT_CHECKLIST.filter((item) =>
        Boolean(prepState.completedChecklist?.[item.id])
      ).length,
    [prepState.completedChecklist]
  );

  const handleSearchChange = (value) => {
    if (hasSensitivePersonalData(value)) {
      setSearchError(
        'Search blocked: Do not enter Aadhaar, UDID numbers, PAN, phone numbers, emails, or case IDs.'
      );
      return;
    }
    setSearchError('');
    setSearchQuery(value);
  };

  const handleResetFilters = () => {
    setActiveCategory('all');
    setStatusFilter('all');
    setStateFilter('all');
    setJurisdictionType('all');
    setSearchQuery('');
    setSearchError('');
    setShareFeedback('');
    setSearchParams({}, { replace: true });
    setLiveAnnouncement('All legal guardianship filters reset.');
  };

  const handleCopyShareUrl = async () => {
    const { path, omitted } = buildSafeGuardianshipShareUrl('/legal-guardianship-planner', {
      category: activeCategory,
      status: statusFilter,
      state: stateFilter,
      q: searchQuery,
      note: prepState.note,
      condition,
      applicantRole,
    });
    const fullUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}${path}`
        : path;
    await copyLinkToClipboard(fullUrl);

    buildSafeGuardianshipAnalyticsEvent('lgp_share_filter_link', {
      category: activeCategory,
      status: statusFilter,
      state: stateFilter,
      locale: language,
      note: prepState.note,
    });

    setShareFeedback(
      omitted.length > 0
        ? `Shareable link copied (${path}). Private notes and personal planner selections were excluded.`
        : `Shareable link copied (${path}).`
    );
    setLiveAnnouncement('Shareable filter link prepared without personal data.');
  };

  const handleGeneratePlan = (event) => {
    event.preventDefault();
    const res = generateGuardianshipApplicationPlan({
      condition,
      ageStage,
      applicantRole,
      scope,
      wardFemaleWithMarriedMaleApplicant,
      residenceStatus,
      state: plannerState,
    });

    if (res.validationError) {
      setPlannerError(res.validationError);
      setPlannerResult(null);
      setLiveAnnouncement(res.validationError);
      return;
    }

    setPlannerError('');
    setPlannerResult(res);
    buildSafeGuardianshipAnalyticsEvent('lgp_plan_generated', {
      pathway: res.status,
      state: plannerState,
      stepCount: res.steps.length,
      locale: language,
    });
    setLiveAnnouncement(res.headline);
  };

  const handleToggleConsent = (checked) => {
    setNoteError('');
    try {
      const next = setGuardianshipStorageConsent(checked);
      setPrepState(next);
      if (!checked) {
        setExportPreview('');
      }
      setNoteStatus(
        checked
          ? 'Browser-local storage consent enabled. Notes stay strictly on this device.'
          : 'Storage consent withdrawn and all local preparation notes deleted from this browser.'
      );
      setLiveAnnouncement(
        checked ? 'Browser-local storage consent enabled.' : 'Local storage consent withdrawn and cleared.'
      );
    } catch (err) {
      setNoteError(err.message || 'Could not update storage consent.');
    }
  };

  const handleToggleChecklistItem = (itemId) => {
    const nextChecklist = {
      ...(prepState.completedChecklist || {}),
      [itemId]: !prepState.completedChecklist?.[itemId],
    };

    if (!prepState.consentGranted) {
      setPrepState((prev) => ({ ...prev, completedChecklist: nextChecklist }));
      setNoteStatus('Checklist updated in temporary page memory (enable consent below to save across reloads).');
      return;
    }

    try {
      const saved = saveGuardianshipPrep({
        ...prepState,
        completedChecklist: nextChecklist,
      });
      setPrepState(saved);
      setNoteError('');
      setNoteStatus('Checklist progress saved locally in this browser.');
    } catch (err) {
      setNoteError(err.message || 'Unable to save checklist progress.');
    }
  };

  const handleSaveNotes = (event) => {
    event.preventDefault();
    try {
      const saved = saveGuardianshipPrep(prepState);
      setPrepState(saved);
      setNoteError('');
      setNoteStatus('Private preparation note saved locally in this browser.');
      setLiveAnnouncement('Private preparation note saved locally.');
    } catch (err) {
      setNoteError(err.message || 'Unable to save preparation note.');
      setNoteStatus('');
      setLiveAnnouncement(err.message || 'Unable to save preparation note.');
    }
  };

  const handleExportNotes = () => {
    const json = exportGuardianshipPrep();
    setExportPreview(json);
    if (
      typeof document !== 'undefined' &&
      typeof Blob !== 'undefined' &&
      typeof URL?.createObjectURL === 'function'
    ) {
      try {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'national-trust-guardianship-prep-notes.json';
        link.click();
        URL.revokeObjectURL(url);
      } catch {
        // Inline JSON preview remains available if download APIs are restricted.
      }
    }
    setNoteStatus('Exported local preparation notes JSON.');
    setLiveAnnouncement('Exported local preparation notes JSON.');
  };

  const handleDeleteNotes = () => {
    deleteGuardianshipPrep();
    setPrepState({ ...EMPTY_GUARDIANSHIP_PREP_STATE, completedChecklist: {} });
    setExportPreview('');
    setNoteError('');
    setNoteStatus('Deleted all local guardianship preparation notes and checklist data from this browser.');
    setLiveAnnouncement('All local guardianship preparation notes deleted.');
  };

  const showLanguageFallback = !isServiceContentTranslated(language);

  return (
    <main
      className="legal-guardianship-page container"
      aria-label={t(
        'legalGuardianshipPlanner.title',
        'National Trust Legal Guardianship: Local Level Committee Application Planner'
      )}
    >
      <nav className="lgp-skip-links" aria-label="Jump to planner sections">
        <a className="lgp-skip-link" href="#lgp-planner">
          1. Application Planner
        </a>
        <a className="lgp-skip-link" href="#lgp-rules">
          2. Law &amp; Rules
        </a>
        <a className="lgp-skip-link" href="#lgp-documents">
          3. Documents Checklist
        </a>
        <a className="lgp-skip-link" href="#lgp-llc-directory">
          4. LLC Jurisdiction Directory
        </a>
        <a className="lgp-skip-link" href="#lgp-grievance">
          5. Role Limits &amp; Grievances
        </a>
        <a className="lgp-skip-link" href="#lgp-notes">
          6. Private Local Notes
        </a>
      </nav>

      <StandardPageHeader
        eyebrow={t('legalGuardianshipPlanner.eyebrow', 'The National Trust Act, 1999 · Sections 13–17')}
        eyebrowIcon={<Scale size={18} aria-hidden="true" />}
        badgeText={t('legalGuardianshipPlanner.badge', 'Source-Verified · Not Legal Advice')}
        badgeType="accent"
        title={t(
          'legalGuardianshipPlanner.title',
          'National Trust Legal Guardianship: Local Level Committee Application Planner'
        )}
        subtitle={t(
          'legalGuardianshipPlanner.subtitle',
          'Step-by-step procedural planner for Local Level Committee (LLC) jurisdiction, Form A preparation, supporting documents, guardian role limits, Form C/D returns, review/renewal, and Section 17 grievance routes.'
        )}
      />

      {showLanguageFallback && (
        <div className="lgp-banner lgp-banner--info" role="note">
          <div>
            <UntranslatedBadge />
            <p className="lgp-muted" style={{ marginBottom: 0 }}>
              {FALLBACK_NOTE} Statutory terms without a reviewed translation stay in English.
            </p>
          </div>
        </div>
      )}

      <div className="lgp-banner lgp-banner--warning" role="note" aria-label="Not legal advice notice">
        <ShieldAlert size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
        <p style={{ margin: 0 }}>{NON_LEGAL_ADVICE_DISCLAIMER}</p>
      </div>

      {isOffline && (
        <div className="lgp-banner lgp-banner--offline" role="status" aria-live="polite">
          <WifiOff size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Offline mode active:</strong> Bundled statutory rules, the LLC application planner,
            supporting document checklist, and local notes remain available offline. Submitting Form A
            or checking live District LLC directories on <code>thenationaltrust.gov.in</code> requires an
            internet connection.
          </div>
        </div>
      )}

      {serviceUnavailable && (
        <div className="lgp-banner lgp-banner--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>Live LLC directory sync unavailable:</strong>{' '}
            {serviceNotice ||
              'Unable to reach remote directory sync right now. Using bundled verified statutory rules and awaiting-verification State/UT entries.'}
            <div className="lgp-actions">
              <button type="button" className="lgp-btn" onClick={syncDirectory}>
                <RefreshCw size={16} aria-hidden="true" /> Retry sync
              </button>
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="lgp-banner lgp-banner--info" role="status" aria-live="polite">
          <Loader2 size={20} aria-hidden="true" />
          <span>Loading Local Level Committee rules and jurisdiction directory…</span>
        </div>
      )}

      <div className="lgp-sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Section 1: Step-by-Step LLC Application Planner */}
      <section id="lgp-planner" className="lgp-section" aria-labelledby="lgp-planner-heading">
        <h2 id="lgp-planner-heading">
          {t('legalGuardianshipPlanner.plannerHeading', '1. Step-by-Step LLC Application Planner')}
        </h2>
        <p className="lgp-muted">
          {t(
            'legalGuardianshipPlanner.plannerSubheading',
            'Select coarse, non-identifying options to build a procedural preparation plan. Do not enter names, dates of birth, Aadhaar, or UDID numbers.'
          )}
        </p>

        <form onSubmit={handleGeneratePlan} noValidate>
          <div className="lgp-grid">
            <label className="lgp-field">
              <span>Disability Category (on UDID / Certificate)</span>
              <select
                aria-label="Disability Category"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option value="">-- Select category --</option>
                {CONDITION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="lgp-field">
              <span>Age Stage of Person Needing Support</span>
              <select
                aria-label="Age Stage"
                value={ageStage}
                onChange={(e) => setAgeStage(e.target.value)}
              >
                <option value="">-- Select age stage --</option>
                {AGE_STAGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="lgp-field">
              <span>Applicant / Action Role</span>
              <select
                aria-label="Applicant or Action Role"
                value={applicantRole}
                onChange={(e) => setApplicantRole(e.target.value)}
              >
                <option value="">-- Select role --</option>
                {APPLICANT_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="lgp-field">
              <span>Requested Guardianship Scope (Section 14(3))</span>
              <select
                aria-label="Guardianship Scope"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
              >
                {GUARDIANSHIP_SCOPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="lgp-field">
              <span>Female Ward with Married Male Relative Applicant?</span>
              <select
                aria-label="Female Ward Co-Guardian Check"
                value={wardFemaleWithMarriedMaleApplicant}
                onChange={(e) => setWardFemaleWithMarriedMaleApplicant(e.target.value)}
              >
                <option value="no">No / Not applicable</option>
                <option value="yes">Yes (check spouse co-guardian rule)</option>
                <option value="unsure">Unsure</option>
              </select>
            </label>

            <label className="lgp-field">
              <span>State / UT of Ordinary Residence</span>
              <select
                aria-label="Planner State or UT"
                value={plannerState}
                onChange={(e) => setPlannerState(e.target.value)}
              >
                <option value="all">Select State / UT (optional)</option>
                {INDIAN_STATES_AND_UTS.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </label>

            <label className="lgp-field">
              <span>District LLC Residence Confirmation</span>
              <select
                aria-label="Residence Confirmation"
                value={residenceStatus}
                onChange={(e) => setResidenceStatus(e.target.value)}
              >
                {RESIDENCE_CONFIRMATION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="lgp-actions">
            <button type="submit" className="lgp-btn lgp-btn--primary">
              <CheckCircle2 size={16} aria-hidden="true" />
              {t('legalGuardianshipPlanner.generatePlanBtn', 'Build Step-by-Step LLC Plan')}
            </button>
          </div>
        </form>

        {plannerError && (
          <div className="lgp-banner lgp-banner--error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <span>{plannerError}</span>
          </div>
        )}

        {plannerResult && (
          <div className="lgp-banner lgp-banner--info" role="status" aria-live="polite" style={{ display: 'block' }}>
            <h3 style={{ marginTop: 0 }}>{plannerResult.headline}</h3>
            <p>{plannerResult.summary}</p>

            {plannerResult.warnings.length > 0 && (
              <div className="lgp-banner lgp-banner--warning" role="note" style={{ display: 'block', marginBottom: '1rem' }}>
                <strong>Important verification checks:</strong>
                <ul style={{ marginBottom: 0 }}>
                  {plannerResult.warnings.map((warn) => (
                    <li key={warn}>{warn}</li>
                  ))}
                </ul>
              </div>
            )}

            <ol className="lgp-steps">
              {plannerResult.steps.map((step) => {
                const safeRef = safeHttpUrl(step.sourceRef);
                return (
                  <li key={step.stepNumber} className="lgp-step-item">
                    <span className="lgp-step-num" aria-hidden="true">
                      {step.stepNumber}
                    </span>
                    <div>
                      <strong>
                        Step {step.stepNumber}: {step.title}
                      </strong>
                      <p style={{ margin: '0.25rem 0' }}>{step.detail}</p>
                      {safeRef && (
                        <a
                          className="lgp-link"
                          href={safeRef}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Official statutory reference{' '}
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            {plannerResult.documents.length > 0 && (
              <div>
                <strong>Indicative documents to prepare for official submission:</strong>
                <ul>
                  {plannerResult.documents.map((doc) => (
                    <li key={doc}>{doc}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="lgp-muted" style={{ marginBottom: 0 }}>
              {plannerResult.disclaimer}
            </p>
          </div>
        )}
      </section>

      {/* Section 2: Official Statutory Rules, Role Boundaries, Review & Provenance */}
      <section id="lgp-rules" className="lgp-section" aria-labelledby="lgp-rules-heading">
        <h2 id="lgp-rules-heading">
          {t('legalGuardianshipPlanner.rulesHeading', '2. Verified National Trust Rules, Forms & Provenance')}
        </h2>
        <p className="lgp-muted">
          Every factual rule displays its issuing authority, official source URL, publication/effective
          basis, jurisdiction, verification status, and last-verified date.
        </p>

        <div className="lgp-tabs" role="tablist" aria-label="Guardianship rule categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            className="lgp-tab"
            onClick={() => setActiveCategory('all')}
          >
            All Topics
          </button>
          {RULE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.id}
              className="lgp-tab"
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="lgp-grid" role="search" aria-label="Filter statutory rules and LLC jurisdictions">
          <label className="lgp-field">
            <span>Search rules or State/UT</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="e.g., Form A, Form C, Section 17, Kerala"
              aria-label="Search rules or State/UT"
            />
          </label>

          <label className="lgp-field">
            <span>State / UT / Central</span>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              aria-label="Filter by State or UT"
            >
              <option value="all">All Jurisdictions (Central + 36 States/UTs)</option>
              <option value="IN-CENTRAL">IN-CENTRAL — All India Statutory Framework</option>
              {INDIAN_STATES_AND_UTS.map((stateName) => (
                <option key={stateName} value={stateName}>
                  {stateName}
                </option>
              ))}
            </select>
          </label>

          <label className="lgp-field">
            <span>Verification Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by verification status"
            >
              <option value="all">All Statuses</option>
              {LEGAL_GUARDIANSHIP_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {searchError && (
          <div className="lgp-banner lgp-banner--error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <span>{searchError}</span>
          </div>
        )}

        <div className="lgp-actions">
          <button type="button" className="lgp-btn" onClick={handleResetFilters}>
            <RotateCcw size={16} aria-hidden="true" /> Reset filters
          </button>
          <button type="button" className="lgp-btn" onClick={handleCopyShareUrl}>
            <Share2 size={16} aria-hidden="true" /> Copy safe filter link
          </button>
        </div>

        {shareFeedback && (
          <p className="lgp-muted" role="status" aria-live="polite" style={{ marginTop: '0.6rem' }}>
            {shareFeedback}
          </p>
        )}

        {rulesQueryResult.items.length === 0 ? (
          <div className="lgp-banner lgp-banner--info" role="status" style={{ display: 'block' }}>
            <strong>No matching statutory rules found for your current filters.</strong>
            <div className="lgp-actions">
              <button type="button" className="lgp-btn" onClick={handleResetFilters}>
                Reset all filters
              </button>
            </div>
          </div>
        ) : (
          <div className="lgp-cards">
            {rulesQueryResult.items.map(({ rule, evaluation }) => {
              const localized = getLocalizedRuleContent(rule, language);
              const safeUrl = safeHttpUrl(rule.officialSourceUrl);
              return (
                <article key={rule.id} className="lgp-card" aria-labelledby={`rule-${rule.id}`}>
                  <div className="lgp-card-header">
                    <h3 id={`rule-${rule.id}`}>{localized.title}</h3>
                    <span className={`lgp-badge lgp-badge--${evaluation.effectiveLabel}`}>
                      {evaluation.statusLabel}
                    </span>
                  </div>

                  {evaluation.detailsVisible ? (
                    <>
                      <p style={{ margin: 0 }}>{localized.plainLanguageSummary}</p>
                      {localized.fallbackNotice && (
                        <p className="lgp-muted" style={{ margin: 0 }}>
                          <em>{localized.fallbackNotice}</em>
                        </p>
                      )}
                      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                        {rule.details.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="lgp-muted" style={{ margin: 0 }}>
                      {evaluation.transparencyNotice ||
                        'Awaiting verification: detailed guidance is withheld until verified against a current official source.'}
                    </p>
                  )}

                  <ul className="lgp-meta-list">
                    <li>
                      <strong>Issuing Authority:</strong> {rule.issuingAuthority}
                    </li>
                    <li>
                      <strong>Jurisdiction:</strong>{' '}
                      {rule.jurisdiction?.level === 'national'
                        ? 'All India (National Trust Act, 1999)'
                        : rule.jurisdiction?.states?.join(', ')}
                    </li>
                    <li>
                      <strong>Publication / Effective Basis:</strong>{' '}
                      {rule.publicationDate || rule.effectiveDate
                        ? `${rule.publicationDate || 'Unprinted'} / ${rule.effectiveDate || 'Unprinted'} — ${rule.publicationBasis}`
                        : rule.publicationBasis}
                    </li>
                    <li>
                      <strong>Last Verified:</strong> {rule.lastVerifiedAt}
                    </li>
                    {safeUrl && (
                      <li>
                        <strong>Official Source:</strong>{' '}
                        <a
                          className="lgp-link"
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {safeUrl} <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </li>
                    )}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Supporting Documents Checklist */}
      <section id="lgp-documents" className="lgp-section" aria-labelledby="lgp-docs-heading">
        <h2 id="lgp-docs-heading">
          <ClipboardCheck size={20} aria-hidden="true" style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem' }} />
          {t(
            'legalGuardianshipPlanner.documentsHeading',
            '3. Supporting Documents & Post-Appointment Checklist'
          )}{' '}
          ({completedChecklistCount}/{SUPPORTING_DOCUMENT_CHECKLIST.length})
        </h2>
        <p className="lgp-muted">
          Prepare copies only for official submission on <code>thenationaltrust.gov.in</code> or to
          your District LLC. Never upload identity or medical records here.
        </p>

        <ul className="lgp-checklist">
          {SUPPORTING_DOCUMENT_CHECKLIST.map((item) => (
            <li key={item.id} className="lgp-checklist-item">
              <input
                id={`lgp-doc-${item.id}`}
                type="checkbox"
                className="lgp-checkbox"
                checked={Boolean(prepState.completedChecklist?.[item.id])}
                onChange={() => handleToggleChecklistItem(item.id)}
              />
              <label htmlFor={`lgp-doc-${item.id}`}>
                <strong>
                  Step {item.step}: {item.title}
                </strong>{' '}
                <span>{item.required ? '(Required)' : '(If applicable)'}</span>
                <div className="lgp-muted">{item.detail}</div>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 4: Local Level Committee Jurisdiction Directory */}
      <section id="lgp-llc-directory" className="lgp-section" aria-labelledby="lgp-llc-heading">
        <h2 id="lgp-llc-heading">
          {t('legalGuardianshipPlanner.directoryHeading', '4. Local Level Committee Jurisdiction Directory')}
        </h2>
        <p className="lgp-muted">
          National statutory baseline rules are active across India. State/UT district LLC office
          rosters and schedules are transparently labelled <strong>Awaiting Verification</strong>{' '}
          and are never invented.
        </p>

        <div className="lgp-grid">
          <label className="lgp-field">
            <span>Jurisdiction Scope</span>
            <select
              aria-label="Filter LLC directory by scope"
              value={jurisdictionType}
              onChange={(e) => setJurisdictionType(e.target.value)}
            >
              <option value="all">Central + All 36 States/UTs</option>
              <option value="central_reference">Central Statutory Framework</option>
              <option value="state_or_ut">States &amp; Union Territories</option>
            </select>
          </label>
        </div>

        {directoryQueryResult.items.length === 0 ? (
          <div className="lgp-banner lgp-banner--info" role="status" style={{ display: 'block' }}>
            <strong>No matching Local Level Committee jurisdiction entries found.</strong>
            <div className="lgp-actions">
              <button type="button" className="lgp-btn" onClick={handleResetFilters}>
                Reset all filters
              </button>
            </div>
          </div>
        ) : (
          <div className="lgp-cards">
            {directoryQueryResult.items.map(({ record, evaluation }) => {
              const safeUrl = safeHttpUrl(record.officialSourceUrl);
              return (
                <article key={record.id} className="lgp-card" aria-labelledby={`llc-${record.id}`}>
                  <div className="lgp-card-header">
                    <h3 id={`llc-${record.id}`}>
                      {record.jurisdictionName} ({record.jurisdictionCode})
                    </h3>
                    <span className={`lgp-badge lgp-badge--${evaluation.effectiveLabel}`}>
                      {evaluation.statusLabel}
                    </span>
                  </div>

                  <p style={{ margin: 0 }}>{record.plainLanguageSummary}</p>

                  {evaluation.detailsVisible && record.llcContactSummary ? (
                    <p style={{ margin: 0 }}>
                      <strong>Portal &amp; LLC Access:</strong> {record.llcContactSummary}
                    </p>
                  ) : (
                    <p className="lgp-muted" style={{ margin: 0 }}>
                      {evaluation.transparencyNotice}
                    </p>
                  )}

                  <ul className="lgp-meta-list">
                    <li>
                      <strong>Issuing Authority:</strong> {record.issuingAuthority}
                    </li>
                    <li>
                      <strong>Grievance Route:</strong> {record.grievanceRoute}
                    </li>
                    <li>
                      <strong>Last Verified:</strong> {record.lastVerifiedAt}
                    </li>
                    {safeUrl && (
                      <li>
                        <strong>Official Portal:</strong>{' '}
                        <a
                          className="lgp-link"
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {safeUrl} <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </li>
                    )}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 5: Role Boundaries & Grievance Routes */}
      <section id="lgp-grievance" className="lgp-section" aria-labelledby="lgp-grievance-heading">
        <h2 id="lgp-grievance-heading">
          {t('legalGuardianshipPlanner.grievanceHeading', '5. Role Boundaries, Review & Grievance Routes')}
        </h2>
        <p className="lgp-muted">
          Use existing Civic Help Setu redressal pathways alongside official National Trust channels
          if an LLC delays a decision, a guardian misuses property, or an RPwD Act matter arises.
        </p>

        <div className="lgp-cards">
          {ROLE_BOUNDARY_AND_GRIEVANCE_ROUTES.map((route) => {
            const evalRes = evaluateRecordProvenance(
              {
                ...route,
                jurisdiction: { level: 'national', states: [], districts: [], localBody: '' },
              },
              evalDate
            );
            const safeUrl = safeHttpUrl(route.officialSourceUrl);
            return (
              <article key={route.id} className="lgp-card">
                <div className="lgp-card-header">
                  <h3>{route.title}</h3>
                  <span className={`lgp-badge lgp-badge--${evalRes.effectiveLabel}`}>
                    {evalRes.statusLabel}
                  </span>
                </div>
                <p style={{ margin: 0 }}>{route.scope}</p>
                <div className="lgp-actions" style={{ marginTop: 'auto' }}>
                  {route.internalRoute && (
                    <Link className="lgp-btn" to={route.internalRoute}>
                      Open Civic Help Setu Guide
                    </Link>
                  )}
                  {safeUrl && (
                    <a
                      className="lgp-btn"
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Official Portal <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 6: Consent-Gated Private Preparation Notes */}
      <section id="lgp-notes" className="lgp-section" aria-labelledby="lgp-notes-heading">
        <h2 id="lgp-notes-heading">
          {t('legalGuardianshipPlanner.notesHeading', '6. Private Preparation Notes (Browser-Only & Consent-Gated)')}
        </h2>
        <p className="lgp-muted">{PRIVATE_PLANNER_PRIVACY_NOTE}</p>

        <div className="lgp-consent-row">
          <input
            id="lgp-storage-consent"
            type="checkbox"
            className="lgp-checkbox"
            checked={Boolean(prepState.consentGranted)}
            onChange={(e) => handleToggleConsent(e.target.checked)}
          />
          <label htmlFor="lgp-storage-consent">
            <strong>Save preparation checklist and non-identifying notes in this browser</strong>
            <div className="lgp-muted">
              Unchecking immediately deletes all saved guardianship notes from browser storage.
            </div>
          </label>
        </div>

        <form onSubmit={handleSaveNotes}>
          <div className="lgp-grid">
            <label className="lgp-field">
              <span>Preparation Stage</span>
              <select
                aria-label="Preparation Stage"
                value={prepState.preparationStage}
                onChange={(e) =>
                  setPrepState((prev) => ({ ...prev, preparationStage: e.target.value }))
                }
              >
                {GUARDIANSHIP_PREP_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {PREP_STAGE_LABELS[stage] || stage}
                  </option>
                ))}
              </select>
            </label>

            <label className="lgp-field">
              <span>State / UT Reference (Coarse Only)</span>
              <select
                aria-label="Notes State or UT"
                value={prepState.selectedState}
                onChange={(e) =>
                  setPrepState((prev) => ({ ...prev, selectedState: e.target.value }))
                }
              >
                <option value="all">Not selected</option>
                {INDIAN_STATES_AND_UTS.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="lgp-field" style={{ marginTop: '1rem' }}>
            <span>Private Preparation Note (never enter Aadhaar, UDID number, phone, email, or bank details)</span>
            <textarea
              aria-label="Private Preparation Note"
              value={prepState.note}
              onChange={(e) => setPrepState((prev) => ({ ...prev, note: e.target.value }))}
              placeholder="Example: Confirm whether district LLC accepts Form A Part B certification from local Tehsildar."
            />
          </label>

          {noteError && (
            <div className="lgp-banner lgp-banner--error" role="alert">
              <AlertTriangle size={20} aria-hidden="true" />
              <span>{noteError}</span>
            </div>
          )}

          {noteStatus && (
            <div className="lgp-banner lgp-banner--info" role="status" aria-live="polite">
              <span>{noteStatus}</span>
            </div>
          )}

          <div className="lgp-actions">
            <button type="submit" className="lgp-btn lgp-btn--primary">
              Save local note
            </button>
            <button type="button" className="lgp-btn" onClick={handleExportNotes}>
              <Download size={16} aria-hidden="true" /> Export JSON
            </button>
            <button type="button" className="lgp-btn lgp-btn--danger" onClick={handleDeleteNotes}>
              <Trash2 size={16} aria-hidden="true" /> Delete all local notes
            </button>
          </div>
        </form>

        {exportPreview && (
          <pre className="lgp-export-preview" aria-label="Exported preparation notes JSON">
            {exportPreview}
          </pre>
        )}
      </section>
    </main>
  );
}
