import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALLOWED_RETENTION_DAYS,
  CHANNEL_LAYERS,
  CONSENT_STATUS,
  COUNTRY_MODELS,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RETENTION_DAYS,
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_MODELS,
  MAX_NOTE_LENGTH,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPES,
  SHARE_SCOPES,
  WORKFLOW_STATES,
} from '../data/crossBorderScamGuideData';
import {
  ALLOWED_REVIEWER_ROLES,
  buildPrintableSummary,
  buildPublicShareQueryString,
  buildSafeAnalyticsEvent,
  createChronologyEntry,
  crossBorderScamSourceReviewStore,
  exportTimelineJson,
  exportTimelineMarkdown,
  safeRouteCrossBorderScamGuidance,
  sortChronologyEntries,
  validateNoProhibitedSecretsOrPII,
} from '../services/crossBorderScamGuideService';
import {
  getCrossBorderScamConsent,
  issueStoredShareGrant,
  loadCrossBorderScamUserData,
  revokeAllCrossBorderScamDataAndPurge,
  revokeStoredShareGrant,
  saveCrossBorderScamUserData,
  setCrossBorderScamConsent,
} from '../services/crossBorderScamGuideStorage';
import { purgeCitizenStorageOnConsentWithdrawal } from '../services/sensitiveStorageGuardService';
import { useOptionalAuth } from '../context/AuthContext';
import './CrossBorderScamGuidePage.css';

const TAB_IDS = ['channels', 'evidence', 'glossary', 'privacy', 'review'];

const TAB_LABELS = {
  channels: 'Reporting Channels & Jurisdiction',
  evidence: 'Evidence Checklist & Chronology',
  glossary: 'Plain-Language Guide & Glossary',
  privacy: 'Save / Resume & Privacy',
  review: 'Source Freshness & Review Queue',
};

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
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(href);
}

function freshnessBadgeClass(freshness) {
  if (!freshness || freshness.suppressed) return 'cbs-badge cbs-badge--danger';
  if (freshness.freshnessStatus === 'EXPIRING_SOON') return 'cbs-badge cbs-badge--warn';
  return 'cbs-badge cbs-badge--verified';
}

function renderAuthorityCard(channel, lowBandwidthMode) {
  const { sourceCitation, freshness } = channel;

  return (
    <article
      key={channel.id}
      className={`cbs-card ${freshness?.suppressed ? 'cbs-card--suppressed' : ''}`}
      data-testid={`channel-card-${channel.id}`}
    >
      <div className="cbs-card-header">
        <h3>{channel.name}</h3>
        <div className="cbs-badges">
          <span className={freshnessBadgeClass(freshness)}>
            {freshness?.suppressed
              ? `WITHHELD (${freshness.warningReasons.join(', ')})`
              : `${freshness?.freshnessStatus || 'UNKNOWN'} • Verified ${sourceCitation?.lastVerifiedAt || 'N/A'}`}
          </span>
          {channel.jurisdictionRole && (
            <span className="cbs-badge cbs-badge--info">{channel.jurisdictionRole}</span>
          )}
          {channel.helplineNumber && (
            <span className="cbs-badge cbs-badge--urgent">Helpline: {channel.helplineNumber}</span>
          )}
        </div>
      </div>

      <p>{channel.displaySummary}</p>

      {channel.proceduralDetailsWithheld && (
        <div className="cbs-alert cbs-alert--warning" role="note" data-testid={`withheld-${channel.id}`}>
          {channel.withheldNotice}
        </div>
      )}

      <div className="cbs-scope-box">
        <p>
          <strong>Scope &amp; Limitations:</strong> {channel.limitations}
        </p>
        <p>
          <strong>Recovery Expectation:</strong> {channel.recoveryDisclaimer}
        </p>
        <p>
          <strong>Direct Overseas Victim Filing:</strong>{' '}
          {channel.acceptsDirectOverseasVictimReports
            ? 'Accepts direct online intake/tips'
            : 'No direct citizen portal / requires domestic police or Singpass'}
        </p>
      </div>

      {sourceCitation && (
        <div className="cbs-meta-grid">
          <div>
            <strong>Issuing Authority:</strong> {sourceCitation.issuingAuthorityName}
          </div>
          <div>
            <strong>Effective Date:</strong> {sourceCitation.effectiveDate}
          </div>
          <div>
            <strong>Last Verified:</strong> {sourceCitation.lastVerifiedAt}
          </div>
          <div>
            <strong>Link Health:</strong> {sourceCitation.linkHealth}
          </div>
          <div>
            <strong>Source Version:</strong> v{sourceCitation.version}
          </div>
          <div>
            <strong>Official Destination:</strong>{' '}
            {sourceCitation.canonicalUrl ? (
              <a href={sourceCitation.canonicalUrl} target="_blank" rel="noopener noreferrer">
                {sourceCitation.canonicalUrl}
              </a>
            ) : (
              'Unavailable'
            )}
          </div>
        </div>
      )}

      {sourceCitation?.reviewerNotes?.length > 0 && (
        <details open={!lowBandwidthMode}>
          <summary>
            Reviewer Notes ({sourceCitation.reviewerNotes.length}) &amp; Version History (
            {sourceCitation.versionHistory.length})
          </summary>
          <ul>
            {sourceCitation.reviewerNotes.map((note, idx) => (
              <li key={`${channel.id}-note-${idx}`}>
                <strong>{note.authorRole}</strong> ({note.reviewedAt}, {note.decision}): {note.note}
              </li>
            ))}
          </ul>
          <ul>
            {sourceCitation.versionHistory.map((ver) => (
              <li key={`${channel.id}-ver-${ver.version}`}>
                v{ver.version} ({ver.updatedAt}, eff. {ver.effectiveDate}): {ver.summary}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export default function CrossBorderScamGuidePage({
  store = crossBorderScamSourceReviewStore,
  storage: injectedStorage,
  initialOnline,
  initialLowBandwidth = false,
  initialPlainLanguage = true,
  initialCategory = INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
  initialOriginCountry = 'US',
  initialPaymentCountry = 'US',
  initialHasMoneyMoved = false,
  initialHasPhysicalThreat = false,
  initialHasRemoteAccess = false,
  initialReferenceDate = DEFAULT_REFERENCE_DATE,
  initialError = '',
} = {}) {
  const auth = useOptionalAuth();
  const activeStorage = injectedStorage !== undefined ? injectedStorage : browserStorage();
  const actorId = auth?.user?.id || 'citizen_anon';

  const [liveOnline, setLiveOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => setLiveOnline(true);
    const handleOffline = () => setLiveOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isOnline = initialOnline !== undefined ? Boolean(initialOnline) : liveOnline;

  const initialSaved = useMemo(
    () =>
      loadCrossBorderScamUserData({
        storage: activeStorage,
        actorId,
        now: `${initialReferenceDate}T12:00:00.000Z`,
      }),
    [activeStorage, actorId, initialReferenceDate]
  );

  const [incidentCategory, setIncidentCategory] = useState(
    () => initialSaved.data?.incidentCategory || initialCategory
  );
  const [claimedOriginCountry, setClaimedOriginCountry] = useState(
    () => initialSaved.data?.claimedOriginCountry || initialOriginCountry
  );
  const [paymentDestinationCountry, setPaymentDestinationCountry] = useState(
    () => initialSaved.data?.paymentDestinationCountry || initialPaymentCountry
  );
  const [hasMoneyMoved, setHasMoneyMoved] = useState(
    () => initialSaved.data?.hasMoneyMoved ?? Boolean(initialHasMoneyMoved)
  );
  const [hasPhysicalThreat, setHasPhysicalThreat] = useState(
    () => initialSaved.data?.hasPhysicalThreat ?? Boolean(initialHasPhysicalThreat)
  );
  const [hasRemoteAccessInstalled, setHasRemoteAccessInstalled] = useState(
    () => initialSaved.data?.hasRemoteAccessInstalled ?? Boolean(initialHasRemoteAccess)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [plainLanguage, setPlainLanguage] = useState(Boolean(initialPlainLanguage));
  const [lowBandwidthMode, setLowBandwidthMode] = useState(Boolean(initialLowBandwidth));
  const [activeTab, setActiveTab] = useState('channels');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [validationError, setValidationError] = useState('');
  const [pageError] = useState(initialError);

  const [consentState, setConsentState] = useState(() =>
    getCrossBorderScamConsent({
      storage: activeStorage,
      actorId,
      now: `${initialReferenceDate}T12:00:00.000Z`,
    })
  );
  const [retentionDays, setRetentionDays] = useState(
    () => consentState.retentionDays || DEFAULT_RETENTION_DAYS
  );
  const [shareOptIn, setShareOptIn] = useState(() => Boolean(consentState.shareOptIn));
  const [checklistProgress, setChecklistProgress] = useState(
    () => initialSaved.data?.checklistProgress || {}
  );
  const [chronologyEntries, setChronologyEntries] = useState(
    () => initialSaved.data?.chronologyEntries || []
  );
  const [prepNotes, setPrepNotes] = useState(() => initialSaved.data?.prepNotes || '');
  const [shareGrants, setShareGrants] = useState(() => initialSaved.data?.shareGrants || []);
  const [shareScope, setShareScope] = useState(SHARE_SCOPES.CHECKLIST_ONLY);
  const [shareTtlHours, setShareTtlHours] = useState(24);

  // Chronology draft form state (zero sensitive fields)
  const [eventDate, setEventDate] = useState(initialReferenceDate);
  const [eventLayer, setEventLayer] = useState(CHANNEL_LAYERS.INDIAN_GOVERNMENT);
  const [eventActor, setEventActor] = useState('');
  const [eventSummary, setEventSummary] = useState('');

  // Human review queue state
  const [storeRevision, setStoreRevision] = useState(0);
  const [issueSourceId, setIssueSourceId] = useState('src-ca-cafc-stale');
  const [issueType, setIssueType] = useState(REVIEW_QUEUE_TYPES.STALE_SOURCE);
  const [issueSummary, setIssueSummary] = useState('');
  const [reviewerRole, setReviewerRole] = useState(ALLOWED_REVIEWER_ROLES[1]);
  const [reviewRationale, setReviewRationale] = useState('');

  const tabRefs = useRef([]);

  const routed = useMemo(() => {
    void storeRevision;
    if (pageError) {
      return {
        ...safeRouteCrossBorderScamGuidance({
          incidentCategory,
          claimedOriginCountry,
          paymentDestinationCountry,
          hasMoneyMoved,
          hasPhysicalThreat,
          hasRemoteAccessInstalled,
          isOnline,
          lowBandwidthMode,
          plainLanguage,
          referenceDate: initialReferenceDate,
          store,
        }),
        workflowState: WORKFLOW_STATES.ERROR,
        statusBanners: [
          {
            severity: 'error',
            code: WORKFLOW_STATES.ERROR,
            message: pageError,
          },
        ],
      };
    }
    return safeRouteCrossBorderScamGuidance({
      incidentCategory,
      claimedOriginCountry,
      paymentDestinationCountry,
      hasMoneyMoved,
      hasPhysicalThreat,
      hasRemoteAccessInstalled,
      searchQuery,
      isOnline,
      lowBandwidthMode,
      plainLanguage,
      referenceDate: initialReferenceDate,
      store,
    });
  }, [
    storeRevision,
    pageError,
    incidentCategory,
    claimedOriginCountry,
    paymentDestinationCountry,
    hasMoneyMoved,
    hasPhysicalThreat,
    hasRemoteAccessInstalled,
    searchQuery,
    isOnline,
    lowBandwidthMode,
    plainLanguage,
    initialReferenceDate,
    store,
  ]);

  const sourcesList = useMemo(() => {
    void storeRevision;
    return store.listSources();
  }, [store, storeRevision]);

  const reviewQueue = useMemo(() => {
    void storeRevision;
    return store.listReviewQueue();
  }, [store, storeRevision]);

  const orderedChronology = useMemo(
    () => sortChronologyEntries(chronologyEntries),
    [chronologyEntries]
  );

  const publicShareQuery = useMemo(
    () =>
      buildPublicShareQueryString({
        cat: incidentCategory,
        origin: claimedOriginCountry,
        payCountry: paymentDestinationCountry,
        lowBw: lowBandwidthMode ? '1' : '',
        plain: plainLanguage ? '1' : '0',
        tab: activeTab,
      }),
    [
      incidentCategory,
      claimedOriginCountry,
      paymentDestinationCountry,
      lowBandwidthMode,
      plainLanguage,
      activeTab,
    ]
  );

  function announce(msg) {
    setLiveAnnouncement(msg);
  }

  function persistIfConsented(nextOverrides = {}) {
    const nextData = {
      incidentCategory: nextOverrides.incidentCategory ?? incidentCategory,
      claimedOriginCountry: nextOverrides.claimedOriginCountry ?? claimedOriginCountry,
      paymentDestinationCountry:
        nextOverrides.paymentDestinationCountry ?? paymentDestinationCountry,
      hasMoneyMoved: nextOverrides.hasMoneyMoved ?? hasMoneyMoved,
      hasPhysicalThreat: nextOverrides.hasPhysicalThreat ?? hasPhysicalThreat,
      hasRemoteAccessInstalled:
        nextOverrides.hasRemoteAccessInstalled ?? hasRemoteAccessInstalled,
      checklistProgress: nextOverrides.checklistProgress ?? checklistProgress,
      chronologyEntries: nextOverrides.chronologyEntries ?? chronologyEntries,
      prepNotes: nextOverrides.prepNotes ?? prepNotes,
      shareGrants: nextOverrides.shareGrants ?? shareGrants,
    };

    const safety = validateNoProhibitedSecretsOrPII(nextData);
    if (!safety.safe) {
      setValidationError(
        `Blocked local input containing prohibited sensitive data (${safety.violations.join(', ')}). Never enter OTPs, passwords, PINs, CVVs, full card numbers, Aadhaar/PAN, or remote-access codes.`
      );
      return false;
    }
    setValidationError('');

    if (consentState.status !== CONSENT_STATUS.ACTIVE) return true;

    const res = saveCrossBorderScamUserData({
      userData: nextData,
      storage: activeStorage,
      actorId,
      now: `${initialReferenceDate}T12:00:00.000Z`,
    });
    if (!res.saved) {
      setValidationError(res.reason || 'Could not persist local data.');
      return false;
    }
    return true;
  }

  function handleToggleConsent(nextGranted) {
    setValidationError('');
    if (!nextGranted) {
      revokeAllCrossBorderScamDataAndPurge({
        storage: activeStorage,
        actorId,
        now: `${initialReferenceDate}T12:00:00.000Z`,
      });
      if (activeStorage) purgeCitizenStorageOnConsentWithdrawal(activeStorage);
      setConsentState({
        ...getCrossBorderScamConsent({ storage: activeStorage, actorId }),
        status: CONSENT_STATUS.REVOKED,
      });
      setShareOptIn(false);
      setChecklistProgress({});
      setChronologyEntries([]);
      setPrepNotes('');
      setShareGrants([]);
      announce('Local storage consent revoked and all saved incident notes purged.');
      return;
    }

    const res = setCrossBorderScamConsent({
      granted: true,
      shareOptIn,
      retentionDays,
      storage: activeStorage,
      actorId,
      now: `${initialReferenceDate}T12:00:00.000Z`,
    });
    setConsentState(res.consent);
    persistIfConsented();
    announce(`Save/resume enabled for ${res.consent.retentionDays} days.`);
  }

  function handleToggleShareOptIn(nextShareOptIn) {
    setShareOptIn(nextShareOptIn);
    if (consentState.status === CONSENT_STATUS.ACTIVE) {
      const res = setCrossBorderScamConsent({
        granted: true,
        shareOptIn: nextShareOptIn,
        retentionDays,
        storage: activeStorage,
        actorId,
        now: `${initialReferenceDate}T12:00:00.000Z`,
      });
      setConsentState(res.consent);
      announce(nextShareOptIn ? 'Opt-in sharing enabled.' : 'Opt-in sharing disabled.');
    }
  }

  function handleCreateShareGrant() {
    setValidationError('');
    const res = issueStoredShareGrant({
      scope: shareScope,
      ttlHours: shareTtlHours,
      storage: activeStorage,
      actorId,
      now: `${initialReferenceDate}T12:00:00.000Z`,
    });
    if (!res.issued) {
      setValidationError(
        res.reason === 'CONSENT_REQUIRED'
          ? 'Enable local Save/Resume consent under Privacy before creating a revocable share grant.'
          : 'Enable explicit share opt-in before creating a revocable share grant.'
      );
      return;
    }
    setShareGrants(res.data?.shareGrants || []);
    announce(`Created ${res.grant.scope} grant expiring at ${res.grant.expiresAt}.`);
  }

  function handleRevokeShareGrant(grantId) {
    const res = revokeStoredShareGrant({
      grantId,
      storage: activeStorage,
      actorId,
      now: `${initialReferenceDate}T12:00:00.000Z`,
    });
    if (res.revoked) {
      setShareGrants(res.data?.shareGrants || []);
      announce(`Revoked share grant ${grantId}.`);
    }
  }

  function handleChecklistToggle(itemId, checked) {
    const nextProgress = { ...checklistProgress, [itemId]: checked };
    setChecklistProgress(nextProgress);
    persistIfConsented({ checklistProgress: nextProgress });
  }

  function handleAddChronology(event) {
    event.preventDefault();
    setValidationError('');
    try {
      const entry = createChronologyEntry({
        timestamp: eventDate,
        layer: eventLayer,
        channelOrActor: eventActor,
        summary: eventSummary,
      });
      const nextEntries = [...chronologyEntries, entry];
      setChronologyEntries(nextEntries);
      setEventActor('');
      setEventSummary('');
      persistIfConsented({ chronologyEntries: nextEntries });
      announce('Added chronology entry cleanly.');
    } catch (err) {
      setValidationError(err.message);
    }
  }

  function handleRemoveChronology(entryId) {
    const nextEntries = chronologyEntries.filter((e) => e.id !== entryId);
    setChronologyEntries(nextEntries);
    persistIfConsented({ chronologyEntries: nextEntries });
  }

  function handleNotesChange(value) {
    const trimmed = value.slice(0, MAX_NOTE_LENGTH);
    const safety = validateNoProhibitedSecretsOrPII({ prepNotes: trimmed });
    if (!safety.safe) {
      setValidationError(
        `Rejected note containing sensitive pattern (${safety.violations.join(', ')}). Never include OTPs, passwords, PINs, CVVs, card numbers, Aadhaar, PAN, or remote-access codes.`
      );
      return;
    }
    setValidationError('');
    setPrepNotes(trimmed);
  }

  function handleSaveNotes() {
    if (consentState.status !== CONSENT_STATUS.ACTIVE) {
      setValidationError('Enable Save/Resume consent under Privacy to save local notes.');
      return;
    }
    if (persistIfConsented({ prepNotes })) {
      announce('Saved minimised preparation notes locally.');
    }
  }

  function handleExport(format) {
    setValidationError('');
    try {
      const summary = buildPrintableSummary({
        routedResult: routed,
        checklistProgress,
        chronologyEntries: orderedChronology,
        prepNotes,
      });
      if (format === 'md') {
        triggerDownload(
          `cross-border-scam-timeline-${routed.paymentCountry.code.toLowerCase()}.md`,
          exportTimelineMarkdown(summary),
          'text/markdown;charset=utf-8'
        );
      } else {
        triggerDownload(
          `cross-border-scam-timeline-${routed.paymentCountry.code.toLowerCase()}.json`,
          exportTimelineJson(summary),
          'application/json;charset=utf-8'
        );
      }
      const analyticsMeta = buildSafeAnalyticsEvent({
        action: `EXPORT_${format.toUpperCase()}`,
        incidentCategory,
        claimedOriginCountry,
        paymentDestinationCountry,
        workflowState: routed.workflowState,
        checklistCount: summary.checklist.length,
        chronologyCount: summary.chronology.length,
      });
      announce(`Exported ${analyticsMeta.action} dossier (${analyticsMeta.chronologyCount} events).`);
    } catch (err) {
      setValidationError(err.message);
    }
  }

  function handleSubmitIssueReport(event) {
    event.preventDefault();
    setValidationError('');
    try {
      const res = store.submitSourceIssueReport({
        sourceId: issueSourceId,
        type: issueType,
        summary: issueSummary,
        actorRole: 'citizen',
        submittedAt: initialReferenceDate,
      });
      setStoreRevision((v) => v + 1);
      setIssueSummary('');
      announce(
        res.duplicate
          ? 'Duplicate pending source report already exists.'
          : `Queued ${res.queueItem.type} report for review.`
      );
    } catch (err) {
      setValidationError(err.message);
    }
  }

  function handleReviewDecision(reviewId, decision) {
    setValidationError('');
    try {
      const res = store.reviewQueueDecision({
        reviewId,
        decision,
        reviewerRole,
        rationale: reviewRationale,
        reviewedAt: initialReferenceDate,
      });
      setStoreRevision((v) => v + 1);
      setReviewRationale('');
      announce(`Recorded ${decision} for ${res.source.id} (v${res.source.version}).`);
    } catch (err) {
      setValidationError(err.message);
    }
  }

  function handleTabKeyDown(event, index) {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_IDS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_IDS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(TAB_IDS[nextIndex]);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div className={`cbs-page ${lowBandwidthMode ? 'cbs-page--low-bw' : ''}`}>
      <div className="cbs-container">
        <header className="cbs-header">
          <span className="cbs-eyebrow">Cross-Border Cybercrime &amp; Fraud Preparedness</span>
          <h1>Cross-Border Online Scam &amp; Cybercrime Reporting Guide for Indians</h1>
          <p className="cbs-subtitle">
            {plainLanguage
              ? 'Step-by-step guide to separate urgent money/safety actions from routine reports, gather safe evidence, and understand India vs overseas reporting channels.'
              : 'Structured cross-border fraud classification, three-layer authority routing (Indian Government, Destination-Country Authorities, Private Providers), verified primary citations, and privacy-safe chronology preparation.'}
          </p>

          <div className="cbs-toolbar">
            <label className="cbs-control-inline">
              <input
                type="checkbox"
                checked={plainLanguage}
                onChange={(e) => setPlainLanguage(e.target.checked)}
              />
              Plain-Language Explanations
            </label>
            <label className="cbs-control-inline">
              <input
                type="checkbox"
                checked={lowBandwidthMode}
                onChange={(e) => setLowBandwidthMode(e.target.checked)}
              />
              Low-Bandwidth Text Mode
            </label>
            <span
              className={`cbs-net-pill ${isOnline ? 'cbs-net-pill--online' : 'cbs-net-pill--offline'}`}
              data-testid="network-pill"
            >
              {isOnline ? 'Online' : 'Offline (Cached Guide)'}
            </span>
            <span className="cbs-state-pill" data-testid="workflow-state-pill">
              State: {routed.workflowState}
            </span>
            <button
              type="button"
              className="cbs-btn cbs-btn--secondary"
              onClick={() => typeof window !== 'undefined' && window.print?.()}
            >
              Print Checklist &amp; Timeline
            </button>
            <button
              type="button"
              className="cbs-btn cbs-btn--secondary"
              onClick={() => handleExport('md')}
            >
              Export Timeline (.md)
            </button>
            <button
              type="button"
              className="cbs-btn cbs-btn--secondary"
              onClick={() => handleExport('json')}
            >
              Export Dossier (.json)
            </button>
          </div>
        </header>

        <div className="cbs-alert cbs-alert--guardrail" role="note">
          <strong>Important Boundary:</strong> {routed.notices.authoritativeBoundary}
        </div>
        <div className="cbs-alert cbs-alert--privacy" role="note">
          <strong>Never Share Credentials or Remote Control:</strong>{' '}
          {routed.notices.noSecretCollection}
        </div>

        <div className="cbs-sr-status" role="status" aria-live="polite">
          {liveAnnouncement}
        </div>

        {validationError && (
          <div className="cbs-alert cbs-alert--error" role="alert" data-testid="validation-alert">
            {validationError}
          </div>
        )}

        {routed.statusBanners.map((banner, idx) => (
          <div
            key={`${banner.code}-${idx}`}
            className={`cbs-alert cbs-alert--${banner.severity}`}
            role={banner.severity === 'error' ? 'alert' : 'status'}
            data-testid={`banner-${banner.code}`}
          >
            <strong>{banner.code}:</strong> {banner.message}
          </div>
        ))}

        {/* Incident Classification & Cross-Border Jurisdiction Controls */}
        <fieldset className="cbs-controls">
          <legend>1. Classify Incident &amp; Cross-Border Jurisdiction</legend>
          <div className="cbs-controls-grid">
            <div className="cbs-field">
              <label htmlFor="cbs-category-select">Scam / Incident Category</label>
              <select
                id="cbs-category-select"
                value={incidentCategory}
                onChange={(e) => {
                  setIncidentCategory(e.target.value);
                  persistIfConsented({ incidentCategory: e.target.value });
                }}
              >
                {Object.values(INCIDENT_CATEGORY_MODELS).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {plainLanguage ? cat.plainLanguageTitle : cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="cbs-field">
              <label htmlFor="cbs-origin-country-select">
                Claimed Caller / Platform Origin Country
              </label>
              <select
                id="cbs-origin-country-select"
                value={claimedOriginCountry}
                onChange={(e) => {
                  setClaimedOriginCountry(e.target.value);
                  persistIfConsented({ claimedOriginCountry: e.target.value });
                }}
              >
                {Object.values(COUNTRY_MODELS).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="cbs-field">
              <label htmlFor="cbs-payment-country-select">
                Payment / Account / Website Destination Country
              </label>
              <select
                id="cbs-payment-country-select"
                value={paymentDestinationCountry}
                onChange={(e) => {
                  setPaymentDestinationCountry(e.target.value);
                  persistIfConsented({ paymentDestinationCountry: e.target.value });
                }}
              >
                {Object.values(COUNTRY_MODELS).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="cbs-field">
              <label htmlFor="cbs-search-input">Filter Channels or Evidence</label>
              <input
                id="cbs-search-input"
                type="search"
                value={searchQuery}
                placeholder="e.g., 1930, UPI, IC3, WhatsApp"
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="cbs-triage-checks">
            <label className="cbs-control-inline">
              <input
                type="checkbox"
                checked={hasMoneyMoved}
                onChange={(e) => {
                  setHasMoneyMoved(e.target.checked);
                  persistIfConsented({ hasMoneyMoved: e.target.checked });
                }}
              />
              Money has already been sent, debited, or card/UPI charged
            </label>
            <label className="cbs-control-inline">
              <input
                type="checkbox"
                checked={hasPhysicalThreat}
                onChange={(e) => {
                  setHasPhysicalThreat(e.target.checked);
                  persistIfConsented({ hasPhysicalThreat: e.target.checked });
                }}
              />
              Caller made physical safety threats, extortion, or &ldquo;digital arrest&rdquo; threats
            </label>
            <label className="cbs-control-inline">
              <input
                type="checkbox"
                checked={hasRemoteAccessInstalled}
                onChange={(e) => {
                  setHasRemoteAccessInstalled(e.target.checked);
                  persistIfConsented({ hasRemoteAccessInstalled: e.target.checked });
                }}
              />
              Remote-access app (AnyDesk/TeamViewer) installed or phishing login entered
            </label>
          </div>
        </fieldset>

        {/* Urgent vs Routine Action Separation */}
        {routed.classification && (
          <section
            className="cbs-triage-split"
            aria-label="Urgent Actions vs Routine Complaints"
            data-testid="urgent-routine-separation"
          >
            <div className="cbs-urgent-panel" data-testid="urgent-actions-panel">
              <h2>Immediate Urgent Actions (Do First — Before Filling Long Forms)</h2>
              {routed.classification.urgentSafetyActions.length === 0 &&
              routed.classification.urgentFinancialActions.length === 0 ? (
                <p>
                  No immediate physical danger or active money transfer selected. Proceed calmly to
                  evidence capture and routine reporting below, and call <strong>1930</strong> if
                  any debit appears.
                </p>
              ) : (
                <ul>
                  {routed.classification.urgentSafetyActions.map((act) => (
                    <li key={act.id} className="cbs-urgent-item cbs-urgent-item--safety">
                      <strong>[PHYSICAL SAFETY] {act.title}:</strong> {act.detail}
                    </li>
                  ))}
                  {routed.classification.urgentFinancialActions.map((act) => (
                    <li key={act.id} className="cbs-urgent-item cbs-urgent-item--finance">
                      <strong>[GOLDEN HOUR FREEZE] {act.title}:</strong> {act.detail}
                    </li>
                  ))}
                </ul>
              )}
              <p className="cbs-recovery-note">
                <strong>Recovery Scam Warning:</strong> {routed.notices.recoveryScamWarning}
              </p>
            </div>

            <div className="cbs-routine-panel" data-testid="routine-actions-panel">
              <h2>Routine Complaints &amp; Follow-Up Steps (After Safety &amp; Bank Freeze)</h2>
              <ol>
                {routed.classification.routineFilingSteps.map((step) => (
                  <li key={step.id}>
                    <strong>{step.title}:</strong> {step.detail}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* Accessible Keyboard Tablist */}
        <div className="cbs-tablist" role="tablist" aria-label="Cross-Border Guide Sections">
          {TAB_IDS.map((tabId, index) => (
            <button
              key={tabId}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`cbs-tab-${tabId}`}
              aria-selected={activeTab === tabId}
              aria-controls={`cbs-panel-${tabId}`}
              tabIndex={activeTab === tabId ? 0 : -1}
              className="cbs-tab"
              onClick={() => setActiveTab(tabId)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              {TAB_LABELS[tabId]}
            </button>
          ))}
        </div>

        {/* Panel 1: 3-Layer Channels & Jurisdiction */}
        <section
          id="cbs-panel-channels"
          role="tabpanel"
          aria-labelledby="cbs-tab-channels"
          hidden={activeTab !== 'channels'}
        >
          {activeTab === 'channels' && (
            <div className="cbs-layers-wrap">
              {routed.jurisdictionExplanation && (
                <section className="cbs-layer-section" data-testid="jurisdiction-explanation">
                  <h2>
                    {plainLanguage
                      ? routed.jurisdictionExplanation.plainTitle
                      : routed.jurisdictionExplanation.title}
                  </h2>
                  <p>
                    <strong>Jurisdiction Routing Status:</strong> {routed.jurisdictionConflictStatus}
                  </p>
                  <ul>
                    {routed.jurisdictionExplanation.points.map((pt, i) => (
                      <li key={`jur-pt-${i}`}>{pt}</li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="cbs-layer-section" data-testid="layer-indian-government">
                <h2>Layer 1: Indian Government &amp; Statutory Channels (Primary Anchor)</h2>
                {routed.layers.indianGovernmentChannels.length === 0 ? (
                  <p data-testid="empty-indian-channels">
                    No Indian government channels match your search filter.
                  </p>
                ) : (
                  <div className="cbs-card-list">
                    {routed.layers.indianGovernmentChannels.map((ch) =>
                      renderAuthorityCard(ch, lowBandwidthMode)
                    )}
                  </div>
                )}
              </section>

              <section className="cbs-layer-section" data-testid="layer-destination-authorities">
                <h2>Layer 2: Destination-Country Official Authorities</h2>
                {routed.layers.destinationCountryAuthorities.length === 0 ? (
                  <p data-testid="empty-destination-authorities">
                    No verified destination-country authority portal applies for the current selection
                    (unknown origin, unsupported country, or search filter). Destination channels are
                    never fabricated.
                  </p>
                ) : (
                  <div className="cbs-card-list">
                    {routed.layers.destinationCountryAuthorities.map((ch) =>
                      renderAuthorityCard(ch, lowBandwidthMode)
                    )}
                  </div>
                )}
              </section>

              <section className="cbs-layer-section" data-testid="layer-private-providers">
                <h2>Layer 3: Private Banks, Payment Networks &amp; Platform Processes</h2>
                {routed.layers.privateProviderProcesses.length === 0 ? (
                  <p>No private provider processes match your search filter.</p>
                ) : (
                  <div className="cbs-card-list">
                    {routed.layers.privateProviderProcesses.map((ch) =>
                      renderAuthorityCard(ch, lowBandwidthMode)
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
        </section>

        {/* Panel 2: Evidence Checklist & Exportable Chronology */}
        <section
          id="cbs-panel-evidence"
          role="tabpanel"
          aria-labelledby="cbs-tab-evidence"
          hidden={activeTab !== 'evidence'}
        >
          {activeTab === 'evidence' && (
            <div className="cbs-layers-wrap">
              <section className="cbs-layer-section">
                <h2>Incident Evidence Preservation Checklist</h2>
                <p>
                  {routed.classification?.category?.noCredentialReminder}
                </p>
                {routed.evidenceChecklist.length === 0 ? (
                  <p>No evidence items matched your search filter.</p>
                ) : (
                  <ul className="cbs-checklist">
                    {routed.evidenceChecklist.map((item) => (
                      <li key={item.id} className="cbs-checklist-item">
                        <label>
                          <input
                            type="checkbox"
                            checked={Boolean(checklistProgress[item.id])}
                            onChange={(e) => handleChecklistToggle(item.id, e.target.checked)}
                          />
                          <span>
                            <strong>{item.displayLabel}</strong>
                            {item.requiredForUrgentFreeze ? ' [Needed for 1930 / Bank Freeze]' : ''}
                          </span>
                        </label>
                        <p className="cbs-small-note">
                          <em>How to keep safe:</em> {item.howToCaptureSafely} —{' '}
                          <strong>{item.neverIncludeWarning}</strong>
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="cbs-layer-section">
                <h2>Minimised Incident Chronology Builder (Exportable)</h2>
                <p>
                  Build a clean date-ordered timeline for your own filing on cybercrime.gov.in or
                  your bank. Never enter OTPs, PINs, CVVs, passwords, full card numbers, Aadhaar,
                  PAN, phone numbers, emails, or remote-access IDs.
                </p>
                <form className="cbs-form-grid" onSubmit={handleAddChronology}>
                  <div className="cbs-field">
                    <label htmlFor="cbs-event-date">Date / ISO Timestamp</label>
                    <input
                      id="cbs-event-date"
                      type="text"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                    />
                  </div>
                  <div className="cbs-field">
                    <label htmlFor="cbs-event-layer">Channel Layer</label>
                    <select
                      id="cbs-event-layer"
                      value={eventLayer}
                      onChange={(e) => setEventLayer(e.target.value)}
                    >
                      {Object.values(CHANNEL_LAYERS).map((layer) => (
                        <option key={layer} value={layer}>
                          {layer}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="cbs-field">
                    <label htmlFor="cbs-event-actor">Channel or Counterparty Label</label>
                    <input
                      id="cbs-event-actor"
                      type="text"
                      value={eventActor}
                      placeholder="e.g., Helpline 1930 or Bank Fraud Desk"
                      onChange={(e) => setEventActor(e.target.value)}
                    />
                  </div>
                  <div className="cbs-field">
                    <label htmlFor="cbs-event-summary">Sanitized Event Summary</label>
                    <input
                      id="cbs-event-summary"
                      type="text"
                      value={eventSummary}
                      placeholder="e.g., Called 1930 and received acknowledgement hint"
                      onChange={(e) => setEventSummary(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="cbs-btn">
                    Add Timeline Event
                  </button>
                </form>

                {orderedChronology.length === 0 ? (
                  <p>No timeline events recorded yet.</p>
                ) : (
                  <ol className="cbs-timeline-list" data-testid="chronology-list">
                    {orderedChronology.map((entry) => (
                      <li key={entry.id} className="cbs-timeline-item">
                        <div>
                          <strong>{entry.timestamp}</strong> [{entry.layer}] ({entry.channelOrActor}
                          ): {entry.summary}
                        </div>
                        <button
                          type="button"
                          className="cbs-btn cbs-btn--secondary"
                          onClick={() => handleRemoveChronology(entry.id)}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          )}
        </section>

        {/* Panel 3: Plain-Language Guide & Glossary */}
        <section
          id="cbs-panel-glossary"
          role="tabpanel"
          aria-labelledby="cbs-tab-glossary"
          hidden={activeTab !== 'glossary'}
        >
          {activeTab === 'glossary' && (
            <div className="cbs-layer-section">
              <h2>Plain-Language Cybercrime Terms &amp; Myth Busters</h2>
              <dl className="cbs-glossary-list">
                {routed.glossary.map((entry) => (
                  <div key={entry.term} className="cbs-glossary-item">
                    <dt>{entry.term}</dt>
                    <dd>{entry.plainMeaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>

        {/* Panel 4: Save / Resume, Consent & Privacy */}
        <section
          id="cbs-panel-privacy"
          role="tabpanel"
          aria-labelledby="cbs-tab-privacy"
          hidden={activeTab !== 'privacy'}
        >
          {activeTab === 'privacy' && (
            <div className="cbs-layers-wrap">
              <section className="cbs-layer-section">
                <h2>Opt-In Save / Resume &amp; Bounded Retention</h2>
                <p>
                  Local browser storage is <strong>OFF by default</strong> (Consent Status:{' '}
                  <strong data-testid="consent-status-label">{consentState.status}</strong>).
                  Nothing is written until you explicitly opt in, and everything can be purged
                  immediately.
                </p>

                <div className="cbs-toolbar">
                  <label className="cbs-control-inline">
                    Retention Window:
                    <select
                      aria-label="Retention Window"
                      value={retentionDays}
                      onChange={(e) => setRetentionDays(Number(e.target.value))}
                    >
                      {ALLOWED_RETENTION_DAYS.map((days) => (
                        <option key={days} value={days}>
                          {days} days
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="cbs-btn"
                    onClick={() => handleToggleConsent(true)}
                  >
                    Enable Save / Resume
                  </button>
                  <button
                    type="button"
                    className="cbs-btn cbs-btn--danger"
                    onClick={() => handleToggleConsent(false)}
                  >
                    Revoke Consent &amp; Purge All Data
                  </button>
                </div>

                <div className="cbs-field" style={{ marginTop: '1rem' }}>
                  <label htmlFor="cbs-prep-notes">
                    Minimised Preparation Notes (Max {MAX_NOTE_LENGTH} chars — NO secrets/PII)
                  </label>
                  <textarea
                    id="cbs-prep-notes"
                    rows={3}
                    value={prepNotes}
                    onChange={(e) => handleNotesChange(e.target.value)}
                    placeholder="Record safe action reminders only (e.g., Called bank branch at 10:15 AM)."
                  />
                </div>
                <button type="button" className="cbs-btn" onClick={handleSaveNotes}>
                  Save Minimised Notes
                </button>
              </section>

              <section className="cbs-layer-section">
                <h2>Explicit Opt-In Revocable Sharing &amp; Sanitized Public URL</h2>
                <p>
                  Public links contain only non-sensitive route filters (never notes, timelines, or
                  evidence): <code data-testid="public-url-preview">{publicShareQuery}</code>
                </p>

                <div className="cbs-toolbar">
                  <label className="cbs-control-inline">
                    <input
                      type="checkbox"
                      checked={shareOptIn}
                      onChange={(e) => handleToggleShareOptIn(e.target.checked)}
                    />
                    Allow Revocable Minimised Share Grants
                  </label>
                  <select
                    aria-label="Share Scope"
                    value={shareScope}
                    onChange={(e) => setShareScope(e.target.value)}
                  >
                    <option value={SHARE_SCOPES.CHECKLIST_ONLY}>Checklist Only</option>
                    <option value={SHARE_SCOPES.CHRONOLOGY_SUMMARY_ONLY}>
                      Chronology Summary Only
                    </option>
                  </select>
                  <input
                    aria-label="Share TTL Hours"
                    type="number"
                    min={1}
                    max={168}
                    value={shareTtlHours}
                    onChange={(e) => setShareTtlHours(Number(e.target.value))}
                  />
                  <button type="button" className="cbs-btn" onClick={handleCreateShareGrant}>
                    Create Share Grant
                  </button>
                </div>

                {shareGrants.length > 0 && (
                  <ul>
                    {shareGrants.map((grant) => (
                      <li key={grant.id}>
                        {grant.id} — {grant.scope} — {grant.status} (expires {grant.expiresAt}){' '}
                        <button
                          type="button"
                          className="cbs-btn cbs-btn--secondary"
                          onClick={() => handleRevokeShareGrant(grant.id)}
                        >
                          Revoke Grant
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </section>

        {/* Panel 5: Source Freshness & Human Review Queue */}
        <section
          id="cbs-panel-review"
          role="tabpanel"
          aria-labelledby="cbs-tab-review"
          hidden={activeTab !== 'review'}
        >
          {activeTab === 'review' && (
            <div className="cbs-layers-wrap">
              <section className="cbs-layer-section">
                <h2>Report Stale, Broken, or Conflicting Official Source</h2>
                <form className="cbs-form-grid" onSubmit={handleSubmitIssueReport}>
                  <div className="cbs-field">
                    <label htmlFor="cbs-issue-source">Source Record</label>
                    <select
                      id="cbs-issue-source"
                      value={issueSourceId}
                      onChange={(e) => setIssueSourceId(e.target.value)}
                    >
                      {sourcesList.map((src) => (
                        <option key={src.id} value={src.id}>
                          {src.title} (v{src.version})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="cbs-field">
                    <label htmlFor="cbs-issue-type">Issue Type</label>
                    <select
                      id="cbs-issue-type"
                      value={issueType}
                      onChange={(e) => setIssueType(e.target.value)}
                    >
                      {Object.values(REVIEW_QUEUE_TYPES).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="cbs-field">
                    <label htmlFor="cbs-issue-summary">Observation Summary (No PII)</label>
                    <input
                      id="cbs-issue-summary"
                      type="text"
                      value={issueSummary}
                      onChange={(e) => setIssueSummary(e.target.value)}
                      placeholder="e.g., Verified current portal link and updated intake guidance"
                    />
                  </div>
                  <button type="submit" className="cbs-btn">
                    Submit Source Issue
                  </button>
                </form>
              </section>

              <section className="cbs-layer-section">
                <h2>Human Review Queue ({reviewQueue.length})</h2>
                <div className="cbs-form-grid">
                  <div className="cbs-field">
                    <label htmlFor="cbs-reviewer-role">Reviewer Role</label>
                    <select
                      id="cbs-reviewer-role"
                      value={reviewerRole}
                      onChange={(e) => setReviewerRole(e.target.value)}
                    >
                      {ALLOWED_REVIEWER_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="cbs-field">
                    <label htmlFor="cbs-review-rationale">Mandatory Reviewer Rationale</label>
                    <input
                      id="cbs-review-rationale"
                      type="text"
                      value={reviewRationale}
                      onChange={(e) => setReviewRationale(e.target.value)}
                      placeholder="Verified directly against official portal on current date"
                    />
                  </div>
                </div>

                {reviewQueue.map((item) => (
                  <article key={item.id} className="cbs-card" data-testid={`queue-item-${item.id}`}>
                    <h3>
                      {item.type} — {item.sourceId} ({item.status})
                    </h3>
                    <p>{item.summary}</p>
                    <div className="cbs-toolbar">
                      <button
                        type="button"
                        className="cbs-btn"
                        onClick={() => handleReviewDecision(item.id, REVIEW_QUEUE_STATUS.APPROVED)}
                      >
                        Approve &amp; Verify
                      </button>
                      <button
                        type="button"
                        className="cbs-btn cbs-btn--secondary"
                        onClick={() =>
                          handleReviewDecision(item.id, REVIEW_QUEUE_STATUS.CHANGES_REQUESTED)
                        }
                      >
                        Request Re-check
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
