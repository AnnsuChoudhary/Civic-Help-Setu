import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  MapPin,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  resolveTextVariant,
} from '../../data/labourRightsSchema';

export function EducationalAndSyntheticBanner({
  educationalDisclaimer,
  isPlainLanguage = false,
  t,
}) {
  return (
    <section
      className="lrs-banner-stack"
      aria-label="Educational disclaimer and synthetic data notice"
    >
      <div className="lrs-notice lrs-notice--synthetic">
        <div className="lrs-notice__icon" aria-hidden="true">
          <ShieldCheck size={18} />
        </div>
        <div className="lrs-notice__body">
          <span className="lrs-pill lrs-pill--synthetic">
            {t('labourRights.syntheticBadge', 'SYNTHETIC FICTIONAL WORKPLACE DATA')}
          </span>
          <p className="lrs-notice__text">
            {resolveTextVariant(educationalDisclaimer, isPlainLanguage, t)}
          </p>
        </div>
      </div>

      <div className="lrs-notice lrs-notice--non-inference">
        <div className="lrs-notice__icon" aria-hidden="true">
          <Scale size={18} />
        </div>
        <div className="lrs-notice__body">
          <strong>
            {t(
              'labourRights.nonInferenceHeading',
              'Educational Only (Not Legal Advice) — Zero Sensitive Data Required:'
            )}
          </strong>{' '}
          <span>
            {t(
              'labourRights.nonInferenceBody',
              'No real Aadhaar, bank details, passwords, OTPs, or uploaded documents are ever needed to play. Gameplay scores never determine legal eligibility, claim entitlement, credibility, or workplace risk.'
            )}
          </span>
        </div>
      </div>
    </section>
  );
}

export function SourceReferenceCard({
  source,
  referenceDate = new Date(),
  activeJurisdiction = null,
  t,
}) {
  const provenance =
    source.provenance ||
    evaluateSourceProvenance(source, referenceDate, DEFAULT_STALE_AFTER_DAYS);

  const matchesActiveJurisdiction =
    Boolean(activeJurisdiction) &&
    (source.jurisdictionCode === activeJurisdiction ||
      source.jurisdictionCode === 'IN-CENTRAL');

  return (
    <article
      className={`lrs-source-card ${
        provenance.isUnverified
          ? 'lrs-source-card--unverified'
          : provenance.isStale
            ? 'lrs-source-card--stale'
            : 'lrs-source-card--verified'
      }`}
    >
      <div className="lrs-source-card__top">
        <div className="lrs-source-card__badges">
          <span
            className={`lrs-pill ${
              provenance.isUnverified
                ? 'lrs-pill--danger'
                : provenance.isStale
                  ? 'lrs-pill--warning'
                  : 'lrs-pill--success'
            }`}
          >
            {provenance.isUnverified
              ? t('labourRights.unverifiedBadge', 'Unverified Content (Flagged)')
              : provenance.isStale
                ? t('labourRights.staleBadge', 'Official — Stale Review (>180d)')
                : t('labourRights.verifiedBadge', 'Verified Official Reference')}
          </span>
          {matchesActiveJurisdiction && !provenance.isUnverified && (
            <span className="lrs-pill lrs-pill--accent">
              <MapPin size={12} aria-hidden="true" />
              {t('labourRights.jurisdictionMatchBadge', 'Active Jurisdiction')}
            </span>
          )}
        </div>
        <span className="lrs-source-card__meta">
          {source.jurisdiction} • Effective: {source.effectiveDate} • Reviewed: {source.reviewedAt}
        </span>
      </div>

      <h4 className="lrs-source-card__title">{source.title}</h4>
      <p className="lrs-source-card__authority">{source.authorityName}</p>
      {source.summary && <p className="lrs-source-card__summary">{source.summary}</p>}

      {source.url ? (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="lrs-source-link"
        >
          <span>{t('labourRights.openOfficialSource', 'View Official Portal Reference')}</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <p className="lrs-source-unverified-note">
          {t(
            'labourRights.noOfficialLinkNote',
            'No verified official URL — flagged as unverified advisory example only.'
          )}
        </p>
      )}
    </article>
  );
}

export function JurisdictionSourcesPanel({
  jurisdictionSources = [],
  provenanceSummary,
  activeScenario,
  referenceDate = new Date(),
  t,
}) {
  if (!provenanceSummary) return null;
  const { unverifiedInputs = [], staleOfficial = [], hasFlaggedSources } = provenanceSummary;
  const flaggedItems = [...staleOfficial, ...unverifiedInputs];

  return (
    <section
      className="lrs-card lrs-provenance-panel"
      aria-labelledby="lrs-provenance-heading"
    >
      <div className="lrs-provenance-header">
        <div className="lrs-provenance-title-wrap">
          <BookOpen size={18} aria-hidden="true" />
          <div>
            <h2 id="lrs-provenance-heading" className="lrs-section-title">
              {t(
                'labourRights.provenanceTitle',
                'Jurisdiction-Aware Official References & Freshness Audit'
              )}
            </h2>
            {activeScenario && (
              <p className="lrs-muted-text">
                Active Jurisdiction: <strong>{activeScenario.jurisdiction}</strong> • Effective:{' '}
                {activeScenario.effectiveDate}
              </p>
            )}
          </div>
        </div>
        {hasFlaggedSources && (
          <span className="lrs-pill lrs-pill--warning">
            <AlertTriangle size={14} aria-hidden="true" />
            {t('labourRights.staleOrUnverifiedFlag', 'Stale or Unverified Content Flagged')}
          </span>
        )}
      </div>

      <div className="lrs-provenance-grid">
        <div className="lrs-provenance-col">
          <h3 className="lrs-subheading">
            <CheckCircle2 size={16} aria-hidden="true" />
            {t(
              'labourRights.verifiedSourcesHeading',
              'Jurisdiction-Matched Official Labour Portals'
            )}
          </h3>
          <div className="lrs-source-list">
            {jurisdictionSources
              .filter(({ provenance }) => provenance.isVerifiedOfficial && !provenance.isStale)
              .map(({ source, provenance }) => (
                <SourceReferenceCard
                  key={source.id}
                  source={{ ...source, provenance }}
                  referenceDate={referenceDate}
                  activeJurisdiction={activeScenario?.jurisdictionCode}
                  t={t}
                />
              ))}
          </div>
        </div>

        <div className="lrs-provenance-col">
          <h3 className="lrs-subheading lrs-subheading--warn">
            <ShieldAlert size={16} aria-hidden="true" />
            {t(
              'labourRights.flaggedSourcesHeading',
              'Stale or Unverified Content (Visibly Flagged)'
            )}
          </h3>
          {flaggedItems.length === 0 ? (
            <p className="lrs-muted-text">
              {t(
                'labourRights.noFlaggedSources',
                'All referenced sources are verified and within the 180-day review window.'
              )}
            </p>
          ) : (
            <div className="lrs-source-list">
              {flaggedItems.map(({ source, provenance }) => (
                <SourceReferenceCard
                  key={source.id}
                  source={{ ...source, provenance }}
                  referenceDate={referenceDate}
                  activeJurisdiction={activeScenario?.jurisdictionCode}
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

export function OfflineNoticeBanner({ isOnline, t }) {
  if (isOnline) return null;
  return (
    <div className="lrs-notice lrs-notice--offline" role="status" aria-live="polite">
      <WifiOff size={18} aria-hidden="true" />
      <div>
        <strong>{t('labourRights.offlineHeading', 'Offline Practice Mode Active:')}</strong>{' '}
        <span>
          {t(
            'labourRights.offlineBody',
            'Your connection appears offline. Bundled fictional workplace scenarios and consent-gated local progress continue working; external official portal links require connectivity.'
          )}
        </span>
      </div>
    </div>
  );
}

export function ScenarioLoadingState({ t }) {
  return (
    <div className="lrs-card lrs-state-panel" role="status" aria-live="polite">
      <div className="lrs-skeleton-bar lrs-skeleton-bar--wide" />
      <div className="lrs-skeleton-bar lrs-skeleton-bar--med" />
      <div className="lrs-skeleton-bar" />
      <p className="lrs-muted-text">
        {t('labourRights.loadingMessage', 'Loading synthetic workplace rights scenarios...')}
      </p>
    </div>
  );
}

export function ScenarioErrorState({ error, onRetry, t }) {
  const message =
    typeof error === 'string'
      ? error
      : error?.message ||
        t(
          'labourRights.errorFallback',
          'Unable to load or validate the labour rights scenario pack.'
        );
  return (
    <div className="lrs-card lrs-state-panel lrs-state-panel--error" role="alert">
      <AlertTriangle size={24} aria-hidden="true" />
      <h2>{t('labourRights.errorTitle', 'Scenario Engine Unavailable')}</h2>
      <p>{message}</p>
      {typeof onRetry === 'function' && (
        <button type="button" className="lrs-btn lrs-btn--primary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          {t('labourRights.retryButton', 'Retry Loading Scenarios')}
        </button>
      )}
    </div>
  );
}

export function ScenarioEmptyState({ onReset, t }) {
  return (
    <div className="lrs-card lrs-state-panel" role="status" aria-live="polite">
      <Info size={24} aria-hidden="true" />
      <h2>{t('labourRights.emptyTitle', 'No Scenarios Loaded')}</h2>
      <p className="lrs-muted-text">
        {t(
          'labourRights.emptyBody',
          'No workplace scenario stages are currently configured in this pack.'
        )}
      </p>
      {typeof onReset === 'function' && (
        <button type="button" className="lrs-btn lrs-btn--secondary" onClick={onReset}>
          {t('labourRights.reloadDefault', 'Restore Default Synthetic Pack')}
        </button>
      )}
    </div>
  );
}

export function UnavailableScenarioState({
  scenario,
  isPlainLanguage = false,
  onSelectFallback,
  t,
}) {
  return (
    <div
      className="lrs-card lrs-state-panel lrs-state-panel--warning"
      role="status"
      aria-live="polite"
    >
      <ShieldAlert size={24} aria-hidden="true" />
      <h2>
        {t('labourRights.unavailableTitle', 'Jurisdiction Content Temporarily Unavailable')}
      </h2>
      <p className="lrs-unavailable-label">
        <strong>{resolveTextVariant(scenario?.title, isPlainLanguage, t)}</strong>
      </p>
      <p>{resolveTextVariant(scenario?.unavailableReason, isPlainLanguage, t)}</p>
      {typeof onSelectFallback === 'function' && (
        <button type="button" className="lrs-btn lrs-btn--primary" onClick={onSelectFallback}>
          {t('labourRights.switchToAvailable', 'Switch to Verified Synthetic Workplace')}
        </button>
      )}
    </div>
  );
}
