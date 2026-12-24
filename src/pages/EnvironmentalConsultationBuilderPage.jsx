import AirGrievance from '../components/airGrievance/AirGrievance';
import { airTabs } from '../components/airGrievance/model';
import CrzReview from '../components/crz/CrzReview';
import { crzTabs } from '../components/crz/model';
import SourceCommentWorkspace from '../components/environmentalConsultation/SourceCommentWorkspace';
import { useMemo, useRef, useState } from 'react';
import {
  CONSULTATION_JURISDICTIONS,
  IMPACT_DOMAINS,
  PARTICIPANT_ROLES,
  RESPONSE_STATUSES,
  REVIEW_QUEUE_STATUSES,
  SERVICE_CATEGORIES,
  SUPPORTED_LANGUAGES,
} from '../data/environmentalConsultationData.js';
import {
  addCaseMilestone,
  buildImpactCommentDraft,
  exportDownloadableChronology,
  getAuditHistory,
  getCaseMilestones,
  getCommentDrafts,
  getConsultationCopy,
  getHumanReviewQueue,
  getPlainLanguageSteps,
  getRoleChecklist,
  getVisibleCommunityObservations,
  lookupConsultationContext,
  processHumanReviewDecision,
  removeCaseMilestone,
  searchGlossary,
  setConsultationStorageConsent,
  submitCommunityObservation,
  submitHumanReviewItem,
  updateCommentResponseStatus,
} from '../services/environmentalConsultationService.js';
import { clearConsultationStorage } from '../services/environmentalConsultationStorage.js';
import './EnvironmentalConsultationBuilderPage.css';

const TAB_KEYS = ['overview', 'builder', 'observations', 'guidance', 'chronology', 'crz', 'air', 'passages', 'review'];
const REFERENCE_DATE = new Date('2026-12-01T10:00:00Z');

export default function EnvironmentalConsultationBuilderPage() {
  const [jurisdictionCode, setJurisdictionCode] = useState('CENTRAL-MOEFCC-CAT-A');
  const [serviceCategory, setServiceCategory] = useState('all');
  const [impactDomainFilter, setImpactDomainFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [language, setLanguage] = useState('en');
  const [lowBandwidthMode, setLowBandwidthMode] = useState(false);
  const [storageConsent, setStorageConsent] = useState(false);
  const [airSession, setAirSession] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [announcement, setAnnouncement] = useState('');
  const [revision, setRevision] = useState(0);

  // Comment Builder state
  const [commentDomain, setCommentDomain] = useState('water');
  const [selectedCitationId, setSelectedCitationId] = useState('cit-moef-water-01');
  const [commentTitle, setCommentTitle] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [requestedMitigation, setRequestedMitigation] = useState('');
  const [linkedObservationIds, setLinkedObservationIds] = useState([]);
  const [commentFeedback, setCommentFeedback] = useState(null);

  // Community Observation state
  const [obsDomain, setObsDomain] = useState('water');
  const [obsTitle, setObsTitle] = useState('');
  const [obsSummary, setObsSummary] = useState('');
  const [obsDate, setObsDate] = useState('2026-11-28');
  const [obsLocation, setObsLocation] = useState('');
  const [obsShareModeration, setObsShareModeration] = useState(false);
  const [obsFeedback, setObsFeedback] = useState(null);

  // Guidance / Role Checklists / Glossary state
  const [selectedRole, setSelectedRole] = useState('affected_resident');
  const [checkedChecklistIds, setCheckedChecklistIds] = useState({});
  const [glossaryQuery, setGlossaryQuery] = useState('');

  // Private Case Milestones & Chronology state
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDate, setMilestoneDate] = useState('2026-12-01');
  const [milestoneNotes, setMilestoneNotes] = useState('');
  const [milestoneFeedback, setMilestoneFeedback] = useState(null);
  const [includePrivateInExport, setIncludePrivateInExport] = useState(true);
  const [chronologyPreview, setChronologyPreview] = useState(null);

  // Review Queue state
  const [reviewSummaryInput, setReviewSummaryInput] = useState('');
  const [reviewSourceUrlInput, setReviewSourceUrlInput] = useState('');
  const [reviewTargetType, setReviewTargetType] = useState('correction');
  const [reviewerRole, setReviewerRole] = useState('moderator');
  const [reviewRationale, setReviewRationale] = useState('');
  const [reviewApprovalUrl, setReviewApprovalUrl] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState(null);

  const tabRefs = useRef([]);
  const copy = useMemo(() => {
    const base = getConsultationCopy(language);
    const passages = { en: 'Source comment workspace', hi: 'स्रोत टिप्पणी कार्यक्षेत्र',
      bn: 'উৎস মন্তব্য কর্মক্ষেত্র', ta: 'ஆதாரக் கருத்துப் பணியிடம்' };
    return { ...base, tabs: { ...base.tabs, crz: crzTabs[language], air: airTabs[language], passages: passages[language] } };
  }, [language]);

  const contextResult = useMemo(() => {
    void revision;
    return lookupConsultationContext({
      jurisdictionCode,
      serviceCategory,
      impactDomain: impactDomainFilter,
      query: searchQuery,
      asOfDate: REFERENCE_DATE,
      lowBandwidthMode,
    });
  }, [jurisdictionCode, serviceCategory, impactDomainFilter, searchQuery, lowBandwidthMode, revision]);

  const observations = useMemo(() => {
    void revision;
    return getVisibleCommunityObservations({ jurisdictionCode, includePrivate: true });
  }, [jurisdictionCode, revision]);

  const commentDrafts = useMemo(() => {
    void revision;
    return getCommentDrafts(jurisdictionCode);
  }, [jurisdictionCode, revision]);

  const milestones = useMemo(() => {
    void revision;
    return getCaseMilestones(jurisdictionCode);
  }, [jurisdictionCode, revision]);

  const reviewQueue = useMemo(() => {
    void revision;
    return getHumanReviewQueue({ jurisdictionCode: 'all' });
  }, [revision]);

  const auditHistory = useMemo(() => {
    void revision;
    return getAuditHistory();
  }, [revision]);

  const plainSteps = useMemo(() => getPlainLanguageSteps(), []);
  const glossaryEntries = useMemo(() => searchGlossary(glossaryQuery), [glossaryQuery]);
  const roleChecklist = useMemo(() => getRoleChecklist(selectedRole), [selectedRole]);

  const bump = (msg) => {
    setRevision((r) => r + 1);
    if (msg) setAnnouncement(msg);
  };

  const handleJurisdictionChange = (nextCode) => {
    setJurisdictionCode(nextCode);
    const nextCtx = lookupConsultationContext({
      jurisdictionCode: nextCode,
      asOfDate: REFERENCE_DATE,
    });
    if (nextCtx.ok && nextCtx.citations.length > 0) {
      setSelectedCitationId(nextCtx.citations[0].citationId);
      setCommentDomain(nextCtx.citations[0].impactDomain);
    } else {
      setSelectedCitationId('');
    }
    setChronologyPreview(null);
    setAnnouncement(`Switched jurisdiction to ${nextCode}`);
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_KEYS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_KEYS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const nextKey = TAB_KEYS[nextIndex];
      setActiveTab(nextKey);
      setAnnouncement(`Opened ${copy.tabs[nextKey]}`);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleStorageConsentToggle = (checked) => {
    setStorageConsent(checked);
    setConsultationStorageConsent(checked);
    bump(checked ? 'Local draft storage consent enabled.' : 'Local draft storage consent disabled.');
  };

  const handleClearLocalData = () => {
    setAirSession(value => value + 1);
    clearConsultationStorage();
    setStorageConsent(false);
    setChronologyPreview(null);
    bump('Cleared all local environmental consultation drafts and milestones.');
  };

  const handleCreateObservation = (event) => {
    event.preventDefault();
    const res = submitCommunityObservation({
      jurisdictionCode,
      impactDomain: obsDomain,
      citationId: selectedCitationId || null,
      observationTitle: obsTitle,
      observationSummary: obsSummary,
      observedDate: obsDate,
      locationHint: obsLocation,
      shareWithModeration: obsShareModeration,
      submittedByRole: selectedRole,
    });
    if (!res.ok) {
      setObsFeedback({ type: 'error', text: res.errorMessage });
      return;
    }
    setObsTitle('');
    setObsSummary('');
    setObsLocation('');
    setObsFeedback({
      type: 'success',
      text: obsShareModeration
        ? `Observation saved and queued for human moderation (${res.observation.visibility}).`
        : 'Observation saved privately on this device only.',
    });
    bump('Saved community observation.');
  };

  const handleBuildComment = (event) => {
    event.preventDefault();
    const res = buildImpactCommentDraft({
      jurisdictionCode,
      impactDomain: commentDomain,
      citationId: selectedCitationId,
      commentTitle,
      commentBody,
      requestedMitigation,
      linkedObservationIds,
    });
    if (!res.ok) {
      setCommentFeedback({ type: 'error', text: res.errorMessage });
      return;
    }
    setCommentTitle('');
    setCommentBody('');
    setRequestedMitigation('');
    setLinkedObservationIds([]);
    setCommentFeedback({
      type: 'success',
      text: res.draft.citationIncompleteWarning
        ? `Draft saved with warning: ${res.draft.citationIncompleteWarning}`
        : 'Evidence-linked impact comment draft saved locally.',
    });
    bump('Created evidence-linked impact comment draft.');
  };

  const handleUpdateResponseStatus = (draftId, nextStatus) => {
    const res = updateCommentResponseStatus({ draftId, nextStatus });
    if (res.ok) {
      bump(`Updated response tracking to ${nextStatus}.`);
    }
  };

  const handleAddMilestone = (event) => {
    event.preventDefault();
    const res = addCaseMilestone({
      jurisdictionCode,
      title: milestoneTitle,
      milestoneDate,
      notes: milestoneNotes,
    });
    if (!res.ok) {
      setMilestoneFeedback({ type: 'error', text: res.errorMessage });
      return;
    }
    setMilestoneTitle('');
    setMilestoneNotes('');
    setMilestoneFeedback({ type: 'success', text: 'Private milestone added.' });
    bump('Added private case milestone.');
  };

  const handleGenerateChronology = () => {
    const exported = exportDownloadableChronology({
      jurisdictionCode,
      includePrivateMilestones: true,
      includePrivateObservations: includePrivateInExport,
    });
    if (exported.ok) {
      setChronologyPreview(exported);
      setAnnouncement('Generated downloadable case chronology.');
    }
  };

  const triggerDownload = (content, filename, mimeType) => {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const blob = new Blob([content], { type: mimeType });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(href);
  };

  const handleQueueReviewSubmission = (event) => {
    event.preventDefault();
    const res = submitHumanReviewItem({
      targetType: reviewTargetType,
      jurisdictionCode,
      impactDomain: commentDomain,
      summary: reviewSummaryInput,
      officialSourceUrl: reviewSourceUrlInput,
      submittedByRole: selectedRole,
    });
    if (!res.ok) {
      setReviewFeedback({ type: 'error', text: res.errorMessage });
      return;
    }
    setReviewSummaryInput('');
    setReviewSourceUrlInput('');
    setReviewFeedback({ type: 'success', text: `Queued review item ${res.reviewItem.id}.` });
    bump('Submitted item to human review queue.');
  };

  const handleReviewDecision = (itemId, decision) => {
    const res = processHumanReviewDecision({
      itemId,
      decision,
      reviewerRole,
      rationale: reviewRationale || `Reviewed via queue (${decision})`,
      officialSourceUrl: reviewApprovalUrl,
    });
    if (!res.ok) {
      setReviewFeedback({ type: 'error', text: res.errorMessage });
      return;
    }
    setReviewRationale('');
    setReviewApprovalUrl('');
    setReviewFeedback({ type: 'success', text: `Item ${itemId} marked ${decision}.` });
    bump(`Processed human review decision for ${itemId}.`);
  };

  const availableCitations = contextResult.ok ? contextResult.citations : [];
  const standaloneTab = ['crz', 'air', 'passages'].includes(activeTab);

  return (
    <main className={`ecb-page ${lowBandwidthMode ? 'ecb-low-bandwidth' : ''}`}>
      <div className="ecb-sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      <header className="ecb-header">
        <h1>{copy.title}</h1>
        <p className="ecb-subtitle">{copy.subtitle}</p>
        <div className="ecb-disclaimer" role="note">
          <strong>No Legal or Clearance Inference:</strong> {copy.nonInferenceBanner}
        </div>
        <p className="ecb-disclaimer">The catalogue project examples are illustrative. Use the source comment
          workspace to enter and check an actual project notice.</p>
      </header>

      <section aria-label="Consultation controls" className="ecb-controls-grid">
        {!standaloneTab && <>
        <div className="ecb-field">
          <label htmlFor="ecb-jurisdiction-select">{copy.jurisdictionLabel}</label>
          <select
            id="ecb-jurisdiction-select"
            value={jurisdictionCode}
            onChange={(e) => handleJurisdictionChange(e.target.value)}
          >
            {CONSULTATION_JURISDICTIONS.map((j) => (
              <option key={j.jurisdictionCode} value={j.jurisdictionCode}>
                {j.authority.shortName} — {j.geography.district}, {j.geography.state}
              </option>
            ))}
          </select>
        </div>

        <div className="ecb-field">
          <label htmlFor="ecb-category-select">{copy.categoryLabel}</label>
          <select
            id="ecb-category-select"
            value={serviceCategory}
            onChange={(e) => setServiceCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="ecb-field">
          <label htmlFor="ecb-domain-select">{copy.impactDomainLabel}</label>
          <select
            id="ecb-domain-select"
            value={impactDomainFilter}
            onChange={(e) => setImpactDomainFilter(e.target.value)}
          >
            <option value="all">All domains (Water/Air/Biodiversity/Livelihood)</option>
            {IMPACT_DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="ecb-field">
          <label htmlFor="ecb-search-input">Search official citations</label>
          <input
            id="ecb-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. dust, creek, buffer, clause"
          />
        </div>

        </>}
        <div className="ecb-field">
          <label htmlFor="ecb-language-select">{copy.languageLabel}</label>
          <select
            id="ecb-language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeLabel} ({l.label})
              </option>
            ))}
          </select>
        </div>
      </section>

      {activeTab !== 'passages' && <div className="ecb-toggles-row">
        <label className="ecb-checkbox-label" htmlFor="ecb-low-bandwidth-toggle">
          <input
            id="ecb-low-bandwidth-toggle"
            type="checkbox"
            checked={lowBandwidthMode}
            onChange={(e) => setLowBandwidthMode(e.target.checked)}
          />
          {copy.lowBandwidthLabel}
        </label>

        <label className="ecb-checkbox-label" htmlFor="ecb-consent-toggle">
          <input
            id="ecb-consent-toggle"
            type="checkbox"
            checked={storageConsent}
            onChange={(e) => handleStorageConsentToggle(e.target.checked)}
          />
          Save non-PII drafts locally on this device (consent-gated)
        </label>

        <button
          type="button"
          className="ecb-btn ecb-btn-secondary ecb-no-print"
          onClick={handleClearLocalData}
        >
          Clear local data
        </button>
      </div>}

      <div className="ecb-tablist" role="tablist" aria-label="Consultation workflow steps">
        {TAB_KEYS.map((key, idx) => (
          <button
            key={key}
            id={`tab-${key}`}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            role="tab"
            type="button"
            className="ecb-tab"
            aria-selected={activeTab === key}
            aria-controls={`panel-${key}`}
            tabIndex={activeTab === key ? 0 : -1}
            onClick={() => {
              setActiveTab(key);
              setAnnouncement(`Opened ${copy.tabs[key]}`);
            }}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
          >
            {copy.tabs[key]}
          </button>
        ))}
      </div>

      <section id="panel-air" role="tabpanel" aria-labelledby="tab-air" hidden={activeTab !== 'air'}>
        <AirGrievance key={airSession} language={language} onQueue={bump} />
      </section>
      <section id="panel-passages" role="tabpanel" aria-labelledby="tab-passages" hidden={activeTab !== 'passages'}>
        <SourceCommentWorkspace />
      </section>

      {activeTab === 'crz' && (
        <section id="panel-crz" role="tabpanel" aria-labelledby="tab-crz" className="ecb-panel">
          <CrzReview language={language} onQueue={bump} />
        </section>
      )}

      {!standaloneTab && !contextResult.ok && (
        <div className="ecb-alert ecb-alert-error" role="alert">
          <strong>Lookup Error ({contextResult.errorCode}):</strong> {contextResult.errorMessage}
        </div>
      )}

      {contextResult.ok && activeTab === 'overview' && (
        <section
          id="panel-overview"
          role="tabpanel"
          aria-labelledby="tab-overview"
          className="ecb-panel"
        >
          <article className="ecb-card">
            <div className="ecb-badge-row">
              <span className="ecb-badge ecb-badge-official">{copy.officialBadge}</span>
              <span className="ecb-badge ecb-badge-private">
                Deadline status: {contextResult.authoritativeDeadlineStatus}
              </span>
            </div>
            <h2>{contextResult.jurisdiction.projectTitle}</h2>
            <div className="ecb-meta-grid">
              <div>
                <strong>Authority:</strong> {contextResult.authority.name} ({contextResult.authority.level})
              </div>
              <div>
                <strong>Geography:</strong> {contextResult.geography.district}, {contextResult.geography.state} — {contextResult.geography.ecoZone}
              </div>
              <div>
                <strong>Service Category:</strong> {contextResult.serviceCategory}
              </div>
              <div>
                <strong>Effective Period:</strong>{' '}
                {contextResult.effectivePeriod.effectiveFrom || 'Unknown'} to{' '}
                {contextResult.effectivePeriod.effectiveTo || 'Unknown'}
              </div>
              <div>
                <strong>Public Hearing Date:</strong>{' '}
                {contextResult.effectivePeriod.hearingDate || 'Unavailable / Not published'}
              </div>
              <div>
                <strong>Written Comment Deadline:</strong>{' '}
                {contextResult.effectivePeriod.commentDeadline || 'Unavailable / Not published'}
              </div>
              <div>
                <strong>Eligibility / Standing Note:</strong>{' '}
                {contextResult.jurisdiction.eligibilityNote || 'Unavailable without authoritative notice'}
              </div>
              <div>
                <strong>Compensation / Legal Outcome:</strong>{' '}
                Not inferred (no authoritative adjudication order linked)
              </div>
            </div>
          </article>

          {contextResult.conflicts.length > 0 && (
            <div className="ecb-alert ecb-alert-error" role="alert">
              <h3>{copy.conflictAlertHeading}</h3>
              <ul>
                {contextResult.conflicts.map((c) => (
                  <li key={c.id}>{c.summary}</li>
                ))}
              </ul>
            </div>
          )}

          {contextResult.staleSources.length > 0 && (
            <div className="ecb-alert ecb-alert-warning" role="status">
              <h3>{copy.staleAlertHeading}</h3>
              <ul>
                {contextResult.staleSources.map((s) => (
                  <li key={s.id}>
                    {s.title} — last verified {s.verificationDate} (&gt;180 days old)
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(contextResult.unknownSources.length > 0 ||
            contextResult.authoritativeDeadlineStatus === 'unavailable') && (
            <div className="ecb-alert ecb-alert-info" role="status">
              <h3>{copy.unavailableAlertHeading}</h3>
              <p>
                Unavailable fields: {contextResult.unavailableFields.join(', ') || 'Source metadata incomplete'}.
                Deadlines and eligibility are not guessed.
              </p>
            </div>
          )}

          <article className="ecb-card">
            <h3>Official Sources & Verification Dates</h3>
            <ul className="ecb-list">
              {contextResult.officialSources.map((src) => (
                <li key={src.id} className="ecb-card">
                  <div className="ecb-badge-row">
                    <span className="ecb-badge ecb-badge-official">{src.dataOrigin}</span>
                    <span className="ecb-badge ecb-badge-private">Freshness: {src.freshness}</span>
                  </div>
                  <strong>{src.title}</strong>
                  <div>Issued by: {src.issuedBy}</div>
                  <div>
                    Published: {src.publicationDate || 'Unknown'} | Effective: {src.effectiveDate || 'Unknown'} | Verified: {src.verificationDate || 'Unknown'}
                  </div>
                  <div>
                    Official URL:{' '}
                    <a href={src.url} target="_blank" rel="noreferrer">
                      {src.url}
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </article>

          <article className="ecb-card">
            <h3>EIA & Hearing Document Citations</h3>
            <ul className="ecb-list">
              {availableCitations.map((cit) => (
                <li key={cit.citationId} className="ecb-card">
                  <div className="ecb-badge-row">
                    <span className="ecb-badge ecb-badge-official">{cit.impactDomain}</span>
                    <span className="ecb-badge ecb-badge-private">Speaker: {cit.speaker}</span>
                    {cit.isIncomplete && (
                      <span className="ecb-badge ecb-badge-warn">Incomplete citation</span>
                    )}
                  </div>
                  <strong>{cit.docTitle}</strong> — Page {cit.pageNumber ?? 'Unknown'},{' '}
                  {cit.clauseRef || 'Clause unavailable'}
                  <p>{cit.excerpt}</p>
                  <div className="ecb-btn-row">
                    <button
                      type="button"
                      className="ecb-btn ecb-btn-secondary"
                      onClick={() => {
                        setSelectedCitationId(cit.citationId);
                        setCommentDomain(cit.impactDomain);
                        setActiveTab('builder');
                        setAnnouncement(`Selected citation ${cit.citationId} for comment builder`);
                      }}
                    >
                      Cite in Comment Builder
                    </button>
                  </div>
                </li>
              ))}
              {availableCitations.length === 0 && (
                <li>No official document citations match the selected filters.</li>
              )}
            </ul>
          </article>
        </section>
      )}

      {contextResult.ok && activeTab === 'builder' && (
        <section
          id="panel-builder"
          role="tabpanel"
          aria-labelledby="tab-builder"
          className="ecb-panel"
        >
          <form className="ecb-card" onSubmit={handleBuildComment}>
            <h2>Draft Evidence-Linked Impact Comment</h2>
            <div className="ecb-meta-grid">
              <div className="ecb-field">
                <label htmlFor="ecb-comment-domain">Impact domain</label>
                <select
                  id="ecb-comment-domain"
                  value={commentDomain}
                  onChange={(e) => setCommentDomain(e.target.value)}
                >
                  {IMPACT_DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ecb-field">
                <label htmlFor="ecb-comment-citation">Linked official citation</label>
                <select
                  id="ecb-comment-citation"
                  value={selectedCitationId}
                  onChange={(e) => setSelectedCitationId(e.target.value)}
                >
                  <option value="">-- Select an official citation --</option>
                  {availableCitations.map((c) => (
                    <option key={c.citationId} value={c.citationId}>
                      {c.docTitle} (p. {c.pageNumber ?? '?'}, {c.impactDomain})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ecb-field">
              <label htmlFor="ecb-comment-title">Comment heading</label>
              <input
                id="ecb-comment-title"
                type="text"
                value={commentTitle}
                onChange={(e) => setCommentTitle(e.target.value)}
                placeholder="e.g. Missing post-monsoon creek salinity readings"
              />
            </div>

            <div className="ecb-field">
              <label htmlFor="ecb-comment-body">Evidence-linked impact statement</label>
              <textarea
                id="ecb-comment-body"
                rows={4}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Explain how the cited EIA page compares with observed water/air/biodiversity/livelihood facts. Do not enter phone numbers, emails, Aadhaar, or passwords."
              />
            </div>

            <div className="ecb-field">
              <label htmlFor="ecb-comment-mitigation">Requested monitoring or mitigation question</label>
              <input
                id="ecb-comment-mitigation"
                type="text"
                value={requestedMitigation}
                onChange={(e) => setRequestedMitigation(e.target.value)}
                placeholder="e.g. Request monthly independent water sampling at village handpumps"
              />
            </div>

            {observations.length > 0 && (
              <fieldset className="ecb-card">
                <legend>Link community observations (optional)</legend>
                {observations.map((obs) => (
                  <label key={obs.id} className="ecb-checkbox-label">
                    <input
                      type="checkbox"
                      checked={linkedObservationIds.includes(obs.id)}
                      onChange={(e) => {
                        setLinkedObservationIds((prev) =>
                          e.target.checked ? [...prev, obs.id] : prev.filter((x) => x !== obs.id)
                        );
                      }}
                    />
                    [{obs.impactDomain}] {obs.observationTitle} ({obs.visibility})
                  </label>
                ))}
              </fieldset>
            )}

            <div className="ecb-btn-row">
              <button type="submit" className="ecb-btn">
                Save Evidence-Linked Comment Draft
              </button>
            </div>

            {commentFeedback && (
              <div
                className={`ecb-alert ${commentFeedback.type === 'error' ? 'ecb-alert-error' : 'ecb-alert-info'}`}
                role="alert"
              >
                {commentFeedback.text}
              </div>
            )}
          </form>

          <article className="ecb-card">
            <h3>Response Tracking for Saved Comment Drafts</h3>
            <ul className="ecb-list">
              {commentDrafts.map((draft) => (
                <li key={draft.id} className="ecb-card">
                  <div className="ecb-badge-row">
                    <span className="ecb-badge ecb-badge-private">Status: {draft.responseStatus}</span>
                    <span className="ecb-badge ecb-badge-official">
                      Cites: {draft.citationSnapshot.docTitle} (p. {draft.citationSnapshot.pageNumber ?? '?'})
                    </span>
                  </div>
                  <strong>{draft.commentTitle}</strong>
                  <p>{draft.commentBody}</p>
                  <div className="ecb-field">
                    <label htmlFor={`resp-status-${draft.id}`}>Update response tracking status</label>
                    <select
                      id={`resp-status-${draft.id}`}
                      value={draft.responseStatus}
                      onChange={(e) => handleUpdateResponseStatus(draft.id, e.target.value)}
                    >
                      {RESPONSE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              ))}
              {commentDrafts.length === 0 && <li>No comment drafts saved for this jurisdiction yet.</li>}
            </ul>
          </article>
        </section>
      )}

      {contextResult.ok && activeTab === 'observations' && (
        <section
          id="panel-observations"
          role="tabpanel"
          aria-labelledby="tab-observations"
          className="ecb-panel"
        >
          <form className="ecb-card" onSubmit={handleCreateObservation}>
            <h2>Record Community Observation (Private by Default)</h2>
            <p>
              Observations stay private on your device unless you explicitly opt into human moderation.
              Never include Aadhaar, PAN, passwords, OTPs, phone numbers, or email addresses.
            </p>
            <div className="ecb-meta-grid">
              <div className="ecb-field">
                <label htmlFor="ecb-obs-domain">Impact domain</label>
                <select
                  id="ecb-obs-domain"
                  value={obsDomain}
                  onChange={(e) => setObsDomain(e.target.value)}
                >
                  {IMPACT_DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ecb-field">
                <label htmlFor="ecb-obs-date">Observation date</label>
                <input
                  id="ecb-obs-date"
                  type="date"
                  value={obsDate}
                  onChange={(e) => setObsDate(e.target.value)}
                />
              </div>
            </div>

            <div className="ecb-field">
              <label htmlFor="ecb-obs-title">Observation title</label>
              <input
                id="ecb-obs-title"
                type="text"
                value={obsTitle}
                onChange={(e) => setObsTitle(e.target.value)}
                placeholder="e.g. Seasonal stream turbidity near haul bridge"
              />
            </div>

            <div className="ecb-field">
              <label htmlFor="ecb-obs-summary">Detailed field observation</label>
              <textarea
                id="ecb-obs-summary"
                rows={3}
                value={obsSummary}
                onChange={(e) => setObsSummary(e.target.value)}
                placeholder="Describe what was observed, time/season, and affected water, air, habitat, or livelihood use."
              />
            </div>

            <div className="ecb-field">
              <label htmlFor="ecb-obs-location">General landmark (no personal address)</label>
              <input
                id="ecb-obs-location"
                type="text"
                value={obsLocation}
                onChange={(e) => setObsLocation(e.target.value)}
                placeholder="e.g. Downstream culvert north of Gram Panchayat road"
              />
            </div>

            <label className="ecb-checkbox-label" htmlFor="ecb-obs-share">
              <input
                id="ecb-obs-share"
                type="checkbox"
                checked={obsShareModeration}
                onChange={(e) => setObsShareModeration(e.target.checked)}
              />
              Explicitly submit for human moderation before public sharing (off = private only)
            </label>

            <div className="ecb-btn-row">
              <button type="submit" className="ecb-btn">
                Save Observation
              </button>
            </div>

            {obsFeedback && (
              <div
                className={`ecb-alert ${obsFeedback.type === 'error' ? 'ecb-alert-error' : 'ecb-alert-info'}`}
                role="alert"
              >
                {obsFeedback.text}
              </div>
            )}
          </form>

          <article className="ecb-card">
            <h3>Recorded Community Observations</h3>
            <ul className="ecb-list">
              {observations.map((obs) => (
                <li key={obs.id} className="ecb-card">
                  <div className="ecb-badge-row">
                    <span className="ecb-badge ecb-badge-community">{copy.communityBadge}</span>
                    <span className="ecb-badge ecb-badge-private">{obs.visibility}</span>
                    <span className="ecb-badge ecb-badge-private">{obs.impactDomain}</span>
                  </div>
                  <strong>{obs.observationTitle}</strong> ({obs.observedDate})
                  <p>{obs.observationSummary}</p>
                </li>
              ))}
              {observations.length === 0 && <li>No observations recorded for this jurisdiction yet.</li>}
            </ul>
          </article>
        </section>
      )}

      {activeTab === 'guidance' && (
        <section
          id="panel-guidance"
          role="tabpanel"
          aria-labelledby="tab-guidance"
          className="ecb-panel"
        >
          <article className="ecb-card">
            <h2>Plain-Language Public Consultation Steps</h2>
            <ol>
              {plainSteps.map((s) => (
                <li key={s.id}>
                  <strong>{s.title}:</strong> {s.description}
                </li>
              ))}
            </ol>
          </article>

          <article className="ecb-card">
            <h3>Role-Specific Checklist</h3>
            <div className="ecb-field">
              <label htmlFor="ecb-role-select">Select participant role</label>
              <select
                id="ecb-role-select"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
              >
                {PARTICIPANT_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <ul className="ecb-list">
              {roleChecklist.map((item) => (
                <li key={item.id}>
                  <label className="ecb-checkbox-label">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedChecklistIds[item.id])}
                      onChange={(e) =>
                        setCheckedChecklistIds((prev) => ({ ...prev, [item.id]: e.target.checked }))
                      }
                    />
                    {item.label}
                  </label>
                </li>
              ))}
            </ul>
          </article>

          <article className="ecb-card">
            <h3>Multilingual EIA Glossary</h3>
            <div className="ecb-field">
              <label htmlFor="ecb-glossary-search">Filter glossary terms</label>
              <input
                id="ecb-glossary-search"
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Search ToR, EMP, Corrigendum..."
              />
            </div>
            <ul className="ecb-list">
              {glossaryEntries.map((g) => (
                <li key={g.id} className="ecb-card">
                  <strong>{g.term}</strong>
                  <p>{g.plainMeaning}</p>
                  {language !== 'en' && g.translations[language] && (
                    <p>
                      <strong>{language.toUpperCase()}:</strong> {g.translations[language]}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </article>
        </section>
      )}

      {activeTab === 'chronology' && (
        <section
          id="panel-chronology"
          role="tabpanel"
          aria-labelledby="tab-chronology"
          className="ecb-panel"
        >
          <form className="ecb-card" onSubmit={handleAddMilestone}>
            <h2>Private Case Milestones</h2>
            <div className="ecb-meta-grid">
              <div className="ecb-field">
                <label htmlFor="ecb-ms-title">Milestone title</label>
                <input
                  id="ecb-ms-title"
                  type="text"
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="e.g. Inspected Draft EIA copy at Tehsil office"
                />
              </div>
              <div className="ecb-field">
                <label htmlFor="ecb-ms-date">Milestone date</label>
                <input
                  id="ecb-ms-date"
                  type="date"
                  value={milestoneDate}
                  onChange={(e) => setMilestoneDate(e.target.value)}
                />
              </div>
            </div>
            <div className="ecb-field">
              <label htmlFor="ecb-ms-notes">Private note</label>
              <textarea
                id="ecb-ms-notes"
                rows={2}
                value={milestoneNotes}
                onChange={(e) => setMilestoneNotes(e.target.value)}
              />
            </div>
            <div className="ecb-btn-row">
              <button type="submit" className="ecb-btn">
                Add Private Milestone
              </button>
            </div>
            {milestoneFeedback && (
              <div
                className={`ecb-alert ${milestoneFeedback.type === 'error' ? 'ecb-alert-error' : 'ecb-alert-info'}`}
                role="alert"
              >
                {milestoneFeedback.text}
              </div>
            )}
          </form>

          <article className="ecb-card">
            <h3>Saved Milestones</h3>
            <ul className="ecb-list">
              {milestones.map((ms) => (
                <li key={ms.id} className="ecb-card">
                  <div className="ecb-badge-row">
                    <span className="ecb-badge ecb-badge-private">{copy.privateBadge}</span>
                  </div>
                  <strong>{ms.milestoneDate}</strong> — {ms.title}
                  {ms.notes && <p>{ms.notes}</p>}
                  <button
                    type="button"
                    className="ecb-btn ecb-btn-secondary"
                    onClick={() => {
                      removeCaseMilestone(ms.id);
                      bump('Removed private milestone.');
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
              {milestones.length === 0 && <li>No private milestones added yet.</li>}
            </ul>
          </article>

          <article className="ecb-card">
            <h3>Downloadable Chronology Export</h3>
            <label className="ecb-checkbox-label" htmlFor="ecb-export-private-obs">
              <input
                id="ecb-export-private-obs"
                type="checkbox"
                checked={includePrivateInExport}
                onChange={(e) => setIncludePrivateInExport(e.target.checked)}
              />
              Include private observations labeled [PRIVATE] in my local chronology export
            </label>
            <div className="ecb-btn-row">
              <button type="button" className="ecb-btn" onClick={handleGenerateChronology}>
                Generate Chronology Preview
              </button>
              {chronologyPreview && (
                <>
                  <button
                    type="button"
                    className="ecb-btn ecb-btn-secondary"
                    onClick={() =>
                      triggerDownload(
                        chronologyPreview.markdownText,
                        `${jurisdictionCode.toLowerCase()}-chronology.md`,
                        'text/markdown'
                      )
                    }
                  >
                    Download Markdown
                  </button>
                  <button
                    type="button"
                    className="ecb-btn ecb-btn-secondary"
                    onClick={() =>
                      triggerDownload(
                        chronologyPreview.jsonText,
                        `${jurisdictionCode.toLowerCase()}-chronology.json`,
                        'application/json'
                      )
                    }
                  >
                    Download JSON
                  </button>
                </>
              )}
            </div>
            {chronologyPreview && (
              <pre className="ecb-pre" aria-label="Generated chronology preview">
                {chronologyPreview.markdownText}
              </pre>
            )}
          </article>
        </section>
      )}

      {activeTab === 'review' && (
        <section
          id="panel-review"
          role="tabpanel"
          aria-labelledby="tab-review"
          className="ecb-panel"
        >
          <form className="ecb-card" onSubmit={handleQueueReviewSubmission}>
            <h2>Flag Correction, Source Conflict, or Stale Entry for Human Review</h2>
            <div className="ecb-meta-grid">
              <div className="ecb-field">
                <label htmlFor="ecb-rev-type">Issue type</label>
                <select
                  id="ecb-rev-type"
                  value={reviewTargetType}
                  onChange={(e) => setReviewTargetType(e.target.value)}
                >
                  <option value="correction">Document / Citation Correction</option>
                  <option value="source_conflict">Notice / Corrigendum Conflict</option>
                  <option value="outdated_entry">Stale / Outdated Entry</option>
                  <option value="incomplete_record">Incomplete Record</option>
                </select>
              </div>
              <div className="ecb-field">
                <label htmlFor="ecb-rev-url">Supporting official URL (optional)</label>
                <input
                  id="ecb-rev-url"
                  type="url"
                  value={reviewSourceUrlInput}
                  onChange={(e) => setReviewSourceUrlInput(e.target.value)}
                  placeholder="https://parivesh.nic.in/..."
                />
              </div>
            </div>
            <div className="ecb-field">
              <label htmlFor="ecb-rev-summary">Summary of issue</label>
              <textarea
                id="ecb-rev-summary"
                rows={2}
                value={reviewSummaryInput}
                onChange={(e) => setReviewSummaryInput(e.target.value)}
                placeholder="Describe what conflicts, is outdated, or needs verification."
              />
            </div>
            <div className="ecb-btn-row">
              <button type="submit" className="ecb-btn">
                Submit to Human Review Queue
              </button>
            </div>
          </form>

          <article className="ecb-card">
            <h3>Human Review Controls & Queue</h3>
            <div className="ecb-meta-grid">
              <div className="ecb-field">
                <label htmlFor="ecb-reviewer-role">Reviewer role</label>
                <select
                  id="ecb-reviewer-role"
                  value={reviewerRole}
                  onChange={(e) => setReviewerRole(e.target.value)}
                >
                  <option value="moderator">Moderator</option>
                  <option value="admin">Admin</option>
                  <option value="legal_reviewer">Legal Reviewer</option>
                  <option value="affected_resident">Resident (Unauthorized to approve)</option>
                </select>
              </div>
              <div className="ecb-field">
                <label htmlFor="ecb-reviewer-rationale">Review rationale</label>
                <input
                  id="ecb-reviewer-rationale"
                  type="text"
                  value={reviewRationale}
                  onChange={(e) => setReviewRationale(e.target.value)}
                  placeholder="Reason for approval, rejection, or source request"
                />
              </div>
              <div className="ecb-field">
                <label htmlFor="ecb-reviewer-url">Verified official .gov.in/.nic.in URL</label>
                <input
                  id="ecb-reviewer-url"
                  type="url"
                  value={reviewApprovalUrl}
                  onChange={(e) => setReviewApprovalUrl(e.target.value)}
                  placeholder="https://mpcb.gov.in/..."
                />
              </div>
            </div>

            {reviewFeedback && (
              <div
                className={`ecb-alert ${reviewFeedback.type === 'error' ? 'ecb-alert-error' : 'ecb-alert-info'}`}
                role="alert"
              >
                {reviewFeedback.text}
              </div>
            )}

            <ul className="ecb-list">
              {reviewQueue.map((item) => (
                <li key={item.id} className="ecb-card">
                  <div className="ecb-badge-row">
                    <span className="ecb-badge ecb-badge-private">{item.targetType}</span>
                    <span className="ecb-badge ecb-badge-community">Status: {item.status}</span>
                    <span className="ecb-badge ecb-badge-official">{item.dataOrigin}</span>
                  </div>
                  <strong>{item.jurisdictionCode}</strong> — {item.summary}
                  <div className="ecb-btn-row">
                    <button
                      type="button"
                      className="ecb-btn"
                      onClick={() => handleReviewDecision(item.id, REVIEW_QUEUE_STATUSES.APPROVED)}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="ecb-btn ecb-btn-secondary"
                      onClick={() => handleReviewDecision(item.id, REVIEW_QUEUE_STATUSES.REJECTED)}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="ecb-btn ecb-btn-secondary"
                      onClick={() =>
                        handleReviewDecision(item.id, REVIEW_QUEUE_STATUSES.NEEDS_OFFICIAL_SOURCE)
                      }
                    >
                      Needs Official Source
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </article>

          <article className="ecb-card">
            <h3>Audit History</h3>
            <ul className="ecb-list">
              {auditHistory.map((entry) => (
                <li key={entry.id}>
                  <strong>{entry.action}</strong> ({entry.timestamp}): {entry.details}
                </li>
              ))}
              {auditHistory.length === 0 && <li>No audit events recorded in this session yet.</li>}
            </ul>
          </article>
        </section>
      )}
    </main>
  );
}
