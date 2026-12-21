import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALLOWED_RETENTION_DAYS,
  COUNTRY_PAIR_MODELS,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RETENTION_DAYS,
  DESTINATION_PRESENCE_BANDS,
  EVIDENCE_STATUS,
  FINANCIAL_YEAR_OPTIONS,
  FRESHNESS_STATUS,
  INDIA_PRESENCE_BANDS,
  INDIAN_STATE_MODELS,
  MAX_NOTE_LENGTH,
  MAX_TIMELINE_NOTE_LENGTH,
  PATHWAY_TYPE_LABELS,
  RULE_LAYERS,
  RULE_LAYER_LABELS,
  SHARE_SCOPES,
  TAX_CATEGORIES,
  TAX_CATEGORY_MODELS,
  UI_COPY,
  WORKFLOW_STATES,
} from '../data/overseasTaxResidencyData';
import {
  ALLOWED_REVIEWER_ROLES,
  OverseasTaxReviewStore,
  buildExportableTimeline,
  buildPublicShareUrlQueryString,
  buildSafeAuditMetadata,
  evaluateShareGrantAccess,
  exportTimelineJson,
  exportTimelineMarkdown,
  getSourceVersionHistory,
  routeTaxResidencyNavigator,
  safeHttpUrl,
  validateNoCredentialsOrSensitiveData,
} from '../services/overseasTaxResidencyService';
import {
  getTaxNavigatorConsent,
  issueTaxShareGrant,
  loadTaxNavigatorProgress,
  revokeAllTaxNavigatorDataAndPurge,
  revokeTaxShareGrant,
  saveTaxNavigatorProgress,
  setTaxNavigatorConsent,
} from '../services/overseasTaxResidencyStorage';
import { purgeCitizenStorageOnConsentWithdrawal } from '../services/sensitiveStorageGuardService';
import { useOptionalAuth } from '../context/AuthContext';
import './OverseasTaxResidencyPage.css';

const TABS = [
  { id: 'explorer', label: '4-Layer Explorer & Prompts' },
  { id: 'checklists', label: 'Income & FTC Checklists' },
  { id: 'timeline', label: 'Timeline & Escalation' },
  { id: 'glossary', label: 'Plain-Language Glossary' },
  { id: 'sources', label: 'Sources & Reviewer Notes' },
  { id: 'privacy', label: 'Save / Resume & Privacy' },
];

const TAX_CATEGORY_OPTIONS = [
  { id: TAX_CATEGORIES.ALL_CATEGORIES, label: 'All Income & Residency Categories' },
  ...Object.values(TAX_CATEGORY_MODELS).map((m) => ({ id: m.id, label: m.label })),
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

function freshnessBadgeClass(freshness) {
  if (!freshness || freshness.suppressed) return 'otr-badge otr-badge--danger';
  if (freshness.status === FRESHNESS_STATUS.EXPIRING_SOON) return 'otr-badge otr-badge--warn';
  return 'otr-badge otr-badge--verified';
}

function renderRuleCard(rule, plainLanguage, lowBandwidthMode) {
  const { freshness, sourceCitation, authority, pathwayMeta } = rule;
  const officialUrl = safeHttpUrl(sourceCitation?.canonicalUrl);

  return (
    <article
      key={rule.id}
      className={`otr-card ${rule.suppressed ? 'otr-card--suppressed' : ''}`}
      data-testid={`rule-card-${rule.id}`}
    >
      <div className="otr-card-top">
        <h4>{rule.title}</h4>
        <div className="otr-badges">
          <span className={freshnessBadgeClass(freshness)}>
            {rule.suppressed
              ? `WITHHELD (${freshness.status})`
              : `${freshness.status} · Verified ${sourceCitation?.lastVerifiedAt}`}
          </span>
          <span className="otr-badge otr-badge--pathway">{pathwayMeta?.label}</span>
          {authority && !authority.isStatutoryAuthority ? (
            <span className="otr-badge otr-badge--policy">Non-Statutory Policy</span>
          ) : null}
        </div>
      </div>

      <p>{plainLanguage ? rule.plainLanguage : rule.statutoryDetail}</p>

      {!lowBandwidthMode ? (
        <p className="otr-boundary-note">
          <strong>Boundary ({pathwayMeta?.label}):</strong> {pathwayMeta?.boundary}
        </p>
      ) : null}

      <div
        className={`otr-guidance-box ${rule.suppressed ? 'otr-guidance-box--suppressed' : ''}`}
        data-testid={`actionable-${rule.id}`}
      >
        {rule.suppressed ? (
          <p>
            <strong>Guidance Suppressed:</strong> {freshness.staleWarning} Open the official source below directly.
          </p>
        ) : (
          <p>
            <strong>Next Preparation Check:</strong> {rule.actionableGuidance}
          </p>
        )}
      </div>

      {(rule.uncertainties || []).length > 0 ? (
        <ul className="otr-uncertainty-list">
          {rule.uncertainties.map((item) => (
            <li key={item}>
              <strong>Flagged uncertainty:</strong> {item}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="otr-source-meta">
        <span>
          <strong>Authority:</strong> {sourceCitation?.issuingAuthority || authority?.name}
        </span>
        <span>
          <strong>Effective:</strong> {sourceCitation?.effectiveDate || 'Not stated'}
        </span>
        <span>
          <strong>Last Verified:</strong> {sourceCitation?.lastVerifiedAt || 'Unknown'}
        </span>
        {officialUrl ? (
          <a href={officialUrl} target="_blank" rel="noopener noreferrer">
            Official Primary Source ↗
          </a>
        ) : (
          <span>Official link unavailable</span>
        )}
      </div>
    </article>
  );
}

export default function OverseasTaxResidencyPage({
  reviewStore = new OverseasTaxReviewStore(),
  storage = browserStorage(),
  initialOnline,
  initialPairId = 'IN-US',
  initialStateCode = 'NONE',
  initialCategory = TAX_CATEGORIES.ALL_CATEGORIES,
  initialPlainLanguage = true,
  initialLowBandwidth = false,
  initialReferenceDate = DEFAULT_REFERENCE_DATE,
  initialError = '',
}) {
  const auth = useOptionalAuth();
  const actorId = auth?.user?.id || auth?.user?.email || 'citizen_anon';

  const [liveOnline, setLiveOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setLiveOnline(true);
    const onOffline = () => setLiveOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);
  const isOnline = initialOnline !== undefined ? Boolean(initialOnline) : liveOnline;

  const [initialLoaded] = useState(() => loadTaxNavigatorProgress({ storage, actorId }));
  const [pairId, setPairId] = useState(() => initialLoaded.data?.pairId || initialPairId);
  const [stateCode, setStateCode] = useState(() => initialLoaded.data?.stateCode || initialStateCode);
  const [taxCategory, setTaxCategory] = useState(() => initialLoaded.data?.taxCategory || initialCategory);
  const [financialYear, setFinancialYear] = useState(
    () => initialLoaded.data?.financialYear || FINANCIAL_YEAR_OPTIONS[0].id
  );
  const [indiaPresenceBand, setIndiaPresenceBand] = useState(
    () => initialLoaded.data?.indiaPresenceBand || 'UNSURE'
  );
  const [destinationPresenceBand, setDestinationPresenceBand] = useState(
    () => initialLoaded.data?.destinationPresenceBand || 'UNSURE'
  );
  const [indiaDaysInput, setIndiaDaysInput] = useState('');
  const [destinationDaysInput, setDestinationDaysInput] = useState('');
  const [tieBreakerUncertain, setTieBreakerUncertain] = useState(
    () => Boolean(initialLoaded.data?.tieBreakerUncertain)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [plainLanguage, setPlainLanguage] = useState(Boolean(initialPlainLanguage));
  const [lowBandwidthMode, setLowBandwidthMode] = useState(Boolean(initialLowBandwidth));
  const [pageError, setPageError] = useState(initialError);
  const [activeTab, setActiveTab] = useState('explorer');
  const tabRefs = useRef([]);

  const [sourceRevision, setSourceRevision] = useState(0);
  const [checklistProgress, setChecklistProgress] = useState(
    () => initialLoaded.data?.checklistProgress || {}
  );
  const [evidenceStatuses, setEvidenceStatuses] = useState(
    () => initialLoaded.data?.evidenceStatuses || {}
  );
  const [customMilestones, setCustomMilestones] = useState(
    () => initialLoaded.data?.customMilestones || []
  );
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneWindow, setNewMilestoneWindow] = useState('');
  const [prepNotes, setPrepNotes] = useState(() => initialLoaded.data?.prepNotes || '');

  const [consentState, setConsentState] = useState(() => initialLoaded.consent);
  const [retentionDays, setRetentionDays] = useState(
    () => initialLoaded.consent?.retentionDays || DEFAULT_RETENTION_DAYS
  );
  const [shareOptIn, setShareOptIn] = useState(() => Boolean(initialLoaded.consent?.shareOptIn));
  const [shareGrants, setShareGrants] = useState(() => initialLoaded.data?.shareGrants || []);
  const [shareScope, setShareScope] = useState(SHARE_SCOPES.CHECKLIST_ONLY);
  const [shareTtlHours, setShareTtlHours] = useState(24);

  const [selectedReviewSourceId, setSelectedReviewSourceId] = useState('src-de-bzst-stale');
  const [reviewerRole, setReviewerRole] = useState('tax_reviewer');
  const [reviewerNoteInput, setReviewerNoteInput] = useState('');

  const [statusMessage, setStatusMessage] = useState('');
  const [validationError, setValidationError] = useState('');

  const currentSources = useMemo(() => {
    void sourceRevision;
    return reviewStore.getAllSources();
  }, [reviewStore, sourceRevision]);

  const routed = useMemo(
    () =>
      routeTaxResidencyNavigator({
        pairId,
        stateCode,
        taxCategory,
        financialYear,
        indiaPresenceBand,
        destinationPresenceBand,
        indiaDaysInput,
        destinationDaysInput,
        tieBreakerUncertain,
        searchQuery,
        isOnline,
        referenceDate: initialReferenceDate,
        sourceRegistry: currentSources,
        errorMessage: pageError,
      }),
    [
      pairId,
      stateCode,
      taxCategory,
      financialYear,
      indiaPresenceBand,
      destinationPresenceBand,
      indiaDaysInput,
      destinationDaysInput,
      tieBreakerUncertain,
      searchQuery,
      isOnline,
      initialReferenceDate,
      currentSources,
      pageError,
    ]
  );

  const safeShareUrlQuery = useMemo(
    () =>
      buildPublicShareUrlQueryString({
        pair: pairId,
        state: stateCode,
        cat: taxCategory,
        fy: financialYear,
        lowBw: lowBandwidthMode ? '1' : '',
        plain: plainLanguage ? '1' : '0',
        tab: activeTab,
      }),
    [pairId, stateCode, taxCategory, financialYear, lowBandwidthMode, plainLanguage, activeTab]
  );

  const safeAuditPreview = useMemo(
    () =>
      buildSafeAuditMetadata({
        action: 'NAVIGATOR_ROUTE',
        pairId: routed.pairModel.id,
        stateCode: routed.stateModel.code,
        taxCategory,
        workflowState: routed.workflowState,
      }),
    [routed.pairModel.id, routed.stateModel.code, taxCategory, routed.workflowState]
  );

  const handleTabKeyDown = (index, event) => {
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    if (next !== null) {
      event.preventDefault();
      setActiveTab(TABS[next].id);
      tabRefs.current[next]?.focus();
    }
  };

  const handleConsentToggle = (granted) => {
    setValidationError('');
    if (!granted) {
      revokeAllTaxNavigatorDataAndPurge({ storage, actorId });
      purgeCitizenStorageOnConsentWithdrawal(storage);
      setConsentState(getTaxNavigatorConsent({ storage, actorId }));
      setShareGrants([]);
      setStatusMessage('Storage consent revoked and all saved local navigator data purged.');
      return;
    }
    const res = setTaxNavigatorConsent({
      granted: true,
      shareOptIn,
      retentionDays,
      storage,
      actorId,
    });
    setConsentState(res.consent);
    setStatusMessage(`Local save consent enabled (${retentionDays}-day retention).`);
  };

  const handleSaveProgress = () => {
    setValidationError('');
    const result = saveTaxNavigatorProgress({
      userData: {
        pairId,
        stateCode,
        taxCategory,
        financialYear,
        indiaPresenceBand,
        destinationPresenceBand,
        tieBreakerUncertain,
        checklistProgress,
        evidenceStatuses,
        customMilestones,
        prepNotes,
        shareGrants,
      },
      storage,
      actorId,
    });
    if (!result.saved) {
      setValidationError(
        result.reason === 'CONSENT_REQUIRED'
          ? 'Opt-in storage consent is required before saving progress locally.'
          : result.reason === 'PROHIBITED_SENSITIVE_DATA'
            ? `Blocked prohibited sensitive identifiers (${(result.violations || []).join(', ')}). Remove PAN, Aadhaar, passport numbers, OTPs, passwords, emails, or phone numbers.`
            : (result.errors || ['Unable to save local progress.']).join(' ')
      );
      return;
    }
    setStatusMessage('Minimised checklist and timeline progress saved locally.');
  };

  const handleAddCustomMilestone = (event) => {
    event.preventDefault();
    setValidationError('');
    const cleanTitle = newMilestoneTitle.trim();
    if (!cleanTitle) {
      setValidationError('Enter a non-sensitive milestone title before adding.');
      return;
    }
    if (cleanTitle.length > MAX_TIMELINE_NOTE_LENGTH) {
      setValidationError(`Milestone title cannot exceed ${MAX_TIMELINE_NOTE_LENGTH} characters.`);
      return;
    }
    const check = validateNoCredentialsOrSensitiveData({
      title: cleanTitle,
      targetWindow: newMilestoneWindow,
    });
    if (!check.valid) {
      setValidationError(`Rejected prohibited sensitive data (${check.violations.join(', ')}).`);
      return;
    }
    setCustomMilestones((prev) => [
      ...prev,
      {
        id: `cm_${Date.now()}`,
        title: cleanTitle,
        targetWindow: newMilestoneWindow.trim() || 'Confirm date on official portal',
      },
    ]);
    setNewMilestoneTitle('');
    setNewMilestoneWindow('');
    setStatusMessage('Custom preparation milestone added to local session.');
  };

  const handleExport = (format) => {
    setValidationError('');
    try {
      const bundle = buildExportableTimeline({
        routedResult: routed,
        checklistProgress,
        evidenceStatuses,
        customMilestones,
        prepNotes,
      });
      if (format === 'json') {
        triggerDownload(
          `overseas-tax-timeline-${routed.pairModel.id}.json`,
          exportTimelineJson(bundle),
          'application/json;charset=utf-8'
        );
      } else {
        triggerDownload(
          `overseas-tax-timeline-${routed.pairModel.id}.md`,
          exportTimelineMarkdown(bundle),
          'text/markdown;charset=utf-8'
        );
      }
      setStatusMessage(`Exported ${format.toUpperCase()} preparation timeline.`);
    } catch (err) {
      setValidationError(err.message);
    }
  };

  const handleIssueShareGrant = () => {
    setValidationError('');
    const res = issueTaxShareGrant({
      scope: shareScope,
      ttlHours: shareTtlHours,
      storage,
      actorId,
    });
    if (!res.issued) {
      setValidationError(
        res.reason === 'SHARE_OPT_IN_REQUIRED'
          ? 'Enable consent-based sharing opt-in before generating a revocable share grant.'
          : 'Enable local storage consent and save progress before issuing a share grant.'
      );
      return;
    }
    setShareGrants(res.data?.shareGrants || []);
    setStatusMessage(`Issued revocable share grant (${res.grant.scope}, ${shareTtlHours}h TTL).`);
  };

  const handleRevokeGrant = (grantId) => {
    const res = revokeTaxShareGrant({ grantId, storage, actorId });
    if (res.revoked) {
      setShareGrants(res.data?.shareGrants || []);
      setStatusMessage(`Revoked share grant ${grantId}.`);
    }
  };

  const handleAppendReviewerNote = (event) => {
    event.preventDefault();
    setValidationError('');
    try {
      reviewStore.appendReviewerNote({
        sourceId: selectedReviewSourceId,
        reviewerRole,
        note: reviewerNoteInput,
        timestamp: initialReferenceDate,
      });
      setSourceRevision((n) => n + 1);
      setReviewerNoteInput('');
      setStatusMessage(`Reviewer note appended to ${selectedReviewSourceId}.`);
    } catch (err) {
      setValidationError(err.message);
    }
  };

  const handleReverifySource = () => {
    setValidationError('');
    try {
      reviewStore.markSourceReverified({
        sourceId: selectedReviewSourceId,
        reviewerRole,
        verifiedAt: initialReferenceDate,
        summary: 'Human reviewer confirmed canonical portal alignment.',
        clearConflicts: true,
      });
      setSourceRevision((n) => n + 1);
      setStatusMessage(`Marked ${selectedReviewSourceId} as verified on ${initialReferenceDate}.`);
    } catch (err) {
      setValidationError(err.message);
    }
  };

  const selectedSourceObject = currentSources[selectedReviewSourceId];
  const selectedSourceHistory = getSourceVersionHistory(selectedSourceObject);

  const renderLayerSection = (layerKey, rules, emptyMessage) => {
    const meta = RULE_LAYER_LABELS[layerKey];
    return (
      <section
        key={layerKey}
        className="otr-layer-section"
        data-testid={`layer-${layerKey}`}
        aria-label={meta.title}
      >
        <div className="otr-layer-heading">
          <h3>{meta.title}</h3>
          <span>{rules.length} item(s)</span>
        </div>
        <p className="otr-layer-desc">{meta.description}</p>
        {rules.length === 0 ? (
          <div className="otr-empty-layer" data-testid={`empty-${layerKey}`}>
            <p>{emptyMessage}</p>
          </div>
        ) : (
          <div className="otr-cards-grid">
            {rules.map((rule) => renderRuleCard(rule, plainLanguage, lowBandwidthMode))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className={`otr-page ${lowBandwidthMode ? 'otr-low-bw' : ''}`}>
      <div className="otr-container">
        <header className="otr-header">
          <span className="otr-eyebrow">{UI_COPY.pageEyebrow}</span>
          <h1>{UI_COPY.pageTitle}</h1>
          <p className="otr-subtitle">{UI_COPY.pageSubtitle}</p>

          <div className="otr-toolbar" role="group" aria-label="Workspace display and connectivity controls">
            <span
              className={`otr-pill ${isOnline ? 'otr-pill--online' : 'otr-pill--offline'}`}
              data-testid="network-status-pill"
            >
              {isOnline ? 'Online' : 'Offline (Cached Reference Pack)'}
            </span>
            <span className="otr-pill otr-pill--state" data-testid="workflow-state-pill">
              State: {routed.workflowState}
            </span>

            <label className="otr-inline-toggle" htmlFor="otr-plain-toggle">
              <input
                id="otr-plain-toggle"
                type="checkbox"
                checked={plainLanguage}
                onChange={(e) => setPlainLanguage(e.target.checked)}
              />
              Plain-Language Mode
            </label>

            <label className="otr-inline-toggle" htmlFor="otr-lowbw-toggle">
              <input
                id="otr-lowbw-toggle"
                type="checkbox"
                checked={lowBandwidthMode}
                onChange={(e) => setLowBandwidthMode(e.target.checked)}
              />
              Low-Bandwidth Mode
            </label>

            <button
              type="button"
              className="otr-btn otr-btn--secondary"
              onClick={() => {
                if (typeof window !== 'undefined' && typeof window.print === 'function') {
                  window.print();
                }
              }}
            >
              Print Checklist
            </button>
          </div>
        </header>

        <section className="otr-guardrails" aria-label="Scope, accuracy, and privacy guardrails">
          <div className="otr-alert otr-alert--guardrail">
            <strong>Non-Determination &amp; Non-Filing Guarantee:</strong> {routed.nonDeterminationNotice}{' '}
            {routed.nonFilingNotice}
          </div>
          <div className="otr-alert otr-alert--privacy">
            <strong>Zero-Credential &amp; Data-Minimisation Policy:</strong> {routed.privacyNotice}
          </div>

          {routed.workflowState === WORKFLOW_STATES.ERROR ? (
            <div className="otr-alert otr-alert--error" role="alert" data-testid="banner-ERROR">
              <strong>Error State:</strong> {routed.statusBanner}{' '}
              <button
                type="button"
                className="otr-btn otr-btn--secondary"
                onClick={() => setPageError('')}
              >
                Recover Workspace
              </button>
            </div>
          ) : (
            <div
              className={`otr-alert ${
                routed.workflowState === WORKFLOW_STATES.READY
                  ? 'otr-alert--info'
                  : 'otr-alert--warning'
              }`}
              role="status"
              aria-live="polite"
              data-testid={`banner-${routed.workflowState}`}
            >
              <strong>Status ({routed.workflowState}):</strong> {routed.statusBanner}
            </div>
          )}

          {validationError ? (
            <div className="otr-alert otr-alert--error" role="alert" data-testid="validation-alert">
              {validationError}
            </div>
          ) : null}

          {statusMessage ? (
            <div className="otr-alert otr-alert--privacy" role="status" aria-live="polite">
              {statusMessage}
            </div>
          ) : null}
        </section>

        <section className="otr-filters-panel" aria-label="Country pair and residency-day prompt filters">
          <div className="otr-form-grid">
            <div className="otr-field">
              <label htmlFor="otr-pair-select">Country Pair (India &amp; Destination)</label>
              <select
                id="otr-pair-select"
                value={pairId}
                onChange={(e) => setPairId(e.target.value)}
              >
                {Object.values(COUNTRY_PAIR_MODELS).map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    {cp.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="otr-field">
              <label htmlFor="otr-state-select">Indian State / UT (Ancillary Property &amp; Attestation)</label>
              <select
                id="otr-state-select"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
              >
                {Object.values(INDIAN_STATE_MODELS).map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="otr-field">
              <label htmlFor="otr-category-select">Tax / Document Category</label>
              <select
                id="otr-category-select"
                value={taxCategory}
                onChange={(e) => setTaxCategory(e.target.value)}
              >
                {TAX_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="otr-field">
              <label htmlFor="otr-fy-select">Indian Financial Year</label>
              <select
                id="otr-fy-select"
                value={financialYear}
                onChange={(e) => setFinancialYear(e.target.value)}
              >
                {FINANCIAL_YEAR_OPTIONS.map((fy) => (
                  <option key={fy.id} value={fy.id}>
                    {fy.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="otr-field">
              <label htmlFor="otr-search-input">Filter Rules &amp; Sources (Non-PII)</label>
              <input
                id="otr-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g., Form 67, TRC, Section 6, SRT, 15CA"
              />
            </div>

            <div className="otr-field">
              <label htmlFor="otr-india-band">India Physical-Presence Band (Prompt Only)</label>
              <select
                id="otr-india-band"
                value={indiaPresenceBand}
                onChange={(e) => setIndiaPresenceBand(e.target.value)}
              >
                {INDIA_PRESENCE_BANDS.map((band) => (
                  <option key={band.id} value={band.id}>
                    {band.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="otr-field">
              <label htmlFor="otr-dest-band">Destination Physical-Presence Band (Prompt Only)</label>
              <select
                id="otr-dest-band"
                value={destinationPresenceBand}
                onChange={(e) => setDestinationPresenceBand(e.target.value)}
              >
                {DESTINATION_PRESENCE_BANDS.map((band) => (
                  <option key={band.id} value={band.id}>
                    {band.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="otr-field">
              <label htmlFor="otr-india-days">Optional India Days Log (0–366)</label>
              <input
                id="otr-india-days"
                type="text"
                inputMode="numeric"
                value={indiaDaysInput}
                onChange={(e) => setIndiaDaysInput(e.target.value)}
                placeholder="Optional day count (no conclusion drawn)"
              />
            </div>

            <div className="otr-field">
              <label htmlFor="otr-dest-days">Optional Destination Days Log (0–366)</label>
              <input
                id="otr-dest-days"
                type="text"
                inputMode="numeric"
                value={destinationDaysInput}
                onChange={(e) => setDestinationDaysInput(e.target.value)}
                placeholder="Optional day count (no conclusion drawn)"
              />
            </div>
          </div>

          <div className="otr-prompt-footer">
            <label className="otr-inline-toggle" htmlFor="otr-tiebreaker-check">
              <input
                id="otr-tiebreaker-check"
                type="checkbox"
                checked={tieBreakerUncertain}
                onChange={(e) => setTieBreakerUncertain(e.target.checked)}
              />
              Flag dual-residency / Article 4 tie-breaker uncertainty for CA/CPA review
            </label>

            <button
              type="button"
              className="otr-btn otr-btn--secondary"
              onClick={() => {
                setSearchQuery('');
                setTaxCategory(TAX_CATEGORIES.ALL_CATEGORIES);
                setStateCode('NONE');
              }}
            >
              Reset Search &amp; Category Filters
            </button>
          </div>

          {!routed.dayValidation.valid ? (
            <div className="otr-alert otr-alert--error" role="alert" data-testid="day-validation-alert">
              {routed.dayValidation.errors.join(' ')}
            </div>
          ) : null}
        </section>

        <nav className="otr-tabs" role="tablist" aria-label="Tax residency navigator sections">
          {TABS.map((tab, idx) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`otr-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`otr-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              className={`otr-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(idx, e)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <main id="otr-main-workspace">
          {activeTab === 'explorer' ? (
            <section
              id="otr-panel-explorer"
              role="tabpanel"
              aria-labelledby="otr-tab-explorer"
              className="otr-panel"
            >
              <div className="otr-corridor-summary" data-testid="corridor-summary">
                <h2>{routed.pairModel.label}</h2>
                <p>
                  <strong>Treaty Instrument:</strong> {routed.pairModel.treatyTitle}
                  {routed.pairModel.treatyEffectiveDate
                    ? ` (Effective ${routed.pairModel.treatyEffectiveDate})`
                    : ''}
                </p>
                <p>{routed.pairModel.destinationTaxYearNote}</p>
                <p>
                  <strong>Financial Year Context:</strong> {routed.fyModel.note}
                </p>
                <p>
                  <strong>State Scope Note ({routed.stateModel.name}):</strong> {routed.stateModel.scopeNote}
                </p>
              </div>

              {routed.residencyPromptGuidance ? (
                <div className="otr-prompts-box" data-testid="residency-prompts-box">
                  <h3>Residency-Day Prompt Guidance (Non-Determinative)</h3>
                  <p>{routed.residencyPromptGuidance.disclaimer}</p>
                  <ul>
                    <li>
                      <strong>India Prompt:</strong> {routed.residencyPromptGuidance.indiaPrompt}
                    </li>
                    <li>
                      <strong>Destination Prompt:</strong> {routed.residencyPromptGuidance.destinationPrompt}
                    </li>
                    <li>
                      <strong>Flagged Uncertainties ({routed.uncertaintyFlags.length}):</strong>{' '}
                      {routed.uncertaintyFlags.length
                        ? routed.uncertaintyFlags.join(', ')
                        : 'None active in current prompt selections.'}
                    </li>
                  </ul>
                </div>
              ) : null}

              {routed.conflicts.length > 0 ? (
                <div className="otr-alert otr-alert--error" role="alert" data-testid="conflict-panel">
                  <strong>Conflicting-Source Alert:</strong>
                  <ul>
                    {routed.conflicts.map((c) => (
                      <li key={`${c.sourceAId}-${c.sourceBId}`}>
                        {c.sourceATitle} vs {c.sourceBTitle}: {c.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="otr-pathway-summary" data-testid="pathway-distinction">
                <h3>Pathway Separation: Authentication vs Filing vs Professional Advice</h3>
                <div className="otr-pathway-grid">
                  <div>
                    <h4>{PATHWAY_TYPE_LABELS.AUTHENTICATION_PATHWAY.label}</h4>
                    <p>{PATHWAY_TYPE_LABELS.AUTHENTICATION_PATHWAY.boundary}</p>
                    <span>{routed.pathwayBreakdown.authenticationPathways.length} item(s)</span>
                  </div>
                  <div>
                    <h4>{PATHWAY_TYPE_LABELS.FILING_REQUIREMENT.label}</h4>
                    <p>{PATHWAY_TYPE_LABELS.FILING_REQUIREMENT.boundary}</p>
                    <span>{routed.pathwayBreakdown.filingRequirements.length} item(s)</span>
                  </div>
                  <div>
                    <h4>{PATHWAY_TYPE_LABELS.PROFESSIONAL_ADVICE.label}</h4>
                    <p>{PATHWAY_TYPE_LABELS.PROFESSIONAL_ADVICE.boundary}</p>
                    <span>{routed.pathwayBreakdown.professionalAdvice.length} item(s)</span>
                  </div>
                </div>
              </div>

              {renderLayerSection(
                RULE_LAYERS.INDIAN_CENTRAL_RULES,
                routed.layers.indianCentralRules,
                'No Indian central rules matched your current search or category filter.'
              )}
              {renderLayerSection(
                RULE_LAYERS.INDIAN_STATE_PROCEDURES,
                routed.layers.indianStateProcedures,
                routed.stateModel.supported
                  ? 'No state-specific property/attestation cards matched this filter. Income tax remains strictly Central.'
                  : 'Unsupported/unlisted Indian state portal: verify your state Revenue/IGR website directly. Income tax remains strictly Central.'
              )}
              {renderLayerSection(
                RULE_LAYERS.DESTINATION_COUNTRY_LAW,
                routed.layers.destinationCountryLaw,
                routed.pairModel.supportStatus === 'UNSUPPORTED'
                  ? 'Destination jurisdiction is not in the curated rule pack. Zero destination rules are fabricated—check CBDT DTAA / Section 91 portals and consult a cross-border CPA/CA.'
                  : 'No destination-country law rules matched your current search or category filter.'
              )}
              {renderLayerSection(
                RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
                routed.layers.privateProviderPolicies,
                'No private-provider policy notes matched your current filter.'
              )}
            </section>
          ) : null}

          {activeTab === 'checklists' ? (
            <section
              id="otr-panel-checklists"
              role="tabpanel"
              aria-labelledby="otr-tab-checklists"
              className="otr-panel"
            >
              <h2>Income-Category &amp; Foreign Tax Credit (FTC) Documentation Checklist</h2>
              <p>
                Prepare records locally before logging into official government portals. Checking items here does NOT
                file returns or certify eligibility.
              </p>

              <ul className="otr-checklist">
                {routed.checklists.map((item) => (
                  <li key={item.id} className="otr-checklist-item">
                    <label htmlFor={`chk-${item.id}`}>
                      <input
                        id={`chk-${item.id}`}
                        type="checkbox"
                        checked={Boolean(checklistProgress[item.id])}
                        onChange={(e) =>
                          setChecklistProgress((prev) => ({
                            ...prev,
                            [item.id]: e.target.checked,
                          }))
                        }
                      />
                      <span>
                        <strong>{item.title}</strong> — {item.detail}{' '}
                        <em>({PATHWAY_TYPE_LABELS[item.pathwayType]?.label})</em>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>

              <h3>Foreign Tax Credit (Rule 128 · Form 67) &amp; TRC Sequence</h3>
              <ol className="otr-ftc-list">
                {routed.ftcDocumentation.map((doc) => (
                  <li key={doc.id}>
                    <strong>{doc.documentName}</strong> ({doc.authoritySource}) — {doc.purpose}{' '}
                    <span>Note: {doc.note}</span>
                  </li>
                ))}
              </ol>

              <h3>Supporting Evidence Readiness Tracker (No File Uploads)</h3>
              <div className="otr-evidence-grid">
                {routed.evidenceCatalog.map((ev) => (
                  <div key={ev.id} className="otr-card">
                    <h4>{ev.title}</h4>
                    <p>{ev.purpose}</p>
                    <p className="otr-boundary-note">{ev.sensitiveWarning}</p>
                    <label htmlFor={`ev-status-${ev.id}`}>
                      Preparation Status
                      <select
                        id={`ev-status-${ev.id}`}
                        value={evidenceStatuses[ev.id] || EVIDENCE_STATUS.NOT_STARTED}
                        onChange={(e) =>
                          setEvidenceStatuses((prev) => ({
                            ...prev,
                            [ev.id]: e.target.value,
                          }))
                        }
                      >
                        {Object.values(EVIDENCE_STATUS).map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {activeTab === 'timeline' ? (
            <section
              id="otr-panel-timeline"
              role="tabpanel"
              aria-labelledby="otr-tab-timeline"
              className="otr-panel"
            >
              <h2>Exportable Preparation Timeline &amp; Professional Escalation</h2>
              <p>
                Organise non-binding compliance sequence milestones and export as JSON or Markdown. Always confirm exact
                statutory due dates on CBDT and destination tax authority portals.
              </p>

              <div className="otr-export-bar">
                <button
                  type="button"
                  className="otr-btn otr-btn--primary"
                  onClick={() => handleExport('json')}
                >
                  Download Timeline (JSON)
                </button>
                <button
                  type="button"
                  className="otr-btn otr-btn--secondary"
                  onClick={() => handleExport('md')}
                >
                  Download Timeline (Markdown)
                </button>
              </div>

              <ol className="otr-timeline-list">
                {routed.timelineTemplates.map((step) => (
                  <li key={step.id} className="otr-card">
                    <strong>{step.phase}:</strong> {step.title}
                    <div className="otr-source-meta">
                      <span>Timing: {step.timingGuidance}</span>
                      <span>Authority: {step.authorityRef}</span>
                    </div>
                  </li>
                ))}
                {customMilestones.map((cm) => (
                  <li key={cm.id} className="otr-card">
                    <strong>Custom Preparation Step:</strong> {cm.title} ({cm.targetWindow})
                    <button
                      type="button"
                      className="otr-btn otr-btn--secondary"
                      onClick={() =>
                        setCustomMilestones((prev) => prev.filter((item) => item.id !== cm.id))
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ol>

              <form className="otr-subform" onSubmit={handleAddCustomMilestone}>
                <h3>Add Non-Sensitive Preparation Milestone</h3>
                <div className="otr-form-grid">
                  <div className="otr-field">
                    <label htmlFor="otr-milestone-title">Milestone Title (No PII)</label>
                    <input
                      id="otr-milestone-title"
                      type="text"
                      value={newMilestoneTitle}
                      onChange={(e) => setNewMilestoneTitle(e.target.value)}
                      placeholder="e.g., Request HMRC Certificate of Residence"
                    />
                  </div>
                  <div className="otr-field">
                    <label htmlFor="otr-milestone-window">Target Window</label>
                    <input
                      id="otr-milestone-window"
                      type="text"
                      value={newMilestoneWindow}
                      onChange={(e) => setNewMilestoneWindow(e.target.value)}
                      placeholder="e.g., Before Indian ITR filing"
                    />
                  </div>
                </div>
                <button type="submit" className="otr-btn otr-btn--primary">
                  Add Milestone
                </button>
              </form>

              <h3>When to Escalate to Qualified Tax Professionals (CA / CPA)</h3>
              <div className="otr-cards-grid">
                {routed.escalationTriggers.map((esc) => (
                  <article key={esc.id} className="otr-card">
                    <h4>{esc.trigger}</h4>
                    <p>
                      <strong>Recommended Specialist:</strong> {esc.recommendedSpecialist}
                    </p>
                    <ul>
                      {esc.questionsToPrepare.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {activeTab === 'glossary' ? (
            <section
              id="otr-panel-glossary"
              role="tabpanel"
              aria-labelledby="otr-tab-glossary"
              className="otr-panel"
            >
              <h2>Plain-Language Tax Residency &amp; DTAA Glossary</h2>
              <dl className="otr-glossary-list">
                {routed.glossary.map((entry) => (
                  <div key={entry.term} className="otr-card">
                    <dt>{entry.term}</dt>
                    <dd>{entry.plainLanguage}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {activeTab === 'sources' ? (
            <section
              id="otr-panel-sources"
              role="tabpanel"
              aria-labelledby="otr-tab-sources"
              className="otr-panel"
            >
              <h2>Source Registry, Version History &amp; Reviewer Notes</h2>
              <div className="otr-field">
                <label htmlFor="otr-review-source-select">Inspect Official Source Record</label>
                <select
                  id="otr-review-source-select"
                  value={selectedReviewSourceId}
                  onChange={(e) => setSelectedReviewSourceId(e.target.value)}
                >
                  {Object.values(currentSources).map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.title} ({src.lastVerifiedAt})
                    </option>
                  ))}
                </select>
              </div>

              {selectedSourceObject ? (
                <div className="otr-card" data-testid="source-history-panel">
                  <h3>{selectedSourceObject.title}</h3>
                  <p>
                    <strong>Issuing Authority:</strong> {selectedSourceObject.issuingAuthority} ·{' '}
                    <strong>Reviewer Status:</strong> {selectedSourceObject.reviewerStatus}
                  </p>
                  <h4>Version History</h4>
                  <ul>
                    {selectedSourceHistory.versions.map((ver) => (
                      <li key={`${ver.version}-${ver.verifiedAt}`}>
                        v{ver.version} (Verified {ver.verifiedAt}, Effective {ver.effectiveDate}): {ver.summary}
                      </li>
                    ))}
                  </ul>
                  <h4>Reviewer Notes</h4>
                  <ul>
                    {selectedSourceHistory.reviewerNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <form className="otr-subform" onSubmit={handleAppendReviewerNote}>
                <h3>Maintainer Review Queue Controls</h3>
                <div className="otr-form-grid">
                  <div className="otr-field">
                    <label htmlFor="otr-reviewer-role">Reviewer Role</label>
                    <select
                      id="otr-reviewer-role"
                      value={reviewerRole}
                      onChange={(e) => setReviewerRole(e.target.value)}
                    >
                      {ALLOWED_REVIEWER_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="otr-field">
                    <label htmlFor="otr-reviewer-note">Add Reviewer Note (Non-PII)</label>
                    <input
                      id="otr-reviewer-note"
                      type="text"
                      value={reviewerNoteInput}
                      onChange={(e) => setReviewerNoteInput(e.target.value)}
                      placeholder="Document official circular or URL check"
                    />
                  </div>
                </div>
                <div className="otr-export-bar">
                  <button type="submit" className="otr-btn otr-btn--secondary">
                    Append Reviewer Note
                  </button>
                  <button
                    type="button"
                    className="otr-btn otr-btn--primary"
                    onClick={handleReverifySource}
                  >
                    Mark Source Verified ({initialReferenceDate})
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          {activeTab === 'privacy' ? (
            <section
              id="otr-panel-privacy"
              role="tabpanel"
              aria-labelledby="otr-tab-privacy"
              className="otr-panel"
            >
              <h2>Consent-Gated Save / Resume, Retention &amp; URL Privacy</h2>
              <p>
                Local persistence is <strong>disabled by default</strong> ({consentState.status}). Only non-identifying
                checklist progress, category selections, and minimised notes are stored after opt-in consent.
              </p>

              <div className="otr-form-grid">
                <div className="otr-field">
                  <label htmlFor="otr-retention-select">Retention Window</label>
                  <select
                    id="otr-retention-select"
                    value={retentionDays}
                    onChange={(e) => setRetentionDays(Number(e.target.value))}
                  >
                    {ALLOWED_RETENTION_DAYS.map((days) => (
                      <option key={days} value={days}>
                        {days} days (auto-purged on read after expiry)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="otr-field">
                  <label htmlFor="otr-prep-notes">
                    Minimised Preparation Notes (Max {MAX_NOTE_LENGTH} chars · Zero PII)
                  </label>
                  <textarea
                    id="otr-prep-notes"
                    rows={3}
                    maxLength={MAX_NOTE_LENGTH}
                    value={prepNotes}
                    onChange={(e) => setPrepNotes(e.target.value)}
                    placeholder="Record questions for your CA/CPA. Do not enter PAN, Aadhaar, passport numbers, OTPs, or emails."
                  />
                </div>
              </div>

              <div className="otr-prompt-footer">
                <label className="otr-inline-toggle" htmlFor="otr-share-optin">
                  <input
                    id="otr-share-optin"
                    type="checkbox"
                    checked={shareOptIn}
                    onChange={(e) => setShareOptIn(e.target.checked)}
                  />
                  Opt-in to revocable checklist/timeline sharing
                </label>
              </div>

              <div className="otr-export-bar">
                <button
                  type="button"
                  className="otr-btn otr-btn--primary"
                  onClick={() => handleConsentToggle(true)}
                >
                  Enable Opt-In Save Consent
                </button>
                <button
                  type="button"
                  className="otr-btn otr-btn--secondary"
                  onClick={handleSaveProgress}
                >
                  Save Progress Locally
                </button>
                <button
                  type="button"
                  className="otr-btn otr-btn--secondary"
                  onClick={() => {
                    const loaded = loadTaxNavigatorProgress({ storage, actorId });
                    setConsentState(loaded.consent);
                    if (!loaded.data) {
                      setStatusMessage('No active saved progress found.');
                      return;
                    }
                    setPairId(loaded.data.pairId);
                    setStateCode(loaded.data.stateCode);
                    setTaxCategory(loaded.data.taxCategory);
                    setFinancialYear(loaded.data.financialYear);
                    setIndiaPresenceBand(loaded.data.indiaPresenceBand);
                    setDestinationPresenceBand(loaded.data.destinationPresenceBand);
                    setTieBreakerUncertain(Boolean(loaded.data.tieBreakerUncertain));
                    setChecklistProgress(loaded.data.checklistProgress || {});
                    setEvidenceStatuses(loaded.data.evidenceStatuses || {});
                    setCustomMilestones(loaded.data.customMilestones || []);
                    setPrepNotes(loaded.data.prepNotes || '');
                    setShareGrants(loaded.data.shareGrants || []);
                    setStatusMessage('Resumed saved local progress.');
                  }}
                >
                  Resume Saved Progress
                </button>
                <button
                  type="button"
                  className="otr-btn otr-btn--danger"
                  onClick={() => handleConsentToggle(false)}
                >
                  Revoke Consent &amp; Purge Data
                </button>
              </div>

              <div className="otr-card">
                <h3>Consent-Based Revocable Sharing</h3>
                <div className="otr-form-grid">
                  <div className="otr-field">
                    <label htmlFor="otr-share-scope">Share Scope</label>
                    <select
                      id="otr-share-scope"
                      value={shareScope}
                      onChange={(e) => setShareScope(e.target.value)}
                    >
                      {Object.values(SHARE_SCOPES).map((sc) => (
                        <option key={sc} value={sc}>
                          {sc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="otr-field">
                    <label htmlFor="otr-share-ttl">Grant TTL (Hours, 1–168)</label>
                    <input
                      id="otr-share-ttl"
                      type="number"
                      min={1}
                      max={168}
                      value={shareTtlHours}
                      onChange={(e) => setShareTtlHours(Number(e.target.value))}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="otr-btn otr-btn--secondary"
                  onClick={handleIssueShareGrant}
                >
                  Create Time-Bounded Share Grant
                </button>

                {shareGrants.length > 0 ? (
                  <ul className="otr-checklist">
                    {shareGrants.map((g) => {
                      const access = evaluateShareGrantAccess(g);
                      return (
                        <li key={g.id} className="otr-checklist-item">
                          <span>
                            {g.id} · {g.scope} · Status: {access.status}
                          </span>
                          {access.allowed ? (
                            <button
                              type="button"
                              className="otr-btn otr-btn--danger"
                              onClick={() => handleRevokeGrant(g.id)}
                            >
                              Revoke Grant
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>

              <div className="otr-card" data-testid="sanitized-url-preview">
                <h3>Sanitized Public URL &amp; Telemetry Preview</h3>
                <p>
                  <strong>Allowed Public Query Parameters Only:</strong> <code>{safeShareUrlQuery || '(none)'}</code>
                </p>
                <p>
                  <strong>Redacted Analytics Metadata:</strong>{' '}
                  <code>{JSON.stringify(safeAuditPreview)}</code>
                </p>
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}
