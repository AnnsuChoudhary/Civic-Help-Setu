import { useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Eye,
  ExternalLink,
  ShieldCheck,
  GitCommitHorizontal,
  Medal,
  Sparkles,
  Trophy,
  Star
} from 'lucide-react';
import { buildQrMatrix } from '../../services/profileQrService.js';
import {
  CERTIFICATE_STATUS,
  NON_ACCREDITATION_NOTICE,
  PROJECT_NAME,
  getCertificateTierById
} from '../../services/contributorCertificateService.js';
import './ContributorCertificateCard.css';

const STATUS_META = Object.freeze({
  [CERTIFICATE_STATUS.VALID]: {
    label: 'Verified Valid',
    icon: CheckCircle2,
    className: 'cc-status-valid'
  },
  [CERTIFICATE_STATUS.REVOKED]: {
    label: 'Revoked — No Longer Valid',
    icon: XCircle,
    className: 'cc-status-revoked'
  },
  [CERTIFICATE_STATUS.SUPERSEDED]: {
    label: 'Superseded — Corrected Record',
    icon: RefreshCw,
    className: 'cc-status-superseded'
  },
  [CERTIFICATE_STATUS.DRAFT]: {
    label: 'Preview Draft — Not Yet Published',
    icon: Eye,
    className: 'cc-status-draft'
  }
});

const BADGE_ICONS = [GitCommitHorizontal, Sparkles, Medal, Trophy, ShieldCheck, Star];

/**
 * Accessible, responsive, print-ready contributor certificate.
 * Each earned commit milestone receives its own visual medal.
 */
export default function ContributorCertificateCard({
  certificate,
  verificationUrl = '',
  showQr = true
}) {
  const tier = getCertificateTierById(certificate?.tierId);
  const statusInfo = STATUS_META[certificate?.status] || STATUS_META[CERTIFICATE_STATUS.VALID];
  const StatusIcon = statusInfo.icon;

  const resolvedVerifyUrl = useMemo(() => {
    if (verificationUrl) return verificationUrl;
    const origin = typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://civic-help-setu.org';
    return `${origin}/verify-certificate/${encodeURIComponent(certificate?.certificateId || '')}`;
  }, [certificate?.certificateId, verificationUrl]);

  const qrMatrix = useMemo(() => {
    if (!showQr || !certificate?.certificateId) return null;
    try {
      return buildQrMatrix(resolvedVerifyUrl);
    } catch {
      return null;
    }
  }, [showQr, certificate?.certificateId, resolvedVerifyUrl]);

  if (!certificate) return null;

  const accentStyle = {
    '--cc-accent':
      certificate.status === CERTIFICATE_STATUS.REVOKED
        ? '#b91c1c'
        : certificate.status === CERTIFICATE_STATUS.SUPERSEDED
          ? '#b45309'
          : tier?.accentHex || '#0369a1',
    '--cc-badge-bg':
      certificate.status === CERTIFICATE_STATUS.REVOKED
        ? '#fee2e2'
        : certificate.status === CERTIFICATE_STATUS.SUPERSEDED
          ? '#fef3c7'
          : tier?.badgeBgHex || '#e0f2fe',
    '--cc-badge-text':
      certificate.status === CERTIFICATE_STATUS.REVOKED
        ? '#7f1d1d'
        : certificate.status === CERTIFICATE_STATUS.SUPERSEDED
          ? '#78350f'
          : tier?.badgeTextHex || '#0c4a6e'
  };

  const displayName = certificate.displayName || `@${certificate.githubUsername}`;
  const isCustomDisplay = displayName !== `@${certificate.githubUsername}`;
  const githubUrl = certificate.githubProfileUrl || `https://github.com/${encodeURIComponent(certificate.githubUsername)}`;

  return (
    <article
      className={`cc-certificate cc-state-${String(certificate.status || 'VALID').toLowerCase()}`}
      style={accentStyle}
      aria-label={`${certificate.projectName || PROJECT_NAME} ${certificate.rankLabel} certificate for ${displayName}`}
    >
      <div className="cc-ribbon" aria-hidden="true" />
      <div className="cc-inner">
        {certificate.status !== CERTIFICATE_STATUS.VALID && (
          <div className={`cc-banner ${statusInfo.className}`} role="status">
            <StatusIcon size={16} aria-hidden="true" />
            <span>
              {statusInfo.label}
              {certificate.status === CERTIFICATE_STATUS.SUPERSEDED && certificate.supersededBy
                ? ` (Replaced by ${certificate.supersededBy})`
                : ''}
            </span>
          </div>
        )}

        <header className="cc-header">
          <div className="cc-brand">
            <span className="cc-brand-icon" aria-hidden="true"><ShieldCheck size={23} /></span>
            <div>
              <p className="cc-project-name">{certificate.projectName || PROJECT_NAME}</p>
              <p className="cc-project-sub">Open-source community recognition</p>
            </div>
          </div>
          <span className={`cc-status-chip ${statusInfo.className}`}>
            <StatusIcon size={14} aria-hidden="true" />
            <span>{statusInfo.label.split(' — ')[0]}</span>
          </span>
        </header>

        <div className="cc-body">
          <p className="cc-eyebrow">A record of meaningful work</p>
          <h2 className="cc-title">Certificate of Contribution</h2>
          <div className="cc-rank-badge"><Award size={17} aria-hidden="true" /><span>{certificate.rankLabel}</span></div>
          <p className="cc-presented">Proudly presented to</p>
          <p className="cc-recipient">{displayName}</p>
          <p className="cc-handle-row">
            {isCustomDisplay ? 'Public GitHub identity:' : 'GitHub identity:'}
            <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="cc-handle-link">
              @{certificate.githubUsername}<ExternalLink size={13} aria-hidden="true" />
            </a>
            <span className="cc-sep" aria-hidden="true">·</span>
            <span>Cycle {certificate.cycleId}</span>
          </p>
          <p className="cc-statement">{certificate.recognitionStatement}</p>

          {Array.isArray(certificate.verifiedBadges) && certificate.verifiedBadges.length > 0 && (
            <section className="cc-achievements" aria-label="Earned contribution milestone badges">
              <div className="cc-achievements-heading">
                <span>Milestones unlocked</span>
                <span>{certificate.verifiedBadges.length} earned</span>
              </div>
              <ul className="cc-badges-list">
                {certificate.verifiedBadges.map((badge, index) => {
                  const BadgeIcon = BADGE_ICONS[index % BADGE_ICONS.length];
                  const label = typeof badge === 'string' ? badge : badge.label;
                  const detail = typeof badge === 'string' ? 'Verified commit milestone' : badge.detail;
                  return (
                    <li key={label} className={`cc-badge-medal cc-badge-medal-${index % 6}`}>
                      <span className="cc-badge-medal-icon"><BadgeIcon size={18} aria-hidden="true" /></span>
                      <span className="cc-badge-medal-copy"><strong>{label}</strong><small>{detail || 'Verified commit milestone'}</small></span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <footer className="cc-footer">
          <dl className="cc-meta-grid">
            <div><dt>Certificate ID</dt><dd className="cc-mono">{certificate.certificateId}</dd></div>
            <div><dt>Issue date</dt><dd>{certificate.issueDate}</dd></div>
            <div><dt>{certificate.evidenceLabel || 'Verified Record'}</dt><dd>{certificate.evidenceValue || `${certificate.score} pts · ${certificate.qualifyingMergedPRs} merged PR(s)`}</dd></div>
            {certificate.digest && <div><dt>Integrity digest</dt><dd className="cc-mono cc-digest" title={certificate.digest}>{String(certificate.digest).slice(0, 26)}…</dd></div>}
          </dl>
          {qrMatrix && (
            <div className="cc-qr-box">
              <svg className="cc-qr-svg" viewBox={`0 0 ${qrMatrix.size} ${qrMatrix.size}`} role="img" aria-label={`QR code linking to verification page for certificate ${certificate.certificateId}`}>
                <rect width={qrMatrix.size} height={qrMatrix.size} fill="#ffffff" />
                <path d={qrMatrix.path} fill="#0f172a" />
              </svg>
              <span className="cc-qr-caption">Scan to verify</span>
            </div>
          )}
        </footer>

        <div className="cc-owner-acknowledgement">
          <span className="cc-owner-script" aria-hidden="true">Esha Jha</span>
          <strong>Esha Jha</strong>
          <small>Repository Owner · Civic Help Setu</small>
        </div>
        <p className="cc-disclaimer">{certificate.nonAccreditationNotice || NON_ACCREDITATION_NOTICE}</p>
      </div>
    </article>
  );
}
