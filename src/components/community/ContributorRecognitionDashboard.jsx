import { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Flag,
  Info,
  Lock,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCheck
} from 'lucide-react';
import {
  DEFAULT_RANKING_CONFIG,
  getCategoryList,
  getSortedTiers,
  resolveRankingConfig
} from '../../data/contributorRankingConfig.js';
import {
  ContributionGovernanceStore,
  formatRecapMarkdown,
  generatePeriodicRecap,
  isMaintainerActor
} from '../../services/contributorRankingService.js';
import {
  CertificateLedger,
  ContributorBadgeLedger,
  syncRecognitionAwards
} from '../../services/contributorBadgeService.js';
import './ContributorRecognitionDashboard.css';

const TABS = [
  { id: 'overview', label: 'Rankings & Rules', icon: Scale },
  { id: 'progress', label: 'My Progress', icon: UserCheck },
  { id: 'maintainer', label: 'Maintainer Review', icon: ShieldCheck },
  { id: 'recap', label: 'Annual Recap', icon: Sparkles }
];

export default function ContributorRecognitionDashboard({
  events = [],
  initialAdjustments = [],
  config = DEFAULT_RANKING_CONFIG,
  currentUser = null,
  selectedContributor = null,
  initialTab = 'overview',
  periodLabel = 'Annual Recap',
  recapStartDate = null,
  recapEndDate = null,
  onSyncComplete = null
}) {
  const resolvedConfig = useMemo(() => resolveRankingConfig(config), [config]);
  const categories = useMemo(() => getCategoryList(resolvedConfig), [resolvedConfig]);
  const tiers = useMemo(() => getSortedTiers(resolvedConfig), [resolvedConfig]);

  const storeRef = useRef(null);
  const badgeLedgerRef = useRef(null);
  const certLedgerRef = useRef(null);

  if (!storeRef.current) {
    storeRef.current = new ContributionGovernanceStore({
      config: resolvedConfig,
      initialEvents: events,
      initialAdjustments
    });
    badgeLedgerRef.current = new ContributorBadgeLedger();
    certLedgerRef.current = new CertificateLedger();
    syncRecognitionAwards({
      approvedProfiles: storeRef.current.getRankings(),
      badgeLedger: badgeLedgerRef.current,
      certificateLedger: certLedgerRef.current,
      actor: 'system',
      reason: 'Initial recognition synchronization'
    });
  }

  const [storeVersion, setStoreVersion] = useState(0);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [inspectedUser, setInspectedUser] = useState(
    selectedContributor || currentUser?.username || ''
  );

  // Attribution error report form state
  const [reportTargetEventId, setReportTargetEventId] = useState('');
  const [reportClaimedHandle, setReportClaimedHandle] = useState(currentUser?.username || '');
  const [reportCategory, setReportCategory] = useState('');
  const [reportSummary, setReportSummary] = useState('');
  const [reportEvidenceUrl, setReportEvidenceUrl] = useState('');
  const [reportFeedback, setReportFeedback] = useState(null);

  // Maintainer forms state
  const [adjUser, setAdjUser] = useState('');
  const [adjCategory, setAdjCategory] = useState('');
  const [adjDelta, setAdjDelta] = useState('10');
  const [adjReason, setAdjReason] = useState('');
  const [adjUrl, setAdjUrl] = useState('');
  const [maintainerNotes, setMaintainerNotes] = useState({});
  const [maintainerFeedback, setMaintainerFeedback] = useState(null);
  const [syncSummary, setSyncSummary] = useState(null);
  const [recapFeedback, setRecapFeedback] = useState(null);

  const isMaintainer = isMaintainerActor(currentUser);

  // Derive live snapshot from governance store whenever version bumps.
  const snapshot = useMemo(() => {
    void storeVersion;
    const store = storeRef.current;
    const rankings = store.getRankings();
    const pending = store.getPendingReviews();
    const allBadges = badgeLedgerRef.current.exportRecords();
    const allCerts = certLedgerRef.current.exportRecords();
    const auditTrail = isMaintainer
      ? store.getAuditTrail({ actor: currentUser, limit: 50 })
      : [];
    const recap = generatePeriodicRecap({
      events: store.events,
      rankings,
      badgeAwards: allBadges,
      certificates: allCerts,
      periodLabel,
      startDate: recapStartDate,
      endDate: recapEndDate,
      config: resolvedConfig
    });
    return { rankings, pending, allBadges, allCerts, auditTrail, recap };
  }, [storeVersion, isMaintainer, currentUser, periodLabel, recapStartDate, recapEndDate, resolvedConfig]);

  const effectiveInspectedUser = inspectedUser || snapshot.rankings[0]?.username || '';

  const personalProgress = useMemo(() => {
    void storeVersion;
    if (!effectiveInspectedUser) return null;
    const profile = storeRef.current.getContributorProgress(effectiveInspectedUser);
    return {
      ...profile,
      badgeHistory: badgeLedgerRef.current.getBadgeHistory(effectiveInspectedUser),
      certificateHistory: certLedgerRef.current.getCertificateHistory(effectiveInspectedUser)
    };
  }, [effectiveInspectedUser, storeVersion]);

  const filteredRankings = useMemo(() => {
    if (categoryFilter === 'all') return snapshot.rankings;
    return snapshot.rankings.filter(
      (profile) => (profile.breakdown?.[categoryFilter]?.count || 0) > 0
    );
  }, [snapshot.rankings, categoryFilter]);

  const pendingCount =
    snapshot.pending.attributionReports.length + snapshot.pending.flaggedEvents.length;

  function runSync(reason) {
    const result = syncRecognitionAwards({
      approvedProfiles: storeRef.current.getRankings(),
      badgeLedger: badgeLedgerRef.current,
      certificateLedger: certLedgerRef.current,
      actor: currentUser?.username || 'system',
      reason
    });
    setSyncSummary(result);
    setStoreVersion((v) => v + 1);
    if (typeof onSyncComplete === 'function') {
      onSyncComplete(result);
    }
    return result;
  }

  function handleInspectContributor(username) {
    setInspectedUser(username);
    setReportClaimedHandle(username);
    setActiveTab('progress');
  }

  function handleReportSubmit(event) {
    event.preventDefault();
    try {
      const reporter = currentUser?.username || reportClaimedHandle || effectiveInspectedUser;
      const report = storeRef.current.reportAttributionError({
        reporter,
        targetEventId: reportTargetEventId || null,
        claimedContributor: reportClaimedHandle || effectiveInspectedUser,
        category: reportCategory || null,
        summary: reportSummary,
        publicEvidenceUrl: reportEvidenceUrl || null
      });
      setReportSummary('');
      setReportEvidenceUrl('');
      setReportTargetEventId('');
      setReportFeedback({
        ok: true,
        text: `Attribution report ${report.id} submitted for maintainer review.`
      });
      setStoreVersion((v) => v + 1);
    } catch (err) {
      setReportFeedback({ ok: false, text: err?.message || 'Unable to submit attribution report.' });
    }
  }

  function handleReviewReport(reportId, decision) {
    try {
      const note = maintainerNotes[reportId] || '';
      const result = storeRef.current.reviewAttributionReport({
        actor: currentUser,
        reportId,
        decision,
        resolutionNote: note,
        correctedAttribution:
          decision === 'approved'
            ? snapshot.pending.attributionReports.find((r) => r.id === reportId)?.claimedContributor
            : null
      });
      setMaintainerFeedback({
        ok: true,
        text: `Report ${result.report.id} marked ${decision} and recorded in audit trail.`
      });
      runSync(`Attribution report ${reportId} ${decision}`);
    } catch (err) {
      setMaintainerFeedback({ ok: false, text: err?.message || 'Review action failed.' });
    }
  }

  function handleGrantException(eventId) {
    try {
      const reason = maintainerNotes[eventId] || '';
      storeRef.current.recordException({
        actor: currentUser,
        eventId,
        reason
      });
      setMaintainerFeedback({
        ok: true,
        text: `Documented exception recorded for ${eventId}.`
      });
      runSync(`Documented exception recorded for ${eventId}`);
    } catch (err) {
      setMaintainerFeedback({ ok: false, text: err?.message || 'Could not record exception.' });
    }
  }

  function handleManualAdjustment(event) {
    event.preventDefault();
    try {
      const result = storeRef.current.applyManualAdjustment({
        actor: currentUser,
        username: adjUser,
        category: adjCategory || null,
        pointsDelta: Number(adjDelta),
        reason: adjReason,
        documentedUrl: adjUrl || null
      });
      setAdjUser('');
      setAdjReason('');
      setAdjUrl('');
      setMaintainerFeedback({
        ok: true,
        text: `Manual adjustment ${result.adjustment.id} logged with audit entry ${result.audit.id}.`
      });
      runSync(`Manual adjustment ${result.adjustment.id}`);
    } catch (err) {
      setMaintainerFeedback({ ok: false, text: err?.message || 'Adjustment failed.' });
    }
  }

  function handleDownloadRecap() {
    const md = formatRecapMarkdown(snapshot.recap);
    if (typeof window === 'undefined' || typeof Blob === 'undefined') return;
    try {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
      anchor.click();
      URL.revokeObjectURL(url);
      setRecapFeedback('Recap downloaded as Markdown.');
    } catch {
      setRecapFeedback('Unable to trigger download in this browser.');
    }
  }

  return (
    <section
      className="crd2-section"
      aria-label="Transparent contribution ranking and recognition dashboard"
    >
      <div className="crd2-header">
        <div>
          <div className="crd2-eyebrow">
            <Award size={14} aria-hidden="true" />
            <span>Transparent Recognition &amp; Fair Ranking</span>
          </div>
          <h2>Contributor Recognition Dashboard</h2>
          <p className="crd2-subtitle">
            Connects verified public activity across {categories.length} code and non-code
            contribution categories to explainable ranks, personal progress, badges, certificates,
            and privacy-safe recaps.
          </p>
        </div>
        <span className="crd2-version-pill">Policy v{resolvedConfig.version}</span>
      </div>

      {/* Prominent Fairness & Limitations Disclaimer */}
      <div className="crd2-disclaimer" role="note">
        <Info size={18} aria-hidden="true" />
        <div>
          <p>{resolvedConfig.statements.notPersonalWorth}</p>
          <p>{resolvedConfig.statements.notRawCommits}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="crd2-tabs" role="tablist" aria-label="Recognition dashboard views">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`crd2-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`crd2-panel-${tab.id}`}
              className={`crd2-tab ${selected ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.id === 'maintainer' && pendingCount > 0 && (
                <span className="crd2-tab-count" aria-label={`${pendingCount} pending items`}>
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview & Transparent Rules */}
      {activeTab === 'overview' && (
        <div
          role="tabpanel"
          id="crd2-panel-overview"
          aria-labelledby="crd2-tab-overview"
        >
          <div className="crd2-filters" role="group" aria-label="Filter by contribution category">
            <button
              type="button"
              className={`crd2-filter-pill ${categoryFilter === 'all' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('all')}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`crd2-filter-pill ${categoryFilter === cat.id ? 'active' : ''}`}
                onClick={() => setCategoryFilter(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {filteredRankings.length === 0 ? (
            <div className="crd2-empty" role="status">
              <h3>No qualifying activity loaded yet</h3>
              <p>
                Verified GitHub events across merged code, reviews, documentation, testing,
                accessibility, design, research, issue resolution, and community support will appear
                here once ingested. Ranking rules and thresholds are published below.
              </p>
            </div>
          ) : (
            <div className="crd2-grid" role="list">
              {filteredRankings.map((profile) => {
                const badgeCount = badgeLedgerRef.current.getBadgesForUser(profile.username).length;
                const certCount = certLedgerRef.current.getCertificatesForUser(profile.username).length;
                return (
                  <article key={profile.username} className="crd2-card" role="listitem">
                    <div className="crd2-card-top">
                      <span className="crd2-rank-badge">
                        #{profile.rank}
                        {profile.isTied ? ' (Tied)' : ''}
                      </span>
                      <span className="crd2-tier-badge">{profile.tierLabel}</span>
                    </div>

                    <h3>@{profile.username}</h3>

                    <div className="crd2-score-row">
                      <span>Qualifying Score</span>
                      <strong>{profile.totalScore} pts</strong>
                    </div>

                    {profile.isTied && profile.tieBreakLabel && (
                      <div className="crd2-tie-note">
                        Tie resolved by Rule {profile.tieBreakStep}: {profile.tieBreakLabel}
                      </div>
                    )}

                    <div className="crd2-meta-pills">
                      <span className="crd2-pill">
                        {profile.diversityCount} {profile.diversityCount === 1 ? 'category' : 'categories'}
                      </span>
                      <span className="crd2-pill">{profile.qualifyingEventCount} verified</span>
                      <span className="crd2-pill non-code">{badgeCount} badges</span>
                      <span className="crd2-pill">{certCount} certificates</span>
                    </div>

                    <button
                      type="button"
                      className="crd2-btn crd2-btn-secondary"
                      onClick={() => handleInspectContributor(profile.username)}
                    >
                      Inspect activity &amp; progress
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {/* Published Criteria & Scoring Weights (driven by config) */}
          <div className="crd2-subpanel">
            <h3>
              <BookOpen size={16} aria-hidden="true" /> Published Rank Criteria &amp; Scoring Weights
            </h3>
            <p>
              All thresholds, weights, caps, and review rules below come directly from the shared
              policy configuration (<code>v{resolvedConfig.version}</code>).
            </p>
            <div className="crd2-table-wrap">
              <table className="crd2-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Base Weight</th>
                    <th>Cycle Cap</th>
                    <th>Review Rule</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <strong>{cat.label}</strong>
                        <div className="crd2-meta-pills">
                          <span className={`crd2-pill ${cat.isCode ? '' : 'non-code'}`}>
                            {cat.isCode ? 'Code' : 'Non-code'}
                          </span>
                        </div>
                      </td>
                      <td>
                        +{cat.weight} pts
                        {cat.subTypeWeights && (
                          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                            {Object.entries(cat.subTypeWeights)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(', ')}
                          </div>
                        )}
                      </td>
                      <td>{cat.cycleCap != null ? `${cat.cycleCap} pts` : 'Uncapped'}</td>
                      <td>{cat.reviewRule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="crd2-subpanel">
            <h3>Recognition Tiers &amp; Tie-Handling Rules</h3>
            <div className="crd2-table-wrap">
              <table className="crd2-table">
                <thead>
                  <tr>
                    <th>Tier</th>
                    <th>Minimum Score</th>
                    <th>Certificate</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {tiers.map((tier) => (
                    <tr key={tier.id}>
                      <td><strong>{tier.label}</strong></td>
                      <td>{tier.minScore} pts</td>
                      <td>{tier.certificateTitle || 'Milestone entry tier'}</td>
                      <td>{tier.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 style={{ marginTop: '20px' }}>How Ties Are Handled</h3>
            <ol className="crd2-rules-list">
              {resolvedConfig.tieBreakRules.map((rule) => (
                <li key={rule.step}>
                  <strong>{rule.label}:</strong> {rule.description}
                </li>
              ))}
            </ol>

            <h3 style={{ marginTop: '20px' }}>Exclusions, Exceptions &amp; Data Limitations</h3>
            <ul className="crd2-rules-list">
              <li>{resolvedConfig.exceptionRules.plainLanguage}</li>
              <li>{resolvedConfig.reviewRules.plainLanguage}</li>
              {resolvedConfig.statements.dataLimitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 2: Personal Progress View */}
      {activeTab === 'progress' && (
        <div
          role="tabpanel"
          id="crd2-panel-progress"
          aria-labelledby="crd2-tab-progress"
        >
          <div className="crd2-subpanel" style={{ marginTop: 0 }}>
            <div className="crd2-field" style={{ maxWidth: '340px', marginBottom: '16px' }}>
              <label htmlFor="crd2-user-select">Contributor Handle</label>
              {snapshot.rankings.length > 0 ? (
                <select
                  id="crd2-user-select"
                  value={effectiveInspectedUser}
                  onChange={(e) => {
                    setInspectedUser(e.target.value);
                    setReportClaimedHandle(e.target.value);
                  }}
                >
                  {snapshot.rankings.map((r) => (
                    <option key={r.username} value={r.username}>
                      @{r.username} ({r.tierLabel} · {r.totalScore} pts)
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="crd2-user-select"
                  type="text"
                  placeholder="Enter GitHub handle"
                  value={inspectedUser}
                  onChange={(e) => setInspectedUser(e.target.value)}
                />
              )}
            </div>

            {!personalProgress ? (
              <div className="crd2-empty">
                <h3>Select or enter a contributor handle</h3>
                <p>Inspect qualifying activity, next milestone progress, and recognition history.</p>
              </div>
            ) : (
              <>
                <div className="crd2-stats-grid">
                  <div className="crd2-stat-card">
                    <strong>{personalProgress.tierLabel}</strong>
                    <span>Current Tier</span>
                  </div>
                  <div className="crd2-stat-card">
                    <strong>{personalProgress.totalScore}</strong>
                    <span>Qualifying Points</span>
                  </div>
                  <div className="crd2-stat-card">
                    <strong>{personalProgress.diversityCount}</strong>
                    <span>Active Categories</span>
                  </div>
                  <div className="crd2-stat-card">
                    <strong>
                      {personalProgress.tierDetails.next
                        ? `${personalProgress.tierDetails.pointsToNext} pts`
                        : 'Top Tier'}
                    </strong>
                    <span>
                      {personalProgress.tierDetails.next
                        ? `To ${personalProgress.tierDetails.next.label}`
                        : 'Highest milestone reached'}
                    </span>
                  </div>
                </div>

                <div
                  className="crd2-progress-track"
                  role="progressbar"
                  aria-label="Progress toward next recognition tier"
                  aria-valuenow={personalProgress.tierDetails.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="crd2-progress-fill"
                    style={{ width: `${personalProgress.tierDetails.progressPercent}%` }}
                  />
                </div>
                <p>{personalProgress.rationale}</p>

                {personalProgress.tierDetails.suggestions?.length > 0 && (
                  <div className="crd2-meta-pills" style={{ marginBottom: '12px' }}>
                    {personalProgress.tierDetails.suggestions.map((s) => (
                      <span key={s.categoryId} className="crd2-pill non-code">
                        Next idea: {s.label} (+{s.weight} pts)
                      </span>
                    ))}
                  </div>
                )}

                <h3 style={{ marginTop: '20px' }}>Recognition History (Badges &amp; Certificates)</h3>
                {personalProgress.badgeHistory.length === 0 &&
                personalProgress.certificateHistory.length === 0 ? (
                  <p>No badges or certificates issued yet for @{personalProgress.username}.</p>
                ) : (
                  <div className="crd2-meta-pills">
                    {personalProgress.badgeHistory.map((b) => (
                      <span
                        key={`${b.badgeId}-${b.awardedAt}`}
                        className={`crd2-pill ${b.status === 'revoked' ? 'muted' : 'non-code'}`}
                      >
                        Badge: {b.badgeName} ({b.status === 'revoked' ? 'Revoked' : 'Active'})
                      </span>
                    ))}
                    {personalProgress.certificateHistory.map((c) => (
                      <span
                        key={`${c.certificateId}-${c.issuedAt}`}
                        className={`crd2-pill ${c.status === 'revoked' ? 'muted' : ''}`}
                      >
                        Certificate: {c.title} ({c.status === 'revoked' ? 'Revoked' : 'Active'})
                      </span>
                    ))}
                  </div>
                )}

                <h3 style={{ marginTop: '20px' }}>
                  Qualifying Activity ({personalProgress.qualifyingEvents.length})
                </h3>
                {personalProgress.qualifyingEvents.length === 0 ? (
                  <p>No qualifying events recorded yet.</p>
                ) : (
                  <div className="crd2-table-wrap">
                    <table className="crd2-table">
                      <thead>
                        <tr>
                          <th>Activity</th>
                          <th>Category</th>
                          <th>Points</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {personalProgress.qualifyingEvents.map((evt) => (
                          <tr key={evt.id}>
                            <td>
                              {evt.htmlUrl ? (
                                <a href={evt.htmlUrl} target="_blank" rel="noopener noreferrer">
                                  {evt.title} <ExternalLink size={12} aria-hidden="true" />
                                </a>
                              ) : (
                                evt.title
                              )}
                            </td>
                            <td>{resolvedConfig.categories[evt.category]?.label || evt.category}</td>
                            <td>+{evt.awardedPoints}</td>
                            <td>
                              {evt.exceptionApplied ? (
                                <span className="crd2-pill warn">Documented exception</span>
                              ) : (
                                <span className="crd2-pill non-code">Verified</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <h3 style={{ marginTop: '20px' }}>
                  Excluded Activity ({personalProgress.excludedEvents.length})
                </h3>
                {personalProgress.excludedEvents.length === 0 ? (
                  <p>No excluded items for @{personalProgress.username}.</p>
                ) : (
                  <div className="crd2-table-wrap">
                    <table className="crd2-table">
                      <thead>
                        <tr>
                          <th>Activity</th>
                          <th>Status</th>
                          <th>Why Excluded</th>
                        </tr>
                      </thead>
                      <tbody>
                        {personalProgress.excludedEvents.map((evt) => (
                          <tr key={evt.id}>
                            <td>{evt.title}</td>
                            <td><span className="crd2-pill muted">{evt.status}</span></td>
                            <td>{evt.exclusionReason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Report Attribution Error */}
          <div className="crd2-subpanel">
            <h3>
              <Flag size={16} aria-hidden="true" /> Report an Attribution Error
            </h3>
            <p>
              Missing credit for merged work, off-GitHub research, design, or a misattributed PR?
              Submit a public evidence link so maintainers can review and record an auditable fix.
            </p>
            <form className="crd2-form" onSubmit={handleReportSubmit}>
              <div className="crd2-field">
                <label htmlFor="crd2-report-handle">Contributor Handle</label>
                <input
                  id="crd2-report-handle"
                  type="text"
                  required
                  value={reportClaimedHandle}
                  onChange={(e) => setReportClaimedHandle(e.target.value)}
                  placeholder="github-username"
                />
              </div>
              <div className="crd2-field">
                <label htmlFor="crd2-report-category">Contribution Category</label>
                <select
                  id="crd2-report-category"
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                >
                  <option value="">Select category (optional)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="crd2-field">
                <label htmlFor="crd2-report-event">Related Activity (optional)</label>
                <select
                  id="crd2-report-event"
                  value={reportTargetEventId}
                  onChange={(e) => setReportTargetEventId(e.target.value)}
                >
                  <option value="">Not listed / external contribution</option>
                  {storeRef.current.events.map((evt) => (
                    <option key={evt.id} value={evt.id}>{evt.title}</option>
                  ))}
                </select>
              </div>
              <div className="crd2-field">
                <label htmlFor="crd2-report-url">Public Evidence URL (optional)</label>
                <input
                  id="crd2-report-url"
                  type="url"
                  value={reportEvidenceUrl}
                  onChange={(e) => setReportEvidenceUrl(e.target.value)}
                  placeholder="https://github.com/..."
                />
              </div>
              <div className="crd2-field full">
                <label htmlFor="crd2-report-summary">Describe the attribution error</label>
                <textarea
                  id="crd2-report-summary"
                  required
                  value={reportSummary}
                  onChange={(e) => setReportSummary(e.target.value)}
                  placeholder="Explain what work should be attributed and why..."
                />
              </div>
              <div className="crd2-field full">
                <button type="submit" className="crd2-btn">Submit Attribution Report</button>
              </div>
            </form>
            {reportFeedback && (
              <div
                className={`crd2-feedback ${reportFeedback.ok ? 'ok' : 'err'}`}
                role="status"
                aria-live="polite"
              >
                {reportFeedback.text}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Maintainer Review (Permission-Controlled) */}
      {activeTab === 'maintainer' && (
        <div
          role="tabpanel"
          id="crd2-panel-maintainer"
          aria-labelledby="crd2-tab-maintainer"
        >
          {!isMaintainer ? (
            <div className="crd2-rbac-lock" role="alert">
              <Lock size={20} aria-hidden="true" />
              <div>
                <strong>Maintainer or admin permission required.</strong>
                <p style={{ margin: '6px 0 0' }}>
                  Manual adjustments, attribution corrections, documented exceptions, and the full
                  moderation audit trail are restricted to verified repository maintainers so
                  recognition stays tamper-resistant and fair.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="crd2-subpanel" style={{ marginTop: 0 }}>
                <div className="crd2-card-top">
                  <h3>Pending Attribution Reports &amp; Edge Cases</h3>
                  <button
                    type="button"
                    className="crd2-btn crd2-btn-secondary"
                    onClick={() => runSync('Manual maintainer badge and certificate sync')}
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    Sync Badges &amp; Certificates
                  </button>
                </div>

                {syncSummary && (
                  <div className="crd2-feedback ok" role="status" aria-live="polite">
                    Synced: {syncSummary.issuedBadges.length} badges issued,{' '}
                    {syncSummary.revokedBadges.length} revoked,{' '}
                    {syncSummary.issuedCertificates.length} certificates issued,{' '}
                    {syncSummary.revokedCertificates.length} revoked, {syncSummary.unchanged} unchanged.
                  </div>
                )}

                {snapshot.pending.attributionReports.length === 0 &&
                snapshot.pending.flaggedEvents.length === 0 ? (
                  <p>All caught up — no pending edge cases or attribution reports.</p>
                ) : (
                  <div className="crd2-table-wrap">
                    <table className="crd2-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Details</th>
                          <th>Required Reason</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {snapshot.pending.attributionReports.map((r) => (
                          <tr key={r.id}>
                            <td><strong>Report {r.id}</strong></td>
                            <td>
                              @{r.claimedContributor}: {r.summary}
                            </td>
                            <td>
                              <input
                                type="text"
                                aria-label={`Resolution reason for ${r.id}`}
                                placeholder="Reason (min 5 chars)"
                                value={maintainerNotes[r.id] || ''}
                                onChange={(e) =>
                                  setMaintainerNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                                }
                              />
                            </td>
                            <td className="crd2-inline-actions">
                              <button
                                type="button"
                                className="crd2-btn"
                                onClick={() => handleReviewReport(r.id, 'approved')}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="crd2-btn crd2-btn-danger"
                                onClick={() => handleReviewReport(r.id, 'rejected')}
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        ))}
                        {snapshot.pending.flaggedEvents.map((evt) => (
                          <tr key={evt.id}>
                            <td><strong>Edge Case</strong></td>
                            <td>{evt.title} ({evt.status})</td>
                            <td>
                              <input
                                type="text"
                                aria-label={`Exception reason for ${evt.id}`}
                                placeholder="Exception reason"
                                value={maintainerNotes[evt.id] || ''}
                                onChange={(e) =>
                                  setMaintainerNotes((prev) => ({ ...prev, [evt.id]: e.target.value }))
                                }
                              />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="crd2-btn crd2-btn-secondary"
                                onClick={() => handleGrantException(evt.id)}
                              >
                                Grant Exception
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="crd2-subpanel">
                <h3>Record Manual Adjustment (Audited)</h3>
                <p>Every adjustment requires a clear documented reason and updates the audit trail.</p>
                <form className="crd2-form" onSubmit={handleManualAdjustment}>
                  <div className="crd2-field">
                    <label htmlFor="crd2-adj-user">Contributor Handle</label>
                    <input
                      id="crd2-adj-user"
                      type="text"
                      required
                      value={adjUser}
                      onChange={(e) => setAdjUser(e.target.value)}
                    />
                  </div>
                  <div className="crd2-field">
                    <label htmlFor="crd2-adj-category">Category</label>
                    <select
                      id="crd2-adj-category"
                      value={adjCategory}
                      onChange={(e) => setAdjCategory(e.target.value)}
                    >
                      <option value="">General adjustment</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="crd2-field">
                    <label htmlFor="crd2-adj-delta">Points Delta</label>
                    <input
                      id="crd2-adj-delta"
                      type="number"
                      required
                      value={adjDelta}
                      onChange={(e) => setAdjDelta(e.target.value)}
                    />
                  </div>
                  <div className="crd2-field">
                    <label htmlFor="crd2-adj-url">Reference URL (optional)</label>
                    <input
                      id="crd2-adj-url"
                      type="url"
                      value={adjUrl}
                      onChange={(e) => setAdjUrl(e.target.value)}
                      placeholder="https://github.com/..."
                    />
                  </div>
                  <div className="crd2-field full">
                    <label htmlFor="crd2-adj-reason">Mandatory Reason</label>
                    <textarea
                      id="crd2-adj-reason"
                      required
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      placeholder="Document why this adjustment is needed..."
                    />
                  </div>
                  <div className="crd2-field full">
                    <button type="submit" className="crd2-btn">Apply Audited Adjustment</button>
                  </div>
                </form>
                {maintainerFeedback && (
                  <div
                    className={`crd2-feedback ${maintainerFeedback.ok ? 'ok' : 'err'}`}
                    role="status"
                    aria-live="polite"
                  >
                    {maintainerFeedback.text}
                  </div>
                )}
              </div>

              <div className="crd2-subpanel">
                <h3>
                  <ClipboardList size={16} aria-hidden="true" /> Immutable Maintainer Audit Trail
                </h3>
                {snapshot.auditTrail.length === 0 ? (
                  <p>No maintainer actions recorded yet.</p>
                ) : (
                  <div className="crd2-table-wrap">
                    <table className="crd2-table">
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>Actor</th>
                          <th>Action</th>
                          <th>Target</th>
                          <th>Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {snapshot.auditTrail.map((entry) => (
                          <tr key={entry.id}>
                            <td>{entry.timestamp}</td>
                            <td>@{entry.actor} ({entry.actorRole})</td>
                            <td><span className="crd2-pill">{entry.action}</span></td>
                            <td>{entry.targetUsername ? `@${entry.targetUsername}` : entry.targetId}</td>
                            <td>{entry.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: Periodic / Annual Recap */}
      {activeTab === 'recap' && (
        <div
          role="tabpanel"
          id="crd2-panel-recap"
          aria-labelledby="crd2-tab-recap"
        >
          <div className="crd2-subpanel" style={{ marginTop: 0 }}>
            <div className="crd2-card-top" style={{ marginBottom: '16px' }}>
              <div>
                <h3>{snapshot.recap.periodLabel}</h3>
                <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: '13px' }}>
                  Celebrating diverse code and non-code contributions with links to public work.
                </p>
              </div>
              <button
                type="button"
                className="crd2-btn crd2-btn-secondary"
                onClick={handleDownloadRecap}
              >
                <Download size={14} aria-hidden="true" />
                Export Markdown
              </button>
            </div>

            {recapFeedback && (
              <div className="crd2-feedback ok" role="status" aria-live="polite">
                {recapFeedback}
              </div>
            )}

            <div className="crd2-stats-grid">
              <div className="crd2-stat-card">
                <strong>{snapshot.recap.summary.totalQualifyingContributions}</strong>
                <span>Qualifying Contributions</span>
              </div>
              <div className="crd2-stat-card">
                <strong>{snapshot.recap.summary.nonCodeSharePercent}%</strong>
                <span>Non-Code Share</span>
              </div>
              <div className="crd2-stat-card">
                <strong>{snapshot.recap.summary.contributorsCelebrated}</strong>
                <span>Contributors Celebrated</span>
              </div>
              <div className="crd2-stat-card">
                <strong>{snapshot.recap.summary.categoriesRepresented}</strong>
                <span>Categories Represented</span>
              </div>
              <div className="crd2-stat-card">
                <strong>{snapshot.recap.summary.badgesEarned}</strong>
                <span>Active Badges</span>
              </div>
              <div className="crd2-stat-card">
                <strong>{snapshot.recap.summary.certificatesIssued}</strong>
                <span>Active Certificates</span>
              </div>
            </div>

            {snapshot.recap.categorySpotlights.length === 0 ? (
              <div className="crd2-empty">
                <h3>No qualifying activity in this recap window yet</h3>
                <p>Once public activity is ingested, highlights across all categories appear here.</p>
              </div>
            ) : (
              <div className="crd2-grid">
                {snapshot.recap.categorySpotlights.map((spot) => (
                  <article key={spot.categoryId} className="crd2-card">
                    <div className="crd2-card-top">
                      <strong>{spot.label}</strong>
                      <span className={`crd2-pill ${spot.isCode ? '' : 'non-code'}`}>
                        {spot.totalContributions} {spot.totalContributions === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                      Contributors:{' '}
                      {spot.celebratedContributors.map((c) => `@${c.username}`).join(', ')}
                    </p>
                    <ul className="crd2-rules-list" style={{ fontSize: '12px' }}>
                      {spot.publicWorkLinks.map((item, idx) => (
                        <li key={`${spot.categoryId}-${idx}`}>
                          {item.htmlUrl ? (
                            <a
                              href={item.htmlUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: '#93c5fd' }}
                            >
                              {item.title}
                            </a>
                          ) : (
                            item.title
                          )}{' '}
                          <span>(@{item.username})</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}

            <div className="crd2-disclaimer" style={{ marginTop: '20px', marginBottom: 0 }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <p>{snapshot.recap.privacyNotice}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
