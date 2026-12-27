import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  Award,
  BadgeCheck,
  Calendar,
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Flag,
  GitPullRequest,
  History,
  Info,
  LayoutList,
  Link2,
  Lock,
  MessageSquareCode,
  Rocket,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Unlock,
} from 'lucide-react';
import {
  DATE_PRESETS,
  MILESTONE_TYPES,
  RECORD_AVAILABILITY,
  TIMELINE_VISIBILITY,
  VERIFICATION_STATUS,
  buildContributorTimeline,
  buildShareableTimelineUrl,
  formatMilestoneDate,
  loadPrivacyPreferences,
  savePrivacyPreferences,
} from '../../services/contributorMilestoneTimelineService';
import './ContributorMilestoneTimeline.css';

const DATE_PRESET_OPTIONS = [
  { id: DATE_PRESETS.ALL, label: 'All time' },
  { id: DATE_PRESETS.LAST_30_DAYS, label: 'Last 30 days' },
  { id: DATE_PRESETS.LAST_90_DAYS, label: 'Last 90 days' },
  { id: DATE_PRESETS.LAST_YEAR, label: 'Last 12 months' },
  { id: DATE_PRESETS.CUSTOM, label: 'Custom range' },
];

const MILESTONE_ICON_MAP = {
  [MILESTONE_TYPES.FIRST_CONTRIBUTION]: Flag,
  [MILESTONE_TYPES.FIRST_MERGED_PR]: GitPullRequest,
  [MILESTONE_TYPES.FIRST_REVIEW]: MessageSquareCode,
  [MILESTONE_TYPES.RELEASE_PARTICIPATION]: Rocket,
  [MILESTONE_TYPES.BADGE_EARNED]: Award,
  [MILESTONE_TYPES.MAINTAINER_RECOGNITION]: Sparkles,
  [MILESTONE_TYPES.CUSTOM_MILESTONE]: BadgeCheck,
};

function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return Promise.reject(new Error('Clipboard API is unavailable in this browser.'));
}

export default function ContributorMilestoneTimeline({
  contributor = {},
  pages = [],
  webhookEvents = [],
  badgeGrants = [],
  corrections = [],
  accountAliases = [],
  sourceStatus = {},
  initialPreferences = null,
  isOwner = false,
  storage = null,
  onPreferencesChange = null,
  nowMs = undefined,
}) {
  const handle = contributor.currentHandle || contributor.username || contributor.login || '';

  const [preferences, setPreferences] = useState(() => {
    if (initialPreferences) {
      return {
        visibility:
          initialPreferences.visibility === TIMELINE_VISIBILITY.PRIVATE
            ? TIMELINE_VISIBILITY.PRIVATE
            : TIMELINE_VISIBILITY.PUBLIC,
        hiddenEventIds: Array.isArray(initialPreferences.hiddenEventIds)
          ? initialPreferences.hiddenEventIds
          : [],
      };
    }
    return loadPrivacyPreferences(handle, storage);
  });

  const [datePreset, setDatePreset] = useState(DATE_PRESETS.ALL);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [viewMode, setViewMode] = useState('expanded');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showHidden, setShowHidden] = useState(false);
  const [previewAsPublic, setPreviewAsPublic] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [expandedCorrectionId, setExpandedCorrectionId] = useState(null);

  useEffect(() => {
    if (isOwner && !initialPreferences && handle) {
      savePrivacyPreferences(handle, preferences, storage);
    }
  }, [isOwner, initialPreferences, handle, preferences, storage]);

  const effectiveIsOwner = isOwner && !previewAsPublic;

  const timeline = useMemo(
    () =>
      buildContributorTimeline({
        contributor,
        pages,
        webhookEvents,
        badgeGrants,
        corrections,
        accountAliases,
        sourceStatus,
        preferences,
        viewerIsOwner: effectiveIsOwner,
        includeHiddenForOwner: effectiveIsOwner && showHidden,
        dateFilter: { preset: datePreset, startDate, endDate },
        sortOrder,
        nowMs,
      }),
    [
      contributor,
      pages,
      webhookEvents,
      badgeGrants,
      corrections,
      accountAliases,
      sourceStatus,
      preferences,
      effectiveIsOwner,
      showHidden,
      datePreset,
      startDate,
      endDate,
      sortOrder,
      nowMs,
    ],
  );

  const updatePreferences = (next) => {
    setPreferences(next);
    if (onPreferencesChange) {
      onPreferencesChange(next);
    }
    if (isOwner && handle) {
      savePrivacyPreferences(handle, next, storage);
    }
  };

  const toggleTimelineVisibility = () => {
    const nextVisibility =
      preferences.visibility === TIMELINE_VISIBILITY.PRIVATE
        ? TIMELINE_VISIBILITY.PUBLIC
        : TIMELINE_VISIBILITY.PRIVATE;
    updatePreferences({ ...preferences, visibility: nextVisibility });
    setCopyStatus('');
  };

  const toggleHideEvent = (eventId) => {
    const hiddenSet = new Set(preferences.hiddenEventIds || []);
    if (hiddenSet.has(eventId)) {
      hiddenSet.delete(eventId);
    } else {
      hiddenSet.add(eventId);
    }
    updatePreferences({
      ...preferences,
      hiddenEventIds: Array.from(hiddenSet),
    });
  };

  const resetFilters = () => {
    setDatePreset(DATE_PRESETS.ALL);
    setStartDate('');
    setEndDate('');
    setSortOrder('asc');
  };

  const shareUrl = useMemo(
    () =>
      buildShareableTimelineUrl(handle, {
        preset: datePreset,
        startDate,
        endDate,
        viewMode,
      }),
    [handle, datePreset, startDate, endDate, viewMode],
  );

  const handleCopy = async (label, value) => {
    try {
      await copyTextToClipboard(value);
      setCopyStatus(`${label} copied to clipboard.`);
    } catch {
      setCopyStatus(`Could not access clipboard. Select and copy the ${label.toLowerCase()} manually.`);
    }
  };

  const isPrivate = preferences.visibility === TIMELINE_VISIBILITY.PRIVATE;
  const hasActiveFilter = datePreset !== DATE_PRESETS.ALL || Boolean(startDate) || Boolean(endDate);
  const previousHandles = timeline.contributor.previousHandles || [];
  const summary = timeline.shareableSummary;
  const hiddenCount = timeline.privacy.hiddenCount ?? 0;

  return (
    <section
      className="cmt-section"
      aria-labelledby="cmt-heading"
    >
      {/* Header */}
      <header className="cmt-header">
        <div className="cmt-header-main">
          <div className="cmt-eyebrow">
            <History size={15} aria-hidden="true" />
            <span>PERSONAL ACHIEVEMENT JOURNEY</span>
          </div>

          <h2 id="cmt-heading" className="cmt-title">
            {handle ? `@${handle}'s Milestone Timeline` : 'Contributor Milestone Timeline'}
          </h2>

          <p className="cmt-subtitle">
            A chronological, verified record of meaningful contributions, code reviews,
            release participation, earned badges, and maintainer recognition.
          </p>

          <div className="cmt-meta-pills">
            <span
              className={`cmt-pill ${isPrivate ? 'cmt-pill--private' : 'cmt-pill--public'}`}
            >
              {isPrivate ? <Lock size={13} aria-hidden="true" /> : <Unlock size={13} aria-hidden="true" />}
              <span>{isPrivate ? 'Private timeline' : 'Public timeline'}</span>
            </span>

            {previousHandles.length > 0 && !timeline.privacy.isRedacted && (
              <span className="cmt-pill cmt-pill--rename">
                <Info size={13} aria-hidden="true" />
                <span>
                  Previously {previousHandles.map((h) => `@${h.handle}`).join(', ')}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Verification Legend */}
        <aside className="cmt-legend" aria-label="Verification status legend">
          <div className="cmt-legend-item">
            <span className="cmt-status-badge cmt-status-badge--auto">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Automatically verified</span>
            </span>
            <span className="cmt-legend-desc">Backed by repository data or badge ledger</span>
          </div>
          <div className="cmt-legend-item">
            <span className="cmt-status-badge cmt-status-badge--maintainer">
              <Award size={14} aria-hidden="true" />
              <span>Maintainer-confirmed</span>
            </span>
            <span className="cmt-legend-desc">Reviewed and confirmed by a maintainer</span>
          </div>
        </aside>
      </header>

      {/* Owner Privacy Controls */}
      {isOwner && (
        <div className="cmt-privacy-bar" role="region" aria-label="Timeline privacy controls">
          <div className="cmt-privacy-status">
            {isPrivate ? <Lock size={16} aria-hidden="true" /> : <Unlock size={16} aria-hidden="true" />}
            <div>
              <strong>Visibility: {isPrivate ? 'Private' : 'Public'}</strong>
              <span className="cmt-privacy-help">
                {isPrivate
                  ? 'Only you can view your milestones right now.'
                  : 'Anyone with the link can view non-hidden milestones.'}
              </span>
            </div>
          </div>

          <div className="cmt-privacy-actions">
            <button
              type="button"
              className="cmt-btn cmt-btn--outline"
              onClick={toggleTimelineVisibility}
              aria-pressed={isPrivate}
            >
              {isPrivate ? <Unlock size={15} aria-hidden="true" /> : <Lock size={15} aria-hidden="true" />}
              <span>{isPrivate ? 'Make public' : 'Make private'}</span>
            </button>

            <button
              type="button"
              className={`cmt-btn cmt-btn--outline ${previewAsPublic ? 'is-active' : ''}`}
              onClick={() => setPreviewAsPublic((prev) => !prev)}
              aria-pressed={previewAsPublic}
            >
              <Eye size={15} aria-hidden="true" />
              <span>{previewAsPublic ? 'Exit public preview' : 'Preview as public'}</span>
            </button>

            {effectiveIsOwner && hiddenCount > 0 && (
              <button
                type="button"
                className={`cmt-btn cmt-btn--outline ${showHidden ? 'is-active' : ''}`}
                onClick={() => setShowHidden((prev) => !prev)}
                aria-pressed={showHidden}
              >
                {showHidden ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                <span>{showHidden ? `Hide hidden (${hiddenCount})` : `Show hidden (${hiddenCount})`}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Controls Toolbar (hidden on redacted private views) */}
      {!timeline.privacy.isRedacted && (
        <div className="cmt-toolbar" role="toolbar" aria-label="Timeline filters and display options">
          <div className="cmt-filter-group">
            <label htmlFor="cmt-date-preset" className="cmt-field-label">
              <Calendar size={14} aria-hidden="true" />
              <span>Date range</span>
            </label>
            <select
              id="cmt-date-preset"
              className="cmt-select"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
            >
              {DATE_PRESET_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            {datePreset === DATE_PRESETS.CUSTOM && (
              <div className="cmt-custom-dates">
                <label className="cmt-date-input-wrap">
                  <span className="cmt-sr-only">Start date</span>
                  <input
                    type="date"
                    className="cmt-date-input"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    aria-label="Start date"
                  />
                </label>
                <span className="cmt-date-sep" aria-hidden="true">to</span>
                <label className="cmt-date-input-wrap">
                  <span className="cmt-sr-only">End date</span>
                  <input
                    type="date"
                    className="cmt-date-input"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    aria-label="End date"
                  />
                </label>
              </div>
            )}

            {hasActiveFilter && (
              <button
                type="button"
                className="cmt-btn cmt-btn--ghost"
                onClick={resetFilters}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="cmt-view-actions">
            <div className="cmt-segmented" role="group" aria-label="Timeline density">
              <button
                type="button"
                className={`cmt-seg-btn ${viewMode === 'expanded' ? 'is-active' : ''}`}
                aria-pressed={viewMode === 'expanded'}
                onClick={() => setViewMode('expanded')}
              >
                <LayoutList size={14} aria-hidden="true" />
                <span>Expanded</span>
              </button>
              <button
                type="button"
                className={`cmt-seg-btn ${viewMode === 'compact' ? 'is-active' : ''}`}
                aria-pressed={viewMode === 'compact'}
                onClick={() => setViewMode('compact')}
              >
                <Flag size={14} aria-hidden="true" />
                <span>Compact</span>
              </button>
            </div>

            <button
              type="button"
              className="cmt-btn cmt-btn--outline"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              aria-label={`Sort order: ${sortOrder === 'asc' ? 'oldest first' : 'newest first'}. Click to switch.`}
            >
              <ArrowDownUp size={14} aria-hidden="true" />
              <span>{sortOrder === 'asc' ? 'Oldest first' : 'Newest first'}</span>
            </button>

            <button
              type="button"
              className="cmt-btn cmt-btn--primary"
              onClick={() => {
                setShareOpen((prev) => !prev);
                setCopyStatus('');
              }}
              aria-expanded={shareOpen}
            >
              <Share2 size={14} aria-hidden="true" />
              <span>Share summary</span>
            </button>
          </div>
        </div>
      )}

      {/* Shareable Milestone Summary Panel */}
      {shareOpen && !timeline.privacy.isRedacted && (
        <div className="cmt-share-panel" role="region" aria-label="Shareable milestone summary">
          <div className="cmt-share-header">
            <h3>Shareable Milestone Summary</h3>
            <p>
              Respects your current date filter and excludes hidden events.
            </p>
          </div>

          {!summary.isShareable ? (
            <div className="cmt-notice cmt-notice--warning" role="status">
              <Lock size={16} aria-hidden="true" />
              <span>{summary.reason}</span>
            </div>
          ) : (
            <>
              <pre className="cmt-share-preview">
                <code>{summary.text}</code>
              </pre>
              <div className="cmt-share-actions">
                <button
                  type="button"
                  className="cmt-btn cmt-btn--primary"
                  onClick={() => handleCopy('Summary text', summary.text)}
                >
                  <Copy size={14} aria-hidden="true" />
                  <span>Copy text</span>
                </button>
                <button
                  type="button"
                  className="cmt-btn cmt-btn--outline"
                  onClick={() => handleCopy('Markdown summary', summary.markdown)}
                >
                  <Copy size={14} aria-hidden="true" />
                  <span>Copy Markdown</span>
                </button>
                <button
                  type="button"
                  className="cmt-btn cmt-btn--outline"
                  onClick={() => handleCopy('Share link', shareUrl)}
                >
                  <Link2 size={14} aria-hidden="true" />
                  <span>Copy link</span>
                </button>
              </div>
            </>
          )}

          {copyStatus && (
            <div className="cmt-copy-status" role="status" aria-live="polite">
              <Check size={14} aria-hidden="true" />
              <span>{copyStatus}</span>
            </div>
          )}
        </div>
      )}

      {/* Summary Stats */}
      {!timeline.privacy.isRedacted && timeline.stats.total > 0 && (
        <div className="cmt-stats-grid" aria-label="Milestone summary metrics">
          <div className="cmt-stat-card">
            <span className="cmt-stat-value">{timeline.stats.total}</span>
            <span className="cmt-stat-label">Visible milestones</span>
          </div>
          <div className="cmt-stat-card">
            <span className="cmt-stat-value cmt-stat-value--auto">{timeline.stats.autoVerified}</span>
            <span className="cmt-stat-label">Auto-verified</span>
          </div>
          <div className="cmt-stat-card">
            <span className="cmt-stat-value cmt-stat-value--maintainer">
              {timeline.stats.maintainerConfirmed}
            </span>
            <span className="cmt-stat-label">Maintainer-confirmed</span>
          </div>
          {timeline.stats.dateSpanLabel && (
            <div className="cmt-stat-card cmt-stat-card--wide">
              <span className="cmt-stat-value cmt-stat-value--span">{timeline.stats.dateSpanLabel}</span>
              <span className="cmt-stat-label">Verified span</span>
            </div>
          )}
        </div>
      )}

      {/* Partial History / Rename / Correction Notices */}
      {!timeline.privacy.isRedacted && timeline.completeness.notices.length > 0 && (
        <div className="cmt-notices" aria-label="Timeline data quality notices">
          {timeline.completeness.notices.map((notice) => (
            <div
              key={notice.code}
              className={`cmt-notice cmt-notice--${notice.tone}`}
              role={notice.tone === 'warning' ? 'alert' : 'status'}
            >
              {notice.tone === 'warning' ? (
                <AlertTriangle size={16} aria-hidden="true" />
              ) : (
                <Info size={16} aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Content: Redacted / Empty / Filtered Empty / Timeline List */}
      {timeline.privacy.isRedacted ? (
        <div className="cmt-state-card" role="status">
          <div className="cmt-state-icon cmt-state-icon--private">
            <Lock size={28} aria-hidden="true" />
          </div>
          <h3>{timeline.completeness.title}</h3>
          <p>{timeline.completeness.message}</p>
        </div>
      ) : timeline.events.length === 0 ? (
        <div className="cmt-state-card" role="status">
          <div className="cmt-state-icon">
            {timeline.completeness.state === 'partial' || timeline.completeness.state === 'invalid_filter' ? (
              <AlertTriangle size={28} aria-hidden="true" />
            ) : (
              <History size={28} aria-hidden="true" />
            )}
          </div>
          <h3>{timeline.completeness.title}</h3>
          <p>{timeline.completeness.message}</p>

          {(timeline.completeness.state === 'filtered_empty' ||
            timeline.completeness.state === 'invalid_filter') && (
            <button type="button" className="cmt-btn cmt-btn--primary" onClick={resetFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset date filters</span>
            </button>
          )}

          {timeline.completeness.state === 'all_hidden' && effectiveIsOwner && (
            <button
              type="button"
              className="cmt-btn cmt-btn--primary"
              onClick={() => setShowHidden(true)}
            >
              <Eye size={14} aria-hidden="true" />
              <span>Show hidden milestones</span>
            </button>
          )}
        </div>
      ) : (
        <ol
          className={`cmt-list ${viewMode === 'compact' ? 'cmt-list--compact' : 'cmt-list--expanded'}`}
          aria-label="Chronological contributor milestones"
        >
          {timeline.events.map((event) => {
            const Icon = MILESTONE_ICON_MAP[event.type] || BadgeCheck;
            const isMaintainer = event.verificationStatus === VERIFICATION_STATUS.MAINTAINER_CONFIRMED;
            const isUnavailable = event.recordAvailability !== RECORD_AVAILABILITY.AVAILABLE;
            const hasCorrectionDetails = event.isCorrected && event.correctionHistory?.length > 0;
            const correctionExpanded = expandedCorrectionId === event.id;

            return (
              <li
                key={event.id}
                className={[
                  'cmt-item',
                  isMaintainer ? 'cmt-item--maintainer' : 'cmt-item--auto',
                  isUnavailable ? 'cmt-item--unavailable' : '',
                  event.isHidden ? 'cmt-item--hidden' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className="cmt-node" aria-hidden="true">
                  <Icon size={viewMode === 'compact' ? 14 : 17} />
                </div>

                <article className="cmt-card">
                  <div className="cmt-card-top">
                    <div className="cmt-card-heading">
                      <time
                        className="cmt-date"
                        dateTime={event.occurredAt || undefined}
                      >
                        {formatMilestoneDate(event.occurredAtMs)}
                      </time>

                      <h3 className="cmt-event-title">
                        {event.title}
                        {event.isHidden && (
                          <span className="cmt-hidden-tag">Hidden from public</span>
                        )}
                      </h3>
                    </div>

                    <div className="cmt-badges">
                      <span
                        className={`cmt-status-badge ${
                          isMaintainer ? 'cmt-status-badge--maintainer' : 'cmt-status-badge--auto'
                        }`}
                      >
                        {isMaintainer ? (
                          <Award size={12} aria-hidden="true" />
                        ) : (
                          <ShieldCheck size={12} aria-hidden="true" />
                        )}
                        <span>
                          {viewMode === 'compact'
                            ? event.verificationShortLabel
                            : event.verificationLabel}
                        </span>
                      </span>

                      <span className="cmt-source-badge">{event.sourceLabel}</span>

                      {event.isCorrected && (
                        <span className="cmt-corrected-badge">Corrected (v{event.revision})</span>
                      )}
                    </div>
                  </div>

                  {viewMode === 'expanded' && (
                    <>
                      <p className="cmt-description">{event.description}</p>

                      {(event.previousHandle || event.maintainerHandle || event.evidenceDigest) && (
                        <div className="cmt-provenance-row">
                          {event.previousHandle && (
                            <span className="cmt-provenance-item">
                              Recorded under <strong>@{event.previousHandle}</strong>
                            </span>
                          )}
                          {event.maintainerHandle && (
                            <span className="cmt-provenance-item">
                              Confirmed by <strong>@{event.maintainerHandle}</strong>
                            </span>
                          )}
                          {event.evidenceDigest && (
                            <span className="cmt-provenance-item cmt-digest">
                              Digest: <code>{event.evidenceDigest}</code>
                            </span>
                          )}
                        </div>
                      )}

                      {event.isCorrected && (
                        <div className="cmt-correction-box">
                          <div className="cmt-correction-summary">
                            <Info size={14} aria-hidden="true" />
                            <span>{event.correctionNote || 'Updated via verified correction.'}</span>
                            {hasCorrectionDetails && (
                              <button
                                type="button"
                                className="cmt-link-btn"
                                onClick={() =>
                                  setExpandedCorrectionId(correctionExpanded ? null : event.id)
                                }
                              >
                                {correctionExpanded ? 'Hide prior version' : 'View prior version'}
                              </button>
                            )}
                          </div>
                          {correctionExpanded && (
                            <div className="cmt-correction-history">
                              Prior title: <strong>{event.correctionHistory[event.correctionHistory.length - 1].title}</strong>
                              {' · '}Recorded {formatMilestoneDate(event.correctionHistory[event.correctionHistory.length - 1].occurredAt)}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  <footer className="cmt-card-footer">
                    <div className="cmt-card-link-area">
                      {isUnavailable ? (
                        <span className="cmt-unavailable-note">
                          <AlertTriangle size={13} aria-hidden="true" />
                          <span>
                            {event.recordAvailability === RECORD_AVAILABILITY.DELETED
                              ? 'Record deleted — public link removed'
                              : 'Record inaccessible — public link removed'}
                          </span>
                        </span>
                      ) : event.workUrl ? (
                        <a
                          href={event.workUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cmt-work-link"
                        >
                          <span>{event.workLabel || 'View public work'}</span>
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="cmt-no-link">No external link available</span>
                      )}
                    </div>

                    {effectiveIsOwner && (
                      <button
                        type="button"
                        className="cmt-btn cmt-btn--ghost cmt-btn--xs"
                        onClick={() => toggleHideEvent(event.id)}
                        aria-label={
                          event.isHidden
                            ? `Restore "${event.title}" to public view`
                            : `Hide "${event.title}" from public view`
                        }
                      >
                        {event.isHidden ? (
                          <>
                            <Eye size={13} aria-hidden="true" />
                            <span>Restore</span>
                          </>
                        ) : (
                          <>
                            <EyeOff size={13} aria-hidden="true" />
                            <span>Hide</span>
                          </>
                        )}
                      </button>
                    )}
                  </footer>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
