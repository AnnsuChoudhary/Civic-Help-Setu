import { useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  INDIAN_STATES_AND_UTS,
  LAND_MUTATION_GLOSSARY,
  MILESTONE_TYPES,
  MUTATION_PATHWAYS,
  PLANNER_TRANSLATIONS,
  PRIVACY_GUARDRAIL_NOTICE,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  SUPPORTED_PLANNER_LANGUAGES,
  TRIAGE_QUESTIONS,
  USER_JOURNEY_STEPS,
} from '../data/landMutationCaseData';
import {
  ALLOWED_REVIEWER_ROLES,
  buildLayeredCasePlan,
  buildPrintableCaseSummary,
  exportCaseSummaryJson,
  exportCaseSummaryMarkdown,
  landMutationCaseStore,
} from '../services/landMutationCaseService';
import {
  clearLandPlannerWorkspaceState,
  getLandPlannerStorageConsent,
  loadLandPlannerWorkspaceState,
  saveLandPlannerWorkspaceState,
  setLandPlannerStorageConsent,
} from '../services/landMutationCaseStorage';
import { LanguageContext } from '../context/LanguageContext';
import { useOptionalAuth } from '../context/AuthContext';
import MutationPreparation from '../components/landMutation/MutationPreparation';
import './LandMutationCasePlannerPage.css';

const TAB_IDS = ['triage', 'rules', 'checklist', 'tracker', 'summary', 'glossary_review'];

const SUGGESTED_DISTRICTS = [
  'Lucknow',
  'Varanasi',
  'Pune',
  'Nagpur',
  'Patna',
  'Chennai',
  'Kolkata',
];

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function triggerDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(href);
}

function renderRuleCard(rule, plainLanguage, onFlagRule) {
  const { evaluation } = rule;
  const showWarning = evaluation.humanVerificationRequired;

  return (
    <article
      key={rule.id}
      className={`lmcp-card ${showWarning ? 'lmcp-card--warn' : ''}`}
      data-testid={`rule-card-${rule.id}`}
    >
      <div className="lmcp-card-top">
        <div>
          <span className="lmcp-badge lmcp-badge--tier">{rule.scopeTier}</span>
          <span
            className={`lmcp-badge lmcp-badge--status lmcp-badge--${String(evaluation.authoritativeStatus).toLowerCase()}`}
          >
            {evaluation.authoritativeStatus}
          </span>
          {evaluation.sourceExpiryWarning !== 'NONE' && (
            <span className="lmcp-badge lmcp-badge--expiry">
              {evaluation.sourceExpiryWarning}
            </span>
          )}
        </div>
        <button
          type="button"
          className="lmcp-btn lmcp-btn--sm"
          onClick={() => onFlagRule(rule)}
        >
          Flag for Human Review
        </button>
      </div>

      <h3>{rule.title}</h3>
      <p>{plainLanguage ? rule.plainSummary : rule.ruleSummary}</p>

      <dl className="lmcp-meta-grid">
        <div>
          <dt>Authority</dt>
          <dd>{rule.authority?.name || 'UNKNOWN'}</dd>
        </div>
        <div>
          <dt>Receiving / Appellate Office</dt>
          <dd>{rule.authority?.officeRole || 'UNKNOWN'}</dd>
        </div>
        <div>
          <dt>Effective Date</dt>
          <dd>{rule.effectivePeriod?.effectiveDate || 'MISSING'}</dd>
        </div>
        <div>
          <dt>Last Verified</dt>
          <dd>
            {rule.effectivePeriod?.lastVerifiedAt || 'MISSING'}
            {evaluation.verificationAgeDays !== null
              ? ` (${evaluation.verificationAgeDays} days ago)`
              : ''}
          </dd>
        </div>
        <div>
          <dt>Official Source</dt>
          <dd>
            {rule.officialSource?.citation || 'MISSING'} —{' '}
            {evaluation.safeSourceUrl && evaluation.sourceExpiryWarning !== 'STALE_LINK' ? (
              <a href={evaluation.safeSourceUrl} target="_blank" rel="noopener noreferrer">
                {rule.officialSource?.publisher || 'Official Portal'}
              </a>
            ) : (
              <span className="lmcp-unavailable">
                Link unavailable or stale ({rule.officialSource?.linkHealth || 'UNKNOWN'})
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Fee / Statutory Timeline</dt>
          <dd>
            {evaluation.canExposeMetrics ? (
              <>
                {rule.displayedTimelineDays?.proclamationNoticeDays
                  ? `Proclamation notice: ${rule.displayedTimelineDays.proclamationNoticeDays} days. `
                  : ''}
                {rule.displayedTimelineDays?.uncontestedDisposalTargetDays
                  ? `Uncontested target: ${rule.displayedTimelineDays.uncontestedDisposalTargetDays} days. `
                  : ''}
                {rule.displayedFeeInfo || 'See official portal schedule.'}
              </>
            ) : (
              <span className="lmcp-unavailable">
                UNAVAILABLE — human verification of dated official source required
              </span>
            )}
          </dd>
        </div>
      </dl>

      {evaluation.warningReasons.length > 0 && (
        <div className="lmcp-alert lmcp-alert--warning" role="status">
          <strong>Verification / Expiry Warning:</strong>{' '}
          {evaluation.warningReasons.join('; ')}
          {evaluation.supersededByRule
            ? ` — Replaced by: ${evaluation.supersededByRule.title}`
            : ''}
        </div>
      )}
    </article>
  );
}

export default function LandMutationCasePlannerPage({
  store = landMutationCaseStore,
  storage = browserStorage(),
  initialOnline = typeof navigator !== 'undefined' ? navigator.onLine : true,
  initialLowBandwidth = false,
  initialError = '',
  initialState = 'Uttar Pradesh',
  initialDistrict = 'Lucknow',
  initialReferenceDate = '2026-12-19',
}) {
  const langContext = useContext(LanguageContext);
  const auth = useOptionalAuth();
  const actorId = auth?.user?.id || auth?.user?.email || 'citizen_anon';

  const [localLang, setLocalLang] = useState(langContext?.language || 'en');
  const [plainLanguage, setPlainLanguage] = useState(Boolean(langContext?.isPlainLanguage));
  const activeLang = PLANNER_TRANSLATIONS[localLang] ? localLang : 'en';
  const copy = PLANNER_TRANSLATIONS[activeLang] || PLANNER_TRANSLATIONS.en;

  const [isOnline] = useState(initialOnline);
  const [lowBandwidth, setLowBandwidth] = useState(Boolean(initialLowBandwidth));
  const [pageError, setPageError] = useState(initialError);
  const [statusMessage, setStatusMessage] = useState('');

  const [activeTab, setActiveTab] = useState('triage');
  const tabRefs = useRef([]);

  const [selectedState, setSelectedState] = useState(initialState);
  const [selectedDistrict, setSelectedDistrict] = useState(initialDistrict);
  const [selectedPathway, setSelectedPathway] = useState('SALE_TRANSFER');
  const [includeSuperseded, setIncludeSuperseded] = useState(false);

  const [triageAnswers, setTriageAnswers] = useState({
    hasOwnershipOrDeedDispute: false,
    hasBoundaryOrAreaMismatch: false,
    hasObjectionOrRivalClaim: false,
    hasPendingCivilSuit: false,
  });

  // Consent & Workspace state
  const [consentGranted, setConsentGranted] = useState(() => {
    const granted = getLandPlannerStorageConsent(storage, actorId);
    if (granted) {
      const saved = loadLandPlannerWorkspaceState({ storage, actorId });
      if (saved) {
        try {
          store.hydrateWorkspace(saved);
        } catch {
          // Ignore malformed/corrupted stored draft
        }
      }
    }
    return granted;
  });

  const [workspaceVersion, setWorkspaceVersion] = useState(0);
  const bumpWorkspace = useCallback(() => setWorkspaceVersion((v) => v + 1), []);

  // Manual tracker form states
  const [appRefNumber, setAppRefNumber] = useState('');
  const [appOffice, setAppOffice] = useState('');
  const [appFiledDate, setAppFiledDate] = useState('');
  const [appStatus, setAppStatus] = useState('Filed / Pending Proclamation');

  const [msType, setMsType] = useState('NOTICE_RECEIVED');
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState('');
  const [msDueDate, setMsDueDate] = useState('');
  const [msSummary, setMsSummary] = useState('');

  const [privateNoteText, setPrivateNoteText] = useState('');
  const [includeNotesInPrint, setIncludeNotesInPrint] = useState(false);
  const [caseTitle, setCaseTitle] = useState('Land Mutation & Revenue Case Dossier');

  // Glossary & Review queue states
  const [glossarySearch, setGlossarySearch] = useState('');
  const [revType, setRevType] = useState(REVIEW_QUEUE_TYPE.CORRECTION);
  const [revTargetRuleId, setRevTargetRuleId] = useState('');
  const [revSummary, setRevSummary] = useState('');
  const [revUrl, setRevUrl] = useState('');
  const [reviewerRole, setReviewerRole] = useState('reviewer');
  const [resolutionRationale, setResolutionRationale] = useState('');

  const persistIfConsented = useCallback(() => {
    if (!consentGranted) return;
    saveLandPlannerWorkspaceState(store.exportWorkspaceState(), { storage, actorId });
  }, [consentGranted, store, storage, actorId]);

  const casePlan = useMemo(
    () =>
      buildLayeredCasePlan({
        state: selectedState,
        district: selectedDistrict,
        pathway: selectedPathway,
        triageInput: triageAnswers,
        referenceDate: initialReferenceDate,
        includeSuperseded,
        rules: store.rules,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedState, selectedDistrict, selectedPathway, triageAnswers, initialReferenceDate, includeSuperseded, store, workspaceVersion]
  );

  const printableSummary = useMemo(
    () =>
      buildPrintableCaseSummary({
        casePlan,
        trackerState: store.exportWorkspaceState(),
        caseTitle,
        plainLanguage,
        includePrivateNotes: includeNotesInPrint,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [casePlan, store, workspaceVersion, caseTitle, plainLanguage, includeNotesInPrint]
  );

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return LAND_MUTATION_GLOSSARY;
    return LAND_MUTATION_GLOSSARY.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.plainMeaning.toLowerCase().includes(q) ||
        item.caution.toLowerCase().includes(q)
    );
  }, [glossarySearch]);

  const handleTabKeyDown = (event, idx) => {
    let nextIdx;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_IDS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TAB_IDS.length - 1;
    else return;

    event.preventDefault();
    const nextTab = TAB_IDS[nextIdx];
    setActiveTab(nextTab);
    tabRefs.current[nextIdx]?.focus();
  };

  const handleConsentToggle = (grant) => {
    setPageError('');
    if (grant) {
      const res = setLandPlannerStorageConsent(true, storage, actorId);
      setConsentGranted(res.consentGranted);
      if (res.persisted) {
        saveLandPlannerWorkspaceState(store.exportWorkspaceState(), { storage, actorId });
        setStatusMessage('Local private saving enabled with explicit consent.');
      }
    } else {
      clearLandPlannerWorkspaceState({ storage, actorId });
      store.resetUserWorkspace();
      setConsentGranted(false);
      bumpWorkspace();
      setStatusMessage('Consent withdrawn and local private case notes purged.');
    }
  };

  const handleTriageToggle = (id) => {
    setTriageAnswers((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      return next;
    });
  };

  const handleToggleChecklist = (itemId, checked) => {
    store.toggleChecklistItem(itemId, checked);
    persistIfConsented();
    bumpWorkspace();
    setStatusMessage(`Checklist item ${checked ? 'completed' : 'unchecked'}.`);
  };

  const handleAddAppRef = (e) => {
    e.preventDefault();
    setPageError('');
    try {
      store.addApplicationRef({
        refNumber: appRefNumber,
        officeOrPortal: appOffice,
        filedDate: appFiledDate,
        status: appStatus,
      });
      setAppRefNumber('');
      setAppOffice('');
      setAppFiledDate('');
      persistIfConsented();
      bumpWorkspace();
      setStatusMessage('Application reference logged locally.');
    } catch (err) {
      setPageError(err.message);
    }
  };

  const handleAddMilestone = (e) => {
    e.preventDefault();
    setPageError('');
    try {
      store.addMilestone({
        type: msType,
        title: msTitle,
        date: msDate,
        dueDate: msDueDate,
        summary: msSummary,
      });
      setMsTitle('');
      setMsDate('');
      setMsDueDate('');
      setMsSummary('');
      persistIfConsented();
      bumpWorkspace();
      setStatusMessage('Notice / hearing / appeal milestone added.');
    } catch (err) {
      setPageError(err.message);
    }
  };

  const handleAddPrivateNote = (e) => {
    e.preventDefault();
    setPageError('');
    try {
      store.addPrivateNote(privateNoteText);
      setPrivateNoteText('');
      persistIfConsented();
      bumpWorkspace();
      setStatusMessage('Private local note saved (device-only, never shared).');
    } catch (err) {
      setPageError(err.message);
    }
  };

  const handleFlagRuleForReview = (rule) => {
    setRevTargetRuleId(rule.id);
    setRevType(
      rule.evaluation?.sourceExpiryWarning === 'STALE_LINK'
        ? REVIEW_QUEUE_TYPE.BROKEN_LINK
        : rule.evaluation?.authoritativeStatus === 'CONFLICTING'
          ? REVIEW_QUEUE_TYPE.CONFLICT
          : REVIEW_QUEUE_TYPE.STALE_SOURCE
    );
    setRevSummary(`Flagged rule '${rule.title}' (${rule.evaluation?.sourceExpiryWarning || rule.evaluation?.authoritativeStatus}) for human verification.`);
    setActiveTab('glossary_review');
    setStatusMessage(`Pre-filled human review form for ${rule.id}.`);
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    setPageError('');
    try {
      const res = store.submitReviewItem({
        type: revType,
        targetRuleId: revTargetRuleId,
        state: selectedState,
        district: selectedDistrict,
        summary: revSummary,
        proposedSourceUrl: revUrl,
      });
      setRevSummary('');
      setRevUrl('');
      bumpWorkspace();
      setStatusMessage(
        res.created
          ? 'Submitted item to human correction/verification queue.'
          : `Duplicate pending item detected (${res.duplicateOf}).`
      );
    } catch (err) {
      setPageError(err.message);
    }
  };

  const handleResolveReview = (itemId, decision, markVerified = false) => {
    setPageError('');
    try {
      store.resolveReviewItem({
        itemId,
        decision,
        rationale: resolutionRationale,
        actorRole: reviewerRole,
        markTargetVerified: markVerified,
        verifiedDate: initialReferenceDate,
      });
      setResolutionRationale('');
      bumpWorkspace();
      setStatusMessage(`Review item ${itemId} marked ${decision}.`);
    } catch (err) {
      setPageError(err.message);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const workspaceState = store.exportWorkspaceState();

  return (
    <div className={`lmcp-page ${lowBandwidth ? 'lmcp-low-bandwidth' : ''}`}>
      <div className="lmcp-container">
        <header className="lmcp-header">
          <span className="lmcp-eyebrow">Civic Land Revenue Navigation • #3808</span>
          <h1>{copy.title}</h1>
          <p className="lmcp-subtitle">{copy.subtitle}</p>

          <div className="lmcp-toolbar" role="region" aria-label="Interface preferences">
            <label className="lmcp-control-group">
              <span>Language:</span>
              <select
                aria-label="Language"
                className="lmcp-select"
                value={activeLang}
                onChange={(e) => setLocalLang(e.target.value)}
              >
                {SUPPORTED_PLANNER_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel} ({l.label})
                  </option>
                ))}
              </select>
            </label>

            <label className="lmcp-control-group">
              <input
                type="checkbox"
                checked={plainLanguage}
                onChange={(e) => setPlainLanguage(e.target.checked)}
              />
              <span>{copy.plainToggle}</span>
            </label>

            <label className="lmcp-control-group">
              <input
                type="checkbox"
                checked={lowBandwidth}
                onChange={(e) => setLowBandwidth(e.target.checked)}
              />
              <span>{copy.lowBandwidthToggle}</span>
            </label>

            <span className={`lmcp-net-badge ${isOnline ? 'lmcp-net-online' : 'lmcp-net-offline'}`}>
              {isOnline ? copy.onlineBadge : copy.offlineBadge}
            </span>
          </div>
        </header>

        <div className="lmcp-alert lmcp-alert--guardrail" role="note">
          <strong>Informational Guidance Only:</strong> {AUTHORITATIVE_GUARDRAIL_NOTICE}
        </div>

        <div className="lmcp-alert lmcp-alert--privacy" role="note">
          <strong>Privacy Guardrail:</strong> {PRIVACY_GUARDRAIL_NOTICE}
        </div>

        <MutationPreparation />

        {pageError && (
          <div className="lmcp-alert lmcp-alert--error" role="alert">
            <strong>Action Blocked / Error:</strong> {pageError}
          </div>
        )}

        <div className="sr-only" aria-live="polite" data-testid="lmcp-live-region">
          {statusMessage}
        </div>

        <section className="lmcp-scope-bar" aria-label="Jurisdiction and pathway selection">
          <label className="lmcp-field">
            <span>State / UT</span>
            <select
              aria-label="State or Union Territory"
              className="lmcp-select"
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setStatusMessage(`Selected state: ${e.target.value}`);
              }}
            >
              {INDIAN_STATES_AND_UTS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="lmcp-field">
            <span>District / Tehsil (Optional)</span>
            <input
              type="text"
              aria-label="District"
              list="lmcp-district-suggestions"
              className="lmcp-input"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              placeholder="e.g. Lucknow, Varanasi, Nagpur, Patna"
            />
            <datalist id="lmcp-district-suggestions">
              {SUGGESTED_DISTRICTS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </label>

          <label className="lmcp-field">
            <span>Acquisition / Correction Pathway</span>
            <select
              aria-label="Pathway"
              className="lmcp-select"
              value={selectedPathway}
              onChange={(e) => setSelectedPathway(e.target.value)}
            >
              {Object.values(MUTATION_PATHWAYS).map((p) => (
                <option key={p.id} value={p.id}>
                  {plainLanguage ? p.plainLabel : p.label}
                </option>
              ))}
            </select>
          </label>
        </section>

        <div className="lmcp-tablist" role="tablist" aria-label="Land Mutation Case Planner Sections">
          {TAB_IDS.map((tabId, idx) => (
            <button
              key={tabId}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`lmcp-tab-${tabId}`}
              role="tab"
              type="button"
              aria-selected={activeTab === tabId}
              aria-controls={`lmcp-panel-${tabId}`}
              tabIndex={activeTab === tabId ? 0 : -1}
              className={`lmcp-tab ${activeTab === tabId ? 'lmcp-tab--active' : ''}`}
              onClick={() => setActiveTab(tabId)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {copy.tabs[tabId]}
            </button>
          ))}
        </div>

        {/* TAB 1: CLASSIFY & USER JOURNEY */}
        <section
          id="lmcp-panel-triage"
          role="tabpanel"
          aria-labelledby="lmcp-tab-triage"
          hidden={activeTab !== 'triage'}
          className="lmcp-panel"
        >
          <h2>Distinguish Mutation, Map Correction &amp; Title Dispute</h2>
          <p>
            Answer these screening checks to verify whether your issue is a routine mutation,
            contested revenue mutation, cadastral map correction, or civil title dispute.
          </p>

          <div className="lmcp-triage-grid">
            {TRIAGE_QUESTIONS.map((q) => (
              <label key={q.id} className="lmcp-triage-item">
                <input
                  type="checkbox"
                  checked={Boolean(triageAnswers[q.id])}
                  onChange={() => handleTriageToggle(q.id)}
                />
                <div>
                  <strong>{q.question}</strong>
                  <span className="lmcp-muted">{q.yesHint}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="lmcp-card lmcp-card--highlight" data-testid="classification-result">
            <span className="lmcp-badge lmcp-badge--tier">Case Classification</span>
            <h3>
              {plainLanguage
                ? casePlan.classification.plainLabel
                : casePlan.classification.label}
            </h3>
            <p>{casePlan.classification.guidanceNote}</p>
            <p>
              <strong>Competent Forum:</strong> {casePlan.classification.competentForum}
            </p>
          </div>

          <h2>Step-by-Step User Journey</h2>
          <ol className="lmcp-journey-list">
            {USER_JOURNEY_STEPS.map((step) => (
              <li key={step.stepNumber} className="lmcp-journey-step">
                <strong>
                  Step {step.stepNumber}: {step.title}
                </strong>
                <p>{step.plainSummary}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* TAB 2: RULES & OFFICE ROUTING */}
        <section
          id="lmcp-panel-rules"
          role="tabpanel"
          aria-labelledby="lmcp-tab-rules"
          hidden={activeTab !== 'rules'}
          className="lmcp-panel"
        >
          {casePlan.warnings.humanVerificationRequired && (
            <div className="lmcp-alert lmcp-alert--warning" role="alert" data-testid="human-verification-banner">
              <strong>Human Verification Required:</strong> {copy.humanVerificationBanner}
            </div>
          )}

          {casePlan.warnings.missingDataFlags.map((flag) => (
            <div key={flag.code} className="lmcp-alert lmcp-alert--warning" role="status">
              <strong>{flag.code}:</strong> {flag.message}
            </div>
          ))}

          {casePlan.warnings.changedRuleAlerts.length > 0 && (
            <div className="lmcp-alert lmcp-alert--info" role="status">
              <strong>Changed / Superseded Rule Notice:</strong>{' '}
              {casePlan.warnings.changedRuleAlerts.map((r) => (
                <span key={r.id}>
                  {r.title}
                  {r.evaluation.supersededByRule
                    ? ` (superseded by ${r.evaluation.supersededByRule.title})`
                    : ''}
                  .{' '}
                </span>
              ))}
              <label className="lmcp-inline-check">
                <input
                  type="checkbox"
                  checked={includeSuperseded}
                  onChange={(e) => setIncludeSuperseded(e.target.checked)}
                />
                Show superseded rules
              </label>
            </div>
          )}

          <div className="lmcp-card" data-testid="office-routing-card">
            <span className="lmcp-badge lmcp-badge--tier">
              {casePlan.officeRouting.routingStatus}
            </span>
            <h2>State &amp; District Office Routing ({casePlan.state})</h2>
            <dl className="lmcp-meta-grid">
              <div>
                <dt>Receiving Office</dt>
                <dd>{casePlan.officeRouting.receivingOffice}</dd>
              </div>
              <div>
                <dt>Official State Portal</dt>
                <dd>
                  {casePlan.officeRouting.portalUrl ? (
                    <a
                      href={casePlan.officeRouting.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {casePlan.officeRouting.portalName}
                    </a>
                  ) : (
                    <span>{casePlan.officeRouting.portalName}</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>First Appellate Authority</dt>
                <dd>{casePlan.officeRouting.firstAppellateForum}</dd>
              </div>
              <div>
                <dt>Statutory Appeal Window</dt>
                <dd>
                  {casePlan.officeRouting.appealWindowDays !== null
                    ? `${casePlan.officeRouting.appealWindowDays} days`
                    : 'UNKNOWN — verify dated state rule'}
                </dd>
              </div>
            </dl>
          </div>

          <h2>Central Rules (All-India Statutory &amp; Judicial Baseline)</h2>
          <div className="lmcp-stack" data-testid="central-rules-list">
            {casePlan.layeredRules.centralRules.map((rule) =>
              renderRuleCard(rule, plainLanguage, handleFlagRuleForReview)
            )}
          </div>

          <h2>State Rules ({selectedState})</h2>
          <div className="lmcp-stack" data-testid="state-rules-list">
            {casePlan.layeredRules.stateRules.length === 0 ? (
              <p className="lmcp-empty">
                UNKNOWN: No verified state revenue statute fixture is loaded for {selectedState}.
                Use the Human Review Queue to submit a dated official gazette/portal source.
              </p>
            ) : (
              casePlan.layeredRules.stateRules.map((rule) =>
                renderRuleCard(rule, plainLanguage, handleFlagRuleForReview)
              )
            )}
          </div>

          <h2>Local Procedures ({selectedDistrict || 'District-level'})</h2>
          <div className="lmcp-stack" data-testid="local-rules-list">
            {casePlan.layeredRules.localProcedures.length === 0 ? (
              <p className="lmcp-empty">
                No verified district/tehsil local procedure fixture matched. Confirm local hearing
                rosters directly at the Tehsil / Circle / Talathi office.
              </p>
            ) : (
              casePlan.layeredRules.localProcedures.map((rule) =>
                renderRuleCard(rule, plainLanguage, handleFlagRuleForReview)
              )
            )}
          </div>
        </section>

        {/* TAB 3: DOCUMENT CHECKLISTS */}
        <section
          id="lmcp-panel-checklist"
          role="tabpanel"
          aria-labelledby="lmcp-tab-checklist"
          hidden={activeTab !== 'checklist'}
          className="lmcp-panel"
        >
          <h2>Document Checklist — {casePlan.pathwayLabel}</h2>
          <p>
            Prepare these documents before filing on the official state portal or attending
            Tehsil/Circle verification. Never upload OTPs or private credentials here.
          </p>

          <ul className="lmcp-checklist">
            {casePlan.documentChecklist.map((item) => {
              const checked = Boolean(workspaceState.checklistProgress[item.id]);
              return (
                <li key={item.id} className="lmcp-checklist-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => handleToggleChecklist(item.id, e.target.checked)}
                    />
                    <div>
                      <strong>{item.title}</strong>
                      <div className="lmcp-badges-row">
                        <span className="lmcp-badge lmcp-badge--tier">{item.scopeTier}</span>
                        <span className="lmcp-badge">
                          {item.required ? 'Required' : 'Situational'}
                        </span>
                        <span className="lmcp-badge">Source: {item.sourceStatus}</span>
                      </div>
                      <p className="lmcp-muted">{item.plainNote}</p>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        {/* TAB 4: NOTICES, HEARINGS & APPEAL TRACKER */}
        <section
          id="lmcp-panel-tracker"
          role="tabpanel"
          aria-labelledby="lmcp-tab-tracker"
          hidden={activeTab !== 'tracker'}
          className="lmcp-panel"
        >
          <div className="lmcp-card lmcp-consent-box">
            <strong>Local Private Storage Consent:</strong>
            <p>{copy.consentPrompt}</p>
            {consentGranted ? (
              <button
                type="button"
                className="lmcp-btn lmcp-btn--danger"
                onClick={() => handleConsentToggle(false)}
              >
                {copy.revokeConsent}
              </button>
            ) : (
              <button
                type="button"
                className="lmcp-btn lmcp-btn--primary"
                onClick={() => handleConsentToggle(true)}
              >
                {copy.grantConsent}
              </button>
            )}
          </div>

          <div className="lmcp-card" data-testid="timeline-guidance-card">
            <h2>Notice, Hearing &amp; Appeal Timeline ({casePlan.state})</h2>
            <p>
              <strong>Fee Guidance:</strong> {casePlan.noticeHearingAppealTimeline.feeGuidance}
            </p>
            <p>
              <strong>Proclamation / Notice Window:</strong>{' '}
              {casePlan.noticeHearingAppealTimeline.proclamationNoticeDays !== null
                ? `${casePlan.noticeHearingAppealTimeline.proclamationNoticeDays} days`
                : 'UNKNOWN (verify dated state source)'}
            </p>
            <ol>
              {casePlan.noticeHearingAppealTimeline.noticesSequence.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="lmcp-two-col">
            <form className="lmcp-form-card" onSubmit={handleAddAppRef}>
              <h3>Log Application / Portal Reference</h3>
              <label className="lmcp-field">
                <span>Case / Portal Reference ID (masked or non-PII)</span>
                <input
                  type="text"
                  className="lmcp-input"
                  value={appRefNumber}
                  onChange={(e) => setAppRefNumber(e.target.value)}
                  placeholder="e.g. RCCMS-2026-00412"
                />
              </label>
              <label className="lmcp-field">
                <span>Submitted Office / Portal</span>
                <input
                  type="text"
                  className="lmcp-input"
                  value={appOffice}
                  onChange={(e) => setAppOffice(e.target.value)}
                  placeholder="e.g. Tehsildar Sadar / UP Bhulekh"
                />
              </label>
              <label className="lmcp-field">
                <span>Filing Date</span>
                <input
                  type="date"
                  className="lmcp-input"
                  value={appFiledDate}
                  onChange={(e) => setAppFiledDate(e.target.value)}
                />
              </label>
              <label className="lmcp-field">
                <span>Current Status</span>
                <input
                  type="text"
                  className="lmcp-input"
                  value={appStatus}
                  onChange={(e) => setAppStatus(e.target.value)}
                />
              </label>
              <button type="submit" className="lmcp-btn lmcp-btn--primary">
                Add Reference
              </button>
            </form>

            <form className="lmcp-form-card" onSubmit={handleAddMilestone}>
              <h3>Log Notice, Response, Hearing or Appeal Milestone</h3>
              <label className="lmcp-field">
                <span>Milestone Type</span>
                <select
                  className="lmcp-select"
                  value={msType}
                  onChange={(e) => setMsType(e.target.value)}
                >
                  {MILESTONE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lmcp-field">
                <span>Title</span>
                <input
                  type="text"
                  className="lmcp-input"
                  value={msTitle}
                  onChange={(e) => setMsTitle(e.target.value)}
                  placeholder="e.g. Istihar Proclamation Issued / First Appeal Filed"
                />
              </label>
              <label className="lmcp-field">
                <span>Event Date</span>
                <input
                  type="date"
                  className="lmcp-input"
                  value={msDate}
                  onChange={(e) => setMsDate(e.target.value)}
                />
              </label>
              <label className="lmcp-field">
                <span>Response / Appeal Due Date (optional)</span>
                <input
                  type="date"
                  className="lmcp-input"
                  value={msDueDate}
                  onChange={(e) => setMsDueDate(e.target.value)}
                />
              </label>
              <label className="lmcp-field">
                <span>Summary (no OTPs, Aadhaar, PAN, or passwords)</span>
                <textarea
                  rows={2}
                  className="lmcp-textarea"
                  value={msSummary}
                  onChange={(e) => setMsSummary(e.target.value)}
                />
              </label>
              <button type="submit" className="lmcp-btn lmcp-btn--primary">
                Add Milestone
              </button>
            </form>
          </div>

          <form className="lmcp-form-card" onSubmit={handleAddPrivateNote}>
            <h3>Private Local Case Notes (Device-Only)</h3>
            <p className="lmcp-muted">
              Kept strictly private on your device. Never published to the review queue and never
              accepts OTPs, passwords, Aadhaar, PAN, phone, or email.
            </p>
            <textarea
              aria-label="Private case note"
              rows={3}
              className="lmcp-textarea"
              value={privateNoteText}
              onChange={(e) => setPrivateNoteText(e.target.value)}
              placeholder="e.g. Clerk asked to bring certified sale deed copy and khatauni extract on next hearing date."
            />
            <button type="submit" className="lmcp-btn">
              Save Private Note
            </button>
          </form>

          <div className="lmcp-card">
            <h3>Logged References, Milestones &amp; Private Notes</h3>
            <p>
              <strong>References:</strong> {workspaceState.applicationRefs.length} |{' '}
              <strong>Milestones:</strong> {workspaceState.milestones.length} |{' '}
              <strong>Private Notes:</strong> {workspaceState.privateNotes.length}
            </p>
            <ul>
              {workspaceState.applicationRefs.map((ref) => (
                <li key={ref.id}>
                  <strong>{ref.refNumber}</strong> — {ref.officeOrPortal} ({ref.status})
                </li>
              ))}
              {workspaceState.milestones.map((m) => (
                <li key={m.id}>
                  <strong>[{m.type}] {m.title}</strong> ({m.date || 'Undated'})
                  {m.dueDate ? ` — Due: ${m.dueDate}` : ''}
                </li>
              ))}
              {workspaceState.privateNotes.map((n) => (
                <li key={n.id}>
                  <em>[LOCAL_PRIVATE]</em> {n.text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* TAB 5: PRINTABLE CASE SUMMARY */}
        <section
          id="lmcp-panel-summary"
          role="tabpanel"
          aria-labelledby="lmcp-tab-summary"
          hidden={activeTab !== 'summary'}
          className="lmcp-panel"
        >
          <div className="lmcp-summary-actions no-print">
            <label className="lmcp-field">
              <span>Case Summary Title</span>
              <input
                type="text"
                className="lmcp-input"
                value={caseTitle}
                onChange={(e) => setCaseTitle(e.target.value)}
              />
            </label>
            <label className="lmcp-control-group">
              <input
                type="checkbox"
                checked={includeNotesInPrint}
                onChange={(e) => setIncludeNotesInPrint(e.target.checked)}
              />
              <span>Include Private Local Notes in Print/Export</span>
            </label>
            <div className="lmcp-btn-row">
              <button type="button" className="lmcp-btn lmcp-btn--primary" onClick={handlePrint}>
                {copy.printButton}
              </button>
              <button
                type="button"
                className="lmcp-btn"
                onClick={() =>
                  triggerDownload(
                    'land-mutation-case-summary.md',
                    exportCaseSummaryMarkdown(printableSummary),
                    'text/markdown;charset=utf-8'
                  )
                }
              >
                {copy.exportMdButton}
              </button>
              <button
                type="button"
                className="lmcp-btn"
                onClick={() =>
                  triggerDownload(
                    'land-mutation-case-summary.json',
                    exportCaseSummaryJson(printableSummary),
                    'application/json;charset=utf-8'
                  )
                }
              >
                {copy.exportJsonButton}
              </button>
            </div>
          </div>

          <article className="lmcp-print-sheet" data-testid="printable-case-summary">
            <h2>{printableSummary.caseTitle}</h2>
            <p className="lmcp-alert lmcp-alert--guardrail">{printableSummary.disclaimer}</p>
            <p>
              <strong>Jurisdiction:</strong> {printableSummary.jurisdiction.state} /{' '}
              {printableSummary.jurisdiction.district}
            </p>
            <p>
              <strong>Classification:</strong> {printableSummary.classification?.label}
            </p>
            <p>
              <strong>Pathway:</strong> {printableSummary.pathway}
            </p>
            <p>
              <strong>Receiving Office:</strong> {printableSummary.officeRouting?.receivingOffice}
            </p>
            <p>
              <strong>First Appellate Forum:</strong>{' '}
              {printableSummary.officeRouting?.firstAppellateForum}
            </p>
            <h3>Checklist Progress</h3>
            <ul>
              {printableSummary.checklist.map((c) => (
                <li key={c.id}>
                  [{c.checked ? 'Done' : 'Pending'}] {c.title} ({c.scopeTier} • {c.sourceStatus})
                </li>
              ))}
            </ul>
            <h3>Logged Milestones &amp; References</h3>
            {printableSummary.applicationRefs.length === 0 &&
            printableSummary.milestones.length === 0 ? (
              <p className="lmcp-muted">No application references or milestones logged yet.</p>
            ) : (
              <ul>
                {printableSummary.applicationRefs.map((ref) => (
                  <li key={ref.id}>
                    Ref: {ref.refNumber} ({ref.officeOrPortal}) — {ref.status}
                  </li>
                ))}
                {printableSummary.milestones.map((m) => (
                  <li key={m.id}>
                    {m.date || 'Undated'} [{m.type}] {m.title}
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>

        {/* TAB 6: GLOSSARY & HUMAN REVIEW QUEUE */}
        <section
          id="lmcp-panel-glossary_review"
          role="tabpanel"
          aria-labelledby="lmcp-tab-glossary_review"
          hidden={activeTab !== 'glossary_review'}
          className="lmcp-panel"
        >
          <h2>Plain-Language Revenue Glossary</h2>
          <label className="lmcp-field">
            <span>Filter Glossary Terms</span>
            <input
              type="search"
              className="lmcp-input"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              placeholder="Search e.g. Mutation, Istihar, Naksha, Title..."
            />
          </label>
          <div className="lmcp-glossary-grid">
            {filteredGlossary.map((entry) => (
              <article key={entry.term} className="lmcp-card">
                <h3>{entry.term}</h3>
                <p>{entry.plainMeaning}</p>
                <p className="lmcp-muted">
                  <strong>Caution:</strong> {entry.caution}
                </p>
              </article>
            ))}
          </div>

          <h2>Human Correction &amp; Source-Verification Queue</h2>
          <form className="lmcp-form-card" onSubmit={handleSubmitReview}>
            <h3>Submit Rule Correction, Conflict, Stale Link, or Missing State Rule</h3>
            <div className="lmcp-two-col">
              <label className="lmcp-field">
                <span>Report Type</span>
                <select
                  className="lmcp-select"
                  value={revType}
                  onChange={(e) => setRevType(e.target.value)}
                >
                  {Object.values(REVIEW_QUEUE_TYPE).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lmcp-field">
                <span>Target Rule ID (optional)</span>
                <input
                  type="text"
                  className="lmcp-input"
                  value={revTargetRuleId}
                  onChange={(e) => setRevTargetRuleId(e.target.value)}
                  placeholder="e.g. local-up-varanasi-stale-link"
                />
              </label>
            </div>
            <label className="lmcp-field">
              <span>Summary of Issue or Correction</span>
              <textarea
                rows={2}
                className="lmcp-textarea"
                value={revSummary}
                onChange={(e) => setRevSummary(e.target.value)}
              />
            </label>
            <label className="lmcp-field">
              <span>Proposed Official Government URL (http/https only)</span>
              <input
                type="url"
                className="lmcp-input"
                value={revUrl}
                onChange={(e) => setRevUrl(e.target.value)}
                placeholder="https://vaad.up.nic.in/"
              />
            </label>
            <button type="submit" className="lmcp-btn lmcp-btn--primary">
              Submit to Human Review Queue
            </button>
          </form>

          <div className="lmcp-card">
            <h3>Reviewer Resolution Controls</h3>
            <div className="lmcp-two-col">
              <label className="lmcp-field">
                <span>Acting Role</span>
                <select
                  aria-label="Acting Reviewer Role"
                  className="lmcp-select"
                  value={reviewerRole}
                  onChange={(e) => setReviewerRole(e.target.value)}
                >
                  <option value="citizen">citizen (read-only)</option>
                  {ALLOWED_REVIEWER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lmcp-field">
                <span>Mandatory Resolution Rationale</span>
                <input
                  type="text"
                  className="lmcp-input"
                  value={resolutionRationale}
                  onChange={(e) => setResolutionRationale(e.target.value)}
                  placeholder="e.g. Confirmed updated official portal URL and gazette date."
                />
              </label>
            </div>
          </div>

          <div className="lmcp-stack" data-testid="review-queue-list">
            {store.reviewQueue.map((item) => (
              <article key={item.id} className="lmcp-card">
                <div className="lmcp-card-top">
                  <div>
                    <span className="lmcp-badge lmcp-badge--tier">{item.type}</span>
                    <span className="lmcp-badge">{item.status}</span>
                    {item.state && <span className="lmcp-badge">{item.state}</span>}
                  </div>
                  {item.status === REVIEW_QUEUE_STATUS.PENDING_REVIEW && (
                    <div className="lmcp-btn-row">
                      <button
                        type="button"
                        className="lmcp-btn lmcp-btn--sm lmcp-btn--primary"
                        onClick={() =>
                          handleResolveReview(item.id, REVIEW_QUEUE_STATUS.RESOLVED_ACCEPTED, true)
                        }
                      >
                        Accept &amp; Mark Verified
                      </button>
                      <button
                        type="button"
                        className="lmcp-btn lmcp-btn--sm"
                        onClick={() =>
                          handleResolveReview(item.id, REVIEW_QUEUE_STATUS.RESOLVED_REJECTED, false)
                        }
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
                <p>{item.summary}</p>
                {item.resolutionRationale && (
                  <p className="lmcp-muted">
                    <strong>Resolution ({item.resolvedByRole}):</strong> {item.resolutionRationale}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
