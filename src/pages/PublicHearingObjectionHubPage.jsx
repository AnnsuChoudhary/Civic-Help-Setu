import WorksNotices from '../components/worksNotices/WorksNotices';
import HearingNoticeMonitor from '../components/hearingNoticeMonitor/HearingNoticeMonitor';
import { worksLabels } from '../components/worksNotices/catalog';
import { useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  HUB_TRANSLATIONS,
  INDIAN_STATES_AND_UTS,
  JURISDICTION_LEVEL_LABELS,
  MILESTONE_TYPES,
  OBSERVATION_VISIBILITY,
  PARTICIPANT_ROLES,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  PUBLIC_HEARING_GLOSSARY,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  SERVICE_CATEGORIES,
  SUPPORTED_HUB_LANGUAGES,
  VERIFICATION_STATUS,
} from '../data/publicHearingObjectionData';
import {
  buildAmendmentTimeline,
  buildCaseChronology,
  exportChronologyJson,
  exportChronologyMarkdown,
  publicHearingObjectionStore,
  queryOfficialNotices,
} from '../services/publicHearingObjectionService';
import {
  clearHubWorkspaceState,
  getHubStorageConsent,
  loadHubWorkspaceState,
  saveHubWorkspaceState,
  setHubStorageConsent,
} from '../services/publicHearingObjectionStorage';
import { LanguageContext } from '../context/LanguageContext';
import { useOptionalAuth } from '../context/AuthContext';
import './PublicHearingObjectionHubPage.css';

const TAB_IDS = ['catalogue', 'guidance', 'drafter', 'chronology', 'observations', 'review', 'works', 'monitor'];
const monitorLabels = {
  en: 'Official notice monitor', hi: 'आधिकारिक सूचना मॉनिटर',
  bn: 'সরকারি বিজ্ঞপ্তি পর্যবেক্ষণ', ta: 'அதிகாரப்பூர்வ அறிவிப்பு கண்காணிப்பு',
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

export default function PublicHearingObjectionHubPage({
  store = publicHearingObjectionStore,
  storage = browserStorage(),
  initialOnline = typeof navigator !== 'undefined' ? navigator.onLine : true,
  initialLowBandwidth = false,
  initialError = '',
}) {
  const langContext = useContext(LanguageContext);
  const auth = useOptionalAuth();
  const actorId = auth?.user?.id || auth?.user?.email || 'citizen_anon';

  const [localLang, setLocalLang] = useState(langContext?.language || 'en');
  const [localPlain, setLocalPlain] = useState(Boolean(langContext?.isPlainLanguage));
  const activeLang = HUB_TRANSLATIONS[localLang] ? localLang : 'en';
  const copy = HUB_TRANSLATIONS[activeLang] || HUB_TRANSLATIONS.en;

  const [isOnline] = useState(initialOnline);
  const [lowBandwidth, setLowBandwidth] = useState(() => {
    if (initialLowBandwidth) return true;
    if (!initialOnline) return true;
    if (typeof navigator !== 'undefined' && navigator.connection?.saveData) return true;
    return false;
  });

  const [activeTab, setActiveTab] = useState('catalogue');
  const tabRefs = useRef({});
  const [liveStatus, setLiveStatus] = useState('');
  const [errorBanner, setErrorBanner] = useState(initialError);

  // Filters
  const [jurisdictionLevel, setJurisdictionLevel] = useState('all');
  const [selectedState, setSelectedState] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [asOfDate, setAsOfDate] = useState('2026-12-19');
  const [includeHistorical, setIncludeHistorical] = useState(false);
  const [includeNational, setIncludeNational] = useState(true);

  const [selectedNoticeId, setSelectedNoticeId] = useState(
    () => store.getAllNotices()[0]?.id || ''
  );
  const [expandedAmendmentId, setExpandedAmendmentId] = useState(null);

  // Guidance / checklist / glossary state
  const [glossarySearch, setGlossarySearch] = useState('');
  const [selectedRole, setSelectedRole] = useState('RESIDENT_CITIZEN');

  // Consent-gated storage state
  const [storageConsent, setStorageConsentState] = useState(() =>
    getHubStorageConsent(storage, actorId)
  );
  const [savedState] = useState(() => loadHubWorkspaceState({ storage, actorId }));
  const [checklistProgress, setChecklistProgress] = useState(
    () => savedState?.checklistProgress || {}
  );

  // Reactive snapshots from store
  const [storeVersion, setStoreVersion] = useState(0);
  const bumpStore = useCallback(() => setStoreVersion((v) => v + 1), []);

  // Drafter & proof log state
  const [draftRole, setDraftRole] = useState('RESIDENT_CITIZEN');
  const [clauseRef, setClauseRef] = useState('');
  const [factualGrounds, setFactualGrounds] = useState('');
  const [requestedModification, setRequestedModification] = useState('');
  const [supportingCitation, setSupportingCitation] = useState('');
  const [proofChannel, setProofChannel] = useState('PORTAL');
  const [proofDate, setProofDate] = useState('2026-12-19');
  const [proofRef, setProofRef] = useState('');
  const [proofDesk, setProofDesk] = useState('');

  // Milestones & chronology state
  const [milestoneType, setMilestoneType] = useState(MILESTONE_TYPES[0].id);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDate, setMilestoneDate] = useState('2026-12-19');
  const [milestoneNotes, setMilestoneNotes] = useState('');
  const [includePrivateNotesInExport, setIncludePrivateNotesInExport] = useState(false);

  // Community observation form state
  const [obsTitle, setObsTitle] = useState('');
  const [obsType, setObsType] = useState('VENUE_ACCESSIBILITY');
  const [obsDesc, setObsDesc] = useState('');

  // Review queue & moderation form state
  const [reviewerRole, setReviewerRole] = useState('citizen');
  const [reviewQueueType, setReviewQueueType] = useState(REVIEW_QUEUE_TYPE.CORRECTION);
  const [reviewSummary, setReviewSummary] = useState('');
  const [reviewEvidence, setReviewEvidence] = useState('');
  const [reviewRationale, setReviewRationale] = useState('');

  const persistIfConsented = useCallback(
    (nextChecklist = checklistProgress) => {
      if (!storageConsent) return;
      saveHubWorkspaceState(
        {
          milestones: store.milestones.filter((m) => m.actorId === actorId),
          drafts: store.drafts.filter((d) => d.actorId === actorId),
          proofs: store.proofs.filter((p) => p.actorId === actorId),
          checklistProgress: nextChecklist,
          observations: store
            .listVisibleObservations({ actorId })
            .filter((o) => o.submittedByActorId === actorId),
        },
        { storage, actorId }
      );
    },
    [actorId, checklistProgress, storage, storageConsent, store]
  );

  const notices = useMemo(() => {
    void storeVersion;
    return queryOfficialNotices(store.getAllNotices(), {
      jurisdictionLevel,
      state: selectedState,
      serviceCategory: selectedCategory,
      query: searchQuery,
      asOfDate,
      includeHistorical,
      includeNational,
    });
  }, [
    asOfDate,
    includeHistorical,
    includeNational,
    jurisdictionLevel,
    searchQuery,
    selectedCategory,
    selectedState,
    store,
    storeVersion,
  ]);

  const selectedNotice = useMemo(() => {
    void storeVersion;
    return store.getNoticeById(selectedNoticeId) || notices[0] || null;
  }, [notices, selectedNoticeId, store, storeVersion]);

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return PUBLIC_HEARING_GLOSSARY;
    return PUBLIC_HEARING_GLOSSARY.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) ||
        entry.plainDefinition.toLowerCase().includes(q)
    );
  }, [glossarySearch]);

  const chronology = useMemo(() => {
    void storeVersion;
    return buildCaseChronology({
      notice: selectedNotice,
      milestones: store.milestones.filter((m) => m.actorId === actorId),
      drafts: store.drafts.filter((d) => d.actorId === actorId),
      proofs: store.proofs.filter((p) => p.actorId === actorId),
      includePrivateNotes: includePrivateNotesInExport,
      asOfDate,
    });
  }, [actorId, asOfDate, includePrivateNotesInExport, selectedNotice, store, storeVersion]);

  const visibleObservations = useMemo(() => {
    void storeVersion;
    return store.listVisibleObservations({ actorId });
  }, [actorId, store, storeVersion]);

  const reviewItems = useMemo(() => {
    void storeVersion;
    return store.listReviewQueue('all');
  }, [store, storeVersion]);

  const auditEntries = useMemo(() => {
    void storeVersion;
    return store.getAuditHistory();
  }, [store, storeVersion]);

  const handleLanguageChange = (nextCode) => {
    setLocalLang(nextCode);
    if (langContext?.setLanguage) langContext.setLanguage(nextCode);
    setLiveStatus(`Language switched to ${nextCode}.`);
  };

  const handlePlainLanguageToggle = () => {
    setLocalPlain((p) => !p);
    if (langContext?.togglePlainLanguage) langContext.togglePlainLanguage();
  };

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TAB_IDS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_IDS.length - 1;
    else return;

    event.preventDefault();
    const nextTabId = TAB_IDS[nextIndex];
    setActiveTab(nextTabId);
    tabRefs.current[nextTabId]?.focus();
  };

  const handleConsentToggle = (granted) => {
    const res = setHubStorageConsent(granted, storage, actorId);
    setStorageConsentState(res.consentGranted);
    if (granted) {
      persistIfConsented(checklistProgress);
      setLiveStatus('Private local device storage enabled with explicit consent.');
    } else {
      setChecklistProgress({});
      setLiveStatus('Storage consent revoked and local device cache purged.');
    }
  };

  const handleClearLocalData = () => {
    clearHubWorkspaceState({ storage, actorId });
    setStorageConsentState(false);
    setChecklistProgress({});
    setLiveStatus('Cleared local private drafts and consent record.');
  };

  const handleToggleChecklistItem = (itemId) => {
    const next = { ...checklistProgress, [itemId]: !checklistProgress[itemId] };
    setChecklistProgress(next);
    persistIfConsented(next);
  };

  const handleCreateDraft = (e) => {
    e.preventDefault();
    setErrorBanner('');
    try {
      const draft = store.createStructuredObjectionDraft(
        {
          noticeId: selectedNotice?.id,
          roleId: draftRole,
          clauseReference: clauseRef,
          factualGrounds,
          requestedModification,
          supportingCitation,
        },
        actorId
      );
      setClauseRef('');
      setFactualGrounds('');
      setRequestedModification('');
      setSupportingCitation('');
      bumpStore();
      persistIfConsented();
      setLiveStatus(`Saved private objection draft ${draft.id} for ${draft.noticeNumber}.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleLogProof = (e) => {
    e.preventDefault();
    setErrorBanner('');
    try {
      const proof = store.createSubmissionProofEntry(
        {
          noticeId: selectedNotice?.id,
          channel: proofChannel,
          submittedDate: proofDate,
          maskedReceiptRef: proofRef,
          officeDesk: proofDesk,
        },
        actorId
      );
      setProofRef('');
      setProofDesk('');
      bumpStore();
      persistIfConsented();
      setLiveStatus(`Logged private submission proof ${proof.maskedReceiptRef}.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleAddMilestone = (e) => {
    e.preventDefault();
    setErrorBanner('');
    try {
      const ms = store.addCaseMilestone(
        {
          noticeId: selectedNotice?.id,
          milestoneType,
          title: milestoneTitle,
          date: milestoneDate,
          notes: milestoneNotes,
        },
        actorId
      );
      setMilestoneTitle('');
      setMilestoneNotes('');
      bumpStore();
      persistIfConsented();
      setLiveStatus(`Added private milestone "${ms.title}".`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleCreateObservation = (e) => {
    e.preventDefault();
    setErrorBanner('');
    try {
      const obs = store.createCommunityObservation(
        {
          noticeId: selectedNotice?.id,
          title: obsTitle,
          observationType: obsType,
          description: obsDesc,
          geography: selectedNotice?.geography || {},
        },
        actorId
      );
      setObsTitle('');
      setObsDesc('');
      bumpStore();
      persistIfConsented();
      setLiveStatus(
        obs.duplicateWarning
          ? `Saved private observation with duplicate warning matching "${obs.duplicateWarning.matchedTitle}".`
          : 'Saved private observation (visible only to you until shared).'
      );
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleShareObservation = (obsId) => {
    setErrorBanner('');
    try {
      store.shareObservationForModeration(obsId, actorId);
      bumpStore();
      setLiveStatus('Observation submitted for moderation review.');
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleModerateObservation = (obsId, decision) => {
    setErrorBanner('');
    try {
      store.moderateCommunityObservation(
        obsId,
        decision,
        { userId: actorId, role: reviewerRole },
        reviewRationale || `Moderated as ${decision}`
      );
      bumpStore();
      setLiveStatus(`Observation marked ${decision}.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleSubmitReviewItem = (e) => {
    e.preventDefault();
    setErrorBanner('');
    try {
      const res = store.submitReviewQueueItem(
        {
          queueType: reviewQueueType,
          noticeId: selectedNotice?.id,
          summary: reviewSummary,
          evidence: reviewEvidence,
        },
        actorId
      );
      setReviewSummary('');
      setReviewEvidence('');
      bumpStore();
      setLiveStatus(
        res.deduplicated
          ? 'Duplicate pending review report detected; linked to existing review queue item.'
          : 'Submitted item to the human review queue.'
      );
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleResolveReviewItem = (queueId, status) => {
    setErrorBanner('');
    try {
      store.resolveReviewQueueItem(
        queueId,
        status,
        { userId: actorId, role: reviewerRole },
        reviewRationale
      );
      setReviewRationale('');
      bumpStore();
      setLiveStatus(`Review item updated to ${status}.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const renderBadgeClass = (state) => {
    if (state === VERIFICATION_STATUS.VERIFIED) return 'phoh-badge phoh-badge--verified';
    if (state === VERIFICATION_STATUS.STALE) return 'phoh-badge phoh-badge--stale';
    if (state === VERIFICATION_STATUS.CONFLICTING) return 'phoh-badge phoh-badge--conflict';
    return 'phoh-badge phoh-badge--incomplete';
  };

  const roleChecklist = ROLE_CHECKLISTS[selectedRole] || [];
  const completedCount = roleChecklist.filter((i) => checklistProgress[i.id]).length;

  return (
    <main
      className={`phoh-page${lowBandwidth ? ' phoh-page--low-bandwidth' : ''}`}
      lang={activeLang}
      aria-label={copy.title}
    >
      <div className="phoh-container">
        <header className="phoh-header">
          <span className="phoh-eyebrow">{copy.eyebrow}</span>
          <h1>{copy.title}</h1>
          <p className="phoh-subtitle">{copy.subtitle}</p>

          <div className="phoh-toolbar" role="region" aria-label="Accessibility and language controls">
            <label className="phoh-control-group">
              <span>Language</span>
              <select
                className="phoh-select"
                aria-label="Select hub language"
                value={activeLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
              >
                {SUPPORTED_HUB_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel} ({l.label})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="phoh-btn"
              aria-pressed={localPlain}
              onClick={handlePlainLanguageToggle}
            >
              {copy.plainLanguageLabel}: {localPlain ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              className="phoh-btn"
              aria-pressed={lowBandwidth}
              onClick={() => setLowBandwidth((v) => !v)}
            >
              {lowBandwidth ? copy.lowBandwidthOn : copy.lowBandwidthOff}
            </button>
          </div>
        </header>

        <div role="status" aria-live="polite" className="phoh-sr-only">
          {liveStatus}
        </div>

        {!isOnline && (
          <div className="phoh-banner phoh-banner--warn" role="status">
            <strong>Offline Snapshot Active:</strong> Live portal verification is unavailable offline. Showing cached notice fixtures; verify source links once reconnected.
          </div>
        )}

        {errorBanner && (
          <div className="phoh-banner phoh-banner--error" role="alert">
            <strong>Action Error:</strong> {errorBanner}
          </div>
        )}

        <div className="phoh-banner" role="note">
          <strong>Authoritative Source Guardrail:</strong> {AUTHORITATIVE_GUARDRAIL_NOTICE}{' '}
          <span>{copy.noInferenceNotice}</span>
        </div>

        <div className="phoh-banner phoh-banner--warn" role="note">
          <strong>Privacy Notice:</strong> {PRIVACY_GUARDRAIL_NOTICE}
        </div>

        <div className="phoh-tablist" role="tablist" aria-label="Public Hearing & Objection Hub Sections">
          {TAB_IDS.map((tabId, idx) => (
            <button
              key={tabId}
              ref={(el) => {
                tabRefs.current[tabId] = el;
              }}
              id={`phoh-tab-${tabId}`}
              type="button"
              role="tab"
              className="phoh-tab"
              aria-selected={activeTab === tabId}
              aria-controls={`phoh-panel-${tabId}`}
              tabIndex={activeTab === tabId ? 0 : -1}
              onClick={() => setActiveTab(tabId)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              {tabId === 'works' ? worksLabels[activeLang] : tabId === 'monitor' ? monitorLabels[activeLang] : copy.tabs[tabId]}
            </button>
          ))}
        </div>

        {activeTab === 'monitor' && (
          <section id="phoh-panel-monitor" role="tabpanel" aria-labelledby="phoh-tab-monitor">
            <HearingNoticeMonitor language={activeLang} />
          </section>
        )}

        {activeTab === 'works' && (
          <section id="phoh-panel-works" role="tabpanel" aria-labelledby="phoh-tab-works">
            <WorksNotices key={actorId} auth={auth} language={activeLang} />
          </section>
        )}

        {/* TAB 1: NOTICE CATALOGUE & HEARINGS */}
        {activeTab === 'catalogue' && (
          <section
            id="phoh-panel-catalogue"
            role="tabpanel"
            aria-labelledby="phoh-tab-catalogue"
          >
            <div className="phoh-filters" aria-label="Jurisdiction and notice filters">
              <div className="phoh-field">
                <label htmlFor="phoh-filter-level">Jurisdiction Level</label>
                <select
                  id="phoh-filter-level"
                  className="phoh-select"
                  value={jurisdictionLevel}
                  onChange={(e) => setJurisdictionLevel(e.target.value)}
                >
                  <option value="all">All Levels</option>
                  {Object.entries(JURISDICTION_LEVEL_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="phoh-field">
                <label htmlFor="phoh-filter-state">State / Union Territory</label>
                <select
                  id="phoh-filter-state"
                  className="phoh-select"
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                >
                  <option value="all">All States & UTs</option>
                  <option value="All India">All India (National)</option>
                  {INDIAN_STATES_AND_UTS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="phoh-field">
                <label htmlFor="phoh-filter-cat">Service Category</label>
                <select
                  id="phoh-filter-cat"
                  className="phoh-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="all">All Service Categories</option>
                  {Object.values(SERVICE_CATEGORIES).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {localPlain ? cat.plainLabel : cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="phoh-field">
                <label htmlFor="phoh-filter-asof">Evaluate As-Of Date</label>
                <input
                  id="phoh-filter-asof"
                  type="date"
                  className="phoh-input"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                />
              </div>

              <div className="phoh-field">
                <label htmlFor="phoh-filter-search">Search Notice / Authority</label>
                <input
                  id="phoh-filter-search"
                  type="search"
                  className="phoh-input"
                  placeholder="Search notice no., authority, ward..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="phoh-field">
                <label>
                  <input
                    type="checkbox"
                    checked={includeHistorical}
                    onChange={(e) => setIncludeHistorical(e.target.checked)}
                  />{' '}
                  Include superseded / historical notices
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={includeNational}
                    onChange={(e) => setIncludeNational(e.target.checked)}
                  />{' '}
                  Include national circulars when filtering by state
                </label>
              </div>
            </div>

            {notices.length === 0 ? (
              <div className="phoh-card" role="status">
                <strong>No official notices match the selected jurisdiction and filters.</strong>{' '}
                Never assume an absent notice means no local rule exists—check the authority portal directly.
              </div>
            ) : (
              <div className="phoh-cards">
                {notices.map((notice) => {
                  const ev = notice.evaluation;
                  const timeline = buildAmendmentTimeline(notice, store.getAllNotices());
                  const isSelected = selectedNotice?.id === notice.id;

                  return (
                    <article
                      key={notice.id}
                      className={`phoh-card${isSelected ? ' phoh-card--selected' : ''}`}
                      aria-label={`Official notice ${notice.noticeNumber}`}
                    >
                      <div className="phoh-badges">
                        <span className="phoh-badge phoh-badge--official">{copy.badges.official}</span>
                        <span className={renderBadgeClass(ev.verificationState)}>
                          {ev.verificationState} ({ev.lifecycleState})
                        </span>
                        <span className="phoh-badge">
                          {SERVICE_CATEGORIES[notice.serviceCategory]?.label || notice.serviceCategory}
                        </span>
                      </div>

                      <h2>
                        {notice.noticeNumber}: {notice.title}
                      </h2>
                      <p>{notice.plainSummary}</p>

                      {ev.warnings.length > 0 && (
                        <div className="phoh-banner phoh-banner--warn">
                          <strong>Verification & Completeness Warnings:</strong>{' '}
                          {ev.warnings.join(' ')}
                        </div>
                      )}

                      <div className="phoh-meta-grid">
                        <div>
                          <strong>Authority:</strong>{' '}
                          {notice.authority?.name || copy.unknownText}
                        </div>
                        <div>
                          <strong>Geography:</strong>{' '}
                          {[
                            notice.geography?.state,
                            notice.geography?.district,
                            notice.geography?.localBody,
                          ]
                            .filter(Boolean)
                            .join(' / ') || copy.unknownText}{' '}
                          ({JURISDICTION_LEVEL_LABELS[notice.geography?.jurisdictionLevel] || 'Unknown'})
                        </div>
                        <div>
                          <strong>Publication / Effective:</strong>{' '}
                          {notice.effectivePeriod?.publicationDate || 'Unknown'} |{' '}
                          {notice.effectivePeriod?.effectiveFrom?.slice(0, 10) || 'Unknown'} to{' '}
                          {notice.effectivePeriod?.effectiveTo?.slice(0, 10) || 'Open-ended'}
                        </div>
                        <div>
                          <strong>Last Verified:</strong>{' '}
                          {notice.effectivePeriod?.lastVerifiedAt || 'Unknown / Never verified'}
                        </div>
                        <div>
                          <strong>Objection Deadline:</strong> {ev.deadlineDisplay}
                        </div>
                        <div>
                          <strong>Hearing Schedule:</strong>{' '}
                          {notice.hearingDetails?.scheduledDate
                            ? `${notice.hearingDetails.scheduledDate} (${notice.hearingDetails.timeWindow || 'Time unknown'}) — ${notice.hearingDetails.venue || 'Venue unknown'}`
                            : copy.unknownText}
                        </div>
                        <div>
                          <strong>Eligibility:</strong> {ev.eligibilityDisplay}
                        </div>
                        <div>
                          <strong>Statutory Fee:</strong> {ev.feeDisplay}
                        </div>
                      </div>

                      <p>
                        <strong>Official Source URL:</strong>{' '}
                        {ev.safeSourceUrl ? (
                          <a
                            className="phoh-link"
                            href={ev.safeSourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {ev.safeSourceUrl}
                          </a>
                        ) : (
                          <span>{copy.unknownText}</span>
                        )}
                      </p>

                      <div className="phoh-actions">
                        <button
                          type="button"
                          className="phoh-btn phoh-btn--primary"
                          onClick={() => {
                            setSelectedNoticeId(notice.id);
                            setLiveStatus(`Selected ${notice.noticeNumber} for drafting and chronology.`);
                          }}
                        >
                          {isSelected ? 'Selected Active Notice' : 'Use for Objection & Chronology'}
                        </button>

                        <button
                          type="button"
                          className="phoh-btn"
                          aria-expanded={expandedAmendmentId === notice.id}
                          onClick={() =>
                            setExpandedAmendmentId(
                              expandedAmendmentId === notice.id ? null : notice.id
                            )
                          }
                        >
                          Amendment History ({timeline.length})
                        </button>

                        <button
                          type="button"
                          className="phoh-btn"
                          onClick={() => {
                            setSelectedNoticeId(notice.id);
                            setActiveTab('review');
                          }}
                        >
                          Flag Correction / Outdated
                        </button>
                      </div>

                      {expandedAmendmentId === notice.id && (
                        <div className="phoh-card" style={{ marginTop: '0.75rem' }}>
                          <h3>Amendment & Supersession History</h3>
                          {timeline.length === 0 ? (
                            <p>No amendments or supersession links recorded.</p>
                          ) : (
                            <ul>
                              {timeline.map((amd) => (
                                <li key={amd.amendmentId}>
                                  <strong>{amd.date}</strong> [{amd.type}] {amd.referenceNo}:{' '}
                                  {amd.summary}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PLAIN-LANGUAGE STEPS, GLOSSARY & CHECKLISTS */}
        {activeTab === 'guidance' && (
          <section
            id="phoh-panel-guidance"
            role="tabpanel"
            aria-labelledby="phoh-tab-guidance"
            className="phoh-cards"
          >
            <article className="phoh-card">
              <h2>Plain-Language Participation Steps</h2>
              <ol>
                {PLAIN_LANGUAGE_STEPS.map((st) => (
                  <li key={st.id} style={{ marginBottom: '0.6rem' }}>
                    <strong>{st.title}:</strong> {st.plainSummary}{' '}
                    <em>Tip: {st.actionTip}</em>
                  </li>
                ))}
              </ol>
            </article>

            <article className="phoh-card">
              <h2>Role-Specific Readiness Checklists</h2>
              <div className="phoh-field" style={{ maxWidth: '380px', marginBottom: '0.75rem' }}>
                <label htmlFor="phoh-role-select">Select Participant Role</label>
                <select
                  id="phoh-role-select"
                  className="phoh-select"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                >
                  {Object.values(PARTICIPANT_ROLES).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <p>
                Completed {completedCount} of {roleChecklist.length} checklist items.
              </p>
              <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                {roleChecklist.map((item) => (
                  <li key={item.id} style={{ marginBottom: '0.45rem' }}>
                    <label>
                      <input
                        type="checkbox"
                        checked={Boolean(checklistProgress[item.id])}
                        onChange={() => handleToggleChecklistItem(item.id)}
                      />{' '}
                      {item.label} {item.required ? '(Required)' : '(Optional)'}
                    </label>
                  </li>
                ))}
              </ul>
            </article>

            <article className="phoh-card">
              <h2>Multilingual Civic & Hearing Glossary</h2>
              <div className="phoh-field" style={{ maxWidth: '380px', marginBottom: '0.75rem' }}>
                <label htmlFor="phoh-glossary-search">Filter Glossary</label>
                <input
                  id="phoh-glossary-search"
                  type="search"
                  className="phoh-input"
                  placeholder="Search terms (e.g., Corrigendum, Diary)..."
                  value={glossarySearch}
                  onChange={(e) => setGlossarySearch(e.target.value)}
                />
              </div>
              <dl>
                {filteredGlossary.map((g) => (
                  <div key={g.id} style={{ marginBottom: '0.75rem' }}>
                    <dt>
                      <strong>{g.term}</strong>
                    </dt>
                    <dd style={{ marginLeft: 0 }}>
                      {g.plainDefinition}
                      {activeLang !== 'en' && g.translations?.[activeLang] && (
                        <div style={{ marginTop: '0.2rem', fontWeight: 500 }}>
                          {g.translations[activeLang]}
                        </div>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          </section>
        )}

        {/* TAB 3: OBJECTION DRAFTER & PROOF LOG */}
        {activeTab === 'drafter' && (
          <section
            id="phoh-panel-drafter"
            role="tabpanel"
            aria-labelledby="phoh-tab-drafter"
            className="phoh-cards"
          >
            <article className="phoh-card">
              <h2>Structured Citizen Objection Drafter</h2>
              <p>
                Active Notice:{' '}
                <strong>
                  {selectedNotice
                    ? `${selectedNotice.noticeNumber} — ${selectedNotice.title}`
                    : 'None selected'}
                </strong>
              </p>
              <form onSubmit={handleCreateDraft} className="phoh-cards">
                <div className="phoh-field">
                  <label htmlFor="phoh-draft-role">Participant Role</label>
                  <select
                    id="phoh-draft-role"
                    className="phoh-select"
                    value={draftRole}
                    onChange={(e) => setDraftRole(e.target.value)}
                  >
                    {Object.values(PARTICIPANT_ROLES).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-draft-clause">Notice Clause / Plot / Tariff Item Reference</label>
                  <input
                    id="phoh-draft-clause"
                    className="phoh-input"
                    value={clauseRef}
                    onChange={(e) => setClauseRef(e.target.value)}
                    placeholder="e.g., Schedule II, Plot CTS-412 / Slab > 25kL"
                  />
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-draft-grounds">Factual Grounds & Impact (No Aadhaar/Phone/Email/Passwords)</label>
                  <textarea
                    id="phoh-draft-grounds"
                    className="phoh-textarea"
                    rows={3}
                    value={factualGrounds}
                    onChange={(e) => setFactualGrounds(e.target.value)}
                  />
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-draft-remedy">Specific Requested Modification</label>
                  <textarea
                    id="phoh-draft-remedy"
                    className="phoh-textarea"
                    rows={2}
                    value={requestedModification}
                    onChange={(e) => setRequestedModification(e.target.value)}
                  />
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-draft-citation">Supporting Official Citation (Optional)</label>
                  <input
                    id="phoh-draft-citation"
                    className="phoh-input"
                    value={supportingCitation}
                    onChange={(e) => setSupportingCitation(e.target.value)}
                  />
                </div>
                <div>
                  <button type="submit" className="phoh-btn phoh-btn--primary">
                    Save Private Objection Draft
                  </button>
                </div>
              </form>
            </article>

            <article className="phoh-card">
              <h2>Proof-of-Submission Log (Masked References Only)</h2>
              <form onSubmit={handleLogProof} className="phoh-cards">
                <div className="phoh-meta-grid">
                  <div className="phoh-field">
                    <label htmlFor="phoh-proof-channel">Submission Channel</label>
                    <select
                      id="phoh-proof-channel"
                      className="phoh-select"
                      value={proofChannel}
                      onChange={(e) => setProofChannel(e.target.value)}
                    >
                      <option value="PORTAL">Official Online Portal</option>
                      <option value="IN_PERSON_COUNTER">In-Person Hearing / Dak Counter</option>
                      <option value="REGISTERED_POST">Registered / Speed Post</option>
                      <option value="OFFICIAL_EMAIL">Official Authority Email Desk</option>
                    </select>
                  </div>
                  <div className="phoh-field">
                    <label htmlFor="phoh-proof-date">Submission Date</label>
                    <input
                      id="phoh-proof-date"
                      type="date"
                      className="phoh-input"
                      value={proofDate}
                      onChange={(e) => setProofDate(e.target.value)}
                    />
                  </div>
                  <div className="phoh-field">
                    <label htmlFor="phoh-proof-ref">Masked Diary / Receipt Reference</label>
                    <input
                      id="phoh-proof-ref"
                      className="phoh-input"
                      placeholder="e.g., DIARY-2026-XX41"
                      value={proofRef}
                      onChange={(e) => setProofRef(e.target.value)}
                    />
                  </div>
                  <div className="phoh-field">
                    <label htmlFor="phoh-proof-desk">Authority Desk / Counter</label>
                    <input
                      id="phoh-proof-desk"
                      className="phoh-input"
                      value={proofDesk}
                      onChange={(e) => setProofDesk(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <button type="submit" className="phoh-btn phoh-btn--primary">
                    Log Private Submission Proof
                  </button>
                </div>
              </form>

              {store.proofs.filter((p) => p.actorId === actorId).length > 0 && (
                <ul style={{ marginTop: '0.75rem' }}>
                  {store.proofs
                    .filter((p) => p.actorId === actorId)
                    .map((p) => (
                      <li key={p.id}>
                        <strong>{p.submittedDate}</strong> [{p.channel}] {p.maskedReceiptRef} —{' '}
                        {p.noticeNumber} ({p.disclaimer})
                      </li>
                    ))}
                </ul>
              )}
            </article>
          </section>
        )}

        {/* TAB 4: PRIVATE MILESTONES & DOWNLOADABLE CHRONOLOGY */}
        {activeTab === 'chronology' && (
          <section
            id="phoh-panel-chronology"
            role="tabpanel"
            aria-labelledby="phoh-tab-chronology"
            className="phoh-cards"
          >
            <article className="phoh-card">
              <h2>Private Device Storage Consent</h2>
              <p>
                Case milestones, drafts, and proof logs remain private in memory unless you opt in to local device storage.
              </p>
              <div className="phoh-actions">
                <button
                  type="button"
                  className="phoh-btn phoh-btn--primary"
                  onClick={() => handleConsentToggle(!storageConsent)}
                >
                  {storageConsent
                    ? 'Revoke Storage Consent & Purge Local Cache'
                    : 'Enable Private Local Storage on This Device'}
                </button>
                <button type="button" className="phoh-btn phoh-btn--danger" onClick={handleClearLocalData}>
                  Clear All Local Data
                </button>
              </div>
            </article>

            <article className="phoh-card">
              <h2>Add Private Case Milestone</h2>
              <form onSubmit={handleAddMilestone} className="phoh-cards">
                <div className="phoh-meta-grid">
                  <div className="phoh-field">
                    <label htmlFor="phoh-ms-type">Milestone Type</label>
                    <select
                      id="phoh-ms-type"
                      className="phoh-select"
                      value={milestoneType}
                      onChange={(e) => setMilestoneType(e.target.value)}
                    >
                      {MILESTONE_TYPES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="phoh-field">
                    <label htmlFor="phoh-ms-date">Milestone Date</label>
                    <input
                      id="phoh-ms-date"
                      type="date"
                      className="phoh-input"
                      value={milestoneDate}
                      onChange={(e) => setMilestoneDate(e.target.value)}
                    />
                  </div>
                  <div className="phoh-field">
                    <label htmlFor="phoh-ms-title">Milestone Title</label>
                    <input
                      id="phoh-ms-title"
                      className="phoh-input"
                      value={milestoneTitle}
                      onChange={(e) => setMilestoneTitle(e.target.value)}
                    />
                  </div>
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-ms-notes">Private Notes (No sensitive IDs)</label>
                  <textarea
                    id="phoh-ms-notes"
                    className="phoh-textarea"
                    rows={2}
                    value={milestoneNotes}
                    onChange={(e) => setMilestoneNotes(e.target.value)}
                  />
                </div>
                <div>
                  <button type="submit" className="phoh-btn phoh-btn--primary">
                    Add Private Milestone
                  </button>
                </div>
              </form>
            </article>

            <article className="phoh-card">
              <h2>Downloadable Case Chronology</h2>
              <p>{chronology.disclaimer}</p>
              <label style={{ display: 'block', marginBottom: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={includePrivateNotesInExport}
                  onChange={(e) => setIncludePrivateNotesInExport(e.target.checked)}
                />{' '}
                Include private milestone notes in downloaded chronology
              </label>
              <div className="phoh-actions">
                <button
                  type="button"
                  className="phoh-btn phoh-btn--primary"
                  onClick={() =>
                    triggerDownload(
                      `chronology-${selectedNotice?.id || 'case'}.json`,
                      exportChronologyJson(chronology),
                      'application/json'
                    )
                  }
                >
                  Download Chronology (JSON)
                </button>
                <button
                  type="button"
                  className="phoh-btn"
                  onClick={() =>
                    triggerDownload(
                      `chronology-${selectedNotice?.id || 'case'}.md`,
                      exportChronologyMarkdown(chronology),
                      'text/markdown'
                    )
                  }
                >
                  Download Chronology (Markdown)
                </button>
              </div>
              <ul style={{ marginTop: '0.85rem' }}>
                {chronology.events.map((ev, idx) => (
                  <li key={`${ev.kind}_${idx}`}>
                    <strong>{ev.date}</strong> [{ev.visibility}] {ev.title}
                    {ev.detail ? ` — ${ev.detail}` : ''}
                  </li>
                ))}
              </ul>
            </article>
          </section>
        )}

        {/* TAB 5: COMMUNITY OBSERVATIONS */}
        {activeTab === 'observations' && (
          <section
            id="phoh-panel-observations"
            role="tabpanel"
            aria-labelledby="phoh-tab-observations"
            className="phoh-cards"
          >
            <div className="phoh-banner phoh-banner--warn" role="note">
              <strong>Strict Separation:</strong> Community observations are non-official citizen field notes. New reports stay private until you explicitly submit them for moderation.
            </div>

            <article className="phoh-card">
              <h2>Log Private Field Observation</h2>
              <form onSubmit={handleCreateObservation} className="phoh-cards">
                <div className="phoh-meta-grid">
                  <div className="phoh-field">
                    <label htmlFor="phoh-obs-type">Observation Type</label>
                    <select
                      id="phoh-obs-type"
                      className="phoh-select"
                      value={obsType}
                      onChange={(e) => setObsType(e.target.value)}
                    >
                      <option value="VENUE_ACCESSIBILITY">Venue Accessibility</option>
                      <option value="LANGUAGE_ACCESS">Language / Translation Access</option>
                      <option value="PORTAL_LINK_ISSUE">Broken Official Portal Link</option>
                      <option value="GENERAL_FIELD_NOTE">General Field Observation</option>
                    </select>
                  </div>
                  <div className="phoh-field">
                    <label htmlFor="phoh-obs-title">Observation Title</label>
                    <input
                      id="phoh-obs-title"
                      className="phoh-input"
                      value={obsTitle}
                      onChange={(e) => setObsTitle(e.target.value)}
                    />
                  </div>
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-obs-desc">Description (No sensitive personal data)</label>
                  <textarea
                    id="phoh-obs-desc"
                    className="phoh-textarea"
                    rows={2}
                    value={obsDesc}
                    onChange={(e) => setObsDesc(e.target.value)}
                  />
                </div>
                <div>
                  <button type="submit" className="phoh-btn phoh-btn--primary">
                    Save Private Observation
                  </button>
                </div>
              </form>
            </article>

            <div className="phoh-cards">
              {visibleObservations.map((obs) => (
                <article key={obs.id} className="phoh-card">
                  <div className="phoh-badges">
                    <span className="phoh-badge phoh-badge--community">
                      {copy.badges.community}
                    </span>
                    <span className="phoh-badge">
                      {obs.visibility === OBSERVATION_VISIBILITY.PRIVATE
                        ? copy.badges.privateOnly
                        : obs.visibility}
                    </span>
                  </div>
                  <h3>{obs.title}</h3>
                  <p>{obs.description}</p>
                  {obs.duplicateWarning && (
                    <div className="phoh-banner phoh-banner--warn">
                      Potential duplicate of &ldquo;{obs.duplicateWarning.matchedTitle}&rdquo; (similarity{' '}
                      {obs.duplicateWarning.similarity}).
                    </div>
                  )}
                  <div className="phoh-actions">
                    {obs.visibility === OBSERVATION_VISIBILITY.PRIVATE &&
                      obs.submittedByActorId === actorId && (
                        <button
                          type="button"
                          className="phoh-btn phoh-btn--primary"
                          onClick={() => handleShareObservation(obs.id)}
                        >
                          Explicitly Share for Moderation
                        </button>
                      )}
                    {obs.visibility === OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION &&
                      reviewerRole !== 'citizen' && (
                        <>
                          <button
                            type="button"
                            className="phoh-btn phoh-btn--primary"
                            onClick={() => handleModerateObservation(obs.id, 'APPROVE')}
                          >
                            Approve Public Community Note
                          </button>
                          <button
                            type="button"
                            className="phoh-btn phoh-btn--danger"
                            onClick={() => handleModerateObservation(obs.id, 'REJECT')}
                          >
                            Reject Observation
                          </button>
                        </>
                      )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TAB 6: HUMAN REVIEW QUEUE & AUDIT HISTORY */}
        {activeTab === 'review' && (
          <section
            id="phoh-panel-review"
            role="tabpanel"
            aria-labelledby="phoh-tab-review"
            className="phoh-cards"
          >
            <article className="phoh-card">
              <h2>Flag Correction, Conflict, Outdated Entry or Duplicate</h2>
              <form onSubmit={handleSubmitReviewItem} className="phoh-cards">
                <div className="phoh-meta-grid">
                  <div className="phoh-field">
                    <label htmlFor="phoh-rev-type">Issue Type</label>
                    <select
                      id="phoh-rev-type"
                      className="phoh-select"
                      value={reviewQueueType}
                      onChange={(e) => setReviewQueueType(e.target.value)}
                    >
                      {Object.values(REVIEW_QUEUE_TYPE).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="phoh-field">
                    <label htmlFor="phoh-rev-summary">Summary of Correction / Conflict</label>
                    <input
                      id="phoh-rev-summary"
                      className="phoh-input"
                      value={reviewSummary}
                      onChange={(e) => setReviewSummary(e.target.value)}
                    />
                  </div>
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-rev-evidence">Official Citation / Evidence</label>
                  <textarea
                    id="phoh-rev-evidence"
                    className="phoh-textarea"
                    rows={2}
                    value={reviewEvidence}
                    onChange={(e) => setReviewEvidence(e.target.value)}
                  />
                </div>
                <div>
                  <button type="submit" className="phoh-btn phoh-btn--primary">
                    Submit to Human Review Queue
                  </button>
                </div>
              </form>
            </article>

            <article className="phoh-card">
              <h2>Human Review Queue</h2>
              <div className="phoh-meta-grid">
                <div className="phoh-field">
                  <label htmlFor="phoh-reviewer-role">Active Workspace Role</label>
                  <select
                    id="phoh-reviewer-role"
                    className="phoh-select"
                    value={reviewerRole}
                    onChange={(e) => setReviewerRole(e.target.value)}
                  >
                    <option value="citizen">Citizen (Submitter only)</option>
                    <option value="reviewer">Reviewer (Queue moderation)</option>
                    <option value="moderator">Moderator</option>
                  </select>
                </div>
                <div className="phoh-field">
                  <label htmlFor="phoh-rev-rationale">Reviewer Resolution Rationale</label>
                  <input
                    id="phoh-rev-rationale"
                    className="phoh-input"
                    placeholder="Required before resolving a queue item"
                    value={reviewRationale}
                    onChange={(e) => setReviewRationale(e.target.value)}
                  />
                </div>
              </div>

              {reviewItems.map((item) => (
                <div key={item.id} className="phoh-card" style={{ marginTop: '0.75rem' }}>
                  <div className="phoh-badges">
                    <span className="phoh-badge">{item.queueType}</span>
                    <span className="phoh-badge">{item.status}</span>
                  </div>
                  <p>
                    <strong>Notice:</strong> {item.noticeId} — {item.summary}
                  </p>
                  {item.evidence && <p>Evidence: {item.evidence}</p>}
                  {item.resolution && (
                    <p>
                      <strong>Resolution ({item.resolution.role}):</strong> {item.resolution.rationale}
                    </p>
                  )}
                  {item.status === REVIEW_QUEUE_STATUS.PENDING_REVIEW && (
                    <div className="phoh-actions">
                      <button
                        type="button"
                        className="phoh-btn phoh-btn--primary"
                        onClick={() =>
                          handleResolveReviewItem(item.id, REVIEW_QUEUE_STATUS.RESOLVED_APPROVED)
                        }
                      >
                        Approve Correction
                      </button>
                      <button
                        type="button"
                        className="phoh-btn"
                        onClick={() =>
                          handleResolveReviewItem(item.id, REVIEW_QUEUE_STATUS.RESOLVED_CONFLICT)
                        }
                      >
                        Resolve Conflict
                      </button>
                      <button
                        type="button"
                        className="phoh-btn"
                        onClick={() =>
                          handleResolveReviewItem(item.id, REVIEW_QUEUE_STATUS.MARKED_OUTDATED)
                        }
                      >
                        Mark Outdated
                      </button>
                      <button
                        type="button"
                        className="phoh-btn phoh-btn--danger"
                        onClick={() =>
                          handleResolveReviewItem(item.id, REVIEW_QUEUE_STATUS.DISMISSED)
                        }
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </article>

            <article className="phoh-card">
              <h2>Audit History</h2>
              <table className="phoh-table" aria-label="Hub audit history">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Target</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {auditEntries.map((aud) => (
                    <tr key={aud.auditId}>
                      <td>{aud.timestamp}</td>
                      <td>{aud.action}</td>
                      <td>{aud.actorId}</td>
                      <td>{aud.targetId}</td>
                      <td>{aud.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
          </section>
        )}
      </div>
    </main>
  );
}
