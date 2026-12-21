import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Info,
  Landmark,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/schoolAuditSchema';

const SEVERITY_BADGE_MAP = {
  critical: { label: 'Critical Priority', className: 'saq-pill--danger' },
  moderate: { label: 'Moderate Priority', className: 'saq-pill--warning' },
  advisory: { label: 'Advisory', className: 'saq-pill--accent' },
};

export function SyntheticAndNonInferenceBanner({
  childSafetyNotice,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="saq-banner-stack"
      aria-label="Synthetic scenario and educational non-inference notice"
    >
      <div className="saq-notice saq-notice--synthetic">
        <div className="saq-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="saq-notice__body">
          <span className="saq-pill saq-pill--synthetic">
            {t('schoolAudit.syntheticBadge', 'SYNTHETIC SCENARIO DATA')}
          </span>
          <p className="saq-notice__text">
            {resolveTextVariant(childSafetyNotice, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="saq-notice saq-notice--non-inference">
        <div className="saq-notice__icon" aria-hidden="true">
          <Info size={18} />
        </div>
        <div className="saq-notice__body">
          <strong>
            {t(
              'schoolAudit.nonInferenceHeading',
              'Educational Only — No Eligibility, Credibility, or Risk Inference:'
            )}
          </strong>{' '}
          <span>
            {t(
              'schoolAudit.nonInferenceBody',
              'Zero real Aadhaar, bank details, passwords, OTPs, or student identities are collected. Your quest score never evaluates real schools or determines legal eligibility, entitlement, credibility, or risk.'
            )}
          </span>
        </div>
      </div>
    </section>
  );
}

export function SourceReferenceCard({ source, referenceDate = new Date(), t }) {
  const provenance =
    source.provenance ||
    evaluateSourceProvenance(source, referenceDate, DEFAULT_STALE_AFTER_DAYS);

  return (
    <article
      className={`saq-source-card ${
        provenance.isUnverified
          ? 'saq-source-card--unverified'
          : provenance.isStale
            ? 'saq-source-card--stale'
            : 'saq-source-card--verified'
      }`}
    >
      <div className="saq-source-card__top">
        <span
          className={`saq-pill ${
            provenance.isUnverified
              ? 'saq-pill--danger'
              : provenance.isStale
                ? 'saq-pill--warning'
                : 'saq-pill--success'
          }`}
        >
          {provenance.isUnverified
            ? t('schoolAudit.unverifiedBadge', 'Unverified Input (Flagged)')
            : provenance.isStale
              ? t('schoolAudit.staleBadge', 'Official — Stale Review (>180d)')
              : t('schoolAudit.verifiedBadge', 'Verified Official Reference')}
        </span>
        <span className="saq-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="saq-source-card__title">{source.title}</h4>
      <p className="saq-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="saq-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="saq-source-link"
        >
          <span>{t('schoolAudit.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="saq-source-unverified-note">
          {t(
            'schoolAudit.noOfficialLinkNote',
            'No verified official URL — flagged as unverified content and excluded from official guidance.'
          )}
        </p>
      )}
    </article>
  );
}

export function ProvenanceAndSourcesPanel({
  provenanceSummary,
  referenceDate = new Date(),
  t,
}) {
  if (!provenanceSummary) return null;
  const {
    verifiedOfficial = [],
    unverifiedInputs = [],
    staleOfficial = [],
    hasFlaggedSources,
  } = provenanceSummary;

  const flaggedItems = [...staleOfficial, ...unverifiedInputs];
  const freshVerified = verifiedOfficial.filter((item) => !item.provenance.isStale);

  return (
    <section
      className="saq-card saq-provenance-panel"
      aria-labelledby="saq-provenance-heading"
    >
      <div className="saq-provenance-header">
        <div className="saq-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <h2 id="saq-provenance-heading" className="saq-section-title">
            {t(
              'schoolAudit.provenanceTitle',
              'Official Policy References, Jurisdiction & Freshness Audit'
            )}
          </h2>
        </div>
        {hasFlaggedSources && (
          <span className="saq-pill saq-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('schoolAudit.staleOrUnverifiedFlag', 'Stale or Unverified Material Flagged')}
          </span>
        )}
      </div>

      <div className="saq-provenance-grid">
        <div className="saq-provenance-col">
          <h3 className="saq-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t('schoolAudit.verifiedSourcesHeading', 'Verified Official Education & Safety Norms')}
          </h3>
          <div className="saq-source-list">
            {freshVerified.map(({ source, provenance }) => (
              <SourceReferenceCard
                key={source.id}
                source={{ ...source, provenance }}
                referenceDate={referenceDate}
                t={t}
              />
            ))}
          </div>
        </div>

        <div className="saq-provenance-col">
          <h3 className="saq-subheading">
            <ShieldAlert size={16} aria-hidden="true" />
            {t('schoolAudit.flaggedSourcesHeading', 'Stale or Unverified References (Flagged)')}
          </h3>
          {flaggedItems.length === 0 ? (
            <p className="saq-muted-text">
              {t('schoolAudit.noFlaggedSources', 'All active references were recently reviewed.')}
            </p>
          ) : (
            <div className="saq-source-list">
              {flaggedItems.map(({ source, provenance }) => (
                <SourceReferenceCard
                  key={source.id}
                  source={{ ...source, provenance }}
                  referenceDate={referenceDate}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function ComplaintChannelsPanel({
  complaintChannels = {},
  isPlainLanguage = false,
  t,
}) {
  const channels = Object.values(complaintChannels || {});
  if (channels.length === 0) return null;

  return (
    <section
      className="saq-card saq-channels-panel"
      aria-labelledby="saq-channels-heading"
    >
      <div className="saq-channels-header">
        <Landmark size={18} aria-hidden="true" />
        <div>
          <h2 id="saq-channels-heading" className="saq-section-title">
            {t('schoolAudit.channelsTitle', 'Appropriate School Complaint & Escalation Channels')}
          </h2>
          <p className="saq-muted-text">
            {t(
              'schoolAudit.channelsSubtitle',
              'Route each infrastructure observation to the lowest competent tier first, keeping child identities private.'
            )}
          </p>
        </div>
      </div>

      <div className="saq-channels-grid">
        {channels.map((ch) => (
          <article key={ch.id} className="saq-channel-card">
            <span className="saq-pill saq-pill--accent">{ch.tier}</span>
            <h3 className="saq-channel-card__title">
              {resolveTextVariant(ch.name, isPlainLanguage, t)}
            </h3>
            <p className="saq-channel-card__text">
              <strong>{t('schoolAudit.whenToUse', 'When to use:')}</strong>{' '}
              {resolveTextVariant(ch.whenToUse, isPlainLanguage, t)}
            </p>
            <p className="saq-channel-card__text">
              <strong>{t('schoolAudit.requiredEvidence', 'Evidence to attach:')}</strong>{' '}
              {resolveTextVariant(ch.requiredEvidence, isPlainLanguage, t)}
            </p>
            <p className="saq-channel-card__meta">
              {ch.jurisdiction} • {ch.expectedResponseWindow}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function StructuredObservationReportCard({
  report,
  complaintChannels = {},
  isPlainLanguage = false,
  onCopyJson = null,
  copyNotice = '',
  t,
}) {
  if (!report) return null;
  const observations = report.observations || [];

  return (
    <section
      className="saq-card saq-report-card"
      aria-labelledby="saq-report-heading"
    >
      <div className="saq-report-header">
        <div className="saq-report-title-wrap">
          <ClipboardCheck size={18} aria-hidden="true" />
          <div>
            <h2 id="saq-report-heading" className="saq-section-title">
              {t('schoolAudit.reportTitle', 'Structured Observation Report (Synthetic & Child-Safe)')}
            </h2>
            <p className="saq-muted-text">
              {report.syntheticSchoolCode} • {observations.length}{' '}
              {t('schoolAudit.observationsLogged', 'observations logged')} •{' '}
              {t('schoolAudit.criticalCount', 'Critical')}: {report.severityCounts?.critical ?? 0} •{' '}
              {t('schoolAudit.moderateCount', 'Moderate')}: {report.severityCounts?.moderate ?? 0}
            </p>
          </div>
        </div>
        {onCopyJson && observations.length > 0 && (
          <button
            type="button"
            className="saq-btn saq-btn--ghost"
            onClick={onCopyJson}
          >
            {t('schoolAudit.copyReportJson', 'Copy Safe Synthetic Report (JSON)')}
          </button>
        )}
      </div>

      {copyNotice && (
        <p className="saq-status-note" role="status" aria-live="polite">
          {copyNotice}
        </p>
      )}

      {observations.length === 0 ? (
        <p className="saq-muted-text">
          {t(
            'schoolAudit.emptyReport',
            'No observations logged yet. Each inspection choice automatically builds a dated, facility-only observation entry here.'
          )}
        </p>
      ) : (
        <div className="saq-report-list">
          {observations.map((obs) => {
            const sev = SEVERITY_BADGE_MAP[obs.severity] || SEVERITY_BADGE_MAP.moderate;
            const channel = complaintChannels?.[obs.recommendedChannelId];
            return (
              <article key={obs.id} className="saq-report-entry">
                <div className="saq-report-entry__top">
                  <span className="saq-code-tag">{obs.id}</span>
                  <span className={`saq-pill ${sev.className}`}>{sev.label}</span>
                  <span className="saq-report-entry__channel">
                    {channel
                      ? resolveTextVariant(channel.name, isPlainLanguage, t)
                      : obs.recommendedChannelId}
                  </span>
                </div>
                <p className="saq-report-entry__finding">
                  <strong>{t('schoolAudit.findingLabel', 'Finding:')}</strong>{' '}
                  {resolveTextVariant(obs.recordedFinding, isPlainLanguage, t)}
                </p>
                <p className="saq-report-entry__evidence">
                  <strong>{t('schoolAudit.evidenceCapturedLabel', 'Evidence Captured:')}</strong>{' '}
                  {resolveTextVariant(obs.evidenceCaptured, isPlainLanguage, t)}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function OfflineNoticeBanner({ isOnline, t }) {
  if (isOnline) return null;
  return (
    <div className="saq-notice saq-notice--offline" role="status" aria-live="polite">
      <div className="saq-notice__icon" aria-hidden="true">
        <WifiOff size={18} />
      </div>
      <div className="saq-notice__body">
        <strong>{t('schoolAudit.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'schoolAudit.offlineBody',
            'Your browser is offline. All synthetic school inspection scenarios run locally in-browser with no internet required, while external portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function QuestLoadingState({ t }) {
  return (
    <section
      className="saq-card saq-state-panel"
      aria-busy="true"
      aria-label="Loading school audit quest"
    >
      <div className="saq-skeleton-bar saq-skeleton-bar--wide" />
      <div className="saq-skeleton-bar saq-skeleton-bar--med" />
      <p className="saq-muted-text">
        {t('schoolAudit.loadingMessage', 'Loading synthetic school infrastructure audit scenarios...')}
      </p>
    </section>
  );
}

export function QuestErrorState({ error, onRetry, t }) {
  return (
    <section className="saq-card saq-state-panel saq-state-panel--error" role="alert">
      <div className="saq-state-header">
        <AlertTriangle size={20} aria-hidden="true" />
        <h2>{t('schoolAudit.errorHeading', 'Unable to Load Audit Quest')}</h2>
      </div>
      <p className="saq-muted-text">
        {typeof error === 'string'
          ? error
          : error?.message ||
            t(
              'schoolAudit.errorFallback',
              'The scenario pack failed schema validation or could not be loaded.'
            )}
      </p>
      {onRetry && (
        <button type="button" className="saq-btn saq-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('schoolAudit.retryButton', 'Retry Loading Quest')}
        </button>
      )}
    </section>
  );
}

export function QuestEmptyState({ onResetPack, t }) {
  return (
    <section className="saq-card saq-state-panel" role="status">
      <h2>{t('schoolAudit.emptyHeading', 'No Inspection Zones Loaded')}</h2>
      <p className="saq-muted-text">
        {t(
          'schoolAudit.emptyBody',
          'No valid synthetic school inspection zones are currently available in this dataset.'
        )}
      </p>
      {onResetPack && (
        <button type="button" className="saq-btn saq-btn--primary" onClick={onResetPack}>
          {t('schoolAudit.loadDefaultPack', 'Load Default Practice Scenarios')}
        </button>
      )}
    </section>
  );
}

export function UnavailableScenarioState({
  scenario,
  onSwitchToAvailable,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section className="saq-card saq-state-panel saq-state-panel--warning" role="status">
      <div className="saq-state-header">
        <AlertTriangle size={20} aria-hidden="true" />
        <h2>{t('schoolAudit.unavailableHeading', 'School Scenario Temporarily Unavailable')}</h2>
      </div>
      <p className="saq-muted-text">
        {resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}
      </p>
      <button
        type="button"
        className="saq-btn saq-btn--primary"
        onClick={onSwitchToAvailable}
      >
        {t('schoolAudit.switchToAvailable', 'Switch to Available Sample School')}
      </button>
    </section>
  );
}
