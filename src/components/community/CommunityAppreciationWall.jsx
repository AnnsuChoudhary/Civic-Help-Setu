import { useState, useMemo, useRef, useEffect, useCallback, useSyncExternalStore } from 'react';
import {
  HeartHandshake,
  Send,
  ShieldCheck,
  Lock,
  Globe,
  Flag,
  Search,
  X,
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  EyeOff,
  RotateCcw,
  Sparkles,
  Filter,
  ClipboardList,
} from 'lucide-react';
import { getCurrentActor, subscribeActor } from '../../services/accessControl';
import { useReducedMotion } from '../../context/ReducedMotionContext';
import {
  APPRECIATION_CATEGORIES,
  LIMITS,
  NOTE_STATUSES,
  REPORT_REASONS,
  VISIBILITY,
  canPerformAppreciationAction,
  defaultAppreciationService,
  getCategoryLabel,
  isMaintainer,
  isSafeHttpUrl,
} from '../../services/communityAppreciationService';
import './CommunityAppreciationWall.css';

// eslint-disable-next-line react-refresh/only-export-components
export const TABS = Object.freeze([
  { id: 'wall', label: 'Appreciation Wall', icon: HeartHandshake },
  { id: 'send', label: 'Send a Note', icon: Send },
  { id: 'privacy', label: 'My Privacy', icon: Lock },
  { id: 'moderation', label: 'Moderation', icon: ShieldCheck },
]);

function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// eslint-disable-next-line react-refresh/only-export-components
export function handleRovingKeyDown(event, items, currentId, onSelect) {
  const index = items.findIndex((item) => item.id === currentId);
  if (index === -1) return;

  let nextIndex = null;
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    nextIndex = (index + 1) % items.length;
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    nextIndex = (index - 1 + items.length) % items.length;
  } else if (event.key === 'Home') {
    nextIndex = 0;
  } else if (event.key === 'End') {
    nextIndex = items.length - 1;
  }

  if (nextIndex !== null) {
    event.preventDefault();
    const target = items[nextIndex];
    onSelect(target.id);
    const container = event.currentTarget.parentElement;
    const buttons = container ? container.querySelectorAll('button') : [];
    if (buttons[nextIndex]) buttons[nextIndex].focus();
  }
}

export default function CommunityAppreciationWall({
  service = defaultAppreciationService,
  actor: actorOverride,
  verifiedHandles = [],
  loading: externalLoading = false,
  error: externalError = '',
  onRetry = null,
  initialTab = 'wall',
}) {
  const subscribedActor = useSyncExternalStore(subscribeActor, getCurrentActor, () => null);
  const actor = actorOverride !== undefined ? actorOverride : subscribedActor;
  const osReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [version, setVersion] = useState(0);
  const [celebrationEnabled, setCelebrationEnabled] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  // Composer form state
  const [recipientHandle, setRecipientHandle] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [category, setCategory] = useState('mentorship');
  const [contributionTitle, setContributionTitle] = useState('');
  const [contributionRef, setContributionRef] = useState('');
  const [message, setMessage] = useState('');
  const [submitFeedback, setSubmitFeedback] = useState(null);

  // Moderation reason state
  const [modReason, setModReason] = useState('');
  const [modFeedback, setModFeedback] = useState(null);

  // Privacy feedback state
  const [privacyFeedback, setPrivacyFeedback] = useState(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportFeedback, setReportFeedback] = useState(null);
  const reportTriggerRef = useRef(null);
  const reportSelectRef = useRef(null);

  const canSend = canPerformAppreciationAction('send', actor, verifiedHandles);
  const canModerate = isMaintainer(actor);
  const canReport = canPerformAppreciationAction('report', actor, verifiedHandles);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const triggerCelebration = useCallback(
    (text) => {
      if (!celebrationEnabled) return;
      setCelebrationMessage(text);
      setLiveAnnouncement(text);
    },
    [celebrationEnabled]
  );

  useEffect(() => {
    if (!reportTarget) return undefined;
    const prevFocus = reportTriggerRef.current;
    if (reportSelectRef.current) reportSelectRef.current.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setReportTarget(null);
        setReportFeedback(null);
        if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [reportTarget]);

  const filterCategories = useMemo(
    () => [{ id: 'all', label: 'All Categories' }, ...APPRECIATION_CATEGORIES],
    []
  );

  const publicNotes = useMemo(() => {
    void version;
    try {
      return service.listPublicNotes({ category: selectedCategory, query: searchQuery });
    } catch {
      return [];
    }
  }, [service, selectedCategory, searchQuery, version]);

  const allApprovedCount = useMemo(() => {
    void version;
    try {
      return service.listPublicNotes({ category: 'all', query: '' }).length;
    } catch {
      return 0;
    }
  }, [service, version]);

  const rateLimit = useMemo(() => {
    void version;
    return service.getSenderRateLimitStatus(actor);
  }, [service, actor, version]);

  const recipientSettings = useMemo(() => {
    void version;
    if (!actor?.id) return null;
    try {
      return service.getRecipientSettings(actor);
    } catch {
      return null;
    }
  }, [service, actor, version]);

  const moderationData = useMemo(() => {
    void version;
    if (!canModerate) return null;
    try {
      return {
        queue: service.listModerationQueue(actor),
        audit: service.getAuditLog(actor),
      };
    } catch {
      return null;
    }
  }, [service, actor, canModerate, version]);

  const pendingActionCount = moderationData
    ? moderationData.queue.pending.length + moderationData.queue.flagged.length
    : 0;

  const hasSampleNotes = publicNotes.some((n) => n.isSample);

  const closeReportModal = () => {
    setReportTarget(null);
    setReportFeedback(null);
    if (reportTriggerRef.current && typeof reportTriggerRef.current.focus === 'function') {
      reportTriggerRef.current.focus();
    }
  };

  const openReportModal = (note, event) => {
    reportTriggerRef.current = event.currentTarget;
    setReportTarget(note);
    setReportReason('spam');
    setReportDetails('');
    setReportFeedback(null);
  };

  const handleReportSubmit = (event) => {
    event.preventDefault();
    if (!reportTarget) return;
    try {
      service.reportNote(
        reportTarget.id,
        { reason: reportReason, details: reportDetails },
        actor
      );
      setReportFeedback({ type: 'success', text: 'Report sent to the moderation queue. Thank you for helping keep this space respectful.' });
      setLiveAnnouncement('Thank-you note reported for moderator review.');
      bump();
    } catch (err) {
      setReportFeedback({ type: 'error', text: err.message || 'Could not submit report.' });
    }
  };

  const handleComposeSubmit = (event) => {
    event.preventDefault();
    setSubmitFeedback(null);
    try {
      const created = service.submitNote(
        {
          recipientHandle,
          recipientName,
          category,
          contributionTitle,
          contributionRef,
          message,
        },
        actor
      );
      setRecipientHandle('');
      setRecipientName('');
      setContributionTitle('');
      setContributionRef('');
      setMessage('');
      setSubmitFeedback({
        type: 'success',
        text: `Thank-you note submitted for @${created.recipientHandle} and placed in the moderation queue.`,
      });
      setLiveAnnouncement(`Thank-you note submitted for ${created.recipientHandle}.`);
      triggerCelebration(`Appreciation sent to @${created.recipientHandle} — awaiting review.`);
      bump();
    } catch (err) {
      setSubmitFeedback({ type: 'error', text: err.message || 'Could not submit thank-you note.' });
    }
  };

  const handleDefaultVisibilityChange = (nextVisibility) => {
    setPrivacyFeedback(null);
    try {
      service.setDefaultVisibility(nextVisibility, actor);
      setPrivacyFeedback({
        type: 'success',
        text: `Default profile visibility updated to ${nextVisibility}.`,
      });
      setLiveAnnouncement(`Default profile visibility set to ${nextVisibility}.`);
      bump();
    } catch (err) {
      setPrivacyFeedback({ type: 'error', text: err.message || 'Could not update visibility preference.' });
    }
  };

  const handleNoteVisibilityChange = (noteId, nextVisibility) => {
    setPrivacyFeedback(null);
    try {
      service.setNoteVisibility(noteId, nextVisibility, actor);
      setPrivacyFeedback({
        type: 'success',
        text: `Note visibility updated to ${nextVisibility}.`,
      });
      setLiveAnnouncement(`Note visibility set to ${nextVisibility}.`);
      bump();
    } catch (err) {
      setPrivacyFeedback({ type: 'error', text: err.message || 'Could not update note visibility.' });
    }
  };

  const handleModerationDecision = (noteId, decision) => {
    setModFeedback(null);
    try {
      service.moderateNote(noteId, decision, { reason: modReason }, actor);
      setModReason('');
      setModFeedback({
        type: 'success',
        text: `Moderation action "${decision}" recorded in the audit log.`,
      });
      setLiveAnnouncement(`Moderation action ${decision} completed.`);
      if (decision === 'approve' || decision === 'restore') {
        triggerCelebration('Thank-you note approved and published according to recipient privacy settings.');
      }
      bump();
    } catch (err) {
      setModFeedback({ type: 'error', text: err.message || 'Moderation action failed.' });
    }
  };

  const renderModerationCard = (note) => (
    <article key={note.id} className="caw-card">
      <div className="caw-card-top">
        <span className="caw-category-pill">{getCategoryLabel(note.category)}</span>
        <span className={`caw-status-pill caw-status-${note.status}`}>{note.status}</span>
      </div>
      <p className="caw-recipient">
        To {note.recipientName}
        <span className="caw-recipient-handle">@{note.recipientHandle}</span>
      </p>
      <p className="caw-message">{note.message}</p>
      <div className="caw-contribution-box">
        <span className="caw-contribution-label">Linked contribution</span>
        <p className="caw-contribution-title">{note.contributionTitle}</p>
        {isSafeHttpUrl(note.contributionUrl) ? (
          <a
            href={note.contributionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="caw-contribution-link"
          >
            {note.contributionRef}
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        ) : (
          <span>{note.contributionRef}</span>
        )}
      </div>
      {Array.isArray(note.reports) && note.reports.some((r) => !r.dismissed) && (
        <div className="caw-feedback is-error" role="status">
          <Flag size={16} aria-hidden="true" />
          <span>
            Active reports: {note.reports.filter((r) => !r.dismissed).map((r) => r.reason).join(', ')}
          </span>
        </div>
      )}
      <div className="caw-mod-actions">
        {note.status === NOTE_STATUSES.PENDING && (
          <>
            <button
              type="button"
              className="caw-btn caw-btn-success"
              onClick={() => handleModerationDecision(note.id, 'approve')}
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              Approve
            </button>
            <button
              type="button"
              className="caw-btn caw-btn-danger"
              onClick={() => handleModerationDecision(note.id, 'reject')}
            >
              <X size={15} aria-hidden="true" />
              Reject
            </button>
          </>
        )}
        {note.status === NOTE_STATUSES.APPROVED && (
          <button
            type="button"
            className="caw-btn caw-btn-danger"
            onClick={() => handleModerationDecision(note.id, 'hide')}
          >
            <EyeOff size={15} aria-hidden="true" />
            Hide Note
          </button>
        )}
        {note.flaggedForReview && (
          <button
            type="button"
            className="caw-btn"
            onClick={() => handleModerationDecision(note.id, 'dismiss_reports')}
          >
            Dismiss Reports
          </button>
        )}
        {(note.status === NOTE_STATUSES.HIDDEN || note.status === NOTE_STATUSES.REJECTED) && (
          <button
            type="button"
            className="caw-btn caw-btn-success"
            onClick={() => handleModerationDecision(note.id, 'restore')}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Restore
          </button>
        )}
      </div>
    </article>
  );

  return (
    <section
      id="appreciation-wall"
      className={`caw-section${osReducedMotion ? ' caw-reduced-motion' : ''}`}
      aria-labelledby="caw-heading"
    >
      <div className="caw-header">
        <div className="caw-header-text">
          <div className="caw-eyebrow">
            <HeartHandshake size={14} aria-hidden="true" />
            <span>COMMUNITY APPRECIATION WALL</span>
          </div>
          <h2 id="caw-heading" className="caw-title">
            Contributor Thank-You Notes
          </h2>
          <p className="caw-subtitle">
            Specific, respectful notes recognizing helpful work linked to real contributions — with
            recipient privacy controls, moderation, and no popularity rankings or leaderboards.
          </p>
        </div>

        <div className="caw-celebration-controls">
          <button
            type="button"
            className={`caw-motion-btn${celebrationEnabled ? ' is-active' : ''}`}
            aria-pressed={celebrationEnabled}
            onClick={() => {
              const next = !celebrationEnabled;
              setCelebrationEnabled(next);
              if (!next) {
                setCelebrationMessage('');
              } else {
                setCelebrationMessage(
                  osReducedMotion
                    ? 'Gentle celebration enabled (reduced motion active — static highlight only).'
                    : 'Gentle celebration enabled for new and approved thank-you notes.'
                );
              }
            }}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>
              {celebrationEnabled ? 'Celebration: On' : 'Celebration: Off'}
              {osReducedMotion ? ' (Reduced motion)' : ''}
            </span>
          </button>
        </div>
      </div>

      {celebrationEnabled && celebrationMessage && (
        <div className="caw-celebration-banner" role="status" aria-live="polite">
          <span className="caw-celebration-burst">
            {!osReducedMotion && (
              <span aria-hidden="true">
                <span className="caw-spark-dot" />
                <span className="caw-spark-dot" />
                <span className="caw-spark-dot" />
              </span>
            )}
            <span>{celebrationMessage}</span>
          </span>
          <button
            type="button"
            className="caw-report-btn"
            aria-label="Dismiss celebration banner"
            onClick={() => setCelebrationMessage('')}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="caw-sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Main View Tabs */}
      <div className="caw-tablist" role="tablist" aria-label="Appreciation wall sections">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`caw-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`caw-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              className="caw-tab"
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleRovingKeyDown(e, TABS, tab.id, setActiveTab)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.id === 'moderation' && canModerate && pendingActionCount > 0 && (
                <span className="caw-tab-count" aria-label={`${pendingActionCount} items need review`}>
                  {pendingActionCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: WALL */}
      {activeTab === 'wall' && (
        <div role="tabpanel" id="caw-panel-wall" aria-labelledby="caw-tab-wall">
          <div className="caw-toolbar">
            <div className="caw-search-row">
              <div className="caw-search-wrap">
                <Search size={16} className="caw-search-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="caw-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by contributor, contribution, or message"
                  aria-label="Search thank-you notes"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="caw-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>

              {hasSampleNotes && (
                <span className="caw-sample-notice">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>Includes illustrative sample notes (local storage)</span>
                </span>
              )}
            </div>

            <div className="caw-filter-bar" role="toolbar" aria-label="Filter appreciation notes">
              <span className="caw-filter-label" id="caw-category-label">
                <Filter size={13} aria-hidden="true" />
                <span>Category</span>
              </span>
              <div
                className="caw-filter-group"
                role="radiogroup"
                aria-labelledby="caw-category-label"
              >
                {filterCategories.map((cat) => {
                  const checked = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      tabIndex={checked ? 0 : -1}
                      className="caw-filter-btn"
                      onClick={() => setSelectedCategory(cat.id)}
                      onKeyDown={(e) =>
                        handleRovingKeyDown(e, filterCategories, cat.id, setSelectedCategory)
                      }
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="caw-sr-only" aria-live="polite" role="status">
              Showing {publicNotes.length} approved thank-you {publicNotes.length === 1 ? 'note' : 'notes'}.
            </p>
          </div>

          {externalLoading ? (
            <div className="caw-state" role="status">
              <Loader2 size={26} className="caw-spinner" aria-hidden="true" />
              <h3>Loading appreciation notes</h3>
              <p>Retrieving approved community thank-you notes…</p>
            </div>
          ) : externalError ? (
            <div className="caw-state is-error" role="alert">
              <AlertCircle size={26} aria-hidden="true" />
              <h3>Could not load appreciation notes</h3>
              <p>{externalError}</p>
              {onRetry && (
                <button type="button" className="caw-btn" onClick={onRetry}>
                  <RotateCcw size={15} aria-hidden="true" />
                  Try again
                </button>
              )}
            </div>
          ) : publicNotes.length === 0 ? (
            <div className="caw-state" role="status">
              <HeartHandshake size={28} aria-hidden="true" />
              <h3>
                {allApprovedCount === 0
                  ? 'No public thank-you notes yet'
                  : 'No notes match your current filter'}
              </h3>
              <p>
                {allApprovedCount === 0
                  ? 'Once a maintainer approves a public thank-you note, it will appear here.'
                  : 'Try choosing another category or clearing your search query.'}
              </p>
              {allApprovedCount > 0 && (
                <button
                  type="button"
                  className="caw-btn"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="caw-grid" role="list" aria-label="Approved thank-you notes">
              {publicNotes.map((note) => (
                <article key={note.id} className="caw-card" role="listitem">
                  <div className="caw-card-top">
                    <span className="caw-category-pill">{getCategoryLabel(note.category)}</span>
                    {note.isSample && (
                      <span className="caw-status-pill caw-status-private">Sample</span>
                    )}
                  </div>

                  <p className="caw-recipient">
                    To {note.recipientName}
                    <span className="caw-recipient-handle">@{note.recipientHandle}</span>
                  </p>

                  <p className="caw-message">{note.message}</p>

                  <div className="caw-contribution-box">
                    <span className="caw-contribution-label">Recognized contribution</span>
                    <p className="caw-contribution-title">{note.contributionTitle}</p>
                    {isSafeHttpUrl(note.contributionUrl) ? (
                      <a
                        href={note.contributionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="caw-contribution-link"
                        aria-label={`View contribution ${note.contributionRef} on GitHub`}
                      >
                        {note.contributionRef}
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    ) : (
                      <span>{note.contributionRef}</span>
                    )}
                  </div>

                  <div className="caw-card-footer">
                    <div className="caw-attribution">
                      <span className="caw-sender-line">
                        <span>From {note.senderName}</span>
                        <span
                          className={`caw-role-tag${
                            note.senderRole === 'maintainer' ? ' is-maintainer' : ''
                          }`}
                        >
                          {note.senderRole === 'maintainer' ? 'Maintainer' : 'Verified Contributor'}
                        </span>
                      </span>
                      <span>{formatShortDate(note.createdAt)}</span>
                    </div>

                    <button
                      type="button"
                      className="caw-report-btn"
                      onClick={(e) => openReportModal(note, e)}
                      aria-label={`Report thank-you note to ${note.recipientName}`}
                    >
                      <Flag size={13} aria-hidden="true" />
                      <span>Report</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SEND A NOTE */}
      {activeTab === 'send' && (
        <div role="tabpanel" id="caw-panel-send" aria-labelledby="caw-tab-send">
          {!canSend ? (
            <div className="caw-state" role="status">
              <Lock size={28} aria-hidden="true" />
              <h3>Verified contributors and maintainers can send notes</h3>
              <p>
                {actor?.id
                  ? 'Your current account is not yet marked as a verified contributor or maintainer. Every note must be attributable and linked to a real contribution.'
                  : 'Please sign in with a maintainer or verified contributor account to submit a thank-you note.'}
              </p>
            </div>
          ) : (
            <form className="caw-form" onSubmit={handleComposeSubmit} noValidate>
              <div className="caw-feedback is-info">
                <ShieldCheck size={17} aria-hidden="true" />
                <span>
                  All notes enter the moderation queue before appearing publicly. Rate limit:{' '}
                  <strong>
                    {rateLimit.remaining} of {rateLimit.limit}
                  </strong>{' '}
                  notes remaining in the past 24 hours.
                </span>
              </div>

              {submitFeedback && (
                <div
                  className={`caw-feedback ${
                    submitFeedback.type === 'success' ? 'is-success' : 'is-error'
                  }`}
                  role={submitFeedback.type === 'error' ? 'alert' : 'status'}
                >
                  {submitFeedback.type === 'success' ? (
                    <CheckCircle2 size={17} aria-hidden="true" />
                  ) : (
                    <AlertCircle size={17} aria-hidden="true" />
                  )}
                  <span>{submitFeedback.text}</span>
                </div>
              )}

              <div className="caw-form-grid">
                <div className="caw-field">
                  <label htmlFor="caw-recipient-handle">Recipient GitHub handle *</label>
                  <input
                    id="caw-recipient-handle"
                    className="caw-input"
                    type="text"
                    required
                    value={recipientHandle}
                    onChange={(e) => setRecipientHandle(e.target.value)}
                    placeholder="e.g. priya-docs"
                  />
                </div>
                <div className="caw-field">
                  <label htmlFor="caw-recipient-name">Display name (optional)</label>
                  <input
                    id="caw-recipient-name"
                    className="caw-input"
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                  />
                </div>
              </div>

              <div className="caw-field">
                <label htmlFor="caw-category">Appreciation category *</label>
                <select
                  id="caw-category"
                  className="caw-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {APPRECIATION_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <span className="caw-help">
                  {APPRECIATION_CATEGORIES.find((c) => c.id === category)?.description}
                </span>
              </div>

              <div className="caw-field">
                <label htmlFor="caw-contribution-title">What helpful action are you recognizing? *</label>
                <input
                  id="caw-contribution-title"
                  className="caw-input"
                  type="text"
                  required
                  value={contributionTitle}
                  onChange={(e) => setContributionTitle(e.target.value)}
                  placeholder="e.g. Improved keyboard focus handling in the service search bar"
                />
              </div>

              <div className="caw-field">
                <label htmlFor="caw-contribution-ref">Contribution link or reference *</label>
                <input
                  id="caw-contribution-ref"
                  className="caw-input"
                  type="text"
                  required
                  value={contributionRef}
                  onChange={(e) => setContributionRef(e.target.value)}
                  placeholder="https://github.com/GoldRay19/Civic-Help-Setu/pull/6561 or #6561"
                />
                <span className="caw-help">
                  Accepts a Civic-Help-Setu GitHub URL, PR/issue number (e.g. #6561), or commit SHA.
                </span>
              </div>

              <div className="caw-field">
                <label htmlFor="caw-message">Thank-you message *</label>
                <textarea
                  id="caw-message"
                  className="caw-textarea"
                  required
                  minLength={LIMITS.MIN_MESSAGE_LENGTH}
                  maxLength={LIMITS.MAX_MESSAGE_LENGTH}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share specifically what helped and why it mattered to the community…"
                />
                <span className="caw-help">
                  {message.trim().length}/{LIMITS.MAX_MESSAGE_LENGTH} characters (minimum{' '}
                  {LIMITS.MIN_MESSAGE_LENGTH}).
                </span>
              </div>

              <div>
                <button
                  type="submit"
                  className="caw-btn caw-btn-primary"
                  disabled={rateLimit.remaining <= 0}
                >
                  <Send size={15} aria-hidden="true" />
                  Submit for Review
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: MY PRIVACY */}
      {activeTab === 'privacy' && (
        <div role="tabpanel" id="caw-panel-privacy" aria-labelledby="caw-tab-privacy">
          {!recipientSettings ? (
            <div className="caw-state" role="status">
              <Lock size={28} aria-hidden="true" />
              <h3>Sign in to manage note visibility</h3>
              <p>
                Recipients always decide whether approved thank-you notes appear publicly on their
                profile and the appreciation wall or stay private.
              </p>
            </div>
          ) : (
            <div className="caw-panel-stack">
              {privacyFeedback && (
                <div
                  className={`caw-feedback ${
                    privacyFeedback.type === 'success' ? 'is-success' : 'is-error'
                  }`}
                  role={privacyFeedback.type === 'error' ? 'alert' : 'status'}
                >
                  <span>{privacyFeedback.text}</span>
                </div>
              )}

              <div className="caw-subpanel">
                <h3>Default Profile Visibility (@{recipientSettings.handle})</h3>
                <p>
                  Choose whether approved notes addressed to you appear publicly on your profile and
                  the community appreciation wall. Individual notes can also be overridden below.
                </p>
                <div
                  className="caw-radio-options"
                  role="radiogroup"
                  aria-label="Default appreciation note visibility"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={recipientSettings.defaultVisibility === VISIBILITY.PUBLIC}
                    className={`caw-filter-btn${
                      recipientSettings.defaultVisibility === VISIBILITY.PUBLIC ? ' is-active' : ''
                    }`}
                    onClick={() => handleDefaultVisibilityChange(VISIBILITY.PUBLIC)}
                  >
                    <Globe size={14} aria-hidden="true" />
                    Public on wall &amp; profile
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={recipientSettings.defaultVisibility === VISIBILITY.PRIVATE}
                    className={`caw-filter-btn${
                      recipientSettings.defaultVisibility === VISIBILITY.PRIVATE ? ' is-active' : ''
                    }`}
                    onClick={() => handleDefaultVisibilityChange(VISIBILITY.PRIVATE)}
                  >
                    <Lock size={14} aria-hidden="true" />
                    Private (only you, sender &amp; moderators)
                  </button>
                </div>
              </div>

              <div className="caw-subpanel">
                <h3>Notes Addressed to You ({recipientSettings.receivedNotes.length})</h3>
                {recipientSettings.receivedNotes.length === 0 ? (
                  <p>No thank-you notes have been addressed to @{recipientSettings.handle} yet.</p>
                ) : (
                  <div className="caw-grid">
                    {recipientSettings.receivedNotes.map((note) => (
                      <article key={note.id} className="caw-card">
                        <div className="caw-card-top">
                          <span className="caw-category-pill">{getCategoryLabel(note.category)}</span>
                          <span
                            className={`caw-status-pill caw-status-${note.effectiveVisibility}`}
                          >
                            {note.effectiveVisibility}
                          </span>
                        </div>
                        <p className="caw-message">{note.message}</p>
                        <div className="caw-card-footer">
                          <span>From {note.senderName}</span>
                          <button
                            type="button"
                            className="caw-btn"
                            onClick={() =>
                              handleNoteVisibilityChange(
                                note.id,
                                note.effectiveVisibility === VISIBILITY.PUBLIC
                                  ? VISIBILITY.PRIVATE
                                  : VISIBILITY.PUBLIC
                              )
                            }
                          >
                            {note.effectiveVisibility === VISIBILITY.PUBLIC ? (
                              <>
                                <Lock size={14} aria-hidden="true" />
                                Make Private
                              </>
                            ) : (
                              <>
                                <Globe size={14} aria-hidden="true" />
                                Make Public
                              </>
                            )}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MODERATION */}
      {activeTab === 'moderation' && (
        <div role="tabpanel" id="caw-panel-moderation" aria-labelledby="caw-tab-moderation">
          {!canModerate || !moderationData ? (
            <div className="caw-state" role="status">
              <ShieldCheck size={28} aria-hidden="true" />
              <h3>Maintainer access required</h3>
              <p>
                The moderation queue, hide/restore controls, and audit history are restricted to
                authorized maintainers.
              </p>
            </div>
          ) : (
            <div className="caw-panel-stack">
              {modFeedback && (
                <div
                  className={`caw-feedback ${
                    modFeedback.type === 'success' ? 'is-success' : 'is-error'
                  }`}
                  role={modFeedback.type === 'error' ? 'alert' : 'status'}
                >
                  <span>{modFeedback.text}</span>
                </div>
              )}

              <div className="caw-field" style={{ maxWidth: '520px' }}>
                <label htmlFor="caw-mod-reason">Moderation reason (recorded in audit log)</label>
                <input
                  id="caw-mod-reason"
                  className="caw-input"
                  type="text"
                  maxLength={LIMITS.MAX_REASON_LENGTH}
                  value={modReason}
                  onChange={(e) => setModReason(e.target.value)}
                  placeholder="Optional note explaining your decision"
                />
              </div>

              <div className="caw-subpanel">
                <h3>Pending Review ({moderationData.queue.pending.length})</h3>
                {moderationData.queue.pending.length === 0 ? (
                  <p>No thank-you notes are currently waiting for review.</p>
                ) : (
                  <div className="caw-grid">
                    {moderationData.queue.pending.map(renderModerationCard)}
                  </div>
                )}
              </div>

              <div className="caw-subpanel">
                <h3>Reported / Flagged Notes ({moderationData.queue.flagged.length})</h3>
                {moderationData.queue.flagged.length === 0 ? (
                  <p>No approved notes have open reports.</p>
                ) : (
                  <div className="caw-grid">
                    {moderationData.queue.flagged.map(renderModerationCard)}
                  </div>
                )}
              </div>

              <div className="caw-subpanel">
                <h3>Hidden &amp; Rejected ({moderationData.queue.hidden.length})</h3>
                {moderationData.queue.hidden.length === 0 ? (
                  <p>No notes are currently hidden or rejected.</p>
                ) : (
                  <div className="caw-grid">
                    {moderationData.queue.hidden.map(renderModerationCard)}
                  </div>
                )}
              </div>

              <div className="caw-subpanel">
                <h3>
                  <ClipboardList
                    size={16}
                    aria-hidden="true"
                    style={{ verticalAlign: 'text-bottom', marginRight: '6px' }}
                  />
                  Audit History ({moderationData.audit.length})
                </h3>
                {moderationData.audit.length === 0 ? (
                  <p>No audit records yet.</p>
                ) : (
                  <ul className="caw-audit-list">
                    {moderationData.audit.slice(0, 25).map((entry) => (
                      <li key={entry.id} className="caw-audit-item">
                        <div>
                          <span className="caw-audit-action">{entry.action}</span>{' '}
                          <span>by {entry.actorLabel}</span>
                          {entry.reason ? <span> — {entry.reason}</span> : null}
                        </div>
                        <span className="caw-help">
                          {entry.previousStatus && entry.nextStatus
                            ? `${entry.previousStatus} → ${entry.nextStatus} · `
                            : ''}
                          {formatShortDate(entry.timestamp)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* REPORT DIALOG */}
      {reportTarget && (
        <div
          className="caw-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeReportModal();
          }}
        >
          <div
            className="caw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="caw-report-title"
          >
            <div className="caw-modal-header">
              <h3 id="caw-report-title">Report Thank-You Note</h3>
              <button
                type="button"
                className="caw-report-btn"
                aria-label="Close report dialog"
                onClick={closeReportModal}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="caw-help" style={{ marginTop: 0 }}>
              Flag this note to <strong>@{reportTarget.recipientHandle}</strong> for moderator review.
            </p>

            {!canReport ? (
              <div className="caw-feedback is-info" role="status">
                <Lock size={16} aria-hidden="true" />
                <span>Please sign in to report a note to the moderation team.</span>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit}>
                <div className="caw-field">
                  <label htmlFor="caw-report-reason">Reason</label>
                  <select
                    ref={reportSelectRef}
                    id="caw-report-reason"
                    className="caw-select"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="caw-field" style={{ marginTop: '12px' }}>
                  <label htmlFor="caw-report-details">Additional context (optional)</label>
                  <textarea
                    id="caw-report-details"
                    className="caw-textarea"
                    style={{ minHeight: '84px' }}
                    maxLength={LIMITS.MAX_REASON_LENGTH}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Share anything that helps moderators review this fairly"
                  />
                </div>

                {reportFeedback && (
                  <div
                    className={`caw-feedback ${
                      reportFeedback.type === 'success' ? 'is-success' : 'is-error'
                    }`}
                    role={reportFeedback.type === 'error' ? 'alert' : 'status'}
                    style={{ marginTop: '12px' }}
                  >
                    <span>{reportFeedback.text}</span>
                  </div>
                )}

                <div className="caw-modal-actions">
                  <button type="button" className="caw-btn" onClick={closeReportModal}>
                    Close
                  </button>
                  <button
                    type="submit"
                    className="caw-btn caw-btn-danger"
                    disabled={reportFeedback?.type === 'success'}
                  >
                    <Flag size={14} aria-hidden="true" />
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
