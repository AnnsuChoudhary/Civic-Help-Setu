import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BadgeCheck,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  GitPullRequest,
  Medal,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy
} from 'lucide-react';
import { fetchAllMergedPullRequests, REPO_OWNER, REPO_NAME } from '../services/githubContributorsService.js';
import { NON_ACCREDITATION_NOTICE } from '../services/contributorCertificateService.js';
import './ContributorCertificatesPage.css';

const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
const BOT_PATTERNS = [/\\[bot\\]$/i, /^dependabot/i, /^renovate/i, /^github-actions/i, /^allcontributors/i, /^codecov/i];

const CERTIFICATE_TIERS = [
  { id: 'starter', name: 'First Contribution', min: 1, max: 2, title: 'Contributor Certificate', description: 'Recognizes the first verified merged contribution to Civic Help Setu.', icon: Award, tone: 'bronze' },
  { id: 'builder', name: 'Community Builder', min: 3, max: 4, title: 'Community Builder Certificate', description: 'Recognizes contributors who have merged multiple improvements into the project.', icon: Medal, tone: 'silver' },
  { id: 'core', name: 'Core Contributor', min: 5, max: 9, title: 'Core Contributor Certificate', description: 'Recognizes sustained delivery and continued collaboration across the repository.', icon: ShieldCheck, tone: 'blue' },
  { id: 'champion', name: 'Project Champion', min: 10, max: Infinity, title: 'Project Champion Certificate', description: 'Recognizes a substantial record of merged contributions to the public-good project.', icon: Trophy, tone: 'gold' }
];

const BADGE_MILESTONES = [
  { id: 'first-merge', count: 1, label: 'First Merge', detail: 'Your first pull request merged', icon: GitPullRequest },
  { id: 'rising-star', count: 3, label: 'Rising Contributor', detail: 'Three merged pull requests', icon: Sparkles },
  { id: 'builder', count: 5, label: 'Civic Builder', detail: 'Five merged pull requests', icon: Medal },
  { id: 'champion', count: 10, label: 'Project Champion', detail: 'Ten merged pull requests', icon: Trophy },
  { id: 'steward', count: 20, label: 'Community Steward', detail: 'Twenty merged pull requests', icon: ShieldCheck }
];

function isHumanLogin(login = '') {
  return typeof login === 'string' && login.trim() && !BOT_PATTERNS.some((pattern) => pattern.test(login.trim()));
}

function getTier(count) {
  return [...CERTIFICATE_TIERS].reverse().find((tier) => count >= tier.min) || null;
}

function buildLeaderboard(pullRequests) {
  const grouped = new Map();
  for (const pr of pullRequests) {
    if (!isHumanLogin(pr.login)) continue;
    const key = pr.login.toLowerCase();
    const current = grouped.get(key) || {
      login: pr.login,
      mergedPRs: 0,
      latestMerge: '',
      pullRequests: []
    };
    current.mergedPRs += 1;
    current.pullRequests.push(pr);
    if (pr.mergedAt && (!current.latestMerge || pr.mergedAt > current.latestMerge)) {
      current.latestMerge = pr.mergedAt;
    }
    grouped.set(key, current);
  }
  return [...grouped.values()]
    .map((contributor) => ({ ...contributor, tier: getTier(contributor.mergedPRs), badges: BADGE_MILESTONES.filter((badge) => contributor.mergedPRs >= badge.count) }))
    .sort((a, b) => b.mergedPRs - a.mergedPRs || a.login.localeCompare(b.login));
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value));
}

export default function ContributorCertificatesPage() {
  const [snapshot, setSnapshot] = useState({ status: 'loading', pullRequests: [], incomplete: false, errorMessage: '' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);
  const [query, setQuery] = useState('');

  const syncContributions = async () => {
    setIsRefreshing(true);
    try {
      const result = await fetchAllMergedPullRequests({ perPage: 100, maxPages: 50 });
      setSnapshot(result);
      setLastSynced(new Date());
    } catch (error) {
      setSnapshot({ status: 'error', pullRequests: [], incomplete: true, errorMessage: error?.message || 'Unable to load GitHub contribution data.' });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setIsRefreshing(true);
      try {
        const result = await fetchAllMergedPullRequests({ perPage: 100, maxPages: 50 });
        if (mounted) {
          setSnapshot(result);
          setLastSynced(new Date());
        }
      } catch (error) {
        if (mounted) setSnapshot({ status: 'error', pullRequests: [], incomplete: true, errorMessage: error?.message || 'Unable to load GitHub contribution data.' });
      } finally {
        if (mounted) setIsRefreshing(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const leaderboard = useMemo(() => buildLeaderboard(snapshot.pullRequests || []), [snapshot.pullRequests]);
  const filteredContributors = useMemo(() => {
    const normalized = query.trim().replace(/^@/, '').toLowerCase();
    return normalized ? leaderboard.filter((item) => item.login.toLowerCase().includes(normalized) || item.pullRequests.some((pr) => String(pr.number).includes(normalized) || pr.title.toLowerCase().includes(normalized) || pr.labels.some((label) => label.toLowerCase().includes(normalized)))) : leaderboard;
  }, [leaderboard, query]);

  const totalMergedPRs = (snapshot.pullRequests || []).filter((pr) => isHumanLogin(pr.login)).length;
  const eligibleCount = leaderboard.filter((item) => item.tier).length;
  const totalPagesFetched = snapshot.pagesFetched || 0;
  const isVerifiedSnapshot = ['success', 'empty'].includes(snapshot.status) && !snapshot.incomplete;
  const hasPartialData = (snapshot.pullRequests || []).length > 0 && !isVerifiedSnapshot;

  return (
    <main className="ccp-page ccp-live-page">
      <div className="ccp-container">
        <header className="ccp-hero ccp-live-hero">
          <div className="ccp-eyebrow"><Award size={16} aria-hidden="true" /><span>CIVIC HELP SETU · OPEN-SOURCE RECOGNITION</span></div>
          <h1>Every merged PR moves us forward.</h1>
          <p>
            Contributor certificates and milestone badges are calculated from the public merged pull-request history of
            <a href={REPO_URL} target="_blank" rel="noreferrer"> {REPO_OWNER}/{REPO_NAME} <ExternalLink size={13} aria-hidden="true" /></a>.
            Only merged pull requests count. Open, closed-unmerged, duplicate, and bot activity is excluded.
          </p>
          <div className="ccp-hero-actions">
            <a className="ccp-btn ccp-btn-primary" href={REPO_URL + '/pulls?q=is%3Apr+is%3Amerged'} target="_blank" rel="noreferrer"><GitPullRequest size={17} /> View merged PRs</a>
            <Link to="/open-source" className="ccp-btn ccp-btn-secondary">Community hub</Link>
            <button type="button" className="ccp-btn ccp-btn-secondary" onClick={syncContributions} disabled={isRefreshing}>
              <RefreshCw size={16} className={isRefreshing ? 'ccp-spin' : ''} /> {isRefreshing ? 'Syncing GitHub…' : 'Refresh GitHub data'}
            </button>
          </div>
          <div className="ccp-sync-meta">
            <span className={isVerifiedSnapshot ? 'ccp-live-status is-live' : 'ccp-live-status'}><span />{isVerifiedSnapshot ? 'GitHub data synced' : hasPartialData ? 'Partial GitHub data' : 'Waiting for GitHub data'}</span>
            <span>{lastSynced ? `Last checked ${formatDate(lastSynced.toISOString())} · ${lastSynced.toLocaleTimeString()}` : 'Checking repository contribution history…'}</span>
            {isVerifiedSnapshot && <span>{totalPagesFetched} GitHub API page(s) scanned</span>}
          </div>
        </header>

        {snapshot.status === 'loading' && (
          <div className="ccp-live-message"><RefreshCw size={18} className="ccp-spin" /> Loading merged pull requests from GitHub…</div>
        )}
        {(snapshot.status === 'error' || snapshot.status === 'rate_limited' || snapshot.incomplete) && (
          <div className="ccp-live-warning" role="status">
            <CircleHelp size={19} />
            <div>
              <strong>{snapshot.status === 'rate_limited' ? 'GitHub rate limit reached' : snapshot.incomplete ? 'Contribution sync is incomplete' : 'GitHub data is temporarily unavailable'}</strong>
              <p>{snapshot.errorMessage || 'The API did not return the complete merged pull-request history. Displayed counts are provisional and must not be treated as final certificate eligibility.'}</p>
              <span>Certificate eligibility is confirmed only after a complete repository sync.</span>
            </div>
          </div>
        )}

        <section className="ccp-live-stats" aria-label="Repository contribution summary">
          <article className="ccp-stat-card"><span className="ccp-stat-icon"><GitPullRequest size={19} /></span><strong>{isVerifiedSnapshot ? totalMergedPRs.toLocaleString() : '—'}</strong><span>Verified merged PRs</span></article>
          <article className="ccp-stat-card"><span className="ccp-stat-icon"><BadgeCheck size={19} /></span><strong>{isVerifiedSnapshot ? leaderboard.length.toLocaleString() : '—'}</strong><span>Contributors recognized</span></article>
          <article className="ccp-stat-card"><span className="ccp-stat-icon"><Trophy size={19} /></span><strong>{isVerifiedSnapshot ? eligibleCount.toLocaleString() : '—'}</strong><span>Certificate milestones reached</span></article>
        </section>

        <section className="ccp-live-section">
          <div className="ccp-section-heading">
            <div><span className="ccp-section-kicker">LIVE REPOSITORY RECORD</span><h2>Contributor leaderboard</h2><p>Ranked by the number of pull requests actually merged into the repository.</p></div>
            <label className="ccp-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find GitHub username…" aria-label="Find GitHub username" /></label>
          </div>
          {isVerifiedSnapshot && leaderboard.length === 0 && <div className="ccp-empty-state">No human contributor merged pull requests were found in the repository history.</div>}
          {leaderboard.length > 0 && (
            <div className="ccp-leaderboard">
              {filteredContributors.map((contributor, index) => {
                const TierIcon = contributor.tier?.icon || GitPullRequest;
                return (
                  <article className="ccp-contributor-row" key={contributor.login}>
                    <span className="ccp-rank-number">#{index + 1}</span>
                    <span className="ccp-avatar" aria-hidden="true">{contributor.login.slice(0, 1).toUpperCase()}</span>
                    <div className="ccp-contributor-main">
                      <a className="ccp-contributor-name" href={`https://github.com/${encodeURIComponent(contributor.login)}`} target="_blank" rel="noreferrer">@{contributor.login} <ExternalLink size={12} /></a>
                      <span className="ccp-contributor-meta">Last merged PR: {formatDate(contributor.latestMerge)} · {contributor.pullRequests.length} verified merged PRs</span>
                      <div className="ccp-earned-badges">
                        {contributor.badges.map((badge) => <span className={`ccp-earned-badge ccp-badge-${badge.id}`} key={badge.id} title={badge.detail}><badge.icon size={12} />{badge.label}</span>)}
                        {contributor.badges.length === 0 && <span className="ccp-badge-pending">No milestone badge yet</span>}
                      </div>
                    </div>
                    <div className="ccp-contributor-result">
                      <strong>{contributor.mergedPRs}</strong><span>merged PRs</span>
                      <span className="ccp-count-caption">Verified repository total</span>
                    </div>
                    <div className={`ccp-certificate-card ${contributor.tier ? `ccp-certificate-${contributor.tier.tone}` : 'ccp-certificate-pending'}`}>
                      <div className="ccp-certificate-emblem"><TierIcon size={25} /></div>
                      <div className="ccp-certificate-copy">
                        <span className="ccp-certificate-overline">{contributor.tier ? 'CERTIFICATE UNLOCKED' : 'NEXT RECOGNITION MILESTONE'}</span>
                        <strong>{contributor.tier ? contributor.tier.title : 'First Contribution Certificate'}</strong>
                        <small>{contributor.tier ? contributor.tier.description : 'Earn your first certificate when your first pull request is merged.'}</small>
                      </div>
                      <span className="ccp-certificate-seal">{contributor.tier ? 'VERIFIED' : 'IN PROGRESS'}</span>
                    </div>
                    <details className="ccp-pr-details">
                      <summary>View all {contributor.pullRequests.length} merged pull requests</summary>
                      <div className="ccp-pr-list">
                        {[...contributor.pullRequests].sort((a, b) => new Date(b.mergedAt) - new Date(a.mergedAt)).map((pr) => (
                          <article className="ccp-pr-item" key={pr.number}>
                            <div className="ccp-pr-item-heading">
                              <a href={pr.htmlUrl || (REPO_URL + "/pull/" + pr.number)} target="_blank" rel="noreferrer">#{pr.number} · {pr.title || "Untitled pull request"} <ExternalLink size={12} /></a>
                              <time dateTime={pr.mergedAt}>{formatDate(pr.mergedAt)}</time>
                            </div>
                            <div className="ccp-pr-item-meta">
                              <span><CheckCircle2 size={13} /> Merged</span>
                              {pr.labels?.length > 0 && <div className="ccp-pr-labels">{pr.labels.map((label) => <span key={label}>{label}</span>)}</div>}
                            </div>
                          </article>
                        ))}
                      </div>
                    </details>
                  </article>
                );
              })}
              {filteredContributors.length === 0 && <div className="ccp-empty-state">No contributor matches “{query}”.</div>}
            </div>
          )}
          {hasPartialData && <p className="ccp-provisional-note">Partial records are shown for transparency only. Refresh after the GitHub API limit resets to confirm the complete ranking.</p>}
          {isVerifiedSnapshot && leaderboard.length > 0 && <p className="ccp-pr-data-note">Expand any contributor to inspect every merged PR number, title, merge date, labels, and original GitHub link included in their total.</p>}
        </section>

        <section className="ccp-live-section">
          <div className="ccp-section-heading"><div><span className="ccp-section-kicker">CLEAR & CONSISTENT RULES</span><h2>Certificate criteria</h2><p>Milestones are based on cumulative merged PRs in this repository, not commit volume or open PRs.</p></div></div>
          <div className="ccp-tier-grid">
            {CERTIFICATE_TIERS.map((tier) => {
              const Icon = tier.icon;
              return <article className={`ccp-tier-card ccp-tier-card-${tier.tone}`} key={tier.id}>
                <span className="ccp-tier-icon"><Icon size={22} /></span>
                <span className="ccp-tier-range">{tier.max === Infinity ? `${tier.min}+ merged PRs` : `${tier.min}–${tier.max} merged PRs`}</span>
                <h3>{tier.name}</h3><strong>{tier.title}</strong><p>{tier.description}</p>
              </article>;
            })}
          </div>
          <div className="ccp-badge-section">
            <div><h3>Milestone badges</h3><p>Badges unlock automatically as the verified merged-PR total reaches each milestone.</p></div>
            <div className="ccp-badge-grid">
              {BADGE_MILESTONES.map((badge) => {
                const Icon = badge.icon;
                return <div className="ccp-badge-rule" key={badge.id}><span><Icon size={19} /></span><div><strong>{badge.label}</strong><small>{badge.count} merged {badge.count === 1 ? 'PR' : 'PRs'} · {badge.detail}</small></div></div>;
              })}
            </div>
          </div>
        </section>

        <section className="ccp-live-note">
          <ShieldCheck size={20} />
          <div><strong>Fair, transparent recognition</strong><p>Counts are based on merged PRs returned by GitHub's public repository API and are refreshed when this page syncs. Bot accounts are excluded. Reverted or removed contributions may require maintainer review before formal certificate issuance. A certificate is a community recognition only, not an academic, government, or employment qualification.</p></div>
        </section>
        <footer className="ccp-footer-note"><p>{NON_ACCREDITATION_NOTICE}</p><Link to="/verify-certificate">Certificate verification <ExternalLink size={13} /></Link></footer>
      </div>
    </main>
  );
}
