import { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  CheckCircle2,
  Flag,
  HeartHandshake,
  History,
  Info,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  COI_GUIDANCE,
  NOMINATION_STATUS,
  RECOGNITION_CATEGORIES,
  REPORT_REASONS,
  REPORT_STATUS,
  VISIBILITY_PREFERENCES,
  createContributorRecognitionNominationService,
} from '../../services/contributorRecognitionNominationService.js';
import './ContributorRecognitionNomination.css';

const CATEGORY_LIST = Object.values(RECOGNITION_CATEGORIES);
const REPORT_REASON_LIST = Object.values(REPORT_REASONS);

const STATUS_LABELS = {
  [NOMINATION_STATUS.SUBMITTED]: 'In review',
  [NOMINATION_STATUS.NEEDS_MORE_INFO]: 'More context requested',
  [NOMINATION_STATUS.APPROVED]: 'Approved',
  [NOMINATION_STATUS.DECLINED]: 'Not published (private)',
  [NOMINATION_STATUS.WITHDRAWN]: 'Withdrawn',
};

const VISIBILITY_LABELS = {
  [VISIBILITY_PREFERENCES.PENDING_CONSENT]: 'Hold until I choose (not published)',
  [VISIBILITY_PREFERENCES.PRIVATE]: 'Keep private (appreciation visible only to me)',
  [VISIBILITY_PREFERENCES.ANONYMOUS_PUBLIC]: 'Share anonymously (category & note only)',
  [VISIBILITY_PREFERENCES.PUBLIC]: 'Share publicly with my handle',
};

function formatDate(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function ContributorRecognitionNomination({
  service: serviceProp = null,
  currentUser = null,
  initialTab = 'wall',
}) {
  const service = useMemo(
    () => serviceProp || createContributorRecognitionNominationService(),
    [serviceProp]
  );

  const isMember = Boolean(currentUser && currentUser.userId && !currentUser.isAnonymous);
  const isMaintainer =
    isMember && ['admin', 'maintainer'].includes(String(currentUser.role || '').toLowerCase());

  const [activeTab, setActiveTab] = useState(initialTab);
  const [wallCategory, setWallCategory] = useState('ALL');
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  // Nomination submission state
  const [nomineeHandle, setNomineeHandle] = useState('');
  const [category, setCategory] = useState(CATEGORY_LIST[0].id);
  const [contributionExample, setContributionExample] = useState('');
  const [explanation, setExplanation] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');

  // Reply to needs_more_info state
  const [replyDrafts, setReplyDrafts] = useState({});

  // Confidential report state
  const [reportTargetId, setReportTargetId] = useState('');
  const [reportReason, setReportReason] = useState(REPORT_REASONS.PRESSURE_OR_HARASSMENT);
  const [reportDetails, setReportDetails] = useState('');

  // Maintainer review state
  const [queueStatus, setQueueStatus] = useState('all');
  const [queueCategory, setQueueCategory] = useState('ALL');
  const [reportedOnly, setReportedOnly] = useState(false);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [recuseDrafts, setRecuseDrafts] = useState({});
  const [reportResolutionDrafts, setReportResolutionDrafts] = useState({});

  const bump = () => setRevision((v) => v + 1);

  const publicData = useMemo(
    () => service.getPublicRecognitions({ category: wallCategory }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [service, wallCategory, revision]
  );

  const memberDashboard = useMemo(
    () => (isMember ? service.getMemberDashboard(currentUser) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [service, currentUser, isMember, revision]
  );

  const reviewQueue = useMemo(
    () =>
      isMaintainer
        ? service.getReviewQueue(currentUser, {
            status: queueStatus,
            category: queueCategory,
            reportedOnly,
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [service, currentUser, isMaintainer, queueStatus, queueCategory, reportedOnly, revision]
  );

  const auditData = useMemo(
    () => (isMaintainer ? service.getAuditLog(currentUser) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [service, currentUser, isMaintainer, revision]
  );

  const selectedCategoryDef = RECOGNITION_CATEGORIES[category] || CATEGORY_LIST[0];
  const policyLimits = publicData.policy.limits;

  function showResult(result, successText) {
    if (result.ok) {
      setFeedback({ type: 'success', text: successText });
      bump();
      return true;
    }
    setFeedback({ type: 'error', text: result.error || 'Action could not be completed.' });
    return false;
  }

  function handleSubmitNomination(event) {
    event.preventDefault();
    if (!isMember) {
      setFeedback({
        type: 'error',
        text: 'Please sign in with an eligible community account to submit a nomination.',
      });
      return;
    }
    const result = service.submitNomination(currentUser, {
      nomineeHandle,
      category,
      contributionExample,
      explanation,
      evidenceUrl,
    });
    if (showResult(result, 'Thank you. Your nomination has been sent privately for maintainer review.')) {
      setNomineeHandle('');
      setContributionExample('');
      setExplanation('');
      setEvidenceUrl('');
    }
  }

  function handlePreferenceChange(updates) {
    if (!isMember) return;
    const result = service.updateUserPreferences(currentUser, updates);
    showResult(result, 'Your privacy and notification preferences were updated.');
  }

  function handleRespond(nominationId) {
    const draft = replyDrafts[nominationId] || '';
    const result = service.respondToInfoRequest(currentUser, nominationId, {
      additionalInfo: draft,
    });
    if (showResult(result, 'Additional context sent. Your nomination is back in the review queue.')) {
      setReplyDrafts((prev) => ({ ...prev, [nominationId]: '' }));
    }
  }

  function handleWithdraw(nominationId) {
    const result = service.withdrawNomination(currentUser, nominationId, 'Withdrawn by nominator');
    showResult(result, 'Nomination withdrawn privately.');
  }

  function handleReportSubmit(event) {
    event.preventDefault();
    if (!isMember) {
      setFeedback({ type: 'error', text: 'Sign in with a community account to submit a confidential report.' });
      return;
    }
    const result = service.reportNomination(currentUser, reportTargetId.trim(), {
      reason: reportReason,
      details: reportDetails,
    });
    if (showResult(result, 'Your confidential report was received for maintainer review.')) {
      setReportTargetId('');
      setReportDetails('');
    }
  }

  function handleRecuse(nominationId) {
    const reason = recuseDrafts[nominationId] || '';
    const result = service.recuseNomination(currentUser, nominationId, reason);
    if (showResult(result, 'Conflict-of-interest recusal recorded in the audit trail.')) {
      setRecuseDrafts((prev) => ({ ...prev, [nominationId]: '' }));
    }
  }

  function handleDecision(nominationId, decision) {
    const draft = reviewDrafts[nominationId] || { notes: '', coiConfirmed: false };
    const result = service.reviewNomination(currentUser, nominationId, {
      decision,
      decisionNotes: draft.notes,
      coiConfirmed: Boolean(draft.coiConfirmed),
    });
    if (showResult(result, `Decision "${STATUS_LABELS[decision] || decision}" recorded with audit entry.`)) {
      setReviewDrafts((prev) => ({ ...prev, [nominationId]: { notes: '', coiConfirmed: false } }));
    }
  }

  function handleResolveReport(reportId, resolution, unpublish = false) {
    const notes = reportResolutionDrafts[reportId] || '';
    const result = service.resolveReport(currentUser, reportId, {
      resolution,
      resolutionNotes: notes,
      unpublish,
    });
    if (showResult(result, 'Confidential report resolved and logged.')) {
      setReportResolutionDrafts((prev) => ({ ...prev, [reportId]: '' }));
    }
  }

  const tabs = [
    { id: 'wall', label: 'Peer Appreciation Wall', icon: Award },
    { id: 'nominate', label: 'Nominate a Peer', icon: HeartHandshake },
    { id: 'privacy', label: 'My Activity & Privacy', icon: Lock },
  ];
  if (isMaintainer) {
    tabs.push({ id: 'review', label: 'Maintainer Review Queue', icon: ShieldCheck });
  }

  return (
    <section className="crn-section" aria-label="Contributor recognition nomination workflow">
      <div className="crn-header">
        <div className="crn-eyebrow">
          <HeartHandshake size={16} aria-hidden="true" />
          <span>PEER APPRECIATION &amp; FAIR NOMINATIONS</span>
        </div>
        <h2>Appreciate contributions beyond automated metrics</h2>
        <p>
          Nominate a fellow contributor with a concrete example and thoughtful explanation.
          There are no popularity votes, public rankings, or public lists of declined nominations.
        </p>
      </div>

      <div className="crn-tabs" role="tablist" aria-label="Recognition workflow views">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`crn-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`crn-panel-${tab.id}`}
              className={`crn-tab ${selected ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(tab.id);
                setFeedback(null);
              }}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`crn-feedback ${feedback.type === 'error' ? 'crn-feedback-error' : 'crn-feedback-success'}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {feedback.type === 'error' ? (
            <ShieldAlert size={18} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={18} aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB 1: PUBLIC PEER APPRECIATION WALL */}
      {activeTab === 'wall' && (
        <div
          role="tabpanel"
          id="crn-panel-wall"
          aria-labelledby="crn-tab-wall"
          className="crn-panel"
        >
          <div className="crn-wall-toolbar">
            <label htmlFor="crn-wall-category" className="crn-inline-label">
              Filter by category
            </label>
            <select
              id="crn-wall-category"
              value={wallCategory}
              onChange={(e) => setWallCategory(e.target.value)}
            >
              <option value="ALL">All recognition categories</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {publicData.recognitions.length === 0 ? (
            <div className="crn-empty">
              <Award size={28} aria-hidden="true" />
              <h3>No published appreciations in this view yet</h3>
              <p>
                Approved recognitions appear here only after recipients choose public or
                anonymous publication. Declined nominations remain strictly private.
              </p>
            </div>
          ) : (
            <div className="crn-wall-grid" role="list">
              {publicData.recognitions.map((item) => (
                <article key={item.recognitionId} className="crn-card" role="listitem">
                  <div className="crn-card-meta">
                    <span className="crn-pill">{item.categoryLabel}</span>
                    <span className="crn-date">{formatDate(item.publishedAt)}</span>
                  </div>
                  <h3>{item.recipientLabel}</h3>
                  <p className="crn-example">{item.contributionSummary}</p>
                  <p className="crn-note">{item.appreciationNote}</p>
                  {item.evidenceUrl && (
                    <a
                      href={item.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="crn-link"
                    >
                      View referenced contribution
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}

          <div className="crn-criteria-box">
            <h3>
              <Info size={16} aria-hidden="true" />
              <span>Recognition categories &amp; review criteria</span>
            </h3>
            <div className="crn-criteria-grid">
              {CATEGORY_LIST.map((cat) => (
                <div key={cat.id} className="crn-criteria-item">
                  <strong>{cat.label}</strong>
                  <p>{cat.description}</p>
                  <ul>
                    {cat.reviewCriteria.map((criterion) => (
                      <li key={criterion}>{criterion}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NOMINATE A PEER */}
      {activeTab === 'nominate' && (
        <div
          role="tabpanel"
          id="crn-panel-nominate"
          aria-labelledby="crn-tab-nominate"
          className="crn-panel"
        >
          {!isMember ? (
            <div className="crn-empty">
              <Lock size={28} aria-hidden="true" />
              <h3>Sign in to nominate a contributor</h3>
              <p>
                Only eligible signed-in community members can submit peer nominations.
                Limit: {policyLimits.maxPerNominatorWindow} nominations per {policyLimits.windowDays} days.
              </p>
            </div>
          ) : (
            <form className="crn-form" onSubmit={handleSubmitNomination} noValidate>
              <div className="crn-quota-bar">
                <span>
                  Remaining nominations this period:{' '}
                  <strong>
                    {memberDashboard.quota.remaining} of {memberDashboard.quota.max}
                  </strong>
                </span>
                <span>Cooldown: {policyLimits.pairCooldownDays} days per nominee &amp; category</span>
              </div>

              <div className="crn-field">
                <label htmlFor="crn-nominee">Contributor handle</label>
                <input
                  id="crn-nominee"
                  type="text"
                  placeholder="e.g. aarav-dev"
                  value={nomineeHandle}
                  onChange={(e) => setNomineeHandle(e.target.value)}
                  required
                />
                <small>Self-nominations and paused recipients are not accepted.</small>
              </div>

              <div className="crn-field">
                <label htmlFor="crn-category">Recognition category</label>
                <select
                  id="crn-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORY_LIST.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <small>{selectedCategoryDef.description}</small>
              </div>

              <div className="crn-field">
                <label htmlFor="crn-example">Specific contribution example</label>
                <textarea
                  id="crn-example"
                  rows={3}
                  value={contributionExample}
                  onChange={(e) => setContributionExample(e.target.value)}
                  placeholder="Describe the PR, issue triage, accessibility fix, guide, or mentoring moment..."
                  required
                />
                <small>
                  {contributionExample.trim().length}/{policyLimits.maxContributionExampleLength} characters
                  (minimum {policyLimits.minContributionExampleLength}).
                </small>
              </div>

              <div className="crn-field">
                <label htmlFor="crn-explanation">Why this contribution mattered</label>
                <textarea
                  id="crn-explanation"
                  rows={4}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Share a short, respectful qualitative explanation—avoid personal contact details."
                  required
                />
                <small>
                  {explanation.trim().length}/{policyLimits.maxExplanationLength} characters
                  (minimum {policyLimits.minExplanationLength}).
                </small>
              </div>

              <div className="crn-field">
                <label htmlFor="crn-evidence">Evidence link (optional, https:// only)</label>
                <input
                  id="crn-evidence"
                  type="url"
                  placeholder="https://github.com/GoldRay19/Civic-Help-Setu/pull/..."
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                />
              </div>

              <button type="submit" className="crn-btn crn-btn-primary">
                <Send size={16} aria-hidden="true" />
                <span>Submit nomination for private review</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: MY ACTIVITY, PRIVACY & NOTIFICATIONS */}
      {activeTab === 'privacy' && (
        <div
          role="tabpanel"
          id="crn-panel-privacy"
          aria-labelledby="crn-tab-privacy"
          className="crn-panel"
        >
          {!isMember ? (
            <div className="crn-empty">
              <Lock size={28} aria-hidden="true" />
              <h3>Sign in to manage recognition privacy</h3>
              <p>
                Control whether approved appreciations are published publicly, anonymously, or kept private,
                and pause incoming nominations anytime.
              </p>
            </div>
          ) : (
            <div className="crn-privacy-layout">
              <div className="crn-box">
                <h3>
                  <Lock size={16} aria-hidden="true" />
                  <span>Publication &amp; nomination privacy</span>
                </h3>
                <div className="crn-field">
                  <label htmlFor="crn-visibility">Visibility preference for approved recognitions</label>
                  <select
                    id="crn-visibility"
                    value={memberDashboard.preferences.visibility}
                    onChange={(e) => handlePreferenceChange({ visibility: e.target.value })}
                  >
                    {Object.entries(VISIBILITY_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="crn-checkbox">
                  <input
                    type="checkbox"
                    checked={memberDashboard.preferences.acceptNominations}
                    onChange={(e) =>
                      handlePreferenceChange({ acceptNominations: e.target.checked })
                    }
                  />
                  <span>Allow peers to submit nominations for me</span>
                </label>
              </div>

              <div className="crn-box">
                <h3>
                  <Bell size={16} aria-hidden="true" />
                  <span>Respectful notification preferences</span>
                </h3>
                <label className="crn-checkbox">
                  <input
                    type="checkbox"
                    checked={memberDashboard.preferences.notifications.enabled}
                    onChange={(e) =>
                      handlePreferenceChange({
                        notifications: { enabled: e.target.checked },
                      })
                    }
                  />
                  <span>Enable recognition notifications</span>
                </label>
                <label className="crn-checkbox">
                  <input
                    type="checkbox"
                    checked={memberDashboard.preferences.notifications.respectfulDigest}
                    onChange={(e) =>
                      handlePreferenceChange({
                        notifications: { respectfulDigest: e.target.checked },
                      })
                    }
                  />
                  <span>Group notifications into a calm digest</span>
                </label>
                <div className="crn-event-toggles">
                  {Object.keys(memberDashboard.preferences.notifications.events).map((eventKey) => (
                    <label key={eventKey} className="crn-checkbox">
                      <input
                        type="checkbox"
                        checked={Boolean(memberDashboard.preferences.notifications.events[eventKey])}
                        onChange={(e) =>
                          handlePreferenceChange({
                            notifications: { events: { [eventKey]: e.target.checked } },
                          })
                        }
                      />
                      <span>Notify on: {eventKey.replace(/_/g, ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="crn-box">
                <h3>My submitted nominations</h3>
                {memberDashboard.submitted.length === 0 ? (
                  <p className="crn-muted">You have not submitted any nominations yet.</p>
                ) : (
                  <div className="crn-list">
                    {memberDashboard.submitted.map((nom) => (
                      <article key={nom.nominationId} className="crn-list-item">
                        <div className="crn-card-meta">
                          <strong>@{nom.nomineeHandle}</strong>
                          <span className="crn-pill">{STATUS_LABELS[nom.status] || nom.status}</span>
                        </div>
                        <p className="crn-muted">{nom.categoryLabel} — {nom.nominationId}</p>
                        {nom.decisionNotes && (
                          <p className="crn-note">Maintainer note: {nom.decisionNotes}</p>
                        )}
                        {nom.status === NOMINATION_STATUS.NEEDS_MORE_INFO && (
                          <div className="crn-inline-action">
                            <label htmlFor={`reply-${nom.nominationId}`} className="sr-only">
                              Additional context
                            </label>
                            <textarea
                              id={`reply-${nom.nominationId}`}
                              rows={2}
                              placeholder="Share the requested clarifying context..."
                              value={replyDrafts[nom.nominationId] || ''}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [nom.nominationId]: e.target.value,
                                }))
                              }
                            />
                            <button
                              type="button"
                              className="crn-btn crn-btn-secondary"
                              onClick={() => handleRespond(nom.nominationId)}
                            >
                              Send context
                            </button>
                          </div>
                        )}
                        {(nom.status === NOMINATION_STATUS.SUBMITTED ||
                          nom.status === NOMINATION_STATUS.NEEDS_MORE_INFO) && (
                          <button
                            type="button"
                            className="crn-btn crn-btn-ghost"
                            onClick={() => handleWithdraw(nom.nominationId)}
                          >
                            Withdraw nomination
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div className="crn-box">
                <h3>Received approved appreciations</h3>
                {memberDashboard.received.length === 0 ? (
                  <p className="crn-muted">No approved appreciations yet.</p>
                ) : (
                  <div className="crn-list">
                    {memberDashboard.received.map((rec) => (
                      <article key={rec.nominationId} className="crn-list-item">
                        <div className="crn-card-meta">
                          <strong>{rec.categoryLabel}</strong>
                          <span className="crn-pill">
                            {rec.published ? `Published (${rec.visibility})` : 'Private (not published)'}
                          </span>
                        </div>
                        <p className="crn-example">{rec.contributionExample}</p>
                        <p className="crn-note">{rec.explanation}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div className="crn-box">
                <h3>Notifications</h3>
                {memberDashboard.notifications.length === 0 ? (
                  <p className="crn-muted">No notifications right now.</p>
                ) : (
                  <ul className="crn-notif-list">
                    {memberDashboard.notifications.map((n) => (
                      <li key={n.notificationId}>
                        <strong>{n.title}</strong>
                        <p>{n.message}</p>
                        <small>{n.deliveryMode === 'digest' ? 'Digest mode' : 'Direct notice'}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form className="crn-box crn-form" onSubmit={handleReportSubmit}>
                <h3>
                  <Flag size={16} aria-hidden="true" />
                  <span>Confidential concern report</span>
                </h3>
                <p className="crn-muted">
                  Report repeated pressure, duplicate spam, conflicts of interest, or privacy concerns.
                  Reports are handled confidentially by maintainers.
                </p>
                <div className="crn-field">
                  <label htmlFor="crn-report-id">Nomination ID</label>
                  <input
                    id="crn-report-id"
                    type="text"
                    value={reportTargetId}
                    onChange={(e) => setReportTargetId(e.target.value)}
                    placeholder="nom_..."
                    required
                  />
                </div>
                <div className="crn-field">
                  <label htmlFor="crn-report-reason">Reason</label>
                  <select
                    id="crn-report-reason"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  >
                    {REPORT_REASON_LIST.map((r) => (
                      <option key={r} value={r}>
                        {r.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="crn-field">
                  <label htmlFor="crn-report-details">Details</label>
                  <textarea
                    id="crn-report-details"
                    rows={2}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Describe the concern respectfully without personal data..."
                    required
                  />
                </div>
                <button type="submit" className="crn-btn crn-btn-secondary">
                  Submit confidential report
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MAINTAINER REVIEW QUEUE */}
      {activeTab === 'review' && isMaintainer && reviewQueue?.ok && (
        <div
          role="tabpanel"
          id="crn-panel-review"
          aria-labelledby="crn-tab-review"
          className="crn-panel"
        >
          <div className="crn-box crn-coi-box">
            <h3>
              <ShieldAlert size={16} aria-hidden="true" />
              <span>Conflict-of-interest guidance</span>
            </h3>
            <ul>
              {COI_GUIDANCE.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="crn-wall-toolbar">
            <select
              aria-label="Filter queue by status"
              value={queueStatus}
              onChange={(e) => setQueueStatus(e.target.value)}
            >
              <option value="all">All statuses</option>
              {Object.values(NOMINATION_STATUS).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s] || s}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter queue by category"
              value={queueCategory}
              onChange={(e) => setQueueCategory(e.target.value)}
            >
              <option value="ALL">All categories</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
            <label className="crn-checkbox">
              <input
                type="checkbox"
                checked={reportedOnly}
                onChange={(e) => setReportedOnly(e.target.checked)}
              />
              <span>Reported only</span>
            </label>
          </div>

          {reviewQueue.items.length === 0 ? (
            <div className="crn-empty">
              <h3>Review queue is clear</h3>
              <p>No nominations match the selected filters.</p>
            </div>
          ) : (
            <div className="crn-list">
              {reviewQueue.items.map((nom) => {
                const draft = reviewDrafts[nom.nominationId] || { notes: '', coiConfirmed: false };
                const canDecide =
                  nom.status === NOMINATION_STATUS.SUBMITTED ||
                  nom.status === NOMINATION_STATUS.NEEDS_MORE_INFO;
                return (
                  <article key={nom.nominationId} className="crn-box">
                    <div className="crn-card-meta">
                      <strong>
                        @{nom.nomineeHandle} — {nom.categoryLabel}
                      </strong>
                      <span className="crn-pill">{STATUS_LABELS[nom.status] || nom.status}</span>
                    </div>
                    <p className="crn-muted">
                      ID: {nom.nominationId} · Nominated by @{nom.nominatorHandle} · Recipient visibility: {nom.nomineeVisibility}
                      {nom.hasOpenReport ? ' · Has open report' : ''}
                    </p>
                    <p className="crn-example">{nom.contributionExample}</p>
                    <p className="crn-note">{nom.explanation}</p>

                    {canDecide && (
                      <div className="crn-review-controls">
                        <label className="crn-checkbox">
                          <input
                            type="checkbox"
                            checked={draft.coiConfirmed}
                            onChange={(e) =>
                              setReviewDrafts((prev) => ({
                                ...prev,
                                [nom.nominationId]: { ...draft, coiConfirmed: e.target.checked },
                              }))
                            }
                          />
                          <span>I confirm I have no conflict of interest for this nomination</span>
                        </label>
                        <textarea
                          rows={2}
                          aria-label={`Decision notes for ${nom.nominationId}`}
                          placeholder="Required explainable decision notes..."
                          value={draft.notes}
                          onChange={(e) =>
                            setReviewDrafts((prev) => ({
                              ...prev,
                              [nom.nominationId]: { ...draft, notes: e.target.value },
                            }))
                          }
                        />
                        <div className="crn-actions-row">
                          <button
                            type="button"
                            className="crn-btn crn-btn-primary"
                            onClick={() => handleDecision(nom.nominationId, NOMINATION_STATUS.APPROVED)}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="crn-btn crn-btn-secondary"
                            onClick={() =>
                              handleDecision(nom.nominationId, NOMINATION_STATUS.NEEDS_MORE_INFO)
                            }
                          >
                            Request more info
                          </button>
                          <button
                            type="button"
                            className="crn-btn crn-btn-ghost"
                            onClick={() => handleDecision(nom.nominationId, NOMINATION_STATUS.DECLINED)}
                          >
                            Decline privately
                          </button>
                        </div>

                        <div className="crn-recuse-row">
                          <input
                            type="text"
                            aria-label={`Recusal reason for ${nom.nominationId}`}
                            placeholder="Reason to recuse (COI)..."
                            value={recuseDrafts[nom.nominationId] || ''}
                            onChange={(e) =>
                              setRecuseDrafts((prev) => ({
                                ...prev,
                                [nom.nominationId]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="crn-btn crn-btn-ghost"
                            onClick={() => handleRecuse(nom.nominationId)}
                          >
                            Recuse (COI)
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {reviewQueue.reports.length > 0 && (
            <div className="crn-box">
              <h3>Confidential reports</h3>
              <div className="crn-list">
                {reviewQueue.reports.map((report) => (
                  <article key={report.reportId} className="crn-list-item">
                    <div className="crn-card-meta">
                      <strong>{report.reason.replace(/_/g, ' ')}</strong>
                      <span className="crn-pill">{report.status}</span>
                    </div>
                    <p className="crn-muted">Nomination: {report.nominationId}</p>
                    <p>{report.details}</p>
                    {report.status === REPORT_STATUS.OPEN && (
                      <div className="crn-inline-action">
                        <textarea
                          rows={2}
                          placeholder="Resolution notes..."
                          value={reportResolutionDrafts[report.reportId] || ''}
                          onChange={(e) =>
                            setReportResolutionDrafts((prev) => ({
                              ...prev,
                              [report.reportId]: e.target.value,
                            }))
                          }
                        />
                        <div className="crn-actions-row">
                          <button
                            type="button"
                            className="crn-btn crn-btn-secondary"
                            onClick={() =>
                              handleResolveReport(
                                report.reportId,
                                REPORT_STATUS.RESOLVED_NO_ACTION,
                                false
                              )
                            }
                          >
                            Close (no action)
                          </button>
                          <button
                            type="button"
                            className="crn-btn crn-btn-ghost"
                            onClick={() =>
                              handleResolveReport(
                                report.reportId,
                                REPORT_STATUS.RESOLVED_ACTION_TAKEN,
                                true
                              )
                            }
                          >
                            Action taken &amp; unpublish
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          <div className="crn-box">
            <h3>
              <History size={16} aria-hidden="true" />
              <span>Audit trail ({auditData?.total || 0})</span>
            </h3>
            {auditData?.items?.length ? (
              <ul className="crn-audit-list">
                {auditData.items.map((entry) => (
                  <li key={entry.auditId}>
                    <strong>{entry.action}</strong> — {entry.summary}
                    {entry.decisionNotes ? ` (${entry.decisionNotes})` : ''}
                    <small>
                      {entry.auditId} · actor: {entry.actorId} · {formatDate(entry.timestamp)}
                    </small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="crn-muted">No audit events recorded yet.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
