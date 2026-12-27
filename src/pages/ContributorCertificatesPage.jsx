import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award, BadgeCheck, CircleHelp, ExternalLink, Eye, GitCommitHorizontal,
  Medal, Printer, RefreshCw, Search, ShieldCheck, Sparkles, Trophy, X
} from 'lucide-react';
import { fetchAllContributorsPaginated, REPO_OWNER, REPO_NAME } from '../services/githubContributorsService.js';
import { NON_ACCREDITATION_NOTICE } from '../services/contributorCertificateService.js';
import './ContributorCertificatesPage.css';

const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
const BOT_PATTERNS = [/\[bot\]$/i, /^dependabot/i, /^renovate/i, /^github-actions/i, /^allcontributors/i, /^codecov/i];

const CERTIFICATE_TIERS = [
  { id: 'starter', name: 'First Contribution', min: 1, max: 2, title: 'Contributor Certificate', description: 'Recognizes your first verified commit contribution to Civic Help Setu.', icon: Award, tone: 'bronze' },
  { id: 'builder', name: 'Community Builder', min: 3, max: 4, title: 'Community Builder Certificate', description: 'Recognizes consistent commits that help improve the civic platform.', icon: Medal, tone: 'silver' },
  { id: 'core', name: 'Core Contributor', min: 5, max: 9, title: 'Core Contributor Certificate', description: 'Recognizes sustained code contributions and collaboration.', icon: ShieldCheck, tone: 'blue' },
  { id: 'champion', name: 'Project Champion', min: 10, max: Infinity, title: 'Project Champion Certificate', description: 'Recognizes a substantial record of commit contributions to the project.', icon: Trophy, tone: 'gold' }
];

const BADGE_MILESTONES = [
  { id: 'first-commit', count: 1, label: 'First Commit', detail: 'Your first repository commit', icon: GitCommitHorizontal },
  { id: 'rising-star', count: 3, label: 'Rising Contributor', detail: 'Three commit contributions', icon: Sparkles },
  { id: 'builder', count: 5, label: 'Civic Builder', detail: 'Five commit contributions', icon: Medal },
  { id: 'champion', count: 10, label: 'Project Champion', detail: 'Ten commit contributions', icon: Trophy },
  { id: 'steward', count: 20, label: 'Community Steward', detail: 'Twenty commit contributions', icon: ShieldCheck }
];

function isHumanLogin(login = '') {
  return typeof login === 'string' && login.trim() && !BOT_PATTERNS.some((pattern) => pattern.test(login.trim()));
}

function getTier(count) {
  return [...CERTIFICATE_TIERS].reverse().find((tier) => count >= tier.min) || null;
}

function buildLeaderboard(contributors = []) {
  return contributors
    .filter((item) => item && isHumanLogin(item.login))
    .map((item) => ({
      ...item,
      commits: Math.max(0, Number(item.contributions) || 0),
      tier: getTier(Math.max(0, Number(item.contributions) || 0)),
      badges: BADGE_MILESTONES.filter((badge) => (Number(item.contributions) || 0) >= badge.count)
    }))
    .filter((item) => item.commits > 0)
    .sort((a, b) => b.commits - a.commits || a.login.localeCompare(b.login));
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value));
}

export default function ContributorCertificatesPage() {
  const [snapshot, setSnapshot] = useState({ status: 'loading', contributors: [], incomplete: false, errorMessage: '' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);
  const [query, setQuery] = useState('');
  const [selectedCertificate, setSelectedCertificate] = useState(null);

  const syncContributions = async () => {
    setIsRefreshing(true);
    try {
      const result = await fetchAllContributorsPaginated({ perPage: 100, maxPages: 50, excludeBots: true });
      setSnapshot(result);
      setLastSynced(new Date());
    } catch (error) {
      setSnapshot({ status: 'error', contributors: [], incomplete: true, errorMessage: error?.message || 'Unable to load GitHub contribution data.' });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setIsRefreshing(true);
      try {
        const result = await fetchAllContributorsPaginated({ perPage: 100, maxPages: 50, excludeBots: true });
        if (mounted) {
          setSnapshot(result);
          setLastSynced(new Date());
        }
      } catch (error) {
        if (mounted) setSnapshot({ status: 'error', contributors: [], incomplete: true, errorMessage: error?.message || 'Unable to load GitHub contribution data.' });
      } finally {
        if (mounted) setIsRefreshing(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const leaderboard = useMemo(() => buildLeaderboard(snapshot.contributors || []), [snapshot.contributors]);
  const filteredContributors = useMemo(() => {
    const normalized = query.trim().replace(/^@/, '').toLowerCase();
    return normalized ? leaderboard.filter((item) => item.login.toLowerCase().includes(normalized)) : leaderboard;
  }, [leaderboard, query]);

  const totalCommits = leaderboard.reduce((total, item) => total + item.commits, 0);
  const eligibleCount = leaderboard.filter((item) => item.tier).length;
  const totalPagesFetched = snapshot.pagesFetched || 0;
  const isVerifiedSnapshot = ['success', 'empty'].includes(snapshot.status) && !snapshot.incomplete;
  const hasPartialData = leaderboard.length > 0 && !isVerifiedSnapshot;

  return (
    <main className="ccp-page ccp-live-page">
      <div className="ccp-container">
        <header className="ccp-hero ccp-live-hero">
          <div className="ccp-eyebrow"><Award size={16} aria-hidden="true" /><span>CIVIC HELP SETU · OPEN-SOURCE RECOGNITION</span></div>
          <h1>Every commit helps build a better civic experience.</h1>
          <p>
            Live contributor recognition for <a href={REPO_URL} target="_blank" rel="noreferrer">{REPO_OWNER}/{REPO_NAME} <ExternalLink size={13} aria-hidden="true" /></a>.
            Commit counts, contribution totals, certificates, and badges are calculated exclusively from GitHub's repository contributor records.
          </p>
          <div className="ccp-hero-actions">
            <a className="ccp-btn ccp-btn-primary" href={REPO_URL + '/graphs/contributors'} target="_blank" rel="noreferrer"><GitCommitHorizontal size={17} /> View contribution graph</a>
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

        {snapshot.status === 'loading' && <div className="ccp-live-message"><RefreshCw size={18} className="ccp-spin" /> Loading commit contributions from GitHub…</div>}
        {(snapshot.status === 'error' || snapshot.status === 'rate_limited' || snapshot.incomplete) && (
          <div className="ccp-live-warning" role="status">
            <CircleHelp size={19} />
            <div>
              <strong>{snapshot.status === 'rate_limited' ? 'GitHub rate limit reached' : snapshot.incomplete ? 'Contribution sync is incomplete' : 'GitHub data is temporarily unavailable'}</strong>
              <p>{snapshot.errorMessage || 'GitHub did not return a complete contributor record. Displayed counts are provisional and must not be treated as final certificate eligibility.'}</p>
              <span>Certificate eligibility is confirmed only after a complete repository sync.</span>
            </div>
          </div>
        )}

        <section className="ccp-live-stats" aria-label="Repository contribution summary">
          <article className="ccp-stat-card"><span className="ccp-stat-icon"><GitCommitHorizontal size={19} /></span><strong>{isVerifiedSnapshot ? totalCommits.toLocaleString() : '—'}</strong><span>Total repository commit contributions</span></article>
          <article className="ccp-stat-card"><span className="ccp-stat-icon"><BadgeCheck size={19} /></span><strong>{isVerifiedSnapshot ? leaderboard.length.toLocaleString() : '—'}</strong><span>Human contributors recognized</span></article>
          <article className="ccp-stat-card"><span className="ccp-stat-icon"><Trophy size={19} /></span><strong>{isVerifiedSnapshot ? eligibleCount.toLocaleString() : '—'}</strong><span>Certificate milestones reached</span></article>
        </section>

        <section className="ccp-live-section">
          <div className="ccp-section-heading">
            <div><span className="ccp-section-kicker">LIVE REPOSITORY RECORD</span><h2>Contributor leaderboard</h2><p>Ranked by each contributor's verified commit count.</p></div>
            <label className="ccp-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find GitHub username…" aria-label="Find GitHub username" /></label>
          </div>
          {isVerifiedSnapshot && leaderboard.length === 0 && <div className="ccp-empty-state">No human commit contributions were found in the repository records.</div>}
          {leaderboard.length > 0 && (
            <div className="ccp-leaderboard">
              {filteredContributors.map((contributor, index) => {
                const TierIcon = contributor.tier?.icon || GitCommitHorizontal;
                return (
                  <article className="ccp-contributor-row ccp-commit-contributor" key={contributor.login}>
                    <span className="ccp-rank-number">#{index + 1}</span>
                    <img className="ccp-avatar ccp-avatar-image" src={contributor.avatar_url} alt="" loading="lazy" />
                    <div className="ccp-contributor-main">
                      <a className="ccp-contributor-name" href={contributor.html_url || `https://github.com/${encodeURIComponent(contributor.login)}`} target="_blank" rel="noreferrer">@{contributor.login} <ExternalLink size={12} /></a>
                      <span className="ccp-contributor-meta">GitHub repository contributor · {contributor.commits.toLocaleString()} commit contributions</span>
                      <div className="ccp-earned-badges">
                        {contributor.badges.map((badge) => <span className={`ccp-earned-badge ccp-badge-${badge.id}`} key={badge.id} title={badge.detail}><badge.icon size={12} />{badge.label}</span>)}
                        {contributor.badges.length === 0 && <span className="ccp-badge-pending">First commit badge in progress</span>}
                      </div>
                    </div>
                    <div className="ccp-contributor-result">
                      <strong>{contributor.commits.toLocaleString()}</strong><span>commits</span>
                      <span className="ccp-count-caption">Contribution count</span>
                    </div>
                    <div className={`ccp-certificate-card ${contributor.tier ? `ccp-certificate-${contributor.tier.tone}` : 'ccp-certificate-pending'}`}>
                      <div className="ccp-certificate-emblem"><TierIcon size={25} /></div>
                      <div className="ccp-certificate-copy">
                        <span className="ccp-certificate-overline">{contributor.tier ? 'CERTIFICATE MILESTONE REACHED' : 'NEXT RECOGNITION MILESTONE'}</span>
                        <strong>{contributor.tier ? contributor.tier.title : 'First Contribution Certificate'}</strong>
                        <small>{contributor.tier ? contributor.tier.description : 'Make your first commit contribution to unlock recognition.'}</small>
                      </div>
                      <span className="ccp-certificate-seal">{contributor.tier ? 'VERIFIED COUNT' : 'IN PROGRESS'}</span>
                      <button
                        type="button"
                        className="ccp-view-certificate"
                        onClick={() => isVerifiedSnapshot && setSelectedCertificate(contributor)}
                        disabled={!isVerifiedSnapshot}
                        aria-label={isVerifiedSnapshot ? `View ${contributor.login}'s certificate` : 'Certificate preview unavailable until GitHub sync completes'}
                        title={isVerifiedSnapshot ? 'View certificate' : 'Complete GitHub sync to unlock certificate'}
                      >
                        <Eye size={16} aria-hidden="true" />
                        <span>View certificate</span>
                      </button>
                    </div>
                  </article>
                );
              })}
              {filteredContributors.length === 0 && <div className="ccp-empty-state">No contributor matches “{query}”.</div>}
            </div>
          )}
          {hasPartialData && <p className="ccp-provisional-note">Partial records are shown for transparency only. Refresh after the GitHub API limit resets to confirm the complete ranking.</p>}
        </section>

        <section className="ccp-live-section">
          <div className="ccp-section-heading"><div><span className="ccp-section-kicker">CLEAR & CONSISTENT RULES</span><h2>Certificate criteria</h2><p>Every tier and badge is calculated only from the contributor's repository commit count.</p></div></div>
          <div className="ccp-tier-grid">
            {CERTIFICATE_TIERS.map((tier) => {
              const Icon = tier.icon;
              return <article className={`ccp-tier-card ccp-tier-card-${tier.tone}`} key={tier.id}>
                <span className="ccp-tier-icon"><Icon size={22} /></span>
                <span className="ccp-tier-range">{tier.max === Infinity ? `${tier.min}+ commits` : `${tier.min}–${tier.max} commits`}</span>
                <h3>{tier.name}</h3><strong>{tier.title}</strong><p>{tier.description}</p>
              </article>;
            })}
          </div>
          <div className="ccp-badge-section">
            <div><h3>Commit milestone badges</h3><p>Badges unlock automatically as a contributor's commit count reaches each milestone.</p></div>
            <div className="ccp-badge-grid">
              {BADGE_MILESTONES.map((badge) => {
                const Icon = badge.icon;
                return <div className="ccp-badge-rule" key={badge.id}><span><Icon size={19} /></span><div><strong>{badge.label}</strong><small>{badge.count} {badge.count === 1 ? 'commit' : 'commits'} · {badge.detail}</small></div></div>;
              })}
            </div>
          </div>
        </section>

        <section className="ccp-live-note">
          <ShieldCheck size={20} />
          <div><strong>How contribution counts work</strong><p>GitHub's repository Contributors API reports commit contributions. The repository total is the sum of the displayed human contributors' commit counts. This is a repository-scoped commit metric, not a count of issues, discussions, reviews, or all activity on a contributor's GitHub profile. Automated accounts are excluded. Incomplete API results are never presented as verified certificate eligibility.</p></div>
        </section>

        <section className="ccp-owner-signature" aria-label="Repository owner acknowledgement">
          <span className="ccp-owner-signature-label">WITH APPRECIATION</span>
          <span className="ccp-owner-signature-script">Esha Jha</span>
          <span className="ccp-owner-signature-rule" />
          <strong>Esha Jha</strong>
          <small>Repository Owner · Civic Help Setu</small>
        </section>

      {selectedCertificate && (() => {
        const certificate = selectedCertificate;
        const CertificateIcon = certificate.tier?.icon || Award;
        const issuedOn = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
        const certificateRef = 'CHS-' + new Date().getFullYear() + '-' + certificate.login.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        return (
          <div className="ccp-certificate-modal-backdrop" role="presentation" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedCertificate(null);
          }}>
            <section className={"ccp-certificate-modal ccp-certificate-" + (certificate.tier?.tone || "pending")} role="dialog" aria-modal="true" aria-labelledby="ccp-preview-title">
              <button type="button" className="ccp-certificate-modal-close" onClick={() => setSelectedCertificate(null)} aria-label="Close certificate preview"><X size={20} /></button>
              <div className="ccp-formal-certificate">
                <div className="ccp-certificate-inner-border" />
                <div className="ccp-certificate-corner ccp-corner-tl">✦</div><div className="ccp-certificate-corner ccp-corner-tr">✦</div>
                <div className="ccp-certificate-corner ccp-corner-bl">✦</div><div className="ccp-certificate-corner ccp-corner-br">✦</div>
                <header className="ccp-formal-header">
                  <div className="ccp-formal-brand-mark"><ShieldCheck size={28} /></div>
                  <div className="ccp-formal-brand">CIVIC HELP SETU</div>
                  <div className="ccp-formal-subbrand">OPEN-SOURCE CIVIC TECHNOLOGY</div>
                  <div className="ccp-formal-rule"><span>✧</span></div>
                </header>
                <p className="ccp-formal-kicker">CERTIFICATE OF RECOGNITION</p>
                <h2 id="ccp-preview-title">{certificate.tier?.title || "Contributor Certificate"}</h2>
                <p className="ccp-formal-presented">This certificate is proudly presented to</p>
                <strong className="ccp-formal-recipient">{certificate.login}</strong>
                <p className="ccp-formal-body">In grateful recognition of your valuable contribution to the Civic Help Setu open-source project. Your efforts help make civic information and public services more accessible to everyone.</p>
                <div className="ccp-formal-achievement">
                  <div className="ccp-formal-award-icon"><CertificateIcon size={30} /></div>
                  <div><strong>{certificate.commits.toLocaleString()}</strong><span>GITHUB REPOSITORY COMMITS</span></div>
                </div>
                <p className="ccp-formal-tier">{certificate.tier?.name || "Contributor"} · Commit-based recognition</p>
                <div className="ccp-formal-footer">
                  <div className="ccp-formal-signature"><span className="ccp-owner-signature-script">Esha Jha</span><span className="ccp-formal-signature-line" /><strong>Esha Jha</strong><small>Repository Owner</small></div>
                  <div className="ccp-formal-seal"><span>✦</span><strong>COMMUNITY</strong><small>RECOGNITION</small></div>
                  <div className="ccp-formal-date"><strong>{issuedOn}</strong><span>DATE OF ISSUE</span><small>{certificateRef}</small></div>
                </div>
                <p className="ccp-formal-disclaimer">{NON_ACCREDITATION_NOTICE}</p>
              </div>
              <div className="ccp-preview-actions">
                <button type="button" className="ccp-btn ccp-btn-primary" onClick={() => window.print()}><Printer size={16} /> Print / Save as PDF</button>
                <button type="button" className="ccp-btn ccp-btn-secondary" onClick={() => setSelectedCertificate(null)}>Close preview</button>
              </div>
            </section>
          </div>
        );
      })()}
        <footer className="ccp-footer-note"><p>{NON_ACCREDITATION_NOTICE}</p><Link to="/verify-certificate">Certificate verification <ExternalLink size={13} /></Link></footer>
      </div>
    </main>
  );
}
