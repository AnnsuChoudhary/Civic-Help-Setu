import { useCallback, useContext, useMemo, useRef, useState } from 'react';
import RtiDeadlinePlanner from '../components/rtiDeadlinePlanner/RtiDeadlinePlanner';
import {
  APPLICANT_ROLES,
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  AUTHORITY_TYPES,
  FIRST_APPEAL_CHECKLIST,
  FOCUSED_QUESTION_TEMPLATES,
  INDIAN_STATES_AND_UTS,
  MILESTONE_TYPES,
  OBSERVATION_VISIBILITY,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  RTI_GLOSSARY,
  RTI_REPLY_OUTCOMES,
  RTI_TRANSLATIONS,
  SERVICE_CATEGORIES,
  SUPPORTED_RTI_LANGUAGES,
  VERIFICATION_STATUS,
  WORKFLOW_ASSESSMENT_STATUS,
} from '../data/rtiPreparationEngineData';
import {
  ALLOWED_REVIEWER_ROLES,
  buildFirstAppealPreparation,
  buildFocusedRtiDraft,
  rtiPreparationEngineStore,
} from '../services/rtiPreparationEngineService';
import {
  clearRtiPrepWorkspaceState,
  getRtiPrepStorageConsent,
  loadRtiPrepWorkspaceState,
  saveRtiPrepWorkspaceState,
  setRtiPrepStorageConsent,
} from '../services/rtiPreparationEngineStorage';
import { LanguageContext } from '../context/LanguageContext';
import { useOptionalAuth } from '../context/AuthContext';
import './RtiPreparationEnginePage.css';

const TAB_IDS = [
  'deadline-planner',
  'authority-stage',
  'draft-appeal',
  'guidance',
  'timeline',
  'observations',
  'review',
];
const plannerLabels = {
  en: 'Deadline planner', hi: 'समय-सीमा योजनाकार',
  bn: 'সময়সীমা পরিকল্পনা', ta: 'காலக்கெடு திட்டம்',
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
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(href);
}

function badgeClassForVerification(status) {
  switch (status) {
    case VERIFICATION_STATUS.VERIFIED:
      return 'rti-badge rti-badge--verified';
    case VERIFICATION_STATUS.STALE:
      return 'rti-badge rti-badge--stale';
    case VERIFICATION_STATUS.CONFLICTING:
      return 'rti-badge rti-badge--conflict';
    case VERIFICATION_STATUS.INCOMPLETE:
    case VERIFICATION_STATUS.UNVERIFIED:
    default:
      return 'rti-badge rti-badge--warn';
  }
}

export default function RtiPreparationEnginePage({
  store = rtiPreparationEngineStore,
  storage: injectedStorage,
  initialOnline,
  referenceDate,
} = {}) {
  const langCtx = useContext(LanguageContext);
  const auth = useOptionalAuth();
  const activeStorage = injectedStorage !== undefined ? injectedStorage : browserStorage();
  const actorId = auth?.user?.id || 'guest';

  const initialSaved = useMemo(
    () => loadRtiPrepWorkspaceState({ storage: activeStorage, actorId }),
    [activeStorage, actorId]
  );

  const [language, setLanguage] = useState(() => {
    const ctxLang = langCtx?.language;
    return RTI_TRANSLATIONS[ctxLang] ? ctxLang : 'en';
  });
  const [plainLanguage, setPlainLanguage] = useState(true);
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [activeTab, setActiveTab] = useState('deadline-planner');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [storageConsent, setStorageConsent] = useState(() =>
    getRtiPrepStorageConsent(activeStorage, actorId)
  );
  const [isOnline] = useState(() => {
    if (typeof initialOnline === 'boolean') return initialOnline;
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });

  // Jurisdiction & authority filters
  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedAuthorityType, setSelectedAuthorityType] = useState('ALL');
  const [includeNational, setIncludeNational] = useState(true);
  const [includeHistorical, setIncludeHistorical] = useState(false);

  // Interactive RTI stage, transfer & First-Appeal evaluator
  const [evalScope, setEvalScope] = useState('state');
  const [evalState, setEvalState] = useState('Delhi');
  const [evalFilingDate, setEvalFilingDate] = useState('2026-11-01');
  const [evalTransferDate, setEvalTransferDate] = useState('');
  const [evalFeeNoticeDate, setEvalFeeNoticeDate] = useState('');
  const [evalFeePaidDate, setEvalFeePaidDate] = useState('');
  const [evalReplyDate, setEvalReplyDate] = useState('');
  const [evalReplyOutcome, setEvalReplyOutcome] = useState('pending');
  const [evalLifeAndLiberty, setEvalLifeAndLiberty] = useState(false);
  const [evalBplApplicant, setEvalBplApplicant] = useState(false);
  const [workflowResult, setWorkflowResult] = useState(null);

  // Focused RTI Draft Questions & First Appeal Builder
  const [draftTemplateId, setDraftTemplateId] = useState('tpl-civic-works');
  const [draftAuthorityName, setDraftAuthorityName] = useState('Municipal Corporation of Delhi (MCD)');
  const [draftSubject, setDraftSubject] = useState('Ward 42 Drain Desilting');
  const [draftRefId, setDraftRefId] = useState('WRK-2026-042');
  const [draftDateRange, setDraftDateRange] = useState('2026-06-01 to 2026-11-01');
  const [draftCustomQuestion, setDraftCustomQuestion] = useState('');
  const [focusedDraftOutput, setFocusedDraftOutput] = useState(null);
  const [focusedDraftError, setFocusedDraftError] = useState('');

  const [appealFaaDesignation, setAppealFaaDesignation] = useState('Superintending Engineer / FAA');
  const [appealExemptionCited, setAppealExemptionCited] = useState('');
  const [appealChecklistProgress, setAppealChecklistProgress] = useState(
    () => initialSaved?.appealChecklistProgress || {}
  );
  const [appealBriefOutput, setAppealBriefOutput] = useState(null);
  const [appealBriefError, setAppealBriefError] = useState('');

  // Guidance: glossary search & role checklist
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('CITIZEN_APPLICANT');
  const [checklistProgress, setChecklistProgress] = useState(
    () => initialSaved?.checklistProgress || {}
  );

  // Private Case Milestones
  const [milestones, setMilestones] = useState(() => {
    const existing = store.getCaseMilestones(actorId);
    if (existing.length > 0) return existing;
    return Array.isArray(initialSaved?.milestones) ? initialSaved.milestones : [];
  });
  const [msCaseTitle, setMsCaseTitle] = useState('');
  const [msAuthorityName, setMsAuthorityName] = useState('');
  const [msType, setMsType] = useState('application_filed');
  const [msDate, setMsDate] = useState('2026-12-19');
  const [msRefCode, setMsRefCode] = useState('');
  const [msNotes, setMsNotes] = useState('');
  const [msError, setMsError] = useState('');

  // Community Observations (strictly separate & private by default)
  const [obsRevision, setObsRevision] = useState(0);
  const [obsTargetId, setObsTargetId] = useState('auth-dl-mcd-civic-works');
  const [obsCategory, setObsCategory] = useState('TRANSFER_DELAY_OBSERVATION');
  const [obsTitle, setObsTitle] = useState('');
  const [obsNotes, setObsNotes] = useState('');
  const [obsShareForModeration, setObsShareForModeration] = useState(false);
  const [obsError, setObsError] = useState('');
  const [obsFeedback, setObsFeedback] = useState('');
  const [modRole, setModRole] = useState('citizen');
  const [modRationaleMap, setModRationaleMap] = useState({});

  // Human Review Queue & Audit History
  const [rqRevision, setRqRevision] = useState(0);
  const [rqTargetId, setRqTargetId] = useState('rule-ka-rti-stale');
  const [rqTargetKind, setRqTargetKind] = useState('RTI_RULE');
  const [rqType, setRqType] = useState(REVIEW_QUEUE_TYPE.OUTDATED_ENTRY);
  const [rqSummary, setRqSummary] = useState('');
  const [rqEvidenceUrl, setRqEvidenceUrl] = useState('');
  const [rqError, setRqError] = useState('');
  const [rqFeedback, setRqFeedback] = useState('');
  const [rqStatusFilter, setRqStatusFilter] = useState('ALL');
  const [rqReviewerRole, setRqReviewerRole] = useState('citizen');
  const [rqRationaleMap, setRqRationaleMap] = useState({});

  const tabRefs = useRef({});
  const t = RTI_TRANSLATIONS[language] || RTI_TRANSLATIONS.en;

  const persistWorkspace = useCallback(
    (nextMilestones, nextChecklist, nextAppealChecklist) => {
      if (!storageConsent) return;
      saveRtiPrepWorkspaceState(
        {
          milestones: nextMilestones,
          checklistProgress: nextChecklist,
          appealChecklistProgress: nextAppealChecklist,
        },
        { storage: activeStorage, actorId }
      );
    },
    [storageConsent, activeStorage, actorId]
  );

  const officialRules = useMemo(() => {
    void rqRevision;
    return store.getOfficialRules({
      state: selectedState,
      district: selectedDistrict,
      serviceCategory: selectedCategory,
      authorityType: selectedAuthorityType,
      includeNational,
      includeHistorical,
      referenceDate,
    });
  }, [
    store,
    selectedState,
    selectedDistrict,
    selectedCategory,
    selectedAuthorityType,
    includeNational,
    includeHistorical,
    referenceDate,
    rqRevision,
  ]);

  const officialAuthorities = useMemo(() => {
    void rqRevision;
    return store.getOfficialAuthorities({
      state: selectedState,
      district: selectedDistrict,
      authorityType: selectedAuthorityType,
      serviceCategory: selectedCategory,
      includeNational,
      referenceDate,
    });
  }, [
    store,
    selectedState,
    selectedDistrict,
    selectedAuthorityType,
    selectedCategory,
    includeNational,
    referenceDate,
    rqRevision,
  ]);

  const districtOptions = useMemo(() => {
    const allEntries = store.getOfficialAuthorities({ includeNational: false, referenceDate });
    const set = new Set();
    for (const entry of allEntries) {
      if (
        selectedState === 'ALL' ||
        (entry.geography?.state || '').toLowerCase() === selectedState.toLowerCase()
      ) {
        if (entry.geography?.district) set.add(entry.geography.district);
      }
    }
    return Array.from(set).sort();
  }, [store, selectedState, referenceDate]);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return RTI_GLOSSARY;
    return RTI_GLOSSARY.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.plainMeaning.toLowerCase().includes(q) ||
        item.statutoryNote.toLowerCase().includes(q)
    );
  }, [glossaryQuery]);

  const visibleObservations = useMemo(() => {
    void obsRevision;
    return store.getCommunityObservations({ actorId, viewerRole: modRole });
  }, [store, actorId, modRole, obsRevision]);

  const reviewQueueItems = useMemo(() => {
    void rqRevision;
    return store.getReviewQueue({ status: rqStatusFilter });
  }, [store, rqStatusFilter, rqRevision]);

  const auditHistory = useMemo(() => {
    void obsRevision;
    void rqRevision;
    return store.getAuditHistory();
  }, [store, obsRevision, rqRevision]);

  const handleTabKeyDown = (idx, event) => {
    let nextIdx = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_IDS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TAB_IDS.length - 1;

    if (nextIdx !== null) {
      event.preventDefault();
      const nextId = TAB_IDS[nextIdx];
      setActiveTab(nextId);
      tabRefs.current[nextId]?.focus();
      setLiveAnnouncement(`Switched to ${nextId} tab.`);
    }
  };

  const handleEvaluateWorkflow = (e) => {
    e.preventDefault();
    const res = store.evaluateWorkflow({
      authorityScope: evalScope,
      state: evalState,
      filingDate: evalFilingDate,
      transferDate: evalTransferDate,
      additionalFeeNoticeDate: evalFeeNoticeDate,
      additionalFeePaidDate: evalFeePaidDate,
      pioReplyDate: evalReplyDate,
      replyOutcome: evalReplyOutcome,
      isLifeAndLiberty: evalLifeAndLiberty,
      isBplApplicant: evalBplApplicant,
      referenceDate,
    });
    setWorkflowResult(res);
    setLiveAnnouncement(`RTI stage evaluated: ${res.status}.`);
  };

  const handleBuildFocusedDraft = (e) => {
    e.preventDefault();
    setFocusedDraftError('');
    const result = buildFocusedRtiDraft({
      templateId: draftTemplateId,
      authorityName: draftAuthorityName,
      subjectSummary: draftSubject,
      recordReference: draftRefId,
      dateRange: draftDateRange,
      customQuestion: draftCustomQuestion,
    });
    if (!result.ok) {
      setFocusedDraftError(result.error);
      setLiveAnnouncement(result.error);
      return;
    }
    setFocusedDraftOutput(result);
    setLiveAnnouncement('Focused RTI draft questions generated.');
  };

  const handleToggleAppealChecklist = (itemId) => {
    const next = { ...appealChecklistProgress, [itemId]: !appealChecklistProgress[itemId] };
    setAppealChecklistProgress(next);
    persistWorkspace(milestones, checklistProgress, next);
  };

  const handleBuildAppealBrief = (e) => {
    e.preventDefault();
    setAppealBriefError('');
    const result = buildFirstAppealPreparation({
      authorityName: draftAuthorityName,
      faaDesignation: appealFaaDesignation,
      filingDate: evalFilingDate,
      pioDeadlineDate: workflowResult?.pioDeadlineDate || 'UNAVAILABLE',
      firstAppealDeadlineDate: workflowResult?.firstAppealDeadlineDate || 'UNAVAILABLE',
      replyOutcome: evalReplyOutcome,
      exemptionCited: appealExemptionCited,
      appealChecklistProgress,
      matchedRule: workflowResult?.matchedRule || null,
    });
    if (!result.ok) {
      setAppealBriefError(result.error);
      setLiveAnnouncement(result.error);
      return;
    }
    setAppealBriefOutput(result);
    setLiveAnnouncement('First Appeal preparation brief generated.');
  };

  const handleToggleConsent = (grant) => {
    if (!grant) {
      clearRtiPrepWorkspaceState({ storage: activeStorage, actorId });
      setStorageConsent(false);
      setLiveAnnouncement('Local storage consent withdrawn and stored RTI case data purged.');
      return;
    }
    const res = setRtiPrepStorageConsent(true, activeStorage, actorId);
    setStorageConsent(res.consentGranted);
    if (res.consentGranted) {
      saveRtiPrepWorkspaceState(
        { milestones, checklistProgress, appealChecklistProgress },
        { storage: activeStorage, actorId }
      );
      setLiveAnnouncement('Local storage consent granted for private RTI milestones.');
    }
  };

  const handleToggleRoleChecklistItem = (itemId) => {
    const next = { ...checklistProgress, [itemId]: !checklistProgress[itemId] };
    setChecklistProgress(next);
    persistWorkspace(milestones, next, appealChecklistProgress);
  };

  const handleAddMilestone = (e) => {
    e.preventDefault();
    setMsError('');
    try {
      store.addCaseMilestone({
        actorId,
        caseTitle: msCaseTitle,
        authorityName: msAuthorityName,
        milestoneType: msType,
        eventDate: msDate,
        referenceCode: msRefCode,
        notes: msNotes,
      });
      const updated = store.getCaseMilestones(actorId);
      setMilestones(updated);
      persistWorkspace(updated, checklistProgress, appealChecklistProgress);
      setMsCaseTitle('');
      setMsRefCode('');
      setMsNotes('');
      setLiveAnnouncement('Private RTI case milestone saved.');
    } catch (err) {
      setMsError(err.message || 'Unable to save private milestone.');
    }
  };

  const handleDeleteMilestone = (id) => {
    store.deleteCaseMilestone({ actorId, milestoneId: id });
    const updated = store.getCaseMilestones(actorId);
    setMilestones(updated);
    persistWorkspace(updated, checklistProgress, appealChecklistProgress);
    setLiveAnnouncement('Private RTI milestone deleted.');
  };

  const handleDownloadChronology = (format) => {
    const exported = store.exportCaseChronology(actorId, format);
    triggerDownload(exported.filename, exported.content, exported.mimeType);
    setLiveAnnouncement(`Downloaded RTI chronology as ${exported.filename}.`);
  };

  const handleSubmitObservation = (e) => {
    e.preventDefault();
    setObsError('');
    setObsFeedback('');
    try {
      const res = store.submitCommunityObservation({
        actorId,
        targetAuthorityId: obsTargetId,
        category: obsCategory,
        title: obsTitle,
        notes: obsNotes,
        shareForModeration: obsShareForModeration,
      });
      if (res.duplicate) {
        setObsFeedback('Duplicate observation detected and not re-added.');
      } else {
        setObsFeedback(
          res.observation.visibility === OBSERVATION_VISIBILITY.PRIVATE
            ? 'Observation saved as PRIVATE (visible only to you).'
            : 'Observation submitted for human moderation (SHARED_PENDING_MODERATION).'
        );
        setObsTitle('');
        setObsNotes('');
        setObsShareForModeration(false);
      }
      setObsRevision((n) => n + 1);
    } catch (err) {
      setObsError(err.message || 'Failed to save community observation.');
    }
  };

  const handleModerateObservation = (obsId, decision) => {
    setObsError('');
    setObsFeedback('');
    try {
      const rationale = modRationaleMap[obsId] || '';
      store.moderateObservation({
        observationId: obsId,
        decision,
        actorRole: modRole,
        actorId,
        rationale,
      });
      setObsRevision((n) => n + 1);
      setObsFeedback(`Observation ${decision}d.`);
    } catch (err) {
      setObsError(err.message || 'Moderation failed.');
    }
  };

  const handleSubmitReviewItem = (e) => {
    e.preventDefault();
    setRqError('');
    setRqFeedback('');
    try {
      const res = store.submitReviewQueueItem({
        targetId: rqTargetId,
        targetKind: rqTargetKind,
        reviewType: rqType,
        summary: rqSummary,
        evidenceUrl: rqEvidenceUrl,
        actorId,
      });
      setRqRevision((n) => n + 1);
      if (res.duplicateDetected) {
        setRqFeedback(
          `Duplicate pending report detected and merged into ${res.item.id} (count: ${res.item.duplicateCount}).`
        );
      } else {
        setRqFeedback(`Review queue item ${res.item.id} submitted.`);
        setRqSummary('');
        setRqEvidenceUrl('');
      }
    } catch (err) {
      setRqError(err.message || 'Failed to submit review report.');
    }
  };

  const handleResolveReviewItem = (itemId, resolutionAction) => {
    setRqError('');
    setRqFeedback('');
    try {
      const rationale = rqRationaleMap[itemId] || '';
      store.resolveReviewQueueItem({
        itemId,
        resolutionAction,
        actorRole: rqReviewerRole,
        actorId,
        rationale,
      });
      setRqRevision((n) => n + 1);
      setRqFeedback(`Review item ${itemId} updated (${resolutionAction}).`);
    } catch (err) {
      setRqError(err.message || 'Resolution failed.');
    }
  };

  const roleChecklist = ROLE_CHECKLISTS[selectedRole] || ROLE_CHECKLISTS.CITIZEN_APPLICANT;
  const tabLabels = {
    'deadline-planner': plannerLabels[language] || plannerLabels.en,
    'authority-stage': t.tabAuthorityStage,
    'draft-appeal': t.tabDraftAppeal,
    guidance: t.tabGuidance,
    timeline: t.tabTimeline,
    observations: t.tabObservations,
    review: t.tabReview,
  };

  return (
    <main
      className={`rti-prep-page${lowBandwidth ? ' rti-prep-page--low-bandwidth' : ''}`}
      lang={language}
      aria-labelledby="rti-prep-title"
    >
      <div className="rti-live-region" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <header className="rti-header">
        <div>
          <h1 id="rti-prep-title" className="rti-title">
            {t.pageTitle}
          </h1>
          <p className="rti-subtitle">{t.pageSubtitle}</p>
        </div>

        <div className="rti-toolbar" role="region" aria-label="Language and accessibility settings">
          <label className="rti-control-label" htmlFor="rti-lang-select">
            Language
            <select
              id="rti-lang-select"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setLiveAnnouncement(`Language switched to ${e.target.value}.`);
              }}
            >
              {SUPPORTED_RTI_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`rti-toggle-btn${plainLanguage ? ' is-active' : ''}`}
            aria-pressed={plainLanguage}
            onClick={() => setPlainLanguage((v) => !v)}
          >
            {t.plainLanguageLabel}: {plainLanguage ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            className={`rti-toggle-btn${lowBandwidth ? ' is-active' : ''}`}
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {t.lowBandwidthLabel}: {lowBandwidth ? 'ON' : 'OFF'}
          </button>
        </div>
      </header>

      <section className="rti-guardrails" aria-label="Authoritative and privacy guardrails">
        {(!isOnline || lowBandwidth) && (
          <div className="rti-banner rti-banner--offline" role="note">
            {t.offlineBanner}
          </div>
        )}
        {activeTab !== 'deadline-planner' && <>
        <div className="rti-banner" role="note">
          <strong>Authoritative Source Guardrail:</strong> {AUTHORITATIVE_GUARDRAIL_NOTICE}
        </div>
        <div className="rti-banner rti-banner--privacy" role="note">
          <strong>Zero-Credential Privacy Guard:</strong> {PRIVACY_GUARDRAIL_NOTICE}
        </div>
        </>}
      </section>

      <div className="rti-tablist" role="tablist" aria-label="RTI preparation engine sections">
        {TAB_IDS.map((tabId, index) => (
          <button
            key={tabId}
            ref={(el) => {
              tabRefs.current[tabId] = el;
            }}
            id={`rti-tab-${tabId}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tabId}
            aria-controls={`rti-panel-${tabId}`}
            tabIndex={activeTab === tabId ? 0 : -1}
            className={`rti-tab${activeTab === tabId ? ' is-selected' : ''}`}
            onClick={() => {
              setActiveTab(tabId);
              setLiveAnnouncement(`Opened ${tabLabels[tabId]}.`);
            }}
            onKeyDown={(e) => handleTabKeyDown(index, e)}
          >
            {tabLabels[tabId]}
          </button>
        ))}
      </div>

      <section id="rti-panel-deadline-planner" role="tabpanel" aria-labelledby="rti-tab-deadline-planner"
        className="rti-followup-panel" hidden={activeTab !== 'deadline-planner'} lang="en">
        <RtiDeadlinePlanner />
      </section>

      {activeTab === 'authority-stage' && (
        <section
          id="rti-panel-authority-stage"
          role="tabpanel"
          aria-labelledby="rti-tab-authority-stage"
        >
          <div className="rti-section">
            <h2>RTI Stage, Transfer &amp; First-Appeal Evaluator</h2>
            <form onSubmit={handleEvaluateWorkflow} className="rti-form-card">
              <div className="rti-form-grid">
                <label htmlFor="rti-eval-scope">
                  Authority Scope
                  <select
                    id="rti-eval-scope"
                    value={evalScope}
                    onChange={(e) => setEvalScope(e.target.value)}
                  >
                    <option value="state">State / Municipal Public Authority</option>
                    <option value="central">Central Ministry / Central Public Authority</option>
                  </select>
                </label>

                <label htmlFor="rti-eval-state">
                  State / UT Jurisdiction
                  <select
                    id="rti-eval-state"
                    value={evalState}
                    disabled={evalScope === 'central'}
                    onChange={(e) => setEvalState(e.target.value)}
                  >
                    <option value="">-- Select State / UT --</option>
                    {INDIAN_STATES_AND_UTS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label htmlFor="rti-eval-filing">
                  RTI Filing Date
                  <input
                    id="rti-eval-filing"
                    type="date"
                    value={evalFilingDate}
                    onChange={(e) => setEvalFilingDate(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-eval-transfer">
                  Sec 6(3) Transfer Date (Optional)
                  <input
                    id="rti-eval-transfer"
                    type="date"
                    value={evalTransferDate}
                    onChange={(e) => setEvalTransferDate(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-eval-fee-notice">
                  Sec 7(3) Additional Fee Notice Date
                  <input
                    id="rti-eval-fee-notice"
                    type="date"
                    value={evalFeeNoticeDate}
                    onChange={(e) => setEvalFeeNoticeDate(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-eval-fee-paid">
                  Additional Fee Paid Date
                  <input
                    id="rti-eval-fee-paid"
                    type="date"
                    value={evalFeePaidDate}
                    onChange={(e) => setEvalFeePaidDate(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-eval-reply-date">
                  PIO Reply Received Date (Optional)
                  <input
                    id="rti-eval-reply-date"
                    type="date"
                    value={evalReplyDate}
                    onChange={(e) => setEvalReplyDate(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-eval-outcome">
                  Response Stage / Outcome
                  <select
                    id="rti-eval-outcome"
                    value={evalReplyOutcome}
                    onChange={(e) => setEvalReplyOutcome(e.target.value)}
                  >
                    {RTI_REPLY_OUTCOMES.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rti-checkbox-row">
                <label className="rti-checkbox-inline">
                  <input
                    type="checkbox"
                    checked={evalLifeAndLiberty}
                    onChange={(e) => setEvalLifeAndLiberty(e.target.checked)}
                  />
                  Life &amp; Liberty Proviso (48 hours — Sec 7(1))
                </label>
                <label className="rti-checkbox-inline">
                  <input
                    type="checkbox"
                    checked={evalBplApplicant}
                    onChange={(e) => setEvalBplApplicant(e.target.checked)}
                  />
                  BPL Fee Waiver Claimed (Sec 7(5) Proviso)
                </label>
              </div>

              <button type="submit" className="rti-primary-btn">
                {t.evaluateButton}
              </button>
            </form>

            {workflowResult && (
              <div
                className={`rti-banner ${
                  workflowResult.status === WORKFLOW_ASSESSMENT_STATUS.AUTHORITATIVE_STAGE_COMPUTED
                    ? 'rti-banner--verified'
                    : 'rti-banner--warn'
                }`}
                role="region"
                aria-label="RTI stage and deadline evaluation result"
              >
                <p>
                  <strong>Evaluation Status:</strong> {workflowResult.status} ·{' '}
                  <strong>Stage:</strong> {workflowResult.currentStage}
                </p>
                <p>{workflowResult.reason}</p>
                <dl className="rti-meta-dl">
                  <div>
                    <dt>Application Fee</dt>
                    <dd>{workflowResult.feeDisplay}</dd>
                  </div>
                  <div>
                    <dt>BPL Fee Waiver</dt>
                    <dd>{workflowResult.bplEligibilityDisplay}</dd>
                  </div>
                  <div>
                    <dt>Sec 6(3) Transfer Limit</dt>
                    <dd>{workflowResult.transferDeadlineDate}</dd>
                  </div>
                  <div>
                    <dt>PIO Reply Deadline</dt>
                    <dd>{workflowResult.pioDeadlineDate}</dd>
                  </div>
                  <div>
                    <dt>First Appeal Window (Sec 19(1))</dt>
                    <dd>{workflowResult.firstAppealDeadlineDate}</dd>
                  </div>
                  <div>
                    <dt>Sec 7(3) Fee Pause Days</dt>
                    <dd>
                      {workflowResult.feePauseDays === null
                        ? 'UNAVAILABLE'
                        : `${workflowResult.feePauseDays} day(s)`}
                    </dd>
                  </div>
                </dl>
                {workflowResult.officialSourceUrl && (
                  <p>
                    <a
                      href={workflowResult.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Verify Official RTI Portal
                    </a>
                  </p>
                )}
                <ul>
                  {workflowResult.caveats.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="rti-section">
            <h2>Official RTI Rules &amp; Public Authority Directory</h2>
            <div className="rti-filter-grid">
              <label htmlFor="rti-filter-state">
                Filter State / UT
                <select
                  id="rti-filter-state"
                  value={selectedState}
                  onChange={(e) => {
                    setSelectedState(e.target.value);
                    setSelectedDistrict('ALL');
                  }}
                >
                  <option value="ALL">All States &amp; UTs</option>
                  {INDIAN_STATES_AND_UTS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="rti-filter-district">
                Filter District
                <select
                  id="rti-filter-district"
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                >
                  <option value="ALL">All Districts</option>
                  {districtOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="rti-filter-category">
                Service Category
                <select
                  id="rti-filter-category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="ALL">All RTI Stages / Categories</option>
                  {Object.values(SERVICE_CATEGORIES).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {plainLanguage ? cat.plainLabel : cat.label}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="rti-filter-auth-type">
                Authority Type
                <select
                  id="rti-filter-auth-type"
                  value={selectedAuthorityType}
                  onChange={(e) => setSelectedAuthorityType(e.target.value)}
                >
                  <option value="ALL">All Authorities</option>
                  {Object.values(AUTHORITY_TYPES).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.shortLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rti-checkbox-row">
              <label className="rti-checkbox-inline">
                <input
                  type="checkbox"
                  checked={includeNational}
                  onChange={(e) => setIncludeNational(e.target.checked)}
                />
                Include National / Central RTI Rules
              </label>
              <label className="rti-checkbox-inline">
                <input
                  type="checkbox"
                  checked={includeHistorical}
                  onChange={(e) => setIncludeHistorical(e.target.checked)}
                />
                Include Historical / Superseded Rules
              </label>
            </div>

            <h3>Official Statutory Rules ({officialRules.length})</h3>
            {officialRules.length === 0 ? (
              <p className="rti-banner rti-banner--warn">
                No official RTI rules match the selected filters. Do not infer state fees or deadlines.
              </p>
            ) : (
              <div className="rti-card-list">
                {officialRules.map((rule) => (
                  <article key={rule.id} className="rti-card">
                    <div className="rti-card-head">
                      <strong>{rule.title}</strong>
                      <div className="rti-badge-group">
                        <span className="rti-badge rti-badge--official">OFFICIAL RECORD</span>
                        <span className={badgeClassForVerification(rule.evaluation.verificationStatus)}>
                          {rule.evaluation.verificationStatus}
                        </span>
                        <span className="rti-badge rti-badge--private">
                          {rule.evaluation.effectiveLifecycleStatus}
                        </span>
                      </div>
                    </div>
                    <dl className="rti-meta-dl">
                      <div>
                        <dt>Authority</dt>
                        <dd>
                          {rule.authority.name} ({rule.authority.code})
                        </dd>
                      </div>
                      <div>
                        <dt>Geography</dt>
                        <dd>
                          {rule.geography.state} ({rule.geography.jurisdictionLevel})
                        </dd>
                      </div>
                      <div>
                        <dt>Service Category</dt>
                        <dd>
                          {plainLanguage
                            ? SERVICE_CATEGORIES[rule.serviceCategory]?.plainLabel
                            : SERVICE_CATEGORIES[rule.serviceCategory]?.label}
                        </dd>
                      </div>
                      <div>
                        <dt>Fee / PIO / Appeal</dt>
                        <dd>
                          {rule.displayFee} · {rule.displayPioWindow} · {rule.displayAppealWindow}
                        </dd>
                      </div>
                      <div>
                        <dt>Effective Period</dt>
                        <dd>
                          Pub: {rule.effectivePeriod.publicationDate} | Eff:{' '}
                          {rule.effectivePeriod.effectiveFrom} →{' '}
                          {rule.effectivePeriod.effectiveTo || 'Active'}
                        </dd>
                      </div>
                      <div>
                        <dt>Last Verified</dt>
                        <dd>{rule.effectivePeriod.lastVerifiedAt || 'UNKNOWN'}</dd>
                      </div>
                    </dl>
                    {rule.source?.conflictNote && (
                      <p className="rti-banner rti-banner--error">
                        <strong>Conflict Notice:</strong> {rule.source.conflictNote}
                      </p>
                    )}
                    {rule.evaluation.missingFields.length > 0 && (
                      <p className="rti-banner rti-banner--warn">
                        <strong>Incomplete Metadata:</strong> Missing{' '}
                        {rule.evaluation.missingFields.join(', ')}
                      </p>
                    )}
                    {rule.evaluation.safeOfficialUrl ? (
                      <a
                        href={rule.evaluation.safeOfficialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Official Source ({rule.source.citation})
                      </a>
                    ) : (
                      <span>Official Source URL: UNAVAILABLE</span>
                    )}
                  </article>
                ))}
              </div>
            )}

            <h3 style={{ marginTop: '1.25rem' }}>
              Official Public Authorities &amp; PIO/FAA Desks ({officialAuthorities.length})
            </h3>
            <div className="rti-card-list">
              {officialAuthorities.map((authEntry) => (
                <article key={authEntry.id} className="rti-card">
                  <div className="rti-card-head">
                    <strong>{authEntry.name}</strong>
                    <div className="rti-badge-group">
                      <span className="rti-badge rti-badge--official">OFFICIAL RECORD</span>
                      <span
                        className={badgeClassForVerification(authEntry.evaluation.verificationStatus)}
                      >
                        {authEntry.evaluation.verificationStatus}
                      </span>
                    </div>
                  </div>
                  <dl className="rti-meta-dl">
                    <div>
                      <dt>PIO Designation</dt>
                      <dd>{authEntry.authority.pioDesignation || 'UNKNOWN'}</dd>
                    </div>
                    <div>
                      <dt>First Appellate Authority</dt>
                      <dd>{authEntry.authority.faaDesignation || 'UNKNOWN'}</dd>
                    </div>
                    <div>
                      <dt>Jurisdiction</dt>
                      <dd>
                        {authEntry.geography.district
                          ? `${authEntry.geography.district}, ${authEntry.geography.state}`
                          : authEntry.geography.state}
                      </dd>
                    </div>
                    <div>
                      <dt>Filing Channel &amp; Hours</dt>
                      <dd>
                        {authEntry.displayPortalStatus} · {authEntry.displayOfficeHours}
                      </dd>
                    </div>
                    <div>
                      <dt>Last Verified</dt>
                      <dd>{authEntry.effectivePeriod.lastVerifiedAt || 'UNKNOWN'}</dd>
                    </div>
                  </dl>
                  {authEntry.evaluation.safeOfficialUrl ? (
                    <a
                      href={authEntry.evaluation.safeOfficialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Official Authority Portal
                    </a>
                  ) : (
                    <span>Official Portal URL: UNAVAILABLE</span>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'draft-appeal' && (
        <section
          id="rti-panel-draft-appeal"
          role="tabpanel"
          aria-labelledby="rti-tab-draft-appeal"
        >
          <div className="rti-section">
            <h2>Focused RTI Draft Questions Builder (Section 2(f))</h2>
            <form onSubmit={handleBuildFocusedDraft} className="rti-form-card">
              <div className="rti-form-grid">
                <label htmlFor="rti-draft-template">
                  Topic Template
                  <select
                    id="rti-draft-template"
                    value={draftTemplateId}
                    onChange={(e) => setDraftTemplateId(e.target.value)}
                  >
                    {FOCUSED_QUESTION_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.topicLabel}
                      </option>
                    ))}
                  </select>
                </label>

                <label htmlFor="rti-draft-authority">
                  Target Public Authority
                  <input
                    id="rti-draft-authority"
                    type="text"
                    value={draftAuthorityName}
                    onChange={(e) => setDraftAuthorityName(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-draft-subject">
                  Work / Subject / Locality
                  <input
                    id="rti-draft-subject"
                    type="text"
                    value={draftSubject}
                    onChange={(e) => setDraftSubject(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-draft-ref">
                  Opaque Reference / Work ID
                  <input
                    id="rti-draft-ref"
                    type="text"
                    value={draftRefId}
                    onChange={(e) => setDraftRefId(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-draft-range">
                  Date / Period Covered
                  <input
                    id="rti-draft-range"
                    type="text"
                    value={draftDateRange}
                    onChange={(e) => setDraftDateRange(e.target.value)}
                  />
                </label>
              </div>

              <label className="rti-control-label" htmlFor="rti-draft-custom">
                Optional Additional Specific Question (No Aadhaar/Phone/Email/Passwords)
                <textarea
                  id="rti-draft-custom"
                  rows={2}
                  value={draftCustomQuestion}
                  onChange={(e) => setDraftCustomQuestion(e.target.value)}
                />
              </label>

              {focusedDraftError && (
                <p className="rti-banner rti-banner--error" role="alert">
                  {focusedDraftError}
                </p>
              )}

              <button type="submit" className="rti-primary-btn">
                Generate Focused RTI Questions
              </button>
            </form>

            {focusedDraftOutput && (
              <div>
                <p className="rti-banner rti-banner--warn" style={{ marginTop: '0.85rem' }}>
                  <strong>Draft Tip:</strong> {focusedDraftOutput.avoidPhrase}
                </p>
                <pre className="rti-draft-pre">{focusedDraftOutput.draftText}</pre>
              </div>
            )}
          </div>

          <div className="rti-section">
            <h2>First Appeal Readiness Checklist &amp; Preparation Brief (Section 19(1))</h2>
            <ul className="rti-checklist">
              {FIRST_APPEAL_CHECKLIST.map((item) => (
                <li key={item.id}>
                  <label className="rti-checkbox-inline">
                    <input
                      type="checkbox"
                      checked={Boolean(appealChecklistProgress[item.id])}
                      onChange={() => handleToggleAppealChecklist(item.id)}
                    />
                    {item.label}
                  </label>
                </li>
              ))}
            </ul>

            <form onSubmit={handleBuildAppealBrief} className="rti-form-card" style={{ marginTop: '1rem' }}>
              <div className="rti-form-grid">
                <label htmlFor="rti-appeal-faa">
                  First Appellate Authority (FAA) Designation
                  <input
                    id="rti-appeal-faa"
                    type="text"
                    value={appealFaaDesignation}
                    onChange={(e) => setAppealFaaDesignation(e.target.value)}
                  />
                </label>

                <label htmlFor="rti-appeal-exemption">
                  Section Cited by PIO (If Rejected)
                  <input
                    id="rti-appeal-exemption"
                    type="text"
                    placeholder="e.g., Section 8(1)(j)"
                    value={appealExemptionCited}
                    onChange={(e) => setAppealExemptionCited(e.target.value)}
                  />
                </label>
              </div>

              {appealBriefError && (
                <p className="rti-banner rti-banner--error" role="alert">
                  {appealBriefError}
                </p>
              )}

              <button type="submit" className="rti-primary-btn">
                Prepare First Appeal Brief
              </button>
            </form>

            {appealBriefOutput && (
              <pre className="rti-draft-pre">{appealBriefOutput.draftText}</pre>
            )}
          </div>
        </section>
      )}

      {activeTab === 'guidance' && (
        <section id="rti-panel-guidance" role="tabpanel" aria-labelledby="rti-tab-guidance">
          <div className="rti-section">
            <h2>Plain-Language RTI Transfer, Response &amp; Appeal Steps</h2>
            <ol className="rti-steps-list">
              {PLAIN_LANGUAGE_STEPS.map((step) => (
                <li key={step.stepNumber}>
                  <strong>{step.stage}</strong> ({step.statutoryAnchor})
                  <p>{plainLanguage ? step.plainSummary : step.technicalSummary}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="rti-section">
            <h2>Role-Specific RTI Checklists</h2>
            <label className="rti-control-label" htmlFor="rti-role-select">
              Select Role
              <select
                id="rti-role-select"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
              >
                {APPLICANT_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <ul className="rti-checklist">
              {roleChecklist.map((item) => (
                <li key={item.id}>
                  <label className="rti-checkbox-inline">
                    <input
                      type="checkbox"
                      checked={Boolean(checklistProgress[item.id])}
                      onChange={() => handleToggleRoleChecklistItem(item.id)}
                    />
                    {item.text}
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="rti-section">
            <h2>RTI Statutory Glossary</h2>
            <div className="rti-glossary-search" style={{ marginBottom: '0.85rem' }}>
              <label className="rti-control-label" htmlFor="rti-glossary-search">
                Search RTI Terms
                <input
                  id="rti-glossary-search"
                  type="text"
                  placeholder="Search e.g. Deemed Refusal, Section 6(3), FAA..."
                  value={glossaryQuery}
                  onChange={(e) => setGlossaryQuery(e.target.value)}
                />
              </label>
            </div>
            <div className="rti-glossary-grid">
              {filteredGlossary.map((entry) => (
                <article key={entry.term} className="rti-card">
                  <strong>{entry.term}</strong>
                  <p>{entry.plainMeaning}</p>
                  <small>{entry.statutoryNote}</small>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'timeline' && (
        <section id="rti-panel-timeline" role="tabpanel" aria-labelledby="rti-tab-timeline">
          <div className="rti-section">
            <h2>Private User-Entered RTI Case Milestones &amp; Chronology</h2>
            <div className="rti-banner rti-banner--privacy" role="note">
              <p>
                <strong>Local Device Persistence Consent:</strong>{' '}
                {storageConsent
                  ? 'Consent Granted — milestones persist locally without credentials or PII.'
                  : 'Consent Not Granted — milestones stay in memory only until you opt in.'}
              </p>
              <div className="rti-actions-row">
                {!storageConsent ? (
                  <button
                    type="button"
                    className="rti-primary-btn"
                    onClick={() => handleToggleConsent(true)}
                  >
                    Enable Consent-Gated Local Save
                  </button>
                ) : (
                  <button
                    type="button"
                    className="rti-secondary-btn"
                    onClick={() => handleToggleConsent(false)}
                  >
                    Withdraw Consent &amp; Purge Local Data
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleAddMilestone} className="rti-form-card">
              <div className="rti-form-grid">
                <label htmlFor="rti-ms-title">
                  Case Title (Opaque — No Personal IDs)
                  <input
                    id="rti-ms-title"
                    type="text"
                    value={msCaseTitle}
                    onChange={(e) => setMsCaseTitle(e.target.value)}
                  />
                </label>
                <label htmlFor="rti-ms-authority">
                  Public Authority
                  <input
                    id="rti-ms-authority"
                    type="text"
                    placeholder="e.g., MCD Zonal PIO"
                    value={msAuthorityName}
                    onChange={(e) => setMsAuthorityName(e.target.value)}
                  />
                </label>
                <label htmlFor="rti-ms-type">
                  Milestone Stage
                  <select
                    id="rti-ms-type"
                    value={msType}
                    onChange={(e) => setMsType(e.target.value)}
                  >
                    {MILESTONE_TYPES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label htmlFor="rti-ms-date">
                  Event Date
                  <input
                    id="rti-ms-date"
                    type="date"
                    value={msDate}
                    onChange={(e) => setMsDate(e.target.value)}
                  />
                </label>
                <label htmlFor="rti-ms-ref">
                  Opaque Diary / Reference Code
                  <input
                    id="rti-ms-ref"
                    type="text"
                    value={msRefCode}
                    onChange={(e) => setMsRefCode(e.target.value)}
                  />
                </label>
              </div>
              <label className="rti-control-label" htmlFor="rti-ms-notes">
                Private Notes
                <textarea
                  id="rti-ms-notes"
                  rows={2}
                  value={msNotes}
                  onChange={(e) => setMsNotes(e.target.value)}
                />
              </label>

              {msError && (
                <p className="rti-banner rti-banner--error" role="alert">
                  {msError}
                </p>
              )}

              <div className="rti-actions-row">
                <button type="submit" className="rti-primary-btn">
                  Save Private Milestone
                </button>
                <button
                  type="button"
                  className="rti-secondary-btn"
                  onClick={() => handleDownloadChronology('json')}
                >
                  Download Chronology (JSON)
                </button>
                <button
                  type="button"
                  className="rti-secondary-btn"
                  onClick={() => handleDownloadChronology('markdown')}
                >
                  Download Chronology (Markdown)
                </button>
              </div>
            </form>

            <div className="rti-card-list" style={{ marginTop: '1rem' }}>
              {milestones.length === 0 ? (
                <p>No private RTI milestones logged yet.</p>
              ) : (
                milestones.map((m) => (
                  <article key={m.id} className="rti-card">
                    <div className="rti-card-head">
                      <strong>
                        {m.eventDate} — {m.caseTitle}
                      </strong>
                      <span className="rti-badge rti-badge--private">{m.visibility}</span>
                    </div>
                    <p>
                      <strong>Stage:</strong> {m.milestoneType} · <strong>Authority:</strong>{' '}
                      {m.authorityName}
                      {m.referenceCode ? ` · Ref: ${m.referenceCode}` : ''}
                    </p>
                    {m.notes && <p>{m.notes}</p>}
                    <button
                      type="button"
                      className="rti-link-btn"
                      onClick={() => handleDeleteMilestone(m.id)}
                    >
                      Delete Milestone
                    </button>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'observations' && (
        <section
          id="rti-panel-observations"
          role="tabpanel"
          aria-labelledby="rti-tab-observations"
        >
          <div className="rti-section">
            <h2>Community Observations (Strictly Separate From Official Records)</h2>
            <p className="rti-banner rti-banner--warn" role="note">
              Community observations describe procedural counter experiences and never alter
              official statutory deadlines, fees, or eligibility. Reports remain{' '}
              <strong>PRIVATE</strong> unless you opt in and a moderator approves them.
            </p>

            <form onSubmit={handleSubmitObservation} className="rti-form-card">
              <div className="rti-form-grid">
                <label htmlFor="rti-obs-target">
                  Authority Reference
                  <input
                    id="rti-obs-target"
                    type="text"
                    value={obsTargetId}
                    onChange={(e) => setObsTargetId(e.target.value)}
                  />
                </label>
                <label htmlFor="rti-obs-category">
                  Observation Category
                  <select
                    id="rti-obs-category"
                    value={obsCategory}
                    onChange={(e) => setObsCategory(e.target.value)}
                  >
                    <option value="TRANSFER_DELAY_OBSERVATION">Transfer / Counter Observation</option>
                    <option value="PORTAL_AVAILABILITY">Portal Availability</option>
                    <option value="POSTAL_RETURN_NOTE">Postal / Receipt Note</option>
                  </select>
                </label>
                <label htmlFor="rti-obs-title">
                  Observation Title
                  <input
                    id="rti-obs-title"
                    type="text"
                    value={obsTitle}
                    onChange={(e) => setObsTitle(e.target.value)}
                  />
                </label>
              </div>
              <label className="rti-control-label" htmlFor="rti-obs-notes">
                Observation Details (Zero Credentials or Sensitive Personal Data)
                <textarea
                  id="rti-obs-notes"
                  rows={2}
                  value={obsNotes}
                  onChange={(e) => setObsNotes(e.target.value)}
                />
              </label>
              <label className="rti-checkbox-inline">
                <input
                  type="checkbox"
                  checked={obsShareForModeration}
                  onChange={(e) => setObsShareForModeration(e.target.checked)}
                />
                Explicitly share for human moderation (leave unchecked to keep PRIVATE)
              </label>

              {obsError && (
                <p className="rti-banner rti-banner--error" role="alert">
                  {obsError}
                </p>
              )}
              {obsFeedback && (
                <p className="rti-banner rti-banner--verified" role="status">
                  {obsFeedback}
                </p>
              )}

              <button type="submit" className="rti-primary-btn">
                Save Observation
              </button>
            </form>

            <div className="rti-actions-row" style={{ marginTop: '1rem' }}>
              <label className="rti-control-label" htmlFor="rti-obs-role">
                Viewer / Moderator Role Preview
                <select
                  id="rti-obs-role"
                  value={modRole}
                  onChange={(e) => setModRole(e.target.value)}
                >
                  <option value="citizen">citizen</option>
                  {ALLOWED_REVIEWER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rti-card-list" style={{ marginTop: '0.85rem' }}>
              {visibleObservations.map((obs) => (
                <article key={obs.id} className="rti-card">
                  <div className="rti-card-head">
                    <strong>{obs.title}</strong>
                    <div className="rti-badge-group">
                      <span className="rti-badge rti-badge--community">COMMUNITY OBSERVATION</span>
                      <span className="rti-badge rti-badge--private">{obs.visibility}</span>
                    </div>
                  </div>
                  <p>{obs.notes}</p>
                  {obs.moderationRationale && (
                    <p>
                      <small>Moderation rationale: {obs.moderationRationale}</small>
                    </p>
                  )}
                  {obs.visibility === OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION &&
                    ALLOWED_REVIEWER_ROLES.includes(modRole) && (
                      <div className="rti-actions-row">
                        <input
                          type="text"
                          aria-label={`Moderation rationale for ${obs.title}`}
                          placeholder="Mandatory moderation rationale..."
                          value={modRationaleMap[obs.id] || ''}
                          onChange={(e) =>
                            setModRationaleMap((prev) => ({ ...prev, [obs.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="rti-primary-btn"
                          onClick={() => handleModerateObservation(obs.id, 'approve')}
                        >
                          Approve Public
                        </button>
                        <button
                          type="button"
                          className="rti-secondary-btn"
                          onClick={() => handleModerateObservation(obs.id, 'reject')}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'review' && (
        <section id="rti-panel-review" role="tabpanel" aria-labelledby="rti-tab-review">
          <div className="rti-section">
            <h2>Human Review Queue (Corrections, Conflicts &amp; Outdated Entries)</h2>
            <form onSubmit={handleSubmitReviewItem} className="rti-form-card">
              <div className="rti-form-grid">
                <label htmlFor="rti-rq-target">
                  Target Record ID
                  <input
                    id="rti-rq-target"
                    type="text"
                    value={rqTargetId}
                    onChange={(e) => setRqTargetId(e.target.value)}
                  />
                </label>
                <label htmlFor="rti-rq-kind">
                  Target Record Kind
                  <select
                    id="rti-rq-kind"
                    value={rqTargetKind}
                    onChange={(e) => setRqTargetKind(e.target.value)}
                  >
                    <option value="RTI_RULE">RTI_RULE</option>
                    <option value="OFFICIAL_AUTHORITY">OFFICIAL_AUTHORITY</option>
                  </select>
                </label>
                <label htmlFor="rti-rq-type">
                  Issue Type
                  <select
                    id="rti-rq-type"
                    value={rqType}
                    onChange={(e) => setRqType(e.target.value)}
                  >
                    {Object.values(REVIEW_QUEUE_TYPE).map((rt) => (
                      <option key={rt} value={rt}>
                        {rt}
                      </option>
                    ))}
                  </select>
                </label>
                <label htmlFor="rti-rq-url">
                  Official Source Evidence URL (Optional)
                  <input
                    id="rti-rq-url"
                    type="url"
                    placeholder="https://..."
                    value={rqEvidenceUrl}
                    onChange={(e) => setRqEvidenceUrl(e.target.value)}
                  />
                </label>
              </div>
              <label className="rti-control-label" htmlFor="rti-rq-summary">
                Correction / Conflict Summary
                <textarea
                  id="rti-rq-summary"
                  rows={2}
                  value={rqSummary}
                  onChange={(e) => setRqSummary(e.target.value)}
                />
              </label>

              {rqError && (
                <p className="rti-banner rti-banner--error" role="alert">
                  {rqError}
                </p>
              )}
              {rqFeedback && (
                <p className="rti-banner rti-banner--verified" role="status">
                  {rqFeedback}
                </p>
              )}

              <button type="submit" className="rti-primary-btn">
                Submit to Human Review Queue
              </button>
            </form>

            <div className="rti-form-grid" style={{ marginTop: '1rem' }}>
              <label htmlFor="rti-rq-filter">
                Filter Queue Status
                <select
                  id="rti-rq-filter"
                  value={rqStatusFilter}
                  onChange={(e) => setRqStatusFilter(e.target.value)}
                >
                  <option value="ALL">All Queue Items</option>
                  {Object.values(REVIEW_QUEUE_STATUS).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="rti-rq-role">
                Active Reviewer Role
                <select
                  id="rti-rq-role"
                  value={rqReviewerRole}
                  onChange={(e) => setRqReviewerRole(e.target.value)}
                >
                  <option value="citizen">citizen (read-only)</option>
                  {ALLOWED_REVIEWER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rti-card-list">
              {reviewQueueItems.map((item) => (
                <article key={item.id} className="rti-card">
                  <div className="rti-card-head">
                    <strong>
                      {item.id} — {item.targetId}
                    </strong>
                    <div className="rti-badge-group">
                      <span className="rti-badge rti-badge--warn">{item.reviewType}</span>
                      <span className="rti-badge rti-badge--private">{item.status}</span>
                      <span className="rti-badge rti-badge--official">
                        Reports: {item.duplicateCount || 1}
                      </span>
                    </div>
                  </div>
                  <p>{item.summary}</p>
                  {item.resolutionRationale && (
                    <p>
                      <small>
                        Resolution ({item.resolvedBy}): {item.resolutionRationale}
                      </small>
                    </p>
                  )}
                  {item.status === REVIEW_QUEUE_STATUS.PENDING && (
                    <div className="rti-actions-row">
                      <input
                        type="text"
                        aria-label={`Resolution rationale for ${item.id}`}
                        placeholder="Mandatory reviewer rationale..."
                        value={rqRationaleMap[item.id] || ''}
                        onChange={(e) =>
                          setRqRationaleMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="rti-primary-btn"
                        onClick={() => handleResolveReviewItem(item.id, 'CONFIRM_VERIFIED')}
                      >
                        Confirm Verified
                      </button>
                      <button
                        type="button"
                        className="rti-secondary-btn"
                        onClick={() => handleResolveReviewItem(item.id, 'MARK_CONFLICTING')}
                      >
                        Mark Conflicting
                      </button>
                      <button
                        type="button"
                        className="rti-secondary-btn"
                        onClick={() => handleResolveReviewItem(item.id, 'DISMISS')}
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <h3 style={{ marginTop: '1.25rem' }}>Immutable Audit History ({auditHistory.length})</h3>
            <ul className="rti-audit-list">
              {auditHistory.map((entry) => (
                <li key={entry.id} className="rti-audit-item">
                  <strong>{entry.action}</strong> ({entry.actorRole}) · {entry.targetId} ·{' '}
                  {entry.timestamp}
                  <div>{entry.summary}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
